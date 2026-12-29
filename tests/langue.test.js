import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EN } from '../src/anglais.js';
import { CATALOGUE } from '../src/duels/catalogue.js';

const lire = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('chaque titre de duel a sa version anglaise', () => {
  for (const [att, l] of Object.entries(CATALOGUE)) for (const vic of Object.keys(l)) {
    const titre = /titre: '([^']+)'/.exec(lire(`src/duels/${att}-${vic}.js`))[1];
    assert.ok(EN[titre], titre);
  }
});

test('chaque texte des pages a sa version anglaise', () => {
  const pareils = new Set(['Menu', 'Pause', 'Options', 'Free SFX Library', 'VSCO 2 Community Edition', 'PLOS ONE, 2015', 'CC BY 4.0', ',', '¼', '½', '1×', '0,0 s', 'Takes']);
  for (const f of ['index.html', 'galerie.html']) {
    const corps = lire(f).split('<body>')[1].replace(/<svg.*?<\/svg>/gs, '').replace(/<script.*/s, '');
    const textes = [...corps.matchAll(/>([^<>]+)</g), ...corps.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1].trim()).filter(Boolean);
    for (const x of textes) assert.ok(x in EN || pareils.has(x), `${f} : ${x}`);
  }
});

test('chaque phrase de main.js présente dans le code a sa version anglaise', () => {
  // toute chaîne française reconnaissable : accent, apostrophe courbe ou ponctuation de phrase
  for (const m of lire('src/main.js').replace(/\/\/.*$/gm, '').replace(/\/\*.*?\*\//gs, '').matchAll(/(?<=[([,=?:{]\s?)'([^'\n]*[éèêàçÉÀ’][^'\n]*)'/g)) {
    if (['Échec ! ', 'tu gagnes', 'l’ordinateur gagne', 'non configuré', 'oublié'].includes(m[1])) continue;
    assert.ok(EN[m[1]] || /^les (blancs|noirs)$/i.test(m[1]), m[1]);
  }
});
