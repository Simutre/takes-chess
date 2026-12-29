// Capture simple, pour les duels qui n'ont pas encore leur fichier.
export default {
  id: 'defaut',
  titre: 'Capture simple',
  duree: 1.15,
  distance: 1.2,
  mettreEnScene(s) {
    const { att, vic } = s;
    s.cadrer(-0.4, 0.4, { x: -0.4, y: 0.5, d: 5.6, el: 0.42 });
    s.etirer(att, 0.05, 0.16, 0.8);
    s.trembler(vic, 0.1, 0.3, 0.018);
    s.etirer(att, 0.21, 0.14, 1.12);
    s.son(0.21, 'souffle', { force: 0.7 });
    s.sauter(att, 0.21, 0.36, { x: 0 }, 1.35);
    s.etirer(att, 0.45, 0.12, 1);
    s.vers(vic, 0.5, 0.07, { sy: 0.06, sx: 1.35, sz: 1.35 }, 'in2');
    s.poser(vic, 0.58, { visible: 0 });
    s.son(0.55, 'impact', { force: 0.7 });
    s.son(0.57, 'pouf');
    s.poussiere(0.55, [0, 0.08, 0], 26, 1.1);
    s.secouer(0.55, 0.045, 0.4);
    s.frissonner(0.55, 0.07);
    s.rebondir(att, 0.57, 0.3, 0.45);
  },
};
