import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js';

/**
 * Interactive 3D Workstation Scene:
 * - Left/Center: MacBook Pro M3 16" (Silver) with animated hinged lid,
 *   live CanvasTexture screen showing Syed Yalish Hussain + spinning trait pills,
 *   and M3 Space Black wallpaper (`ZbkxTwJvUxtZsLy.png`).
 * - Right side: Real 3D Nokia E72 (`Nokia_E72.obj`) in White Edition finish; clicking it
 *   opens the Green Nokia Messenger ("CONTACT ME").
 */
export class WorkstationScene {
  constructor(canvas, { onScreenZoom, onNokiaClick, onStateChange } = {}) {
    this.canvas = canvas;
    if (!this.canvas) return;

    this.onScreenZoom = onScreenZoom;
    this.onNokiaClick = onNokiaClick;
    this.onStateChange = onStateChange;

    this.isMacOpen = false;
    this.isVisible = true;
    this.screenNeedsStaticDraw = true;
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
    this.loadNokiaE72();
    this.bindEvents();
    this.animate();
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
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;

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

    const rimLight = new THREE.DirectionalLight(0xe5a93b, 1.45);
    rimLight.position.set(-5.0, 3.8, -4.0);
    this.scene.add(rimLight);

    const screenBounceLight = new THREE.PointLight(0xe5a93b, 0, 5);
    screenBounceLight.position.set(-0.35, 1.1, 0.4);
    this.screenBounceLight = screenBounceLight;
    this.scene.add(screenBounceLight);

    const nokiaAccentLight = new THREE.PointLight(0x9bbc0f, 0.9, 3.5);
    nokiaAccentLight.position.set(2.45, 1.2, 1.1);
    this.scene.add(nokiaAccentLight);

    // Subtle reflective dark desk plane
    const deskGeo = new THREE.CircleGeometry(6.2, 64);
    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x090a0e,
      roughness: 0.42,
      metalness: 0.35,
      transparent: true,
      opacity: 0.85,
    });
    const desk = new THREE.Mesh(deskGeo, deskMat);
    desk.rotation.x = -Math.PI / 2;
    desk.position.y = -0.02;
    desk.receiveShadow = true;
    this.scene.add(desk);

    this.deskGroup = new THREE.Group();
    this.scene.add(this.deskGroup);
  }

  /**
   * Build live 16:10 CanvasTexture for the MacBook Pro M3 display using the
   * official M3 Space Black wallpaper + Syed Yalish Hussain cutout + spinning traits.
   */
  createScreenTexture() {
    this.screenCanvas = document.createElement('canvas');
    this.screenCanvas.width = 1024;
    this.screenCanvas.height = 640;
    this.screenCtx = this.screenCanvas.getContext('2d');

    this.wallpaperImg = new Image();
    this.wallpaperImg.onload = () => { this.screenNeedsStaticDraw = true; };
    this.wallpaperImg.src = 'assets/models/macbook/textures/ZbkxTwJvUxtZsLy.png';

    this.cutoutImg = new Image();
    this.cutoutImg.onload = () => { this.screenNeedsStaticDraw = true; };
    this.cutoutImg.src = 'assets/loading/cutout-1.png';

    this.screenTex = new THREE.CanvasTexture(this.screenCanvas);
    this.screenTex.colorSpace = THREE.SRGBColorSpace;
    this.screenTex.anisotropy = 4;

    this.screenLabels = [
      'AIR UNI E-9',
      'PYTHON',
      'C++',
      'HTML',
      'SE7EN',
      'GTA IV',
      'MAFIA II',
      'BIKES',
      'DEBATING',
    ];
    this.screenOrbitAngle = 0;

    return this.screenTex;
  }

  updateScreenTexture() {
    if (!this.screenCtx || !this.screenTex) return;
    // Skip expensive 1024x640 CPU->GPU texture uploads when lid is closed
    if (!this.isMacOpen && !this.screenNeedsStaticDraw) return;
    this.screenNeedsStaticDraw = false;
    const ctx = this.screenCtx;
    const W = this.screenCanvas.width;
    const H = this.screenCanvas.height;

    ctx.fillStyle = '#07080c';
    ctx.fillRect(0, 0, W, H);

    // M3 Space Black wallpaper backdrop
    if (this.wallpaperImg?.complete && this.wallpaperImg.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(this.wallpaperImg, 0, 0, W, H);
      ctx.restore();
    }

    // Subtle glowing center aura
    const grad = ctx.createRadialGradient(W / 2, H * 0.48, 20, W / 2, H * 0.48, W * 0.42);
    grad.addColorStop(0, 'rgba(229, 169, 59, 0.28)');
    grad.addColorStop(0.6, 'rgba(130, 12, 18, 0.14)');
    grad.addColorStop(1, 'rgba(5, 6, 9, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    if (!this.isMacOpen) {
      this.screenTex.needsUpdate = true;
      return;
    }

    this.screenOrbitAngle += 0.012;

    // Back-half orbiting labels
    const drawOrbitPills = (frontPass) => {
      const rx = 310;
      const ry = 105;
      this.screenLabels.forEach((txt, i) => {
        const theta = this.screenOrbitAngle + (i / this.screenLabels.length) * Math.PI * 2;
        const depth = (Math.sin(theta) + 1) * 0.5;
        const isFront = depth >= 0.48;
        if (isFront !== frontPass) return;

        const px = W / 2 + Math.cos(theta) * rx;
        const py = H * 0.48 + Math.sin(theta) * ry;
        const scale = 0.78 + depth * 0.3;

        ctx.save();
        ctx.translate(px, py);
        ctx.scale(scale, scale);
        ctx.globalAlpha = 0.48 + depth * 0.52;

        ctx.font = '600 18px "JetBrains Mono", monospace';
        const padX = 16;
        const tw = ctx.measureText(txt).width;
        const bw = tw + padX * 2;
        const bh = 34;

        ctx.fillStyle = 'rgba(10, 11, 16, 0.88)';
        ctx.strokeStyle = 'rgba(229, 169, 59, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 17);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f3f1ec';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, 0, 1);
        ctx.restore();
      });
    };

    drawOrbitPills(false);

    // Center Syed Yalish Hussain cutout
    if (this.cutoutImg?.complete && this.cutoutImg.naturalWidth > 0) {
      const targetH = H * 0.88;
      const targetW = targetH * (this.cutoutImg.naturalWidth / this.cutoutImg.naturalHeight);
      ctx.drawImage(this.cutoutImg, (W - targetW) / 2, H - targetH, targetW, targetH);
    }

    drawOrbitPills(true);

    // Bottom prompt pill on the MacBook screen
    ctx.save();
    ctx.fillStyle = 'rgba(8, 8, 12, 0.88)';
    ctx.strokeStyle = '#e5a93b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 190, H - 56, 380, 34, 17);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f3f1ec';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CLICK SCREEN TO ENTER FULL VIEW', W / 2, H - 38);
    ctx.restore();

    this.screenTex.needsUpdate = true;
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
      color: 0xdce1e8,
      metalness: 0.42,
      roughness: 0.34,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x262930,
      metalness: 0.35,
      roughness: 0.48,
    });
    const hingeMetalMat = new THREE.MeshStandardMaterial({
      color: 0x9aa2b0,
      metalness: 0.45,
      roughness: 0.35,
    });
    const keycapMat = new THREE.MeshStandardMaterial({
      color: 0x1d2026,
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
    for (let row = 0; row < 6; row++) {
      const cols = row === 5 ? 9 : 14;
      for (let col = 0; col < cols; col++) {
        const isSpacebar = row === 5 && col === 4;
        const kMesh = new THREE.Mesh(isSpacebar ? spacebarGeo : keyGeo, keycapMat);
        const totalSpan = 2.3;
        const kx =
          row === 5
            ? -0.95 + col * 0.238
            : -totalSpan / 2 + (col + 0.5) * (totalSpan / cols);
        const kz = -0.72 + row * 0.15;
        kMesh.position.set(kx, baseH + 0.005, kz);
        this.macGroup.add(kMesh);
      }
    }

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

  /**
   * Load the user's real 3D Nokia E72 OBJ model & textures beside the MacBook.
   */
  loadNokiaE72() {
    this.nokiaGroup = new THREE.Group();
    this.nokiaGroup.position.set(2.25, 0.05, 0.55);
    this.nokiaGroup.rotation.y = -0.35;
    this.deskGroup.add(this.nokiaGroup);

    const texLoader = new THREE.TextureLoader();
    const baseTexPath = 'assets/models/nokia/source/model/textures/';

    const diffuse = texLoader.load(`${baseTexPath}White Edition.png`);
    diffuse.colorSpace = THREE.SRGBColorSpace;
    const normalMap = texLoader.load(`${baseTexPath}Normal.png`);
    const metalMap = texLoader.load(`${baseTexPath}Metallic.png`);
    const aoMap = texLoader.load(`${baseTexPath}Ao.png`);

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

  openMacBook() {
    if (this.isMacOpen) return;
    this.isMacOpen = true;
    gsap.to(this.lidPivot.rotation, {
      x: -0.26, // ~105 deg open angle
      duration: 1.15,
      ease: 'power3.inOut',
    });
    gsap.to(this.screenBounceLight, {
      intensity: 1.8,
      duration: 0.85,
      delay: 0.3,
    });
    this.onStateChange?.({ isMacOpen: true });
  }

  closeMacBook() {
    if (!this.isMacOpen) return;
    this.isMacOpen = false;
    this.screenNeedsStaticDraw = true;
    gsap.to(this.lidPivot.rotation, {
      x: Math.PI / 2,
      duration: 1.0,
      ease: 'power3.inOut',
    });
    gsap.to(this.screenBounceLight, {
      intensity: 0,
      duration: 0.5,
    });
    this.onStateChange?.({ isMacOpen: false });
  }

  zoomCameraToScreen(callback) {
    if (!this.isMacOpen) {
      this.openMacBook();
      window.setTimeout(() => this.zoomCameraToScreen(callback), 950);
      return;
    }

    gsap.to(this.camera.position, {
      x: -0.48,
      y: 1.28,
      z: 1.85,
      duration: 0.72,
      ease: 'power3.inOut',
      onUpdate: () => this.camera.lookAt(-0.48, 1.15, -0.9),
      onComplete: () => {
        callback?.();
        // Reset camera quietly behind overlay
        window.setTimeout(() => {
          this.camera.position.copy(this.cameraBasePos);
          this.camera.lookAt(this.cameraLookTarget);
        }, 350);
      },
    });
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

      if (!this.isMacOpen && hitMac) {
        this.openMacBook();
      } else if (this.isMacOpen && (hitScreen || hitMac)) {
        this.zoomCameraToScreen(() => this.onScreenZoom?.());
      }
    });

    window.addEventListener('resize', () => {
      if (!this.renderer || !this.camera || !this.canvas) return;
      const width = this.canvas.clientWidth || 960;
      const height = this.canvas.clientHeight || 560;
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height, false);
    });

    if ('IntersectionObserver' in window) {
      this.visibilityObserver = new IntersectionObserver(
        (entries) => {
          this.isVisible = entries.some((entry) => entry.isIntersecting);
        },
        { rootMargin: '150px' }
      );
      this.visibilityObserver.observe(this.canvas);
    }
  }

  animate = () => {
    requestAnimationFrame(this.animate);
    if (document.hidden || !this.isVisible || !this.renderer || !this.scene || !this.camera) return;

    const elapsed = this.clock.getElapsedTime();
    this.currentTilt.lerp(this.targetTilt, 0.06);

    if (this.deskGroup) {
      this.deskGroup.rotation.y = this.currentTilt.x;
      this.deskGroup.rotation.x = -this.currentTilt.y * 0.4;
    }

    // Gentle hover lift on Nokia E72
    if (this.nokiaGroup) {
      const targetY = this.hoveredTarget === 'nokia' ? 0.14 : 0.05 + Math.sin(elapsed * 1.8) * 0.015;
      this.nokiaGroup.position.y += (targetY - this.nokiaGroup.position.y) * 0.1;
      if (this.nokiaRing) {
        this.nokiaRing.material.opacity = this.hoveredTarget === 'nokia' ? 0.85 : 0.35;
      }
    }

    this.updateScreenTexture();
    this.renderer.render(this.scene, this.camera);
  };
}
