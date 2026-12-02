// 3D-weergave met three.js: onderdelen, bevestigingsmiddelen, explosie en export.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import { alleVormen } from '../kern/model.js';

export class Viewer {
  constructor(el) {
    this.el = el;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 10, 50000);
    this.camera.up.set(0, 0, 1);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.addEventListener('change', () => this.render());

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.6));
    const zon = new THREE.DirectionalLight(0xffffff, 2.2);
    zon.position.set(-2500, -3500, 5000);
    zon.castShadow = true;
    zon.shadow.mapSize.set(2048, 2048);
    Object.assign(zon.shadow.camera, { left: -2500, right: 2500, top: 2500, bottom: -2500, near: 100, far: 15000 });
    this.scene.add(zon);
    const fill = new THREE.DirectionalLight(0xffffff, 0.6);
    fill.position.set(3000, 2000, 1500);
    this.scene.add(fill);

    this.vloer = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShadowMaterial({ opacity: 0.18 }));
    this.vloer.receiveShadow = true;
    this.scene.add(this.vloer);
    this.grid = null;

    this.model = new THREE.Group();
    this.bev = new THREE.Group();
    this.scene.add(this.model, this.bev);
    this.explode = 0;
    this.toonBev = true;
    this.ontwerpId = null;

    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    const loop = () => { if (this.controls.update()) this.render(); requestAnimationFrame(loop); };
    loop();
  }

  resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.render();
  }

  render() { this.renderer.render(this.scene, this.camera); }

  toon(res) {
    // lege (afgekeurde) configuratie: het vorige model blijft staan, de app toont een melding
    if (!res.model.delen.length && this.model.children.length) { this.render(); return; }
    if (res.model.delen.length) this.laatste = res;
    for (const g of [this.model, this.bev]) {
      g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      g.clear();
    }
    if (!res.model.delen.length) { this.render(); return; }
    const { min, max } = res.grenzen;
    this.centrum = new THREE.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    const lijnMat = new THREE.LineBasicMaterial({ color: 0x3b2f22, transparent: true, opacity: 0.45 });
    for (const d of alleVormen(res.model)) {   // hout, ijzerwaren en bekleding
      const pos = [], nor = [], lijn = [];
      for (const v of d.vlakken) {
        for (let i = 1; i < v.pts.length - 1; i++) for (const p of [v.pts[0], v.pts[i], v.pts[i + 1]]) { pos.push(...p); nor.push(...v.n); }
        for (let i = 0; i < v.pts.length; i++) lijn.push(...v.pts[i], ...v.pts[(i + 1) % v.pts.length]);
      }
      let geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      if (d.rond && d.U) {
        // rondhout: cilinder langs de as, even lang als het deel, diameter = de kleinste maat van de doorsnede
        const as = new THREE.Vector3(...d.U).normalize(), P = [...d.onder, ...d.boven].map((q) => new THREE.Vector3(...q));
        const k = P.map((q) => q.dot(as)), k0 = Math.min(...k), k1 = Math.max(...k);
        const m = P.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / P.length);
        const c = m.clone().add(as.clone().multiplyScalar((k0 + k1) / 2 - m.dot(as)));
        geo.dispose();
        geo = new THREE.CylinderGeometry(Math.min(d.t, d.w) / 2, Math.min(d.t, d.w) / 2, k1 - k0, 24);
        geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), as));
        geo.translate(c.x, c.y, c.z);
        lijn.length = 0;
      }
      const kleur = new THREE.Color(d.soort === 'bekleding' ? d.kleur : res.cat.kleur(d.groep));
      const hsl = {}; kleur.getHSL(hsl);
      kleur.setHSL(hsl.h, hsl.s, hsl.l * (0.94 + (((d.pos ?? 0) * 37) % 10) / 100));
      // doorzichtige bekleding (glas, kanaalplaat): d.doorzicht = dekking 0…1
      const doorzicht = d.soort === 'bekleding' && d.doorzicht != null;
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: kleur, roughness: doorzicht ? 0.2 : 0.85, metalness: 0, ...(doorzicht ? { transparent: true, opacity: d.doorzicht, depthWrite: false } : {}) }));
      mesh.castShadow = !doorzicht; mesh.receiveShadow = true;
      mesh.name = `${d.pos}_${d.naam}`;
      const lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.Float32BufferAttribute(lijn, 3));
      const groep = new THREE.Group();
      groep.add(mesh, new THREE.LineSegments(lg, lijnMat));
      groep.userData.richting = new THREE.Vector3(...d.midden).sub(this.centrum);
      groep.name = mesh.name;
      this.model.add(groep);
    }
    const staal = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: 0.7, roughness: 0.35 });
    const boutKop = new THREE.MeshStandardMaterial({ color: 0x7c8790, metalness: 0.7, roughness: 0.35 });
    const Y = new THREE.Vector3(0, 1, 0);
    for (const b of res.model.bevestiging) {
      const dir = new THREE.Vector3(...b.dir);
      const q = new THREE.Quaternion().setFromUnitVectors(Y, dir);
      const r = b.d / 2;
      const steel = new THREE.Mesh(new THREE.CylinderGeometry(r, r, b.L, 10), staal);
      steel.quaternion.copy(q);
      steel.position.set(...b.pos).addScaledVector(dir, b.L / 2 - (b.soort === 'bout' ? 0 : 0));
      this.bev.add(steel);
      const kopR = b.soort === 'bout' ? b.d * 1.25 : b.d;
      const kop = new THREE.Mesh(new THREE.CylinderGeometry(kopR, kopR, b.soort === 'bout' ? 5 : 1.5, 16), boutKop);
      kop.quaternion.copy(q);
      kop.position.set(...b.pos).addScaledVector(dir, b.soort === 'bout' ? -2.5 : -0.5);
      this.bev.add(kop);
    }
    // kettingen
    const ketMat = new THREE.MeshStandardMaterial({ color: 0x6f7880, metalness: 0.8, roughness: 0.4 });
    for (const k of res.model.kettingen ?? []) for (let i = 1; i < k.length; i++) {
      const a = new THREE.Vector3(...k[i - 1]), c = new THREE.Vector3(...k[i]);
      const lengte = a.distanceTo(c);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, lengte, 8), ketMat);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize());
      m.position.copy(a).add(c).multiplyScalar(0.5);
      this.bev.add(m);
    }
    // vloer
    const R = Math.hypot(max[0] - min[0], max[1] - min[1]) * 0.9;
    this.vloer.scale.setScalar(R);
    this.vloer.position.set(this.centrum.x, this.centrum.y, min[2] - 0.5);
    if (this.grid) { this.scene.remove(this.grid); this.grid.geometry.dispose(); }
    const stap = 100, n = Math.ceil((2 * R) / stap);
    this.grid = new THREE.GridHelper(n * stap, n, 0xbbbbbb, 0xdddddd);
    this.grid.rotation.x = Math.PI / 2;
    this.grid.material.transparent = true; this.grid.material.opacity = 0.35;
    this.grid.position.set(this.centrum.x, this.centrum.y, min[2] - 1);
    this.scene.add(this.grid);

    if (this.ontwerpId !== res.ontwerp.id) { this.ontwerpId = res.ontwerp.id; this.passend(res); }
    this.zetExplode(this.explode);
  }

  passend(res) {
    if (!res.model.delen.length) res = this.laatste ?? res;   // afgekeurde instelling: zicht op het laatst getoonde model
    if (!res.model.delen.length) return;
    const { min, max } = res.grenzen;
    const diag = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
    const afst = (diag / (2 * Math.tan((this.camera.fov * Math.PI) / 360))) * 1.15 / Math.min(1, this.camera.aspect);
    const r = new THREE.Vector3(0.85, -1.25, 0.75).normalize();
    this.camera.position.copy(this.centrum).addScaledVector(r, afst);
    this.controls.target.copy(this.centrum);
    this.controls.update();
    this.render();
  }

  zetExplode(f) {
    this.explode = f;
    for (const g of this.model.children) g.position.copy(g.userData.richting).multiplyScalar(f * 0.9);
    this.bev.visible = this.toonBev && f === 0;
    this.render();
  }

  zetBevestiging(aan) { this.toonBev = aan; this.zetExplode(this.explode); }

  _exportGroep() {
    const root = new THREE.Group();
    const m = this.model.clone(true);
    m.children.forEach((g) => g.position.set(0, 0, 0));
    root.add(m);
    if (this.toonBev) root.add(this.bev.clone(true));
    root.rotation.x = -Math.PI / 2; // glTF/OBJ: Y omhoog
    root.scale.setScalar(0.001); // meters
    root.updateMatrixWorld(true);
    return root;
  }

  async exportGLB() {
    const data = await new GLTFExporter().parseAsync(this._exportGroep(), { binary: true });
    return new Blob([data], { type: 'model/gltf-binary' });
  }

  exportOBJ() {
    return new Blob([new OBJExporter().parse(this._exportGroep())], { type: 'text/plain' });
  }

  png() { this.render(); return this.renderer.domElement.toDataURL('image/png'); }
}
