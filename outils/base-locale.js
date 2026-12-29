// Vrai Postgres en mémoire (PGlite) avec le vrai schéma : sert aux tests et au développement sans compte.
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const FONCTIONS = /^(creer_partie|lire_partie|rejoindre_partie|jouer_coup|abandonner_partie|revanche_partie)$/;

export async function creerBase() {
  const pg = new PGlite();
  // Ce que Supabase fournit d'office
  await pg.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema realtime;
    create table realtime.envois (payload jsonb, event text, topic text, private boolean);
    create function realtime.send(payload jsonb, event text, topic text, private boolean default true)
      returns void language sql as 'insert into realtime.envois values ($1, $2, $3, $4)';`);
  const schema = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  await pg.exec(schema);
  await pg.exec(schema); // relançable sans erreur
  return {
    pg,
    /** Appelle une fonction comme le ferait un navigateur : avec les seuls droits du rôle anon. */
    async appeler(nom, args = {}) {
      if (!FONCTIONS.test(nom) || !Object.keys(args).every((c) => /^p_[a-z]+$/.test(c))) throw new Error('fonction inconnue');
      const cles = Object.keys(args);
      return pg.transaction(async (tx) => {
        await tx.exec('set local role anon');
        const r = await tx.query(`select public.${nom}(${cles.map((c, i) => `${c} => $${i + 1}`).join(', ')}) as r`, cles.map((c) => args[c]));
        return r.rows[0].r;
      });
    },
  };
}

/** Extension Vite : répond comme l'API de Supabase pendant le développement. */
export function supabaseLocal() {
  let base;
  return {
    name: 'supabase-local',
    apply: 'serve',
    configureServer(serveur) {
      serveur.middlewares.use('/rest/v1/rpc/', async (req, res) => {
        let corps = '';
        for await (const m of req) corps += m;
        const repondre = (code, o) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
        try {
          base ??= creerBase();
          repondre(200, await (await base).appeler(req.url.slice(1).split('?')[0], JSON.parse(corps || '{}')));
        } catch (e) {
          repondre(400, { code: e.code ?? 'LOCAL', message: e.message, details: null, hint: null });
        }
      });
    },
  };
}
