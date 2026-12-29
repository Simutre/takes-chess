// Planche-contact d'un duel, pour le contrôler image par image dans la galerie (en développement).
// Dans la console de galerie.html : (await import('/outils/planche.js')).planche('pion-tour')
export function planche(id, { n = 16, cols = 4, de = 0.3, a = null, instants = null } = {}) {
  const scene = window.scene;
  history.replaceState(null, '', `#${id}`);
  dispatchEvent(new HashChangeEvent('hashchange'));
  scene.lecture.enPause = true;
  const fin = a ?? scene.lecture.prep.total - 0.15;
  const ts = instants ?? Array.from({ length: n }, (_, i) => de + ((fin - de) * i) / (n - 1));
  document.getElementById('planche')?.remove();
  const c = document.createElement('canvas');
  c.id = 'planche';
  const L = innerWidth, H = innerHeight, rangs = Math.ceil(ts.length / cols), l = L / cols, h = H / rangs;
  c.width = L; c.height = H;
  c.style.cssText = 'position:fixed;inset:0;z-index:999;width:100vw;height:100vh;background:#000';
  document.body.append(c);
  const g = c.getContext('2d'), src = scene.rendu.domElement;
  ts.forEach((t, i) => {
    scene.placerDuel(t);
    scene.dessiner();
    const x = (i % cols) * l, y = Math.floor(i / cols) * h;
    const r = Math.max(l / src.width, h / src.height), sl = l / r, sh = h / r;
    g.drawImage(src, (src.width - sl) / 2, (src.height - sh) / 2, sl, sh, x, y, l - 2, h - 2);
    g.font = '13px sans-serif';
    g.fillStyle = '#fff';
    // temps affiché dans le repère du fichier de duel (approche déduite)
    g.fillText((t - 0.4).toFixed(2), x + 6, y + 16);
  });
  return `${id} : ${ts.length} images`;
}
