import '@fontsource-variable/bricolage-grotesque';
import './style.css';
import { langue, t } from './langue.js';
import { Scene } from './scene/scene.js';
import { chargerModeles } from './scene/modeles.js';
import { Sons } from './sons.js';
import { CATALOGUE, NOMS } from './duels/catalogue.js';
import { creerIcones, icone } from './icones.js';
import { DUELS, trouverDuel } from './duels/index.js';

const $ = (id) => document.getElementById(id);
// Cases de départ réalistes, la victime étant toujours en d5.
const DEPARTS = { pion: 'e4', cavalier: 'e3', fou: 'g2', tour: 'd1', dame: 'a2', roi: 'e4' };
const DECOR = {
  w: { c4: 'pion', e4: 'pion', f3: 'cavalier', e2: 'dame', g1: 'roi', f1: 'tour', f2: 'pion', g2: 'pion', h2: 'pion', b2: 'pion' },
  b: { c6: 'pion', e6: 'pion', f6: 'cavalier', e7: 'fou', g8: 'roi', f8: 'tour', f7: 'pion', g7: 'pion', h7: 'pion', b7: 'pion' },
};
const miroir = (c) => c[0] + (9 - Number(c[1]));

const sons = new Sons();
await document.fonts.load('600 64px "Bricolage Grotesque Variable"').catch(() => {});
const modeles = await chargerModeles();
creerIcones(modeles);
const scene = new Scene($('vue'), modeles, sons);
$('chargement').remove();

let choix = lireAdresse() ?? { att: 'pion', vic: 'cavalier' };
let vitesse = 1;
let total = 1;

function lireAdresse() {
  const [att, vic] = location.hash.slice(1).split('-');
  return CATALOGUE[att]?.[vic] ? { att, vic } : null;
}

function lancer(enPause = false) {
  const noirs = $('opt-noirs').checked;
  const cote = (c) => (noirs ? miroir(c) : c);
  const [ca, cv] = noirs ? ['b', 'w'] : ['w', 'b'];
  const de = cote(DEPARTS[choix.att]), sur = cote('d5');
  const plateau = [{ case: de, type: choix.att, couleur: ca }, { case: sur, type: choix.vic, couleur: cv }];
  if ($('opt-garni').checked) {
    for (const [coul, liste] of [[ca, DECOR.w], [cv, DECOR.b]]) {
      for (const [c, type] of Object.entries(liste)) {
        if (!plateau.some((p) => p.case === cote(c))) plateau.push({ case: cote(c), type, couleur: coul });
      }
    }
  }
  scene.synchroniser(plateau);
  const prep = scene.preparer({ attaquant: { type: choix.att, couleur: ca }, victime: { type: choix.vic, couleur: cv }, de, sur });
  total = prep.total;
  scene.jouerDuel(prep, { vitesse, enPause, surImage: afficherTemps });
  // La dernière image reste affichée, pour pouvoir rembobiner.
  scene.lecture.surFin = () => { scene.lecture.enPause = true; majBouton(); };
  afficherTemps(0);
  majBouton();
  legender(choix);
  for (const [i, type, attaquant] of icones) i.className = `ic ic-${attaquant ? ca : cv}-${type}`;
  for (const b of $('catalogue').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.id === `${choix.att}-${choix.vic}`);
}

function afficherTemps(s) {
  $('temps').value = s / total;
  $('duree').textContent = `${langue === 'fr' ? s.toFixed(1).replace('.', ',') : s.toFixed(1)} s`;
}

function majBouton() {
  const l = scene.lecture;
  $('lire').textContent = t(!l || l.t >= total ? 'Rejouer' : l.enPause ? 'Reprendre' : 'Pause');
}

function basculer() {
  sons.reveiller();
  const l = scene.lecture;
  if (!l || l.t >= total) lancer();
  else { l.enPause = !l.enPause; majBouton(); }
}

// Un échiquier de duels : l'attaquant en ligne, sa victime en colonne.
const icones = []; // [élément, type, est attaquant]
const poser = (type, attaquant) => { const i = icone(type, 'w'); icones.push([i, type, attaquant]); return i; };
const grille = $('catalogue');
grille.append(Object.assign(document.createElement('span'), { className: 'coin', textContent: t('prend') }));
for (const vic of Object.keys(CATALOGUE.pion)) grille.append(poser(vic, false));
Object.entries(CATALOGUE).forEach(([att, victimes], y) => {
  grille.append(poser(att, true));
  Object.keys(victimes).forEach((vic, x) => {
    const id = `${att}-${vic}`;
    const b = document.createElement('button');
    b.dataset.id = id;
    b.title = t(DUELS[id].titre);
    b.className = (x + y) % 2 ? 'fonce' : '';
    b.setAttribute('aria-label', `${phrase(att, vic)} : ${t(DUELS[id].titre)}`);
    b.append(poser(vic, false));
    b.onclick = () => { sons.reveiller(); choix = { att, vic }; history.replaceState(null, '', `#${id}`); lancer(); };
    b.onmouseenter = b.onfocus = () => legender({ att, vic });
    b.onmouseleave = b.onblur = () => legender(choix);
    grille.append(b);
  });
});

function phrase(att, vic) { return `${t(NOMS[att])} ${t('prend')} ${t(NOMS[vic]).toLowerCase()}`; }

function legender({ att, vic }) {
  $('legende').textContent = t(trouverDuel(att, vic).titre);
  $('legende-qui').textContent = phrase(att, vic);
}

$('lire').onclick = basculer;
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.target.matches('button, input')) return;
  e.preventDefault();
  basculer();
});
$('temps').oninput = (e) => {
  if (!scene.lecture) lancer(true);
  scene.lecture.enPause = true;
  scene.placerDuel(Number(e.target.value) * total);
  afficherTemps(scene.lecture.t);
  majBouton();
};
for (const b of document.querySelectorAll('[data-vitesse]')) {
  b.onclick = () => {
    vitesse = Number(b.dataset.vitesse);
    if (scene.lecture) scene.lecture.vitesse = vitesse;
    for (const x of document.querySelectorAll('[data-vitesse]')) x.setAttribute('aria-pressed', x === b);
  };
}
$('opt-noirs').onchange = $('opt-garni').onchange = () => lancer();
$('opt-sons').onchange = (e) => { sons.actif = e.target.checked; $('volume').disabled = !sons.actif; sons.couper(); };
sons.relier($('volume'));
addEventListener('hashchange', () => { choix = lireAdresse() ?? choix; lancer(); });

scene.prechauffer();
lancer();
if (import.meta.env.DEV) window.scene = scene;
