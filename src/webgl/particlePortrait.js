import * as THREE from 'three';

/**
 * Renders the user's GTA IV cutout (`cutout-3.png` by default — gun & cash duffel bag)
 * as an interactive, split-screen colored Three.js GLSL particle portrait:
 * - Left half (x < 0): moody, muted-color smoky atmospheric particles
 * - Right half (x >= 0): crisp, vibrant colored particles preserving true jacket,
 *   skin, steel, and cash-green tones with outward dispersion motes.
 */
export class ParticlePortraitStage {
  constructor(canvas, imageSrc = 'assets/loading/cutout-3.png') {
    this.canvas = canvas;
    this.imageSrc = imageSrc;
    if (!this.canvas) return;

    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.mouse = new THREE.Vector2(0, 0);
    this.targetMouse = new THREE.Vector2(0, 0);
    this.clock = new THREE.Clock();
    this.entranceProgress = 0;
    this.isActive = false;
    this.isVisible = true;

    this.initThree();
    this.bindEvents();
    this.loadPortraitParticles(this.imageSrc);
    this.animate();
  }

  initThree() {
    this.scene = new THREE.Scene();

    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    this.camera.position.set(0, 0, 13.4);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(width, height, false);
  }

  loadPortraitParticles(src) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.buildParticleMesh(img);
    };
    img.src = src;
  }

  buildParticleMesh(img) {
    if (this.points) {
      this.scene.remove(this.points);
      this.geometry?.dispose();
      this.material?.dispose();
    }

    // Sample the cutout adaptively for sharp detail with much lower GPU vertex load
    const isMobile = window.innerWidth < 768;
    const sampleW = isMobile ? 156 : 216;
    const sampleH = isMobile ? 88 : 122;
    const offscreen = document.createElement('canvas');
    offscreen.width = sampleW;
    offscreen.height = sampleH;
    const ctx = offscreen.getContext('2d');
    ctx.drawImage(img, 0, 0, sampleW, sampleH);

    const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

    const positions = [];
    const colors = [];
    const randomness = [];
    const luminances = [];
    const sizes = [];
    const scatterFlags = [];

    // Framed so head, torso, gun, and cash duffel bag all fit inside the hero
    const worldHeight = 8.9;
    const worldWidth = worldHeight * (sampleW / sampleH);

    for (let y = 0; y < sampleH; y++) {
      for (let x = 0; x < sampleW; x++) {
        const idx = (y * sampleW + x) * 4;
        const r = data[idx] / 255;
        const g = data[idx + 1] / 255;
        const b = data[idx + 2] / 255;
        const a = data[idx + 3];

        if (a < 36) continue;

        const lum = 0.299 * r + 0.587 * g + 0.114 * b;

        // Keep dark jacket/pants silhouette crisp without muddying
        if (lum < 0.055 && Math.random() > 0.5) continue;

        const nx = (x / sampleW - 0.51) * worldWidth;
        const ny = (0.51 - y / sampleH) * worldHeight;
        const isRight = nx >= 0;

        // Depth based on brightness so face, jacket folds, gun & cash pop in 3D
        const baseZ = (lum - 0.3) * 1.1 + (isRight ? 0.12 : -0.32);

        positions.push(nx, ny, baseZ);
        colors.push(r, g, b);
        randomness.push(
          (Math.random() - 0.5) * 2.0,
          (Math.random() - 0.5) * 2.0,
          (Math.random() - 0.5) * 2.0
        );
        luminances.push(lum);
        sizes.push(isRight ? 1.15 + lum * 1.6 : 1.2 + lum * 1.15);
        scatterFlags.push(0.0);

        // Outward dispersing colored motes along the right edge of the portrait
        if (isRight && Math.random() > 0.91) {
          const drift = Math.pow(Math.random(), 1.6) * 2.2;
          positions.push(
            nx + drift * 0.8,
            ny + (Math.random() - 0.5) * 0.65,
            baseZ - Math.random() * 0.6
          );
          colors.push(
            Math.min(1, r * 1.15 + 0.08),
            Math.min(1, g * 1.15 + 0.08),
            Math.min(1, b * 1.15 + 0.05)
          );
          randomness.push(Math.random() * 2.0, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6);
          luminances.push(Math.min(1, lum + 0.2));
          sizes.push(0.85 + Math.random() * 1.6);
          scatterFlags.push(1.0);
        }
      }
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
    this.geometry.setAttribute('aRandom', new THREE.Float32BufferAttribute(randomness, 3));
    this.geometry.setAttribute('aLum', new THREE.Float32BufferAttribute(luminances, 1));
    this.geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    this.geometry.setAttribute('aScatter', new THREE.Float32BufferAttribute(scatterFlags, 1));

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.5) },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uAssemble: { value: 0 },
        uIsLight: { value: document.documentElement.dataset.theme === 'light' ? 1.0 : 0.0 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute vec3 aRandom;
        attribute float aLum;
        attribute float aSize;
        attribute float aScatter;

        uniform float uTime;
        uniform float uPixelRatio;
        uniform vec2 uMouse;
        uniform float uAssemble;

        varying vec3 vColor;
        varying float vLum;
        varying float vSide;
        varying float vScatter;

        void main() {
          vec3 pos = position;

          // Smooth assembly swirl on reveal
          float explode = (1.0 - uAssemble);
          pos += aRandom * explode * 3.6;

          // Subtle living drift
          float driftSpeed = aScatter > 0.5 ? 0.95 : 0.4;
          pos.x += sin(uTime * driftSpeed + aRandom.y * 6.28) * (aScatter > 0.5 ? 0.14 : 0.018);
          pos.y += cos(uTime * driftSpeed * 0.8 + aRandom.x * 6.28) * (aScatter > 0.5 ? 0.16 : 0.018);

          float isRight = step(0.0, position.x);
          if (isRight < 0.5) {
            pos.x += aRandom.x * 0.04;
            pos.y += aRandom.y * 0.04;
          }

          // Gentle cursor repulsion field
          vec2 mouseWorld = vec2(uMouse.x * 5.2, uMouse.y * 3.2);
          vec2 toMouse = pos.xy - mouseWorld;
          float dist = length(toMouse);
          float push = smoothstep(1.6, 0.0, dist);
          pos.xy += normalize(toMouse + vec2(0.0001)) * push * 0.3;
          pos.z += push * 0.42;

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;

          float baseSize = aSize * (isRight > 0.5 ? 20.5 : 23.5);
          gl_PointSize = baseSize * uPixelRatio * (1.0 / -mvPosition.z);

          vColor = aColor;
          vLum = aLum;
          vSide = isRight;
          vScatter = aScatter;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIsLight;
        varying vec3 vColor;
        varying float vLum;
        varying float vSide;
        varying float vScatter;

        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;

          // Left half = smoky soft falloff; Right half = crisp luminous dot
          float edgeSoftness = mix(0.08, 0.36, vSide);
          float alpha = smoothstep(0.5, edgeSoftness, d);

          // Desaturate and dim left half slightly while keeping subtle tint
          float gray = dot(vColor, vec3(0.299, 0.587, 0.114));
          vec3 mutedColor = mix(vec3(gray), vColor, 0.38) * 0.9;

          // Boost saturation & vibrancy on the right half so skin, olive jacket & cash pop
          vec3 vibrantColor = mix(vec3(gray), vColor, 1.32) * 1.18 + vec3(0.04);
          vibrantColor = clamp(vibrantColor, 0.0, 1.0);

          vec3 col = mix(mutedColor, vibrantColor, vSide);

          float leftAlpha = alpha * (0.38 + vLum * 0.42);
          float rightAlpha = alpha * (vScatter > 0.5 ? 0.62 : (0.78 + vLum * 0.22));
          float finalAlpha = mix(leftAlpha, rightAlpha, vSide);

          if (uIsLight > 0.5) {
            col = mix(col * 0.72, col * 0.92, vSide);
          }

          gl_FragColor = vec4(col, finalAlpha);
        }
      `,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);
  }

  triggerAssemble() {
    this.isActive = true;
    this.entranceProgress = 0;
  }

  setTheme(theme) {
    if (!this.material) return;
    this.material.uniforms.uIsLight.value = theme === 'light' ? 1.0 : 0.0;
    this.material.needsUpdate = true;
  }

  bindEvents() {
    window.addEventListener('pointermove', (e) => {
      this.targetMouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      this.targetMouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    });

    window.addEventListener('resize', () => {
      if (!this.camera || !this.renderer || !this.canvas) return;
      const width = this.canvas.clientWidth || window.innerWidth;
      const height = this.canvas.clientHeight || window.innerHeight;
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height, false);
      if (this.material) {
        this.material.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 1.5);
      }
    });

    if ('IntersectionObserver' in window) {
      const target = this.canvas.closest('section') || this.canvas;
      this.visibilityObserver = new IntersectionObserver(
        (entries) => {
          this.isVisible = entries.some((entry) => entry.isIntersecting);
        },
        { rootMargin: '120px' }
      );
      this.visibilityObserver.observe(target);
    }
  }

  animate = () => {
    requestAnimationFrame(this.animate);
    if (document.hidden || !this.isVisible || !this.renderer || !this.scene || !this.camera) return;

    const elapsed = this.clock.getElapsedTime();
    this.mouse.lerp(this.targetMouse, 0.06);

    if (this.isActive && this.entranceProgress < 1) {
      this.entranceProgress = Math.min(1, this.entranceProgress + 0.025);
    }

    if (this.material) {
      this.material.uniforms.uTime.value = this.prefersReducedMotion ? 0 : elapsed;
      this.material.uniforms.uMouse.value.copy(this.mouse);
      const t = 1 - Math.pow(1 - this.entranceProgress, 3);
      this.material.uniforms.uAssemble.value = this.isActive ? t : 1.0;
    }

    if (this.points && !this.prefersReducedMotion) {
      this.points.rotation.y = this.mouse.x * 0.085;
      this.points.rotation.x = -this.mouse.y * 0.045;
    }

    this.renderer.render(this.scene, this.camera);
  };
}
