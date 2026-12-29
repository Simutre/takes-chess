// Calcule les images de présentation à partir des vrais duels, image par image (jamais en accéléré).
import { chargerModeles } from '/src/scene/modeles.js';
import { Scene } from '/src/scene/scene.js';

// La scène ne doit pas avancer seule : c'est ici qu'on choisit chaque instant.
window.requestAnimationFrame = () => 0;
Object.defineProperty(window, 'devicePixelRatio', { value: 1 });

const DEPARTS = { pion: 'e4', cavalier: 'e3', fou: 'g2', tour: 'd1', dame: 'a2', roi: 'e4' };
const AUTOUR = {
  w: { c4: 'pion', f3: 'cavalier', g1: 'roi', f1: 'tour', f2: 'pion', g2: 'pion', h2: 'pion', b2: 'pion' },
  b: { c6: 'pion', e6: 'pion', f6: 'cavalier', e7: 'fou', g8: 'roi', f8: 'tour', f7: 'pion', g7: 'pion', h7: 'pion', b7: 'pion' },
};
const SERVEUR = 'http://127.0.0.1:5199';
const envoyer = (chemin, corps) => fetch(SERVEUR + chemin, { method: 'POST', body: corps && new Blob([corps], { type: 'text/plain' }) }); // type simple : pas de demande préalable
const enBlob = (c, type, q) => new Promise((ok) => c.toBlob(ok, type, q));

const vue = document.getElementById('vue');
Object.assign(vue.style, { width: '1920px', height: '1080px' });
const scene = new Scene(vue, await chargerModeles(), null);
const toile = document.createElement('canvas'), ctx = toile.getContext('2d');

// Le logo vient de la page du jeu, pour n'avoir qu'un seul dessin
const page = new DOMParser().parseFromString(await (await fetch('/index.html')).text(), 'text/html');
const LETTRES = [...'TAKES'].map((l) => new Path2D(page.querySelector(`#l-${l} path`).getAttribute('d')));
const CASES = [['#dccfb4', '#1d2632'], ['#5d7b93', '#fffaf0'], ['#e0aa4a', '#1d2632'], ['#5d7b93', '#fffaf0'], ['#dccfb4', '#1d2632']];

function taille(l, h) {
  Object.assign(vue.style, { width: `${l}px`, height: `${h}px` });
  scene.redimensionner();
  toile.width = l; toile.height = h;
}

function preparer(id, garni = true) {
  const [att, vic] = id.split('-'), de = DEPARTS[att], sur = 'd5';
  const plateau = [{ case: de, type: att, couleur: 'w' }, { case: sur, type: vic, couleur: 'b' }];
  if (garni) for (const c of ['w', 'b']) for (const [k, type] of Object.entries(AUTOUR[c])) if (!plateau.some((p) => p.case === k)) plateau.push({ case: k, type, couleur: c });
  scene.synchroniser(plateau);
  const prep = scene.preparer({ attaquant: { type: att, couleur: 'w' }, victime: { type: vic, couleur: 'b' }, de, sur });
  scene.jouerDuel(prep, { enPause: true });
  return prep.total;
}

function instant(t) {
  scene.placerDuel(t);
  scene.dessiner();
  ctx.drawImage(scene.rendu.domElement, 0, 0, toile.width, toile.height);
}

function logo(x, y, largeur) {
  const c = largeur / 5, h = c * 1.36;
  ctx.save();
  ctx.shadowColor = 'rgb(8 12 18 / .55)'; ctx.shadowBlur = c * 0.3; ctx.shadowOffsetY = c * 0.09;
  ctx.fillStyle = '#1d2632';
  ctx.fillRect(x, y, largeur, h);
  ctx.restore();
  LETTRES.forEach((p, i) => {
    ctx.fillStyle = CASES[i][0];
    ctx.fillRect(Math.floor(x + i * c), y, Math.ceil(c), h);
    ctx.save();
    ctx.translate(x + i * c + c * 0.1, y + c * 0.07);
    ctx.scale(c * 0.008, c * 0.008);
    ctx.fillStyle = CASES[i][1];
    ctx.fill(p, 'evenodd');
    ctx.restore();
  });
}

/** Planche d'essai : n instants de chaque duel. */
async function planche(ids, nom, n = 6, l = 320, h = 180) {
  const f = document.createElement('canvas');
  f.width = l * n; f.height = h * ids.length;
  const g = f.getContext('2d');
  g.font = '16px sans-serif';
  taille(l * 2, h * 2);
  ids.forEach((id, y) => {
    const total = preparer(id);
    for (let x = 0; x < n; x++) {
      const t = total * (x + 0.8) / (n + 0.4);
      instant(t);
      g.drawImage(toile, x * l, y * h, l, h);
      g.fillStyle = '#fff';
      g.fillText(`${id} ${t.toFixed(1)}/${total.toFixed(1)}`, x * l + 6, y * h + 18);
    }
  });
  await envoyer(`/image?nom=${nom}`, await enBlob(f, 'image/jpeg', 0.85));
}

/** Couverture : un instant de duel et le titre. pos : { x, y, l } en fractions de l'image. */
function couverture({ duel, t, l, h, pos, garni, zoom = 1, bas = 0 }) {
  taille(l, h);
  scene.camera.zoom = zoom;
  scene.camera.setViewOffset(l, h, 0, -bas * h, l, h); // descend le duel pour laisser la place au titre
  preparer(duel, garni);
  const { prep } = scene.lecture;
  for (const p of prep.fantomes) p.objet.visible = false;
  scene.placerDuel(t);
  instant(t);
  logo(l * pos.x, h * pos.y, l * pos.l);
}
const image = async (reglage, nom) => { couverture(reglage); await envoyer(`/image?nom=${nom}`, await enBlob(toile, 'image/png')); };

/** Vidéo : la couverture, puis des extraits [duel, début, fin] à vitesse réelle. */
async function video(couv, extraits, nom) {
  await envoyer(`/debut?nom=${nom}`);
  const trame = async () => envoyer('/trame', await enBlob(toile, 'image/jpeg', 0.95));
  couverture(couv);
  const suite = () => { scene.camera.zoom = couv.zoomVideo ?? 1; scene.camera.clearViewOffset(); };
  for (let i = 0; i < 24; i++) await trame();
  let n = 24;
  suite();
  for (const [duel, debut, fin] of extraits) {
    for (const p of scene.pieces.values()) p.objet.visible = true;
    preparer(duel);
    for (let i = 0; i < Math.round((fin - debut) * 30); i++, n++) { instant(debut + i / 30); await trame(); }
  }
  await envoyer('/fin');
  return n / 30;
}

window.promo = { planche, image, video };
