// Le vrai schéma SQL, exécuté par un vrai Postgres, avec les droits d'un simple visiteur.
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { creerBase } from '../outils/base-locale.js';
import { Session } from '../src/enligne/session.js';

let base;
before(async () => { base = await creerBase(); });
const rpc = (nom, args) => base.appeler(nom, args);
const refuse = (promesse, motif) => assert.rejects(promesse, (e) => e.message.includes(motif) || assert.fail(e.message));

async function deux() {
  const a = await rpc('creer_partie', { p_camp: 'w' });
  const b = await rpc('rejoindre_partie', { p_code: a.code });
  return { code: a.code, a, b };
}

test('créer, rejoindre, jouer chacun son tour', async () => {
  const { code, a, b } = await deux();
  assert.match(code, /^[0-9a-f]{12}$/);
  assert.deepEqual([a.camp, b.camp, a.places, b.places], ['w', 'b', { w: true, b: false }, { w: true, b: true }]);
  await rpc('jouer_coup', { p_code: code, p_jeton: a.jeton, p_n: 0, p_coup: 'e2e4' });
  await refuse(rpc('jouer_coup', { p_code: code, p_jeton: a.jeton, p_n: 1, p_coup: 'd2d4' }), 'pas_ton_tour');
  const e = await rpc('jouer_coup', { p_code: code, p_jeton: b.jeton, p_n: 1, p_coup: 'e7e5' });
  assert.deepEqual(e.coups, ['e2e4', 'e7e5']);
  assert.ok(!JSON.stringify(await rpc('lire_partie', { p_code: code })).includes(a.jeton.slice(0, 8)), 'aucun jeton visible');
});

test('le même coup envoyé deux fois ne compte qu’une fois', async () => {
  const { code, a } = await deux();
  const coup = { p_code: code, p_jeton: a.jeton, p_n: 0, p_coup: 'e2e4' };
  await rpc('jouer_coup', coup);
  assert.deepEqual((await rpc('jouer_coup', coup)).coups, ['e2e4']);
});

test('intrus, jeton faux, coup mal formé, partie inconnue : refusés', async () => {
  const { code, a } = await deux();
  await refuse(rpc('rejoindre_partie', { p_code: code }), 'complete');
  await refuse(rpc('jouer_coup', { p_code: code, p_jeton: crypto.randomUUID(), p_n: 0, p_coup: 'e2e4' }), 'pas_joueur');
  await refuse(rpc('jouer_coup', { p_code: code, p_jeton: null, p_n: 0, p_coup: 'e2e4' }), 'pas_joueur');
  await refuse(rpc('jouer_coup', { p_code: code, p_jeton: a.jeton, p_n: 0, p_coup: '<script>' }), 'coup_invalide');
  await refuse(rpc('jouer_coup', { p_code: code, p_jeton: a.jeton, p_n: 4, p_coup: 'e2e4' }), 'position_differente');
  await refuse(rpc('lire_partie', { p_code: 'nexistepas' }), 'introuvable');
  await refuse(rpc('abandonner_partie', { p_code: code, p_jeton: crypto.randomUUID() }), 'pas_joueur');
});

test('un visiteur ne peut ni lire la table ni appeler les fonctions internes', async () => {
  for (const sql of ['select * from public.parties', "insert into public.parties(code) values ('x')", 'delete from public.parties',
    "select public.partie_verrouiller('x')", "select public.partie_prevenir('x')"]) {
    await assert.rejects(base.pg.transaction(async (tx) => { await tx.exec('set local role anon'); await tx.query(sql); }), /permission denied/);
  }
});

test('on attend l’adversaire, puis abandon et revanche aux couleurs échangées', async () => {
  const seul = await rpc('creer_partie', { p_camp: 'w' });
  await refuse(rpc('jouer_coup', { p_code: seul.code, p_jeton: seul.jeton, p_n: 0, p_coup: 'e2e4' }), 'adversaire_absent');
  const { code, a, b } = await deux();
  assert.equal((await rpc('abandonner_partie', { p_code: code, p_jeton: b.jeton })).fin, 'abandon_b');
  await refuse(rpc('jouer_coup', { p_code: code, p_jeton: a.jeton, p_n: 0, p_coup: 'e2e4' }), 'finie');
  const ra = await rpc('revanche_partie', { p_code: code, p_jeton: a.jeton });
  const rb = await rpc('revanche_partie', { p_code: code, p_jeton: b.jeton });
  assert.equal(ra.code, rb.code);
  assert.deepEqual([ra.camp, rb.camp], ['b', 'w']);
});

test('chaque changement est annoncé sur un canal public, sans secret', async () => {
  const { code, a } = await deux();
  await rpc('jouer_coup', { p_code: code, p_jeton: a.jeton, p_n: 0, p_coup: 'e2e4' });
  const { rows } = await base.pg.query('select * from realtime.envois where topic = $1', [`partie:${code}`]);
  assert.equal(rows.length, 2);
  for (const r of rows) assert.deepEqual([r.event, r.private, r.payload], ['maj', false, { code }]);
});

test('une panne d’annonce ne perd pas le coup', async () => {
  const { code, a } = await deux();
  await base.pg.exec('alter function realtime.send(jsonb, text, text, boolean) rename to en_panne');
  const e = await rpc('jouer_coup', { p_code: code, p_jeton: a.jeton, p_n: 0, p_coup: 'e2e4' });
  await base.pg.exec('alter function realtime.en_panne(jsonb, text, text, boolean) rename to send');
  assert.deepEqual(e.coups, ['e2e4']);
});

test('session : coupure de réseau pendant un envoi, puis reprise sans doublon', async () => {
  let panne = 0;
  const memoire = () => { const m = {}; return { lire: () => m, ecrire: (code, j) => { m[code] = j; } }; };
  const transport = {
    appeler: async (nom, args) => {
      if (nom === 'jouer_coup' && panne-- > 0) {
        if (panne === 0) await rpc(nom, args); // reçu par la base, mais la réponse se perd
        throw new Error('réseau');
      }
      return rpc(nom, args);
    },
    suivre: () => () => {},
  };
  const ma = memoire(), mb = memoire();
  const a = new Session(transport, ma, { pause: 1 });
  await a.creer('w');
  const b = new Session(transport, mb, { pause: 1 });
  await b.ouvrir(a.code);
  assert.equal(b.camp, null);
  await b.rejoindre();
  assert.equal(b.camp, 'b');
  const liens = [];
  a.surLien = (ok) => liens.push(ok);
  panne = 2;
  await a.jouer(0, 'e2e4');
  assert.deepEqual(liens, [false, true]);
  await b.relire();
  assert.deepEqual(b.etat.coups, ['e2e4']);
  // rouvrir la page rend sa place au joueur
  const c = new Session(transport, mb);
  await c.ouvrir(a.code);
  assert.equal(c.camp, 'b');
});
