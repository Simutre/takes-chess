import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/patrick-hand/latin-400.css';
import './style.css';
import { Partie } from './jeu/partie.js';
import { Controleur } from './jeu/controleur.js';
import { Scene } from './scene/scene.js';
import { chargerModeles } from './scene/modeles.js';
import { Sons } from './sons.js';
import { NOMS } from './duels/catalogue.js';
import { creerIcones, icone } from './icones.js';
import { disponible } from './enligne/config.js';
import { Refus, Session } from './enligne/session.js';
import { NIVEAUX } from './ordi/niveaux.js';
import { oublier, reflechir } from './ordi/ordi.js';
import { t } from './langue.js';

const $ = (id) => document.getElementById(id);
const CLE = 'echecs-en-duel';
const DEPART = new Partie().fen;
const lireSauvegarde = () => { try { return JSON.parse(localStorage.getItem(CLE)) ?? {}; } catch { return {}; } };
const sauvegarde = lireSauvegarde();
const options = { duels: true, sons: true, tourner: false, ...sauvegarde.options };

const sons = new Sons();
sons.actif = options.sons;
await document.fonts.load('600 64px "Bricolage Grotesque Variable"').catch(() => {});
const modeles = await chargerModeles();
creerIcones(modeles);
$('chargement').remove();

const fen = new URLSearchParams(location.search).get('fen'); // position d'essai : ?fen=...
const codeLigne = new URLSearchParams(location.search).get('partie'); // lien d'invitation : ?partie=...
const enLigne = Boolean(codeLigne);
let ligne = null; // Session, une fois la partie en ligne ouverte
let texteLigne = 'Connexion à la partie…';
let blocage = null;
let finAnnoncee = false;
// Adversaire de la partie sur cet écran : null à deux, { niveau, camp } contre l'ordinateur (camp : celui du joueur)
let ordi = !enLigne && !fen && NIVEAUX[sauvegarde.ordi?.niveau] ? sauvegarde.ordi : null;
let reflexion = null;
let pgnLocal = sauvegarde.pgn; // la partie sur le même écran attend pendant qu'on joue en ligne

const partie = new Partie(fen ?? undefined);
if (!fen && !enLigne && sauvegarde.pgn) { try { partie.chargerPgn(sauvegarde.pgn); } catch { /* sauvegarde illisible : partie neuve */ } }

const scene = new Scene($('vue'), modeles, sons);
const tournant = () => options.tourner && !enLigne && !ordi;
let camp = ordi ? ordi.camp : tournant() ? partie.trait : 'w';
let selection = null;
let cibles = [];
let survol = null;
let coupsEcrits = partie.coups().length; // au-delà, un coup vient d'être joué : on l'écrit sous les yeux du joueur

const jeu = new Controleur(partie, scene, { animations: options.duels, surChange: rafraichir });

// ---------------------------------------------------------------- affichage

function sauver() {
  if (fen) return;
  if (!enLigne) pgnLocal = partie.pgn;
  try { localStorage.setItem(CLE, JSON.stringify({ pgn: pgnLocal, options, ordi: enLigne ? sauvegarde.ordi : ordi })); } catch { /* stockage refusé */ }
}

/** Statut complet : celui de l'échiquier, plus l'abandon en ligne. */
function statutPartie() {
  const s = partie.statut(), fin = ligne?.etat?.fin;
  if (s.fini || !fin) return s;
  return { fini: true, type: 'abandon', vainqueur: fin === 'abandon_w' ? 'b' : 'w' };
}

function texteStatut(s = statutPartie()) {
  const qui = partie.trait === 'w' ? 'blancs' : 'noirs';
  if (ordi) {
    const moi = partie.trait === ordi.camp;
    if (s.type === 'mat') return t(`Échec et mat, ${s.vainqueur === ordi.camp ? 'tu gagnes' : 'l’ordinateur gagne'}`);
    if (!s.fini) return t(`${s.type === 'echec' ? 'Échec ! ' : ''}${moi ? 'À toi de jouer' : 'L’ordinateur réfléchit'}`);
  }
  return t({
    mat: `Échec et mat, les ${s.vainqueur === 'w' ? 'blancs' : 'noirs'} gagnent`,
    abandon: `${s.vainqueur === 'w' ? 'Les noirs' : 'Les blancs'} abandonnent, les ${s.vainqueur === 'w' ? 'blancs' : 'noirs'} gagnent`,
    pat: 'Pat, partie nulle',
    materiel: 'Nulle, matériel insuffisant',
    repetition: 'Nulle, position répétée trois fois',
    cinquante: 'Nulle, cinquante coups sans prise',
    echec: `Échec ! Aux ${qui} de jouer`,
    encours: `Aux ${qui} de jouer`,
  }[s.type]);
}

function rafraichir() {
  const coups = partie.coups();
  const statut = statutPartie();
  const annonce = texteStatut(statut);
  if ($('statut').textContent !== annonce) {
    $('statut').textContent = annonce;
    $('statut').classList.toggle('alerte', statut.type === 'echec');
    rejouer($('statut'), 'change');
  }
  $('pendule').dataset.trait = statut.fini ? '' : partie.trait;
  $('passer').hidden = !(jeu?.occupe && partie.coups().at(-1)?.victime && options.duels);
  $('annuler').disabled = !coups.some((c) => !ordi || c.couleur === ordi.camp);
  if (!enLigne) for (const c of ['w', 'b']) $(`nom-${c}`).textContent = ordi ? (c === ordi.camp ? t('Toi') : t('Ordi ({nom})', { nom: t(NIVEAUX[ordi.niveau].nom) })) : t(c === 'w' ? 'Blancs' : 'Noirs');

  const { w, b, avance } = partie.prises();
  for (const [c, liste, plus] of [['w', w, avance], ['b', b, -avance]]) {
    $(`joueur-${c}`).classList.toggle('au-trait', !statut.fini && partie.trait === c);
    const el = $(`prises-${c}`);
    const neuve = liste.length > Number(el.dataset.n ?? liste.length) ? coups.at(-1)?.victime : null;
    el.dataset.n = liste.length;
    el.replaceChildren(...liste.map((t) => icone(t, c === 'w' ? 'b' : 'w')));
    if (neuve) el.children[liste.lastIndexOf(neuve)].classList.add('nouvelle');
    if (liste.length) el.setAttribute('aria-label', t('A pris : {liste}', { liste: liste.map((p) => t(NOMS[p])).join(', ') }));
    else el.removeAttribute('aria-label');
    if (plus > 0) el.append(Object.assign(document.createElement('b'), { textContent: `+${plus}` }));
  }

  const lignes = [];
  let ligne = null;
  coups.forEach((c, i) => {
    if (c.couleur === 'w' || !ligne) {
      ligne = document.createElement('li');
      ligne.append(cellule(`${lignes.length + 1}.`));
      if (c.couleur === 'b') ligne.append(cellule('…'));
      lignes.push(ligne);
    }
    const el = cellule(c.san);
    if (i === coups.length - 1) el.className = coups.length > coupsEcrits ? 'dernier ecrit' : 'dernier';
    ligne.append(el);
  });
  coupsEcrits = coups.length;
  if (!lignes.length) lignes.push(Object.assign(document.createElement('li'), { className: 'vide', textContent: t('Les coups s’afficheront ici.') }));
  $('coups').replaceChildren(...lignes);
  $('coups').scrollTop = $('coups').scrollHeight;
  marquer();
  sauver();
  if (enLigne) { afficherLigne(statut); queueMicrotask(suivreLigne); }
  if (ordi) queueMicrotask(repondre);
}

/** Relance une animation CSS déjà jouée. */
function rejouer(el, classe) {
  el.classList.remove(classe);
  void el.offsetWidth;
  el.classList.add(classe);
}

const cellule = (t) => Object.assign(document.createElement('span'), { textContent: t });

function marquer() {
  const dernier = partie.coups().at(-1);
  const roi = partie.caseRoiEnEchec();
  scene.marques.montrer({
    dernier: dernier ? [dernier.de, dernier.vers] : [],
    echec: roi ? [roi] : [],
    selection: selection ? [selection] : [],
    survol: survol ? [survol] : [],
    coup: cibles.filter((c) => !c.prise).map((c) => c.vers),
    prise: cibles.filter((c) => c.prise).map((c) => c.vers),
  });
  scene.sale = true;
}

function choisir(c) {
  selection = c;
  cibles = c ? partie.destinations(c) : [];
  survol = null;
  marquer();
}

// ---------------------------------------------------------------- boîte de dialogue

function dialogue(titre, texte, choix) {
  return new Promise((fini) => {
    $('boite-titre').textContent = t(titre);
    $('boite-texte').textContent = t(texte);
    $('boite-texte').hidden = !texte;
    $('boite-choix').replaceChildren(...choix.map(({ html, valeur, classe }) => {
      const b = document.createElement('button');
      b.className = classe ?? '';
      if (typeof html === 'string') b.textContent = t(html);
      else b.append(...html.map((x) => (typeof x === 'string' ? t(x) : x)));
      b.onclick = () => fermer(valeur);
      return b;
    }));
    const clavier = (e) => { if (e.key === 'Escape') fermer(null); };
    const fermer = (v) => {
      $('voile').classList.remove('ouvert');
      $('voile').inert = true;
      $('voile').onclick = null;
      removeEventListener('keydown', clavier);
      fini(v);
    };
    $('voile').onclick = (e) => { if (e.target === $('voile')) fermer(null); };
    addEventListener('keydown', clavier);
    $('voile').inert = false;
    $('voile').classList.add('ouvert');
    $('boite-choix').firstElementChild.focus();
  });
}

const demanderPromotion = () => dialogue('Promotion', 'Que devient ce pion ?', [
  ['q', 'dame'], ['r', 'tour'], ['b', 'fou'], ['n', 'cavalier'],
].map(([valeur, p]) => ({ valeur, classe: 'piece', html: [icone(p, partie.trait), NOMS[p]] })));

async function annoncerFin() {
  const s = statutPartie();
  if (!s.fini || finAnnoncee) return;
  finAnnoncee = enLigne;
  const [titre, reste] = texteStatut(s).split(', ');
  const suite = reste[0].toUpperCase() + reste.slice(1) + '.';
  if (enLigne) {
    const v = await dialogue(titre, suite, [
      ...(ligne.camp ? [{ html: 'Revanche', valeur: 'revanche', classe: 'principal' }] : []), { html: 'Voir l’échiquier', valeur: null },
    ]);
    if (v) revanche();
    return;
  }
  const v = await dialogue(titre, suite, [
    { html: ordi ? 'Rejouer la partie' : 'Nouvelle partie', valeur: 'neuve', classe: 'principal' },
    ...(ordi ? [{ html: 'Changer de niveau', valeur: 'niveau' }] : []), { html: 'Voir l’échiquier', valeur: null },
  ]);
  if (v === 'neuve') nouvelle();
  if (v === 'niveau') choisirOrdi();
}

// ---------------------------------------------------------------- jouer

async function tenter(de, vers) {
  const cible = cibles.find((c) => c.vers === vers);
  if (!cible) return false;
  let promotion;
  if (cible.promotion) {
    promotion = await demanderPromotion();
    if (!promotion) { choisir(null); scene.synchroniser(partie.plateau()); return true; }
  }
  selection = null;
  cibles = [];
  survol = null;
  const n = partie.coups().length;
  const avant = partie.fen;
  const animation = jeu.jouer({ de, vers, promotion }); // le coup est déjà joué, l'animation commence
  if (enLigne && partie.coups().length > n) envoyer(n, partie.uci()[n]);
  const coup = await animation;
  if (!coup || partie.fen === avant) return true;
  apresCoup();
  return true;
}

function apresCoup() {
  const s = partie.statut();
  if (s.fini) sons.jouer('fin');
  else if (s.type === 'echec') sons.jouer('echec');
  if (tournant() && camp !== partie.trait) tourner();
  annoncerFin();
}

function tourner() {
  camp = camp === 'w' ? 'b' : 'w';
  scene.orienter(camp);
}

function nouvelle() {
  arreterOrdi();
  choisir(null);
  jeu.modifier((p) => p.chess.reset());
  if ((ordi || options.tourner) && camp !== (ordi?.camp ?? 'w')) tourner();
}

// ---------------------------------------------------------------- contre l'ordinateur

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

function arreterOrdi() {
  reflexion = null;
  oublier();
}

async function choisirOrdi() {
  const enCours = partie.coups().length && !partie.statut().fini;
  const niveau = await dialogue('Contre l’ordinateur', enCours ? 'Choisis son niveau. La partie en cours sera effacée.' : 'Choisis son niveau.',
    NIVEAUX.map(({ piece, nom, force }, i) => {
      const legende = document.createElement('span');
      legende.append(Object.assign(document.createElement('b'), { textContent: t(nom) }), document.createElement('br'), t(force));
      return { html: [icone(piece, i % 2 ? 'b' : 'w'), legende], valeur: i, classe: 'piece' };
    }));
  if (niveau === null) return;
  const couleur = await dialogue('Ta couleur', 'Les blancs commencent.', [
    { html: [icone('roi', 'w'), 'Blancs'], valeur: 'w', classe: 'piece' },
    { html: [duo(), 'Hasard'], valeur: 'hasard', classe: 'piece' },
    { html: [icone('roi', 'b'), 'Noirs'], valeur: 'b', classe: 'piece' },
  ]);
  if (!couleur) return;
  ordi = { niveau, camp: couleur === 'hasard' ? (Math.random() < 0.5 ? 'w' : 'b') : couleur };
  ouvrirMenu(false);
  nouvelle();
}

/** Fait jouer l'ordinateur si c'est son tour. Il réfléchit déjà pendant le duel du joueur. */
async function repondre() {
  if (!ordi || partie.trait === ordi.camp || partie.statut().fini || !$('menu').hidden) return;
  if (reflexion?.fen !== partie.fen) {
    oublier();
    reflexion = { fen: partie.fen, joue: false, coup: Promise.all([reflechir(DEPART, partie.uci(), ordi.niveau), pause(500)]).then(([u]) => u) };
  }
  const r = reflexion;
  let u;
  try { u = await r.coup; } catch {
    if (r !== reflexion) return; // calcul abandonné exprès
    reflexion = null;
    const v = await dialogue('L’ordinateur ne répond pas', 'Son calcul s’est arrêté.', [{ html: 'Réessayer', valeur: 'oui', classe: 'principal' }]);
    if (v) repondre();
    return;
  }
  if (!jeu.occupe) await pause(250);
  if (r !== reflexion || r.joue || jeu.occupe || !$('menu').hidden) return;
  r.joue = true;
  choisir(null);
  if (await jeu.jouer({ de: u.slice(0, 2), vers: u.slice(2, 4), promotion: u[4] })) apresCoup();
}

function annulerCoup() {
  arreterOrdi();
  jeu.modifier((p) => {
    p.annuler();
    while (ordi && p.trait !== ordi.camp && p.annuler()); // on reprend son propre coup, pas seulement celui de l'ordinateur
  });
  choisir(null);
  if (tournant() && camp !== partie.trait) tourner();
}

// ---------------------------------------------------------------- en ligne

const CLE_JETONS = 'echecs-en-duel-en-ligne';
const memoire = {
  lire: () => { try { return JSON.parse(localStorage.getItem(CLE_JETONS)) ?? {}; } catch { return {}; } },
  // les 50 parties les plus récentes suffisent
  ecrire: (code, jeton) => localStorage.setItem(CLE_JETONS, JSON.stringify(
    Object.fromEntries([...Object.entries(memoire.lire()).filter(([c]) => c !== code), [code, jeton]].slice(-50)))),
};
const CLE_DERNIERE = 'echecs-en-duel-derniere'; // partie en ligne à reprendre depuis le menu
const allerA = (code) => { location.href = code ? `?partie=${code}` : location.pathname; };
const messageErreur = (e) => ({
  introuvable: 'Cette partie n’existe pas, ou elle a été effacée après 30 jours sans coup.',
  complete: 'Un autre joueur vient de prendre la place.',
  trop_de_parties: 'Trop de parties viennent d’être créées. Réessaie dans quelques minutes.',
}[e instanceof Refus ? e.message : ''] ?? 'Le serveur de jeu ne répond pas. Vérifie ta connexion, puis réessaie.');

async function nouvelleSession() {
  const { transport } = await import('./enligne/transport.js');
  return new Session(transport, memoire);
}

const duo = () => {
  const d = Object.assign(document.createElement('span'), { className: 'duo' });
  d.append(icone('roi', 'w'), icone('roi', 'b'));
  return d;
};

async function creerEnLigne() {
  const couleur = await dialogue('Jouer en ligne', 'Choisis ta couleur. Tu recevras un lien à envoyer à ton adversaire.', [
    { html: [icone('roi', 'w'), 'Blancs'], valeur: 'w', classe: 'piece' },
    { html: [duo(), 'Hasard'], valeur: 'hasard', classe: 'piece' },
    { html: [icone('roi', 'b'), 'Noirs'], valeur: 'b', classe: 'piece' },
  ]);
  if (!couleur) return;
  $('jouer-ligne').disabled = true;
  try {
    const s = await nouvelleSession();
    await s.creer(couleur);
    allerA(s.code);
  } catch (e) {
    $('jouer-ligne').disabled = false;
    dialogue('Impossible de créer la partie', messageErreur(e), [{ html: 'Fermer', valeur: null }]);
  }
}

async function ouvrirLigne() {
  try {
    if (!disponible) throw new Error('non configuré');
    const s = await nouvelleSession();
    await s.ouvrir(codeLigne);
    const libre = ['w', 'b'].find((c) => !s.etat.places[c]);
    if (!s.camp && libre) {
      const v = await dialogue('Invitation à jouer', `Tu joueras les ${libre === 'w' ? 'blancs' : 'noirs'}.`, [
        { html: 'Rejoindre la partie', valeur: 'oui', classe: 'principal' }, { html: 'Seulement regarder', valeur: null },
      ]);
      sons.reveiller();
      if (v) {
        try { await s.rejoindre(); } catch (e) {
          if (!(e instanceof Refus)) throw e;
          await s.relire();
          await dialogue('Place déjà prise', messageErreur(e), [{ html: 'Regarder la partie', valeur: null }]);
        }
      }
    }
    ligne = s;
    if (ligne.camp && ligne.camp !== camp) { camp = ligne.camp; scene.orienter(camp, true); }
    // Reprise : on se place d'emblée sur la position actuelle, sans rejouer les duels.
    jeu.modifier((p) => { for (const u of ligne.etat.coups) if (!p.jouerUci(u)) { blocage = 'illegal'; break; } });
    ligne.surEtat = () => rafraichir();
    ligne.surLien = () => rafraichir();
    ligne.suivre();
    rafraichir();
    annoncerFin();
  } catch (e) {
    texteLigne = messageErreur(e);
    rafraichir();
    const v = await dialogue('Partie inaccessible', texteLigne, [
      { html: 'Réessayer', valeur: 'oui', classe: 'principal' }, { html: 'Jouer sur cet écran', valeur: 'local' },
    ]);
    if (v === 'oui') location.reload();
    if (v === 'local') allerA(null);
  }
}

/** Rattrape la partie de la base : un seul coup de retard est animé, les autres sont posés. */
async function suivreLigne() {
  if (!ligne || jeu.occupe || blocage) return;
  const distants = ligne.etat.coups, ici = partie.uci();
  const communs = distants.findIndex((u, i) => u !== ici[i]);
  if (communs === -1) { if (ligne.etat.fin) annoncerFin(); return; } // à jour, ou coup en cours d'envoi
  if (communs < ici.length || distants.length - ici.length > 1) {
    jeu.modifier((p) => {
      while (p.coups().length > communs) p.annuler();
      for (const u of distants.slice(communs, -1)) if (!p.jouerUci(u)) { blocage = 'illegal'; return; }
    });
    return; // le changement rappelle cette fonction pour le dernier coup
  }
  choisir(null);
  const u = distants.at(-1);
  const coup = await jeu.jouer({ de: u.slice(0, 2), vers: u.slice(2, 4), promotion: u[4] });
  if (!coup) { blocage = 'illegal'; rafraichir(); return; }
  apresCoup();
}

async function envoyer(n, coup) {
  try {
    await ligne.jouer(n, coup);
  } catch {
    // Refusé (partie jouée aussi dans un autre onglet, abandon entre-temps) : la base a raison.
    await ligne.relire().catch(() => {});
    if (partie.uci().length > ligne.etat.coups.length) {
      jeu.modifier((p) => { while (p.coups().length > ligne.etat.coups.length) p.annuler(); });
    }
  }
}

async function revanche() {
  try {
    allerA(await ligne.revanche());
  } catch (e) {
    dialogue('Revanche impossible', messageErreur(e), [{ html: 'Fermer', valeur: null }]);
  }
}

const peutJouer = () => !jeu.occupe && $('menu').hidden && !statutPartie().fini
  && (!ordi || partie.trait === ordi.camp)
  && (!enLigne || Boolean(ligne && !blocage && ligne.camp === partie.trait && ligne.etat.places.w && ligne.etat.places.b));

function ouvrirMenu(ouvert = true) {
  if (ouvert && enLigne) { allerA(null); return; } // la partie en ligne reste jouable depuis son lien ou le menu
  jeu.passer();
  choisir(null);
  $('menu').hidden = !ouvert;
  $('partie').hidden = ouvert;
  scene.flaner = ouvert;
  scene.sale = true;
  if (!ouvert) { $('coups').scrollTop = $('coups').scrollHeight; repondre(); return; }
  const n = partie.coups().length;
  $('continuer').hidden = !n || partie.statut().fini;
  $('continuer-detail').textContent = ordi
    ? t('Contre l’ordinateur ({nom}), coup {n}', { nom: t(NIVEAUX[ordi.niveau].nom), n: Math.floor(n / 2) + 1 })
    : t(`Coup {n}, aux ${partie.trait === 'w' ? 'blancs' : 'noirs'} de jouer`, { n: Math.floor(n / 2) + 1 });
  $('reprendre-ligne').hidden = !disponible || !localStorage.getItem(CLE_DERNIERE);
}

async function demanderNouvelle() {
  if (partie.coups().length && !partie.statut().fini) {
    const v = await dialogue('Nouvelle partie ?', 'La partie en cours sera effacée.', [
      { html: 'Recommencer', valeur: 'oui', classe: 'principal' }, { html: 'Garder la partie', valeur: null },
    ]);
    if (!v) return;
  }
  ordi = null;
  ouvrirMenu(false);
  nouvelle();
}

function afficherLigne(statut) {
  const e = ligne?.etat, complet = e?.places.w && e?.places.b;
  if (ligne?.camp) {
    if (!statut.fini) localStorage.setItem(CLE_DERNIERE, codeLigne);
    else if (localStorage.getItem(CLE_DERNIERE) === codeLigne) localStorage.removeItem(CLE_DERNIERE);
  }
  $('invitation').hidden = !(ligne?.camp && !complet);
  $('abandonner').hidden = !(ligne?.camp && complet) || statut.fini;
  $('revanche').hidden = !(ligne?.camp && statut.fini);
  $('revanche').textContent = t(e?.suite ? 'Rejoindre la revanche' : 'Revanche');
  if (ligne) {
    if (blocage) texteLigne = 'Un coup illégal a été reçu : cette partie ne peut pas continuer.';
    else if (ligne.connecte === false) texteLigne = 'Connexion perdue, nouvel essai en cours…';
    else if (!complet) texteLigne = ligne.camp ? 'Envoie ce lien à ton adversaire. La partie commence dès son arrivée.' : 'En attente d’un second joueur.';
    else if (!ligne.camp) texteLigne = 'Tu regardes cette partie.';
    else if (statut.fini) texteLigne = e.suite ? 'La revanche est prête.' : 'Partie terminée.';
    else texteLigne = partie.trait === ligne.camp ? 'À toi de jouer.' : 'Ton adversaire réfléchit.';
    $('nom-w').textContent = t(`Blancs${ligne.camp === 'w' ? ' (toi)' : ''}`);
    $('nom-b').textContent = t(`Noirs${ligne.camp === 'b' ? ' (toi)' : ''}`);
  }
  if ($('ligne-texte').textContent !== t(texteLigne)) $('ligne-texte').textContent = t(texteLigne);
}

if (enLigne) {
  $('enligne').hidden = false;
  $('annuler').hidden = $('nouvelle').hidden = true;
  $('opt-tourner').closest('label').hidden = true;
  $('lien').value = `${location.origin}${location.pathname}?partie=${codeLigne}`;
} else {
  $('jouer-ligne').hidden = !disponible;
}
$('jouer-ligne').onclick = creerEnLigne;
$('revanche').onclick = revanche;
$('lien').onfocus = () => $('lien').select();
$('copier').onclick = async () => {
  try { await navigator.clipboard.writeText($('lien').value); $('copier').textContent = t('Copié'); } catch { $('lien').focus(); $('copier').textContent = 'Ctrl+C'; }
  setTimeout(() => { $('copier').textContent = t('Copier'); }, 2000);
};
$('abandonner').onclick = async () => {
  const v = await dialogue('Abandonner ?', 'Ton adversaire gagnera la partie.', [
    { html: 'Continuer la partie', valeur: null, classe: 'principal' }, { html: 'Abandonner', valeur: 'oui' },
  ]);
  if (!v) return;
  try { await ligne.abandonner(); } catch (e) { dialogue('Abandon non envoyé', messageErreur(e), [{ html: 'Fermer', valeur: null }]); }
};

// ---------------------------------------------------------------- souris et doigt

addEventListener('pointerdown', () => sons.reveiller()); // pour entendre aussi les coups de l'adversaire

const toile = scene.rendu.domElement;
let prise = null;

toile.addEventListener('pointerdown', async (e) => {
  sons.reveiller();
  if (!$('menu').hidden) { ouvrirMenu(false); return; } // toucher l'échiquier ferme le menu
  if (!peutJouer() || e.button !== 0) return;
  const touchee = scene.caseSous(e);
  const sol = scene.caseSous(e, false);
  if (selection) {
    const but = [touchee, sol].find((c) => cibles.some((x) => x.vers === c));
    if (but) { await tenter(selection, but); return; }
  }
  const mienne = [touchee, sol].find((c) => c && partie.pieceEn(c)?.couleur === partie.trait);
  if (!mienne) { choisir(null); return; }
  prise = { c: mienne, x: e.clientX, y: e.clientY, deja: selection === mienne, bouge: false };
  toile.setPointerCapture(e.pointerId);
  choisir(mienne);
});

toile.addEventListener('pointermove', (e) => {
  if (!prise) {
    if (e.pointerType === 'mouse') {
      const c = scene.caseSous(e);
      toile.style.cursor = c && peutJouer() && (cibles.some((x) => x.vers === c) || partie.pieceEn(c)?.couleur === partie.trait) ? 'pointer' : 'default';
    }
    return;
  }
  if (!prise.bouge && Math.hypot(e.clientX - prise.x, e.clientY - prise.y) < 7) return;
  prise.bouge = true;
  toile.style.cursor = 'grabbing';
  const p = scene.pointSol(e);
  const piece = scene.pieces.get(prise.c);
  if (!p || !piece) return;
  piece.objet.position.set(Math.max(-4.4, Math.min(4.4, p.x)), 0.22, Math.max(-4.4, Math.min(4.4, p.z)));
  const c = scene.caseSous(e, false);
  const vise = cibles.some((x) => x.vers === c) ? c : null;
  if (vise !== survol) { survol = vise; marquer(); }
  scene.sale = true;
});

async function lacher(e) {
  if (!prise) return;
  const p = prise;
  prise = null;
  toile.style.cursor = 'default';
  if (!p.bouge) {
    if (p.deja) choisir(null);
    return;
  }
  const c = e.type === 'pointerup' ? scene.caseSous(e, false) : null;
  if (!(await tenter(p.c, c))) {
    survol = null;
    scene.synchroniser(partie.plateau());
    marquer();
  }
}
toile.addEventListener('pointerup', lacher);
toile.addEventListener('pointercancel', lacher);

// ---------------------------------------------------------------- commandes

$('passer').onclick = () => jeu.passer();
// Espace passe le duel, même si un bouton a le focus.
for (const type of ['keydown', 'keyup']) {
  addEventListener(type, (e) => {
    if (e.code !== 'Space' || !jeu.occupe) return;
    e.preventDefault();
    e.stopPropagation();
    if (type === 'keydown' && !e.repeat) { document.activeElement?.blur(); jeu.passer(); }
  }, true);
}
$('annuler').onclick = annulerCoup;
$('retourner').onclick = tourner;
$('nouvelle').onclick = () => (ordi ? choisirOrdi() : demanderNouvelle());
$('nouvelle-menu').onclick = demanderNouvelle;
$('jouer-ordi').onclick = choisirOrdi;
$('ouvrir-menu').onclick = () => ouvrirMenu();
$('continuer').onclick = () => ouvrirMenu(false);
$('reprendre-ligne').onclick = () => allerA(localStorage.getItem(CLE_DERNIERE));
for (const [id, cle] of [['opt-duels', 'duels'], ['opt-sons', 'sons'], ['opt-tourner', 'tourner']]) {
  $(id).checked = options[cle];
  $(id).onchange = (e) => {
    options[cle] = e.target.checked;
    jeu.animations = options.duels;
    sons.actif = options.sons;
    $('volume').disabled = !options.sons;
    if (!options.sons) sons.couper();
    sons.reveiller();
    sauver();
  };
}

sons.relier($('volume'));

// ---------------------------------------------------------------- départ (en dernier : tout est défini)

function ouvrirMenuAuDepart() {
  if (!enLigne && !fen) { ouvrirMenu(); return; }
  $('partie').hidden = false;
  if (enLigne) ouvrirLigne();
  else annoncerFin();
}

scene.orienter(camp, true);
scene.synchroniser(partie.plateau());
rafraichir();
scene.prechauffer();
ouvrirMenuAuDepart();

if (import.meta.env.DEV) Object.assign(window, { jeu, scene, partie, ligneEnCours: () => ligne });
