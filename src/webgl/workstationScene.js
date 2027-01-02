import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * The desk: a MacBook whose lid is opened by scrolling, and a Nokia E72.
 * Scroll position drives the lid and then the camera, which pushes in to the
 * screen. Renders only while the section is on screen.
 */
const ease = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));

export class WorkstationScene {
  constructor(canvas, { onScreenZoom, onNokiaClick } = {}) {
    this.canvas = canvas;
    if (!this.canvas) return;

    this.onScreenZoom = onScreenZoom;
    this.onNokiaClick = onNokiaClick;

    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isVisible = false;
    this.progress = 0;
    this.shown = 0;
    this.hoveredTarget = null;
    this.pointer = new THREE.Vector2(-99, -99);
    this.targetTilt = new THREE.Vector2(0, 0);
    this.currentTilt = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();
    this.clock = new THREE.Clock();

    this.macClickableMeshes = [];
    this.macScreenMeshes = [];
    this.nokiaMeshes = [];

    this.initRendererAndScene();
    this.buildMacBookProM3();
    this.createNokiaGroup();
    this.fitToCanvas();
    this.bindEvents();
  }

  initRendererAndScene() {
    const width = this.canvas.clientWidth || 960;
    const height = this.canvas.clientHeight || 560;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    this.cameraBasePos = new THREE.Vector3(0.35, 2.75, 6.2);
    this.camera.position.copy(this.cameraBasePos);
    this.cameraLookTarget = new THREE.Vector3(0.25, 0.45, 0);
    this.camera.lookAt(this.cameraLookTarget);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.9;

    // Studio Lighting (tuned so silver MacBook & white Nokia stand out clearly)
    const ambient = new THREE.AmbientLight(0xeef2f8, 1.15);
    this.scene.add(ambient);

    const hemiLight = new THREE.HemisphereLight(0xf3f6fc, 0x2a2e38, 0.95);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e8, 2.4);
    keyLight.position.set(4.5, 7.5, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    this.scene.add(keyLight);

    const frontFillLight = new THREE.DirectionalLight(0xe8eef8, 0.9);
    frontFillLight.position.set(-2.5, 3.2, 6.0);
    this.scene.add(frontFillLight);

    const rimLight = new THREE.DirectionalLight(0x5b8fd6, 2.6);
    rimLight.position.set(-5.0, 3.8, -4.0);
    this.scene.add(rimLight);

    const screenBounceLight = new THREE.PointLight(0xe5a93b, 0, 5);
    screenBounceLight.position.set(-0.35, 1.1, 0.4);
    this.screenBounceLight = screenBounceLight;
    this.scene.add(screenBounceLight);

    const nokiaAccentLight = new THREE.PointLight(0x9bbc0f, 0.9, 3.5);
    nokiaAccentLight.position.set(2.45, 1.2, 1.1);
    this.scene.add(nokiaAccentLight);

    // Invisible desk that only catches the shadow, so the title shows behind it
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.55 }));
    desk.rotation.x = -Math.PI / 2;
    desk.position.y = -0.02;
    desk.receiveShadow = true;
    this.scene.add(desk);

    this.deskGroup = new THREE.Group();
    this.scene.add(this.deskGroup);
  }

  /** A still of the world inside (webgl/memoryWeb.js), one per colour version. */
  createScreenTexture() {
    this.screenTex = new THREE.Texture();
    this.screenTex.colorSpace = THREE.SRGBColorSpace;
    this.screenTex.anisotropy = 4;
    const show = async () => {
      const img = new Image();
      img.src = `assets/laptop/${document.documentElement.dataset.palette ?? 'night'}.webp`;
      await img.decode().catch(() => {});
      this.screenTex.image = img;
      this.screenTex.needsUpdate = true;
    };
    show();
    window.addEventListener('palettechange', show);
    return this.screenTex;
  }

  /**
   * Build the 3D MacBook Pro M3 16" (Silver) with unibody deck, keyboard,
   * Force Touch trackpad, notch bezel, Apple lid logo, and animated hinge.
   */
  buildMacBookProM3() {
    this.macGroup = new THREE.Group();
    this.macGroup.position.set(-0.48, 0, 0.15);
    this.deskGroup.add(this.macGroup);

    const silverBodyMat = new THREE.MeshStandardMaterial({
      color: 0xb4bcc9,
      metalness: 0.42,
      roughness: 0.34,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x0c0d11,
      metalness: 0.35,
      roughness: 0.48,
    });
    const hingeMetalMat = new THREE.MeshStandardMaterial({
      color: 0x9aa2b0,
      metalness: 0.45,
      roughness: 0.35,
    });
    const keycapMat = new THREE.MeshStandardMaterial({
      color: 0x3b414c,
      metalness: 0.18,
      roughness: 0.56,
    });
    const trackpadMat = new THREE.MeshStandardMaterial({
      color: 0xc6cdd6,
      metalness: 0.38,
      roughness: 0.28,
    });

    const W = 3.25;
    const D = 2.25;
    const baseH = 0.085;

    // 1. Lower Unibody Base
    const baseGeo = new RoundedBoxGeometry(W, baseH, D, 4, 0.032);
    const baseMesh = new THREE.Mesh(baseGeo, silverBodyMat);
    baseMesh.position.y = baseH / 2;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    this.macGroup.add(baseMesh);
    this.macClickableMeshes.push(baseMesh);

    // 2. Recessed Black Keyboard Well
    const wellGeo = new RoundedBoxGeometry(2.44, 0.015, 0.94, 2, 0.008);
    const wellMesh = new THREE.Mesh(wellGeo, darkMetalMat);
    wellMesh.position.set(0, baseH - 0.002, -0.34);
    this.macGroup.add(wellMesh);

    // Individual key rows for authentic MacBook Pro M3 look (shared geometries for fewer allocations)
    const keyGeo = new RoundedBoxGeometry(0.145, 0.014, 0.12, 1, 0.004);
    const spacebarGeo = new RoundedBoxGeometry(0.76, 0.014, 0.12, 1, 0.004);
    const keys = new THREE.InstancedMesh(keyGeo, keycapMat, 5 * 14 + 8);
    const spot = new THREE.Matrix4();
    let key = 0;
    for (let row = 0; row < 6; row++) {
      const cols = row === 5 ? 9 : 14;
      for (let col = 0; col < cols; col++) {
        const kx = row === 5 ? -0.95 + col * 0.238 : -1.15 + (col + 0.5) * (2.3 / cols);
        const kz = -0.72 + row * 0.15;
        if (row === 5 && col === 4) {
          const spacebar = new THREE.Mesh(spacebarGeo, keycapMat);
          spacebar.position.set(kx, baseH + 0.005, kz);
          this.macGroup.add(spacebar);
        } else {
          keys.setMatrixAt(key++, spot.makeTranslation(kx, baseH + 0.005, kz));
        }
      }
    }
    this.macGroup.add(keys);

    // Side Speaker Grilles
    [-1.4, 1.4].forEach((sx) => {
      const spkGeo = new THREE.BoxGeometry(0.24, 0.006, 0.92);
      const spkMesh = new THREE.Mesh(spkGeo, keycapMat);
      spkMesh.position.set(sx, baseH + 0.001, -0.34);
      this.macGroup.add(spkMesh);
    });

    // Large Force Touch Trackpad
    const tpGeo = new RoundedBoxGeometry(1.18, 0.006, 0.74, 2, 0.015);
    const tpMesh = new THREE.Mesh(tpGeo, trackpadMat);
    tpMesh.position.set(0, baseH + 0.001, 0.58);
    this.macGroup.add(tpMesh);

    // Rear Clutch Hinge
    const hingeGeo = new THREE.CylinderGeometry(0.036, 0.036, 2.55, 20);
    hingeGeo.rotateZ(Math.PI / 2);
    const hingeMesh = new THREE.Mesh(hingeGeo, hingeMetalMat);
    hingeMesh.position.set(0, baseH, -D / 2 + 0.06);
    this.macGroup.add(hingeMesh);

    // 3. Hinged Display Lid Assembly
    this.lidPivot = new THREE.Group();
    this.lidPivot.position.set(0, baseH + 0.01, -D / 2 + 0.06);
    // Start closed flat on the base (rotated forward +90deg around X)
    this.lidPivot.rotation.x = Math.PI / 2;
    this.macGroup.add(this.lidPivot);

    const lidThickness = 0.042;
    const lidGeo = new RoundedBoxGeometry(W, D, lidThickness, 4, 0.02);
    const lidMesh = new THREE.Mesh(lidGeo, silverBodyMat);
    lidMesh.position.set(0, D / 2, 0);
    lidMesh.castShadow = true;
    this.lidPivot.add(lidMesh);
    this.macClickableMeshes.push(lidMesh);

    // Glossy Black Glass Bezel on Inside Front
    const bezelGeo = new THREE.PlaneGeometry(W - 0.07, D - 0.07);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x050507,
      roughness: 0.12,
      metalness: 0.4,
    });
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.position.set(0, D / 2, lidThickness / 2 + 0.002);
    this.lidPivot.add(bezelMesh);

    // Liquid Retina XDR Screen Surface
    const screenTex = this.createScreenTexture();
    const scrW = W - 0.16;
    const scrH = D - 0.16;
    const screenGeo = new THREE.PlaneGeometry(scrW, scrH);
    this.screenMat = new THREE.MeshBasicMaterial({
      map: screenTex,
      toneMapped: false,
    });
    const screenMesh = new THREE.Mesh(screenGeo, this.screenMat);
    screenMesh.position.set(0, D / 2 + 0.01, lidThickness / 2 + 0.005);
    this.lidPivot.add(screenMesh);
    this.macScreenMeshes.push(screenMesh);
    this.macClickableMeshes.push(screenMesh);

    // Iconic MacBook Pro Camera Notch
    const notchGeo = new THREE.BoxGeometry(0.36, 0.07, 0.008);
    const notchMesh = new THREE.Mesh(notchGeo, bezelMat);
    notchMesh.position.set(0, D - 0.095, lidThickness / 2 + 0.007);
    this.lidPivot.add(notchMesh);

    // Glossy Apple-style Emblem on Outer Lid Back (visible when closed)
    const logoGroup = new THREE.Group();
    logoGroup.position.set(0, D / 2, -lidThickness / 2 - 0.003);
    logoGroup.rotation.y = Math.PI;
    const appleMat = new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      metalness: 0.65,
      roughness: 0.22,
      emissive: 0xe5a93b,
      emissiveIntensity: 0.12,
    });
    const appleBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 24), appleMat);
    appleBody.scale.set(0.95, 1.08, 0.06);
    const appleLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), appleMat);
    appleLeaf.scale.set(0.55, 1.1, 0.06);
    appleLeaf.position.set(0.035, 0.21, 0);
    appleLeaf.rotation.z = -0.55;
    logoGroup.add(appleBody, appleLeaf);
    this.lidPivot.add(logoGroup);
  }

  createNokiaGroup() {
    this.nokiaGroup = new THREE.Group();
    this.nokiaGroup.position.set(2.25, 0.05, 0.55);
    this.nokiaGroup.rotation.y = -0.35;
    this.deskGroup.add(this.nokiaGroup);
  }

  /** Download the desk's models and images once the section is close to view. */
  loadAssets() {
    if (this.assetsRequested) return;
    this.assetsRequested = true;
    this.loadNokiaE72();
  }

  /**
   * Keep the whole desk in frame at any canvas shape. Narrow screens put the
   * Nokia in front of the MacBook, then the camera backs up until both fit.
   */
  fitToCanvas() {
    const width = this.canvas.clientWidth || 960;
    const height = this.canvas.clientHeight || 560;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);

    const narrow = this.camera.aspect < 1.2;
    this.macGroup.position.x = narrow ? 0 : -0.48;
    this.nokiaGroup.position.x = narrow ? 0.95 : 2.25;
    this.nokiaGroup.position.z = narrow ? 2.05 : 0.55;
    this.cameraLookTarget.set(narrow ? 0 : 0.25, narrow ? 0.6 : 0.45, narrow ? 0.5 : 0);

    const mac = this.macGroup.position;
    const nokia = this.nokiaGroup.position;
    const corners = [
      [mac.x - 1.63, 0, mac.z + 1.13],
      [mac.x + 1.63, 0, mac.z + 1.13],
      [mac.x - 1.63, 2.27, mac.z - 1.65], // open lid
      [mac.x + 1.63, 2.27, mac.z - 1.65],
      [nokia.x - 0.52, 0, nokia.z + 0.52],
      [nokia.x + 0.52, 0, nokia.z + 0.52],
      [nokia.x + 0.4, 0.75, nokia.z],
    ].map((p) => new THREE.Vector3(...p));

    const direction = narrow ? new THREE.Vector3(0, 2.9, 6.2) : new THREE.Vector3(0.1, 2.3, 6.2);
    const probe = new THREE.Vector3();
    for (let scale = 1; scale < 4; scale += 0.04) {
      this.cameraBasePos.copy(direction).multiplyScalar(scale).add(this.cameraLookTarget);
      this.camera.position.copy(this.cameraBasePos);
      this.camera.lookAt(this.cameraLookTarget);
      this.camera.updateMatrixWorld();
      const fits = corners.every((corner) => {
        probe.copy(corner).project(this.camera);
        return Math.abs(probe.x) < 0.93 && Math.abs(probe.y) < 0.93;
      });
      if (fits) break;
    }

    // Where the push-in ends: the screen fills the frame, whatever its shape
    const halfTan = Math.tan((this.camera.fov * Math.PI) / 360);
    const distance = Math.max(1.16 / halfTan, 1.72 / (halfTan * this.camera.aspect));
    const tilt = 0.26;
    this.closeLook = new THREE.Vector3(mac.x, 1.17, mac.z - 1.35);
    this.closePos = new THREE.Vector3(0, Math.sin(tilt) * distance, Math.cos(tilt) * distance).add(this.closeLook);
    this.lookNow = new THREE.Vector3();
  }

  /**
   * Load the user's real 3D Nokia E72 OBJ model & textures beside the MacBook.
   */
  loadNokiaE72() {

    const texLoader = new THREE.TextureLoader();
    const baseTexPath = 'assets/models/nokia/source/model/textures/';

    const diffuse = texLoader.load(`${baseTexPath}White Edition.webp`);
    diffuse.colorSpace = THREE.SRGBColorSpace;
    const normalMap = texLoader.load(`${baseTexPath}Normal.webp`);
    const metalMap = texLoader.load(`${baseTexPath}Metallic.webp`);
    const aoMap = texLoader.load(`${baseTexPath}Ao.webp`);

    const nokiaMat = new THREE.MeshStandardMaterial({
      map: diffuse,
      normalMap,
      metalnessMap: metalMap,
      aoMap,
      metalness: 0.28,
      roughness: 0.42,
      emissive: 0x262a26,
      emissiveIntensity: 0.18,
    });

    const loader = new OBJLoader();
    loader.load(
      'assets/models/nokia/source/model/Nokia_E72.obj',
      (obj) => {
        // Normalize Nokia E72 size and orient cleanly on the desk
        const box = new THREE.Box3().setFromObject(obj);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const targetSize = 1.08;
        const scale = targetSize / maxDim;
        obj.scale.setScalar(scale);

        // Center & rest neatly on a slight kickstand angle facing the user
        const centeredBox = new THREE.Box3().setFromObject(obj);
        const center = new THREE.Vector3();
        centeredBox.getCenter(center);
        obj.position.sub(center);

        obj.traverse((child) => {
          if (child.isMesh) {
            child.material = nokiaMat;
            child.castShadow = true;
            child.receiveShadow = true;
            this.nokiaMeshes.push(child);
          }
        });

        const holder = new THREE.Group();
        holder.add(obj);
        // Tilt slightly upright so the Nokia screen & QWERTY keypad face the camera
        holder.rotation.x = -0.78;
        holder.position.y = 0.24;
        this.nokiaGroup.add(holder);

        // Subtle green LCD glow overlay ring under the Nokia on the desk
        const ringGeo = new THREE.RingGeometry(0.45, 0.52, 48);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x9bbc0f,
          transparent: true,
          opacity: 0.38,
          side: THREE.DoubleSide,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.position.y = -0.02;
        this.nokiaGroup.add(ringMesh);
        this.nokiaRing = ringMesh;
      },
      undefined,
      () => {
        // Fallback crisp Nokia E72 mesh if OBJ fails to load
        const fallback = new THREE.Mesh(
          new RoundedBoxGeometry(0.55, 1.05, 0.1, 3, 0.04),
          nokiaMat
        );
        fallback.rotation.x = -0.78;
        fallback.position.y = 0.35;
        this.nokiaGroup.add(fallback);
        this.nokiaMeshes.push(fallback);
      }
    );
  }

  /** 0 = lid closed, about half way = open, 1 = camera right up at the screen. */
  setProgress(p) {
    this.progress = p;
    if (this.prefersReducedMotion) this.shown = p;
  }

  pose() {
    this.shown += (this.progress - this.shown) * 0.14;
    const lid = ease(clamp01((this.shown - 0.04) / 0.46));
    const push = ease(clamp01((this.shown - 0.56) / 0.38));
    this.lidPivot.rotation.x = Math.PI / 2 - lid * (Math.PI / 2 + 0.26);
    this.screenBounceLight.intensity = lid * 1.8;

    this.camera.position.lerpVectors(this.cameraBasePos, this.closePos, push);
    this.lookNow.lerpVectors(this.cameraLookTarget, this.closeLook, push);
    this.camera.lookAt(this.lookNow);
    return push;
  }

  bindEvents() {
    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.targetTilt.x = this.pointer.x * 0.14;
      this.targetTilt.y = this.pointer.y * 0.06;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hitNokia = this.raycaster.intersectObjects(this.nokiaMeshes, true).length > 0;
      const hitMac = this.raycaster.intersectObjects(this.macClickableMeshes, true).length > 0;

      if (hitNokia) {
        this.hoveredTarget = 'nokia';
        this.canvas.style.cursor = 'pointer';
      } else if (hitMac) {
        this.hoveredTarget = 'mac';
        this.canvas.style.cursor = 'pointer';
      } else {
        this.hoveredTarget = null;
        this.canvas.style.cursor = 'default';
      }
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoveredTarget = null;
      this.targetTilt.set(0, 0);
      this.canvas.style.cursor = 'default';
    });

    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      // 1. Check Nokia E72 click first
      if (this.raycaster.intersectObjects(this.nokiaMeshes, true).length > 0) {
        this.onNokiaClick?.();
        return;
      }

      // 2. Check MacBook screen / body click
      const hitScreen = this.raycaster.intersectObjects(this.macScreenMeshes, true).length > 0;
      const hitMac = this.raycaster.intersectObjects(this.macClickableMeshes, true).length > 0;

      if (hitScreen || hitMac) this.onScreenZoom?.();
    });

    window.addEventListener('resize', () => {
      if (!this.renderer || !this.camera || !this.canvas) return;
      this.fitToCanvas();
    });

    this.loadAssets();
    new IntersectionObserver(([entry]) => {
      const was = this.isVisible;
      this.isVisible = entry.isIntersecting;
      if (this.isVisible && !was) {
        this.slow = 0;
        requestAnimationFrame(this.animate);
      }
    }).observe(this.canvas);
  }

  /** Drop the resolution a step if this device cannot keep up. */
  watchSpeed(now) {
    const gap = now - (this.lastFrame || now);
    this.lastFrame = now;
    if (gap > 42 && gap < 200) this.slow++;
    else if (this.slow > 0) this.slow--;
    const ratio = this.renderer.getPixelRatio();
    if (this.slow > 24 && ratio > 0.8) {
      this.slow = 0;
      this.renderer.setPixelRatio(Math.max(0.75, ratio - 0.3));
      this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false);
    }
  }

  animate = (now) => {
    if (!this.isVisible) return;
    requestAnimationFrame(this.animate);
    // The full-screen laptop world covers the desk completely
    if (document.body.classList.contains('orbit-locked')) return;
    this.watchSpeed(now);
    const push = this.pose();

    const elapsed = this.clock.getElapsedTime();
    this.currentTilt.lerp(this.targetTilt, 0.06);

    if (this.deskGroup && !this.prefersReducedMotion) {
      this.deskGroup.rotation.y = this.currentTilt.x * (1 - push);
      this.deskGroup.rotation.x = -this.currentTilt.y * 0.4 * (1 - push);
    }

    // Gentle hover lift on Nokia E72
    if (this.nokiaGroup) {
      const targetY = this.hoveredTarget === 'nokia' ? 0.14 : 0.05 + (this.prefersReducedMotion ? 0 : Math.sin(elapsed * 1.8) * 0.015);
      this.nokiaGroup.position.y += (targetY - this.nokiaGroup.position.y) * 0.1;
      if (this.nokiaRing) {
        this.nokiaRing.material.opacity = this.hoveredTarget === 'nokia' ? 0.85 : 0.35;
      }
    }

    this.renderer.render(this.scene, this.camera);
  };
}
