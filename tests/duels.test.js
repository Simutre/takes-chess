// Contrôle chaque fichier de duel sans navigateur : durée, position finale, déterminisme.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { preparerDuel, APPROCHE } from '../src/duel/lecteur.js';
import { CATALOGUE } from '../src/duels/catalogue.js';

const dossier = new URL('../src/duels/', import.meta.url);
const fichiers = readdirSync(dossier).filter((f) => /^[a-z]+(-[a-z]+)?\.js$/.test(f) && !['index.js', 'catalogue.js'].includes(f));

const dossierSons = new URL('../public/sons/', import.meta.url);
const sons = JSON.parse(readFileSync(new URL('index.json', dossierSons), 'utf8'));

test('la galerie est complète : 30 duels aux titres différents', async () => {
  const titres = new Set();
  for (const [a, victimes] of Object.entries(CATALOGUE)) {
    for (const v of Object.keys(victimes)) titres.add((await import(new URL(`${a}-${v}.js`, dossier))).default.titre);
  }
  assert.equal(titres.size, 30);
});

test('chaque bruitage annoncé a ses fichiers', () => {
  for (const [nom, n] of Object.entries(sons)) {
    for (let i = 0; i < n; i++) assert.ok(existsSync(new URL(`${nom}-${i}.mp3`, dossierSons)), `${nom}-${i}`);
  }
});

const boite = new THREE.BoxGeometry(0.2, 0.2, 0.2);
const modele = {
  geometrie: boite, hauteur: 1,
  fragments: Array.from({ length: 12 }, (_, i) => ({
    centre: new THREE.Vector3(Math.cos(i) * 0.15, 0.1 + i * 0.07, Math.sin(i) * 0.15),
    demi: new THREE.Vector3(0.1, 0.1, 0.1), parties: [{ geometrie: boite, coeur: false }],
  })),
};
const camp = (couleur, yaw) => ({ modele, couleur, yaw, materiaux: { corps: new THREE.MeshStandardMaterial(), coeur: new THREE.MeshStandardMaterial() } });
const preparer = (duel, fin = new THREE.Vector3(-0.5, 0, -0.5)) => preparerDuel(duel, {
  attaquant: camp('w', 1), victime: camp('b', -2),
  de: new THREE.Vector3(0.5, 0, 0.5), sur: new THREE.Vector3(-0.5, 0, -0.5), fin,
});

for (const f of fichiers) {
  test(f, async () => {
    const duel = (await import(new URL(f, dossier))).default;
    assert.equal(`${duel.id}.js`, f);
    if (duel.id !== 'defaut') {
      const [a, v] = duel.id.split('-');
      assert.ok(CATALOGUE[a][v]);
      const vue = APPROCHE + duel.duree;
      assert.ok(vue >= 2 && vue <= 4.001, `durée ${vue}`);
    }
    // l'attaquant finit debout sur la bonne case, même quand elle diffère (en passant)
    const fin = new THREE.Vector3(-0.5, 0, -1.5);
    const p = preparer(duel, fin);
    p.plateau.evaluer(p.total, 800);
    p.plateau.groupe.updateMatrixWorld(true);
    const pose = p.plateau.att;
    const monde = new THREE.Vector3(pose.x, pose.y, pose.z).applyMatrix4(p.plateau.groupe.matrixWorld);
    assert.ok(monde.distanceTo(fin) < 1e-6, `arrivée ${monde.toArray()}`);
    for (const [cle, v] of Object.entries({ lx: 0, lz: 0, sx: 1, sy: 1, sz: 1, flash: 0, visible: 1 })) {
      const e = cle === 'lx' ? Math.sin(pose.lx / 2) : pose[cle] - v;
      assert.ok(Math.abs(e) < 1e-3, `${cle} = ${pose[cle]}`);
    }
    assert.equal(p.plateau.vic.visible, 0, 'la victime a disparu');
    assert.ok(p.plateau.camera.zoom < 1e-6 && p.plateau.ambiance.ombre < 1e-6);
    // chaque duel a ses bruitages, et tous existent
    const joues = [];
    p.plateau.sons = { jouer: (nom) => joues.push(nom) };
    p.plateau.chrono.declencher(-1, p.total + 1);
    assert.ok(joues.length > 0, 'duel muet');
    for (const nom of joues) assert.ok(sons[nom], `bruitage inconnu : ${nom}`);
    // même instant, même image : dans l'ordre, à rebours, ou après une seconde préparation
    const etat = (q, t) => { q.plateau.evaluer(t, 800); return JSON.stringify([q.plateau.att, q.plateau.vic, q.plateau.camera]); };
    const q = preparer(duel, fin);
    for (const t of [0.7, 2.1, 1.3, 0.2]) {
      const s = etat(p, t);
      assert.ok(!s.includes('null'), 'valeur non numérique');
      assert.equal(etat(q, t), s);
    }
  });
}
