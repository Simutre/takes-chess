// Particules calculées par la carte graphique à partir du temps seul.
import * as THREE from 'three';

export const FORMES = { fumee: 0, lueur: 1, etoile: 2, copeau: 3 };

const sommet = /* glsl */ `
  attribute vec3 vitesse;
  attribute vec4 vie;      // naissance, durée, gravité, frein
  attribute vec4 aspect;   // taille début, taille fin, alpha, forme
  attribute vec3 teinte;
  uniform float t;
  uniform float hauteur;
  varying vec4 vCouleur;
  varying float vForme;
  varying float vAngle;
  void main() {
    float age = t - vie.x;
    float k = age / vie.y;
    if (age < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    float s = vie.w > 0.001 ? (1.0 - exp(-vie.w * age)) / vie.w : age;
    vec3 p = position + vitesse * s;
    p.y -= 0.5 * vie.z * age * age;
    if (position.y >= 0.0) p.y = max(p.y, 0.015);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = mix(aspect.x, aspect.y, sqrt(k)) * hauteur * projectionMatrix[1][1] / -mv.z;
    vCouleur = vec4(teinte, aspect.z * smoothstep(0.0, 0.08, k) * pow(1.0 - k, 1.3));
    vForme = aspect.w;
    vAngle = vie.x * 40.0 + age * 7.0;
  }`;

const fragment = /* glsl */ `
  varying vec4 vCouleur;
  varying float vForme;
  varying float vAngle;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float r = length(q);
    float a;
    vec3 c = vCouleur.rgb;
    if (vForme < 0.5) {
      a = smoothstep(1.0, 0.1, r) * 0.8;
    } else if (vForme < 1.5) {
      a = exp(-5.0 * r * r) * smoothstep(1.0, 0.7, r);
      c = mix(c, vec3(1.0), smoothstep(0.35, 0.0, r) * 0.8);
    } else if (vForme < 2.5) {
      vec2 w = abs(q);
      a = clamp(0.055 / (w.x * w.y * 14.0 + 0.05) - 0.12, 0.0, 1.0) * smoothstep(1.0, 0.2, r);
      c = mix(c, vec3(1.0), smoothstep(0.3, 0.0, r));
    } else {
      float x = cos(vAngle), y = sin(vAngle);
      vec2 u = abs(mat2(x, -y, y, x) * q);
      a = step(max(u.x, u.y * 1.7), 0.6);
    }
    gl_FragColor = vec4(c, a * vCouleur.a);
    #include <colorspace_fragment>
  }`;

export class Particules {
  constructor(additif) {
    this.liste = [];
    this.additif = additif;
    this.points = null;
  }

  ajouter(p) { this.liste.push(p); }

  construire() {
    const n = this.liste.length;
    if (!n) return null;
    const pos = new Float32Array(n * 3), vit = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const vie = new Float32Array(n * 4), asp = new Float32Array(n * 4);
    this.liste.forEach((p, i) => {
      pos.set(p.pos, i * 3);
      vit.set(p.vit, i * 3);
      col.set([p.couleur.r, p.couleur.g, p.couleur.b], i * 3);
      vie.set([p.t, p.duree, p.g, p.frein], i * 4);
      asp.set([p.taille[0], p.taille[1], p.alpha, p.forme], i * 4);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('vitesse', new THREE.BufferAttribute(vit, 3));
    g.setAttribute('teinte', new THREE.BufferAttribute(col, 3));
    g.setAttribute('vie', new THREE.BufferAttribute(vie, 4));
    g.setAttribute('aspect', new THREE.BufferAttribute(asp, 4));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: sommet,
      fragmentShader: fragment,
      uniforms: { t: { value: 0 }, hauteur: { value: 600 } },
      transparent: true,
      depthWrite: false,
      blending: this.additif ? THREE.AdditiveBlending : THREE.NormalBlending,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = this.additif ? 12 : 11;
    return this.points;
  }

  maj(t, hauteurPx) {
    if (!this.points) return;
    this.points.material.uniforms.t.value = t;
    this.points.material.uniforms.hauteur.value = hauteurPx / 2;
  }

  liberer() {
    this.points?.geometry.dispose();
    this.points?.material.dispose();
  }
}
