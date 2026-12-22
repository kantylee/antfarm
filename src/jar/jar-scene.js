// Three.js 3D 糖蜜餵食罐舞台（琥珀／晶藍雙色發光底座＋UnrealBloom＋5 款餌料粒子切換＋曲面中文標籤）

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FOOD_TYPES, JAR_CONFIG } from '../shared/config.js';
import { translateText } from '../shared/i18n.js';

function createFoodGeometries() {
  // 圓潤花蜜滴
  const honeyGeo = new THREE.SphereGeometry(0.96, 14, 12);
  honeyGeo.scale(1.0, 1.18, 1.0);

  // 星光方糖晶體
  const crystalGeo = new THREE.BoxGeometry(1.42, 1.24, 1.42);

  // 鮮嫩玫瑰葉片
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, -1.05);
  leafShape.quadraticCurveTo(0.82, -0.15, 0, 1.08);
  leafShape.quadraticCurveTo(-0.82, -0.15, 0, -1.05);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  leafGeo.center();

  // 高蛋白果仁
  const proteinGeo = new THREE.DodecahedronGeometry(0.95, 1);
  proteinGeo.scale(1.05, 0.85, 0.9);

  // 螢光藍甘露晶滴
  const dewGeo = new THREE.OctahedronGeometry(1.05, 1);
  dewGeo.scale(0.88, 1.28, 0.88);

  return {
    honey_drop: honeyGeo,
    sugar_crystal: crystalGeo,
    rose_leaf: leafGeo,
    protein_seed: proteinGeo,
    glow_dew: dewGeo,
  };
}

export class HoneyJarScene {
  constructor(container) {
    this.container = container;
    this.currentFood = FOOD_TYPES.honey_drop;
    this.labelStatus = '連線中…';
    this.labelSub = '歪斜手機倒餌料進蟻巢缸';
    this.timeSec = 0;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05090b);
    this.scene.fog = new THREE.FogExp2(0x05090b, 0.082);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    this.camera.position.set(0, 0.35, 5.4);
    this.camera.lookAt(0, -0.05, 0);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(300, 300), 0.74, 0.56, 0.24));
    this.composer.addPass(new OutputPass());

    this.scene.add(new THREE.AmbientLight(0x9bc4d8, 0.92));
    const keyLight = new THREE.DirectionalLight(0xfff1d2, 2.05);
    keyLight.position.set(3.2, 5.2, 4.0);
    this.scene.add(keyLight);

    this.rimLight = new THREE.PointLight(0xffc94d, 4.1, 13);
    this.rimLight.position.set(-2.5, 1.4, 2.3);
    this.scene.add(this.rimLight);

    const underLight = new THREE.PointLight(0x42d8ff, 3.0, 9);
    underLight.position.set(0.3, -1.7, 0.9);
    this.scene.add(underLight);

    this._buildStage();

    this.jarGroup = new THREE.Group();
    this.jarGroup.position.set(0, 0.05, 0);
    this.scene.add(this.jarGroup);

    this._buildJarMesh();
    this._buildLabel();
    this._buildFoodInstances();

    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('i18n:change', () => this.redrawLabel());
  }

  _buildStage() {
    const grid = new THREE.GridHelper(24, 28, 0xffb84d, 0x102834);
    grid.position.y = -1.68;
    grid.material.transparent = true;
    grid.material.opacity = 0.42;
    this.scene.add(grid);

    this.baseGroup = new THREE.Group();
    this.baseGroup.position.set(0, -1.55, 0);
    this.scene.add(this.baseGroup);

    // 內圈：琥珀發光底座環
    const amberRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.02, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0xffb84d })
    );
    amberRing.rotation.x = Math.PI / 2;
    this.baseGroup.add(amberRing);

    // 外圈：晶藍發光底座環
    const blueRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.50, 0.013, 10, 64),
      new THREE.MeshBasicMaterial({ color: 0x42d8ff, transparent: true, opacity: 0.78 })
    );
    blueRing.rotation.x = Math.PI / 2;
    this.baseGroup.add(blueRing);

    // 底座微光圓盤
    const baseDisc = new THREE.Mesh(
      new THREE.RingGeometry(1.06, 1.48, 48),
      new THREE.MeshBasicMaterial({
        color: 0x1a4860,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
      })
    );
    baseDisc.rotation.x = Math.PI / 2;
    baseDisc.position.y = -0.02;
    this.baseGroup.add(baseDisc);
  }

  _buildJarMesh() {
    const profile = [
      new THREE.Vector2(0.0, -1.16),
      new THREE.Vector2(0.68, -1.16),
      new THREE.Vector2(0.82, -1.06),
      new THREE.Vector2(0.84, 0.52),
      new THREE.Vector2(0.76, 0.66),
      new THREE.Vector2(0.50, 0.86),
      new THREE.Vector2(0.49, 1.12),
      new THREE.Vector2(0.54, 1.14),
      new THREE.Vector2(0.54, 1.18),
      new THREE.Vector2(0.46, 1.18),
    ];

    const glassGeo = new THREE.LatheGeometry(profile, 44);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xeef9ff,
      metalness: 0.05,
      roughness: 0.07,
      transmission: 0.82,
      thickness: 0.34,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.renderOrder = 3;
    this.jarGroup.add(glassMesh);

    this.glowRingMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(this.currentFood.core) });
    for (const [r, y, tube] of [[0.51, 0.94, 0.022], [0.85, 0.52, 0.015], [0.82, -1.07, 0.022]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 12, 48), this.glowRingMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      this.jarGroup.add(ring);
    }

    this.lidPivot = new THREE.Group();
    this.lidPivot.position.set(-0.50, 1.19, 0);
    this.jarGroup.add(this.lidPivot);

    const lidCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.53, 0.55, 0.13, 36),
      new THREE.MeshStandardMaterial({ color: 0x262015, metalness: 0.58, roughness: 0.28 })
    );
    lidCap.position.set(0.50, 0.06, 0);
    this.lidPivot.add(lidCap);

    const lidRim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.018, 10, 40), this.glowRingMat);
    lidRim.rotation.x = Math.PI / 2;
    lidRim.position.set(0.50, 0.12, 0);
    this.lidPivot.add(lidRim);
  }

  _buildLabel() {
    this.labelCanvas = document.createElement('canvas');
    this.labelCanvas.width = 512;
    this.labelCanvas.height = 256;
    this.labelTex = new THREE.CanvasTexture(this.labelCanvas);
    this.labelTex.colorSpace = THREE.SRGBColorSpace;

    const geo = new THREE.CylinderGeometry(0.858, 0.858, 0.82, 32, 1, true, -0.78, 1.56);
    const labelMesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        map: this.labelTex,
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
      })
    );
    labelMesh.position.y = -0.15;
    labelMesh.renderOrder = 4;
    this.jarGroup.add(labelMesh);
    this.redrawLabel();
  }

  redrawLabel() {
    const c = this.labelCanvas.getContext('2d');
    const w = this.labelCanvas.width;
    const h = this.labelCanvas.height;
    c.clearRect(0, 0, w, h);

    const accent = this.currentFood.core;
    c.fillStyle = 'rgba(6, 14, 18, 0.76)';
    c.strokeStyle = accent;
    c.lineWidth = 4;
    c.beginPath();
    if (typeof c.roundRect === 'function') {
      c.roundRect(20, 20, w - 40, h - 40, 22);
    } else {
      const x = 20, y = 20, rw = w - 40, rh = h - 40, r = 22;
      c.moveTo(x + r, y);
      c.arcTo(x + rw, y, x + rw, y + rh, r);
      c.arcTo(x + rw, y + rh, x, y + rh, r);
      c.arcTo(x, y + rh, x, y, r);
      c.arcTo(x, y, x + rw, y, r);
      c.closePath();
    }
    c.fill();
    c.stroke();

    c.fillStyle = accent;
    c.font = '700 58px "PingFang TC", "Noto Sans TC", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = accent;
    c.shadowBlur = 16;
    c.fillText(translateText(this.currentFood.shortName), w / 2, 92);

    c.shadowBlur = 8;
    c.fillStyle = '#effbff';
    c.font = '600 26px "PingFang TC", "Noto Sans TC", sans-serif';
    c.fillText(translateText(this.labelStatus), w / 2, 162);

    c.shadowBlur = 0;
    c.fillStyle = 'rgba(216, 244, 255, 0.88)';
    c.font = '500 22px "PingFang TC", "Noto Sans TC", sans-serif';
    c.fillText(translateText(this.labelSub), w / 2, 204);

    this.labelTex.needsUpdate = true;
  }

  _buildFoodInstances() {
    this.foodGeometries = createFoodGeometries();
    this.maxInstances = JAR_CONFIG.capacity + 40;
    this.foodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.currentFood.core),
      emissive: new THREE.Color(this.currentFood.glow),
      emissiveIntensity: 1.25,
      roughness: 0.24,
      metalness: 0.08,
    });
    this.foodMesh = new THREE.InstancedMesh(
      this.foodGeometries[this.currentFood.id],
      this.foodMat,
      this.maxInstances
    );
    this.foodMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.foodMesh.renderOrder = 2;
    this.jarGroup.add(this.foodMesh);
    this._dummy = new THREE.Object3D();
  }

  setFoodType(food) {
    if (!food) return;
    this.currentFood = food;
    const coreColor = new THREE.Color(food.core);
    const glowColor = new THREE.Color(food.glow);

    this.glowRingMat.color.copy(coreColor);
    this.foodMat.color.copy(coreColor);
    this.foodMat.emissive.copy(glowColor);
    this.foodMat.emissiveIntensity = food.isGlowDew ? 1.85 : (food.isCrystal ? 1.45 : 1.15);
    this.foodMat.roughness = food.isCrystal ? 0.14 : (food.isLeaf ? 0.42 : 0.22);
    this.rimLight.color.copy(coreColor);

    const nextGeo = this.foodGeometries[food.id];
    if (nextGeo && this.foodMesh.geometry !== nextGeo) {
      this.foodMesh.geometry = nextGeo;
    }

    this.redrawLabel();
  }

  setStatus(status, sub) {
    let changed = false;
    if (status != null && status !== this.labelStatus) {
      this.labelStatus = status;
      changed = true;
    }
    if (sub != null && sub !== this.labelSub) {
      this.labelSub = sub;
      changed = true;
    }
    if (changed) this.redrawLabel();
  }

  setLabelInfo(status, sub) {
    this.setStatus(status, sub);
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.position.z = w < h ? 5.95 : 4.95;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  update(dt, physics, tiltDegOverride = null) {
    const h = Math.min(0.05, Math.max(0, dt));
    this.timeSec += h;
    const tiltDeg = tiltDegOverride != null ? tiltDegOverride : (physics?.angleDeg ?? 0);

    this.jarGroup.rotation.z = -(tiltDeg * Math.PI) / 180;
    this.jarGroup.position.y = 0.06 + Math.sin(this.timeSec * 1.85) * 0.036;

    const side = tiltDeg >= 0 ? -1 : 1;
    this.lidPivot.position.x = side * 0.50;
    for (const ch of this.lidPivot.children) {
      ch.position.x = -side * 0.50;
    }
    this.lidPivot.rotation.z = -side * (physics?.lidAngle ?? 0);

    // 雙色光環緩慢旋轉
    this.baseGroup.rotation.y = this.timeSec * 0.38;

    // 同步罐內與掉落餌料粒子實例
    let idx = 0;
    const dummy = this._dummy;
    const maxCount = this.maxInstances;

    if (physics?.particles) {
      for (const p of physics.particles) {
        if (idx >= maxCount) break;
        dummy.position.set(p.x, p.y, p.z * 0.72);
        dummy.scale.setScalar(p.r * 1.12);
        dummy.rotation.set(p.spin * 0.45, p.spin, p.vx * 0.6);
        dummy.updateMatrix();
        this.foodMesh.setMatrixAt(idx++, dummy.matrix);
      }
    }

    if (physics?.falling) {
      for (const f of physics.falling) {
        if (idx >= maxCount) break;
        const fade = Math.max(0.02, 1 - f.age / f.maxAge);
        dummy.position.set(f.x, f.y, f.z);
        dummy.scale.setScalar(f.r * fade * 1.15);
        dummy.rotation.set(f.spin, f.spin * 0.7, 0);
        dummy.updateMatrix();
        this.foodMesh.setMatrixAt(idx++, dummy.matrix);
      }
    }

    this.foodMesh.count = idx;
    this.foodMesh.instanceMatrix.needsUpdate = true;
    this.composer.render();
  }
}
