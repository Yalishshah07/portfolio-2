import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/**
 * Three.js ambient particle continuum inspired by aaliyan.vercel.app,
 * tuned for Liberty City golden-amber embers and atmospheric rain-dust.
 */
export class ParticleContinuum {
  constructor(canvas) {
    this.canvas = canvas;
    if (!this.canvas) return;

    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    this.scrollVelocity = 0;

    this.initScene();
    this.bindEvents();
    this.animate();
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    this.camera.position.z = 16;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    const count = window.innerWidth < 768 ? 420 : 880;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 38;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 18;
      scales[i] = Math.random() * 0.9 + 0.35;
      speeds[i] = Math.random() * 0.6 + 0.25;
    }

    this.speeds = speeds;
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

    const isLight = document.documentElement.dataset.theme === 'light';
    this.material = new THREE.PointsMaterial({
      size: 0.13,
      color: new THREE.Color(isLight ? '#0e7490' : '#e5c07b'),
      transparent: true,
      opacity: isLight ? 0.42 : 0.62,
      depthWrite: false,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);

    // Subtle secondary ember layer
    const emberCount = 140;
    const emberPos = new Float32Array(emberCount * 3);
    for (let i = 0; i < emberCount; i++) {
      emberPos[i * 3] = (Math.random() - 0.5) * 32;
      emberPos[i * 3 + 1] = (Math.random() - 0.5) * 22;
      emberPos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    this.emberGeo = new THREE.BufferGeometry();
    this.emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    this.emberMat = new THREE.PointsMaterial({
      size: 0.19,
      color: new THREE.Color(isLight ? '#0284c7' : '#ff6a45'),
      transparent: true,
      opacity: isLight ? 0.26 : 0.36,
      depthWrite: false,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    this.embers = new THREE.Points(this.emberGeo, this.emberMat);
    this.scene.add(this.embers);
  }

  setTheme(theme) {
    if (!this.material || !this.emberMat) return;
    const isLight = theme === 'light';
    this.material.color.set(isLight ? '#0e7490' : '#e5c07b');
    this.material.opacity = isLight ? 0.42 : 0.62;
    this.material.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    this.material.needsUpdate = true;

    this.emberMat.color.set(isLight ? '#0284c7' : '#ff6a45');
    this.emberMat.opacity = isLight ? 0.26 : 0.36;
    this.emberMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    this.emberMat.needsUpdate = true;
  }

  setScrollVelocity(v) {
    this.scrollVelocity = v;
  }

  bindEvents() {
    window.addEventListener('pointermove', (e) => {
      this.mouse.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      this.mouse.targetY = -(e.clientY / window.innerHeight - 0.5) * 2;
    });

    window.addEventListener('resize', () => {
      if (!this.camera || !this.renderer) return;
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  animate = () => {
    requestAnimationFrame(this.animate);
    if (!this.renderer) return;

    this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.04;
    this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.04;

    if (!this.prefersReducedMotion) {
      const posAttr = this.geometry.getAttribute('position');
      const arr = posAttr.array;
      const boost = Math.min(Math.abs(this.scrollVelocity) * 0.008, 0.09);

      for (let i = 0; i < this.speeds.length; i++) {
        const yIdx = i * 3 + 1;
        arr[yIdx] += (this.speeds[i] * 0.009) + boost;
        if (arr[yIdx] > 13) arr[yIdx] = -13;
      }
      posAttr.needsUpdate = true;

      this.points.rotation.y = this.mouse.x * 0.14;
      this.points.rotation.x = this.mouse.y * 0.09;
      this.embers.rotation.y = -this.mouse.x * 0.22;
      this.embers.rotation.x = -this.mouse.y * 0.12;
    }

    this.scrollVelocity *= 0.92;
    this.renderer.render(this.scene, this.camera);
  };
}
