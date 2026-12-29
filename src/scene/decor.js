// Échiquier, repères de cases et fond.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const CLAIR = '#dccfb4', SOMBRE = '#5d7b93', CADRE = '#2f3a47';
export const SOL_TABLE = -0.34;
export const solMonde = (x, z) => (Math.max(Math.abs(x), Math.abs(z)) < 4.5 ? 0 : SOL_TABLE);

export function versPosition(c) {
  return new THREE.Vector3(c.charCodeAt(0) - 97 - 3.5, 0, 3.5 - (Number(c[1]) - 1));
}

export function versCase(x, z) {
  const col = Math.floor(x + 4), rang = Math.floor(4 - z);
  if (col < 0 || col > 7 || rang < 0 || rang > 7) return null;
  return String.fromCharCode(97 + col) + (rang + 1);
}

function toile(l, h, dessiner) {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  dessiner(c.getContext('2d'), l, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function damier() {
  return toile(2048, 2048, (g) => {
    const n = 256;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        g.fillStyle = (x + y) % 2 ? SOMBRE : CLAIR;
        g.fillRect(x * n, y * n, n, n);
        g.save();
        g.beginPath();
        g.rect(x * n, y * n, n, n);
        g.clip();
        // veinage discret, décalé d'une case à l'autre
        for (let i = 0; i < 26; i++) {
          const yy = y * n + ((i * 97 + x * 53 + y * 31) % n);
          g.strokeStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(20,20,40,.035)';
          g.lineWidth = 1 + ((i * 7) % 5);
          g.beginPath();
          g.moveTo(x * n, yy);
          g.bezierCurveTo(x * n + 80, yy + ((i * 13) % 17) - 8, x * n + 170, yy - ((i * 11) % 15) + 7, x * n + n, yy + 3);
          g.stroke();
        }
        g.restore();
      }
    }
  });
}

export function creerEchiquier() {
  const groupe = new THREE.Group();
  const cadre = new THREE.Mesh(
    new RoundedBoxGeometry(9.0, 0.33, 9.0, 4, 0.07),
    new THREE.MeshStandardMaterial({ color: CADRE, roughness: 0.5 }),
  );
  cadre.position.y = -0.171;
  cadre.receiveShadow = cadre.castShadow = true;
  const cases = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshStandardMaterial({ map: damier(), roughness: 0.55 }),
  );
  cases.rotation.x = -Math.PI / 2;
  cases.receiveShadow = true;
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.35 }));
  ombre.rotation.x = -Math.PI / 2;
  ombre.position.y = SOL_TABLE;
  ombre.receiveShadow = true;
  groupe.add(cadre, cases, ombre);

  const reperes = [];
  for (let i = 0; i < 8; i++) {
    for (const [genre, texte] of [['col', 'abcdefgh'[i]], ['rang', String(i + 1)]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({
        map: toile(96, 96, (g) => {
          g.fillStyle = '#c9d3dc';
          g.font = '600 64px "Bricolage Grotesque Variable", system-ui, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(texte, 48, 52);
        }),
        transparent: true, depthWrite: false,
      }));
      groupe.add(m);
      reperes.push({ m, genre, i });
    }
  }
  /** Place lettres et chiffres du côté du joueur ('w' ou 'b'). */
  const orienter = (camp) => {
    const s = camp === 'w' ? 1 : -1;
    for (const { m, genre, i } of reperes) {
      m.rotation.set(-Math.PI / 2, 0, camp === 'w' ? 0 : Math.PI);
      if (genre === 'col') m.position.set(i - 3.5, 0.004, 4.25 * s);
      else m.position.set(-4.25 * s, 0.004, 3.5 - i);
    }
  };
  orienter('w');
  return { groupe, orienter };
}

/** Marques posées sur les cases : sélection, dernier coup, échec, coups possibles. */
export class Marques {
  constructor() {
    this.groupe = new THREE.Group();
    const plan = new THREE.PlaneGeometry(1, 1);
    const plein = (couleur, opacite) => new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: opacite, depthWrite: false, toneMapped: false });
    const dessin = (f) => new THREE.MeshBasicMaterial({ map: toile(256, 256, f), transparent: true, depthWrite: false, toneMapped: false });
    this.plan = plan;
    this.mat = {
      dernier: plein('#f2c14e', 0.42),
      selection: plein('#f2a93b', 0.7),
      survol: plein('#ffffff', 0.3),
      echec: dessin((g) => {
        const d = g.createRadialGradient(128, 128, 20, 128, 128, 135);
        d.addColorStop(0, 'rgba(230,40,40,.95)');
        d.addColorStop(1, 'rgba(230,40,40,.25)');
        g.fillStyle = d;
        g.fillRect(0, 0, 256, 256);
      }),
      coup: dessin((g) => {
        g.fillStyle = 'rgba(24,36,50,.55)';
        g.beginPath();
        g.arc(128, 128, 40, 0, 7);
        g.fill();
      }),
      prise: dessin((g) => {
        g.strokeStyle = 'rgba(206,60,44,.85)';
        g.lineWidth = 22;
        g.beginPath();
        g.arc(128, 128, 108, 0, 7);
        g.stroke();
      }),
    };
    this.ordre = ['dernier', 'echec', 'selection', 'survol', 'coup', 'prise'];
  }

  /** marques : { dernier: [cases], selection: [cases], ... } */
  montrer(marques) {
    this.groupe.clear();
    this.ordre.forEach((genre, i) => {
      for (const c of marques[genre] ?? []) {
        const m = new THREE.Mesh(this.plan, this.mat[genre]);
        m.position.copy(versPosition(c)).setY(0.003 + i * 0.0012);
        m.rotation.x = -Math.PI / 2;
        m.renderOrder = 1 + i;
        this.groupe.add(m);
      }
    });
  }
}

export function creerFond() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { ombre: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float ombre;
      void main(){
        float h = normalize(d).y;
        vec3 bas = vec3(.026,.033,.044), haut = vec3(.05,.066,.088), lueur = vec3(.13,.16,.20);
        vec3 c = mix(bas, haut, smoothstep(-.9,.5,h)) + lueur * exp(-pow((h-.02)*5.,2.)) * .55;
        gl_FragColor = vec4(c * (1. - .7*ombre), 1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}
