// Accessoires des duels, tous construits en code : sceptre, couronne, boulet, runes, chaînes...
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pierre = (couleur, o) => new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.4, ...o });
const or = () => pierre('#e8b23a', { roughness: 0.28, metalness: 0.35, emissive: '#7a4800', emissiveIntensity: 0.45 });
const fer = () => pierre('#2f3138', { roughness: 0.42, metalness: 0.4 });
/** Matière lumineuse, insensible à l'éclairage. */
export const lueur = (couleur, opacity = 1, additif = true) => new THREE.MeshBasicMaterial({
  color: couleur, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending,
});
/** Aplat posé sur l'échiquier, sans scintillement. */
const aplat = (couleur) => new THREE.MeshBasicMaterial({ color: couleur, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const groupe = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
const maille = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const coucher = (o) => { o.rotation.x = -Math.PI / 2; return o; };

/** Sceptre royal : la prise est à l'origine, la tête en haut (0,95). */
export function sceptre(joyau = '#d63a4a') {
  const m = or();
  return groupe(
    maille(new THREE.CylinderGeometry(0.026, 0.034, 0.8, 16), m, 0, 0.4, 0),
    maille(new THREE.SphereGeometry(0.05, 16, 12), m),
    coucher(maille(new THREE.TorusGeometry(0.045, 0.018, 10, 24), m, 0, 0.62, 0)),
    maille(new THREE.CylinderGeometry(0.075, 0.03, 0.09, 16), m, 0, 0.8, 0),
    maille(new THREE.IcosahedronGeometry(0.095, 1), pierre(joyau, { roughness: 0.15, emissive: joyau, emissiveIntensity: 0.35 }), 0, 0.91, 0),
    maille(new THREE.ConeGeometry(0.035, 0.09, 12), m, 0, 1.03, 0),
  );
}

export function couronne(r = 0.19) {
  const m = or(), g = groupe(
    maille(new THREE.CylinderGeometry(r, r * 0.9, 0.1, 28, 1, true), Object.assign(m, { side: THREE.DoubleSide }), 0, 0.05, 0),
    coucher(maille(new THREE.TorusGeometry(r * 0.92, 0.02, 8, 28), m)),
  );
  for (let i = 0; i < 7; i++) {
    const h = (i / 7) * 2 * Math.PI, x = Math.cos(h) * r, z = Math.sin(h) * r;
    g.add(maille(new THREE.ConeGeometry(0.045, 0.13, 8), m, x, 0.16, z));
    g.add(maille(new THREE.SphereGeometry(0.024, 10, 8), pierre('#d63a4a', { roughness: 0.2, emissive: '#a01020', emissiveIntensity: 0.4 }), x, 0.235, z));
  }
  return g;
}

export const boulet = (r = 0.11) => maille(new THREE.SphereGeometry(r, 24, 18), fer());

/** Canon pointé vers +X, la culasse à l'origine. */
export function canon() {
  const m = fer(), t = maille(new THREE.CylinderGeometry(0.095, 0.13, 0.52, 24, 1, true), Object.assign(fer(), { side: THREE.DoubleSide }), 0.2, 0, 0);
  t.rotation.z = -Math.PI / 2;
  const a = maille(new THREE.TorusGeometry(0.105, 0.025, 10, 24), m, 0.45, 0, 0);
  a.rotation.y = Math.PI / 2;
  const fond = maille(new THREE.CircleGeometry(0.09, 20), new THREE.MeshBasicMaterial({ color: '#08080a' }), 0.3, 0, 0);
  fond.rotation.y = Math.PI / 2;
  return groupe(t, a, fond, maille(new THREE.SphereGeometry(0.13, 20, 14), m, -0.06, 0, 0));
}

export const brique = (materiau, l = 0.17, h = 0.12, p = 0.2) => maille(new THREE.BoxGeometry(l, h, p), materiau.clone());

/** Mur de briques dans le plan YZ ; chaque brique connaît son rang (userData). */
export function mur(materiau, { rangs = 7, colonnes = 5, l = 0.27, h = 0.17, e = 0.2 } = {}) {
  const g = new THREE.Group(), m = materiau.clone();
  for (let r = 0; r < rangs; r++) {
    const decale = r % 2 ? 0.5 : 0;
    for (let c = 0; c < colonnes + (r % 2 ? 1 : 0); c++) {
      const bord = r % 2 && (c === 0 || c === colonnes);
      const z = (c - decale - (colonnes - 1) / 2) * l + (bord ? (c === 0 ? 1 : -1) * l / 4 : 0);
      const b = maille(new THREE.BoxGeometry(e, h * 0.94, (bord ? l / 2 : l) * 0.96), m, 0, (r + 0.5) * h, z);
      b.userData = { rang: r / rangs, y: b.position.y };
      g.add(b);
    }
  }
  return g;
}

/** Trou noir posé au sol, au bord luisant. */
export function trou(r = 0.42, couleur = '#8a5cff') {
  const noir = coucher(maille(new THREE.CircleGeometry(r, 48), aplat('#050308'), 0, 0.006, 0));
  const bord = coucher(maille(new THREE.RingGeometry(r * 0.97, r * 1.12, 48), lueur(couleur, 0.9), 0, 0.012, 0));
  noir.renderOrder = 1;
  bord.renderOrder = 3;
  return groupe(noir, bord);
}

/** Cercle de runes tracé au sol. */
export function runes(couleur, r = 0.85) {
  const m = lueur(couleur, 0.95), g = new THREE.Group();
  for (const [a, b] of [[1, 0.965], [0.76, 0.735], [0.42, 0.4]]) g.add(coucher(maille(new THREE.RingGeometry(r * b, r * a, 72), m)));
  const trait = (x0, z0, x1, z1, e) => {
    const o = coucher(maille(new THREE.PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), e), m, (x0 + x1) / 2, 0, (z0 + z1) / 2));
    o.rotation.z = -Math.atan2(z1 - z0, x1 - x0);
    g.add(o);
  };
  const p = (h, k) => [Math.cos(h) * r * k, Math.sin(h) * r * k];
  for (let i = 0; i < 6; i++) trait(...p((i * Math.PI) / 3, 0.735), ...p(((i + 2) * Math.PI) / 3, 0.735), 0.016);
  for (let i = 0; i < 12; i++) {
    const h = (i * Math.PI) / 6, a = 0.07;
    trait(...p(h, 0.8), ...p(h, 0.93), 0.016);
    trait(...p(h, i % 2 ? 0.93 : 0.86), ...p(h + a, i % 3 ? 0.8 : 0.9), 0.016);
    if (i % 2) trait(...p(h, 0.8), ...p(h - a, 0.87), 0.016);
  }
  return g;
}

/** Spirale hypnotique dans le plan XY. */
export function spirale(couleurs, r = 0.5) {
  const g = new THREE.Group();
  couleurs.forEach((c, b) => {
    const pos = [], ind = [], n = 160;
    for (let i = 0; i <= n; i++) {
      const u = i / n, h = u * 6 * Math.PI + (b * 2 * Math.PI) / couleurs.length, e = (0.01 + 0.024 * u) * Math.min(1, (1 - u) * 7);
      for (const k of [u * r - e, u * r + e]) pos.push(Math.cos(h) * k, Math.sin(h) * k, 0);
      if (i < n) ind.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(ind);
    const o = maille(geo, lueur(c, 0.6));
    o.renderOrder = 12;
    g.add(o);
  });
  return g;
}

/** Chaîne tendue entre deux points : appeler tendre() à chaque image. */
export function chaine(couleur, maillons = 22) {
  const g = new THREE.TorusGeometry(0.045, 0.014, 8, 14);
  g.scale(1, 1.5, 1);
  const o = new THREE.InstancedMesh(g, pierre('#59606e', { roughness: 0.35, metalness: 0.3, emissive: couleur, emissiveIntensity: 0.12 }), maillons);
  o.frustumCulled = false;
  o.castShadow = true;
  return o;
}

const Q = new THREE.Quaternion(), M = new THREE.Matrix4(), HAUT = V(0, 1, 0);
export function tendre(objet, a, b, mou = 0, sortie = 1) {
  const n = objet.count, dir = V(0, 0, 0).subVectors(b, a), l = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(HAUT, dir.divideScalar(Math.max(1e-4, l)));
  const pas = Math.max(0.095, l / n);
  for (let i = 0; i < n; i++) {
    const d = (i + 0.5) * pas, visible = d <= l * sortie;
    const p = V(0, 0, 0).copy(a).addScaledVector(dir, d);
    p.y -= mou * 4 * (d / Math.max(l, 1e-4)) * (1 - d / Math.max(l, 1e-4));
    Q.setFromAxisAngle(HAUT, i % 2 ? Math.PI / 2 : 0).premultiply(q);
    objet.setMatrixAt(i, M.compose(p, Q, V(1, 1, 1).multiplyScalar(visible ? 1 : 1e-4)));
  }
  objet.instanceMatrix.needsUpdate = true;
}

/** Éclair brisé entre deux points, avec ses branches. alea : générateur du duel. */
export function eclair(a, b, alea, couleur, epaisseur = 0.03) {
  const g = new THREE.Group();
  const trace = (de, a2, n, ecart, e) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, f = i && i < n ? ecart : 0;
      pts.push(V(0, 0, 0).lerpVectors(de, a2, u).add(V((alea() - 0.5) * f, (alea() - 0.5) * f * 0.4, (alea() - 0.5) * f)));
    }
    const chemin = new THREE.CurvePath();
    for (let i = 0; i < n; i++) chemin.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    for (const [r, c, o] of [[1, '#ffffff', 1], [2.2, couleur, 0.4], [4, couleur, 0.16], [6.5, couleur, 0.07]]) {
      const m = maille(new THREE.TubeGeometry(chemin, n * 3, e * r, 7), lueur(c, o));
      m.renderOrder = 12;
      g.add(m);
    }
    return pts;
  };
  const pts = trace(a, b, 15, 0.6, epaisseur);
  for (const i of [3, 5, 8]) trace(pts[i], pts[i].clone().add(V((alea() - 0.5) * 2.2, -0.7 - alea() * 0.5, (alea() - 0.5) * 1.4)), 4, 0.3, epaisseur * 0.5);
  return g;
}

/** Crevasse au sol le long de X, de x0 à x1 ; largeur modulée par scale.z. */
export function crevasse(x0, x1, alea, { largeur = 0.12, braise = '#ff6a1a', gueule = null } = {}) {
  const haut = [], bas = [], n = 16;
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = x0 + (x1 - x0) * u;
    let l = largeur * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.2 + 0.1)));
    if (gueule) l = Math.max(l, gueule.r * Math.sqrt(Math.max(0, 1 - ((x - gueule.x) / gueule.r) ** 2)));
    if (i === 0 || i === n) l = 0;
    const z = i && i < n ? (alea() - 0.5) * 0.12 : 0;
    haut.push([x, z + l * (0.8 + alea() * 0.4)]);
    bas.push([x, z - l * (0.8 + alea() * 0.4)]);
  }
  const forme = (k) => new THREE.ShapeGeometry(new THREE.Shape([...haut, ...[...bas].reverse()].map(([x, z]) => new THREE.Vector2(x, z * k))));
  const bord = coucher(maille(forme(1), aplat(braise), 0, 0.006, 0));
  const fond = coucher(maille(forme(0.72), aplat('#0b0405'), 0, 0.012, 0));
  bord.renderOrder = 1;
  fond.renderOrder = 2;
  return groupe(bord, fond);
}

/** Entonnoir de vent : coques emboîtées de filets de poussière (uniformes t et a). */
export function tornade(couleur, eclat, hauteur = 2.9) {
  const g = new THREE.Group();
  for (const [r0, r1, vitesse, force] of [[0.34, 1.25, 9, 0.95], [0.26, 0.98, 12, 0.8], [0.44, 1.5, 6.5, 0.5]]) {
    const profil = Array.from({ length: 25 }, (_, i) => new THREE.Vector2(r0 + (r1 - r0) * (i / 24) ** 1.5, 0.02 + (hauteur * i) / 24));
    const m = new THREE.Mesh(new THREE.LatheGeometry(profil, 56), new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, a: { value: 0 }, v: { value: vitesse }, f: { value: force }, c: { value: new THREE.Color(couleur) }, e: { value: new THREE.Color(eclat) } },
      vertexShader: `varying vec2 u; uniform float t;
        void main(){ u = uv; vec3 p = position; p.x += sin(t*5. + uv.y*5.)*.16*uv.y; p.z += cos(t*4.3 + uv.y*5.)*.16*uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.); }`,
      fragmentShader: `varying vec2 u; uniform float t; uniform float a; uniform float v; uniform float f; uniform vec3 c; uniform vec3 e;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p, float P){ vec2 i = floor(p), q = fract(p); q = q*q*(3.-2.*q); float x0 = mod(i.x,P), x1 = mod(i.x+1.,P);
          return mix(mix(h(vec2(x0,i.y)), h(vec2(x1,i.y)), q.x), mix(h(vec2(x0,i.y+1.)), h(vec2(x1,i.y+1.)), q.x), q.y); }
        void main(){
          float x = u.x*4. + t*v*.62;
          float d = .55*n(vec2(x, u.y*13.),4.) + .3*n(vec2(x*2.+3., u.y*29.),8.) + .15*n(vec2(x*4., u.y*61.),16.);
          float bord = smoothstep(0.,.05,u.y)*(1.-smoothstep(.72,1.,u.y));
          float k = smoothstep(.4,.78,d)*bord*a*f*(1.-.35*u.y);
          gl_FragColor = vec4(mix(c, e, smoothstep(.62,.82,d)), k);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }));
    m.renderOrder = 9;
    g.add(m);
  }
  return g;
}

/** Pont-levis : porche sombre, tablier pivotant (userData.tablier) et tapis (userData.tapis). */
export function pontLevis(l = 0.44, h = 0.62) {
  const arche = new THREE.Shape();
  arche.moveTo(-l / 2, 0);
  arche.lineTo(-l / 2, h - l / 2);
  arche.absarc(0, h - l / 2, l / 2, Math.PI, 0, true);
  arche.lineTo(l / 2, 0);
  const noir = maille(new THREE.ShapeGeometry(arche), new THREE.MeshBasicMaterial({ color: '#0a0608', side: THREE.DoubleSide }));
  noir.rotation.y = Math.PI / 2;
  const cadre = maille(new THREE.TorusGeometry(l / 2 + 0.02, 0.035, 8, 24, Math.PI), pierre('#8d7a62'), 0, h - l / 2, 0);
  cadre.rotation.y = Math.PI / 2;
  const tablier = new THREE.Group();
  const bois = pierre('#7a4c26', { roughness: 0.7 });
  for (let i = 0; i < 6; i++) tablier.add(maille(new THREE.BoxGeometry(0.035, h * 0.98, l / 6 - 0.008), bois, 0, h / 2, (i - 2.5) * (l / 6)));
  for (const y of [0.16, 0.46]) tablier.add(maille(new THREE.BoxGeometry(0.05, 0.035, l), fer(), 0, y, 0));
  const tapis = maille(new THREE.PlaneGeometry(1, l * 0.62), new THREE.MeshStandardMaterial({ color: '#b3202e', roughness: 0.8, side: THREE.DoubleSide }));
  tapis.geometry.rotateX(-Math.PI / 2).translate(0.5, 0, 0);
  const g = groupe(noir, cadre, tablier, tapis);
  g.userData = { tablier, tapis };
  return g;
}

/** Lance d'énergie pointée vers +X. */
export function lance(couleur, longueur = 1.15) {
  const fut = maille(new THREE.CylinderGeometry(0.012, 0.04, longueur, 14), pierre('#f3ead8', { emissive: couleur, emissiveIntensity: 0.7 }), longueur / 2, 0, 0);
  const garde = maille(new THREE.ConeGeometry(0.1, 0.12, 18), or(), 0.18, 0, 0);
  const aura = maille(new THREE.CylinderGeometry(0.03, 0.085, longueur, 14, 1, true), lueur(couleur, 0.35), longueur / 2, 0, 0);
  for (const o of [fut, garde, aura]) o.rotation.z = -Math.PI / 2;
  return groupe(fut, garde, aura);
}

export const anneau = (r, e, couleur, opacite = 1) => maille(new THREE.TorusGeometry(r, e, 10, 56), lueur(couleur, opacite));
export const aureole = () => coucher(maille(new THREE.TorusGeometry(0.17, 0.022, 10, 36), lueur('#ffe28a', 1, false)));

/** Bulle dont seul le bord brille ; l'opacité se règle par material.uniforms.a. */
export function bulle(couleur, r = 1) {
  const o = maille(new THREE.SphereGeometry(r, 40, 28), new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(couleur) }, a: { value: 1 } },
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec3 n; varying vec3 v; uniform vec3 c; uniform float a;
      void main(){ float f = pow(1. - abs(dot(normalize(n), normalize(v))), 2.2); gl_FragColor = vec4(c, a * (.08 + f));
      #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  o.renderOrder = 11;
  return o;
}

/** Sceptre qui flotte près de l'attaquant : x, y, z de la pose sont relatifs à la pièce. */
export function sceptreTenu(s, t, d, base = {}) {
  const p = s.objet(sceptre(), t, d, { x: 0.12, y: 0.5, z: 0.42 * s.cote, sx: 0.01, sy: 0.01, sz: 0.01, ...base }, (o) => {
    o.position.x += s.att.x;
    o.position.y += s.att.y;
  });
  s.taille(p, t, 0.22, 1.08);
  s.halo(t, 0.35, () => [s.att.x + 0.12, 1.0, 0.42 * s.cote], '#ffd06a', 0.6);
  s.taille(p, t + d - 0.16, 0.16, 0.01, 'in2');
  return p;
}