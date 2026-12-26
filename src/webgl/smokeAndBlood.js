import * as THREE from 'three';

/**
 * Full-viewport Three.js GLSL FBM Smoke Shader backdrop.
 * Replaces random floating dot particles with smooth, billowing volumetric smoke
 * that reacts gently to mouse parallax and scroll velocity.
 */
export class SmokeBackdrop {
  constructor(canvas) {
    this.canvas = canvas;
    if (!this.canvas) return;

    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.mouse = new THREE.Vector2(0, 0);
    this.targetMouse = new THREE.Vector2(0, 0);
    this.scrollOffset = 0;
    this.clock = new THREE.Clock();

    this.initScene();
    this.bindEvents();
    this.animate();
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
    });
    // Render volumetric smoke at half resolution (smoothly upscaled by CSS) for ~4x faster GPU fill
    this.renderScale = 0.5;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(
      Math.max(1, Math.floor(window.innerWidth * this.renderScale)),
      Math.max(1, Math.floor(window.innerHeight * this.renderScale)),
      false
    );

    const isLight = document.documentElement.dataset.theme === 'light';
    const geometry = new THREE.PlaneGeometry(2, 2);
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uScroll: { value: 0 },
        uIsLight: { value: isLight ? 1.0 : 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uResolution;
        uniform vec2 uMouse;
        uniform float uScroll;
        uniform float uIsLight;
        varying vec2 vUv;

        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
          for (int i = 0; i < 3; i++) {
            v += a * noise(p);
            p = rot * p * 2.02;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
          vec2 uv = (vUv - 0.5) * aspect;

          // Subtle mouse & scroll drift
          uv += uMouse * 0.06;
          uv.y -= uScroll * 0.12;

          float t = uTime * 0.085;

          // Domain-warped swirling smoke
          vec2 q = vec2(
            fbm(uv * 1.6 + vec2(0.0, -t * 0.9)),
            fbm(uv * 1.6 + vec2(5.2, -t * 0.7))
          );
          vec2 r = vec2(
            fbm(uv * 2.2 + 2.4 * q + vec2(1.7, -t * 1.2)),
            fbm(uv * 2.2 + 2.4 * q + vec2(8.3, -t * 0.95))
          );
          float f = fbm(uv * 1.9 + 2.1 * r);

          float smokeMask = smoothstep(0.28, 0.86, f);

          // Dark charcoal smoke with subtle crimson-amber undertone near bottom & edges
          vec3 baseSmoke = vec3(0.14, 0.14, 0.17);
          vec3 crimsonWisp = vec3(0.28, 0.05, 0.06);
          vec3 smokeColor = mix(baseSmoke, crimsonWisp, smoothstep(0.45, 0.92, q.x) * 0.52);

          float alpha = smokeMask * 0.42;

          if (uIsLight > 0.5) {
            smokeColor = mix(vec3(0.75, 0.82, 0.88), vec3(0.55, 0.18, 0.2), smoothstep(0.5, 0.9, q.x) * 0.28);
            alpha = smokeMask * 0.22;
          }

          gl_FragColor = vec4(smokeColor, alpha);
        }
      `,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.scene.add(this.mesh);
  }

  setTheme(theme) {
    if (!this.material) return;
    this.material.uniforms.uIsLight.value = theme === 'light' ? 1.0 : 0.0;
  }

  setScrollVelocity(v) {
    this.scrollOffset += v * 0.00045;
  }

  bindEvents() {
    window.addEventListener('pointermove', (e) => {
      this.targetMouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      this.targetMouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    });

    window.addEventListener('resize', () => {
      if (!this.renderer || !this.material) return;
      this.renderer.setSize(
        Math.max(1, Math.floor(window.innerWidth * this.renderScale)),
        Math.max(1, Math.floor(window.innerHeight * this.renderScale)),
        false
      );
      this.material.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    });
  }

  animate = () => {
    requestAnimationFrame(this.animate);
    if (document.hidden || !this.renderer || !this.material) return;

    this.mouse.lerp(this.targetMouse, 0.04);
    this.material.uniforms.uMouse.value.copy(this.mouse);
    this.material.uniforms.uScroll.value = this.scrollOffset;
    if (!this.prefersReducedMotion) {
      this.material.uniforms.uTime.value = this.clock.getElapsedTime();
    }

    this.renderer.render(this.scene, this.camera);
  };
}

/**
 * Viscous crimson blood-drip background canvas.
 * Pools subtly along the top edge and drips down organically with glossy specular
 * highlights and occasional falling droplets.
 */
export class BloodDripCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    if (!this.canvas) return;

    this.ctx = this.canvas.getContext('2d');
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.streams = [];
    this.fallingDrops = [];

    this.resize();
    this.initStreams();
    window.addEventListener('resize', () => {
      this.resize();
      this.initStreams();
    });

    this.animate();
  }

  resize() {
    // Cap DPR to 1 for crisp soft rivulets with up to 4x less fill work on HiDPI screens
    const dpr = 1;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  initStreams() {
    const count = Math.max(14, Math.floor(this.width / 68));
    this.streams = [];
    this.fallingDrops = [];

    for (let i = 0; i < count; i++) {
      const x = ((i + 0.35 + Math.random() * 0.45) / count) * this.width;
      const maxLen = this.height * (0.18 + Math.random() * 0.56);
      this.streams.push({
        x,
        width: 2.2 + Math.random() * 4.4,
        length: 14 + Math.random() * (maxLen * 0.45),
        maxLength: maxLen,
        speed: 0.16 + Math.random() * 0.38,
        wobblePhase: Math.random() * Math.PI * 2,
        pauseTimer: 0,
        alpha: 0.45 + Math.random() * 0.35,
      });
    }
  }

  spawnFallingDrop(x, y, radius) {
    if (this.fallingDrops.length > 26) return;
    this.fallingDrops.push({
      x,
      y,
      vy: 0.9 + Math.random() * 1.1,
      radius: Math.max(1.8, radius * 0.68),
      alpha: 0.85,
    });
  }

  animate = () => {
    requestAnimationFrame(this.animate);
    if (document.hidden) return;
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, this.width, this.height);

    // Subtle dark crimson pool along the top ceiling edge
    const topPoolGrad = ctx.createLinearGradient(0, 0, 0, 26);
    topPoolGrad.addColorStop(0, 'rgba(110, 4, 8, 0.72)');
    topPoolGrad.addColorStop(0.5, 'rgba(85, 3, 6, 0.35)');
    topPoolGrad.addColorStop(1, 'rgba(60, 0, 0, 0)');
    ctx.fillStyle = topPoolGrad;
    ctx.fillRect(0, 0, this.width, 26);

    // Update & draw viscous blood rivulets
    for (const s of this.streams) {
      if (!this.prefersReducedMotion) {
        if (s.pauseTimer > 0) {
          s.pauseTimer--;
        } else {
          s.length += s.speed;
          if (s.length >= s.maxLength) {
            this.spawnFallingDrop(s.x, s.length, s.width);
            s.length = 8 + Math.random() * 22;
            s.maxLength = this.height * (0.18 + Math.random() * 0.58);
            s.speed = 0.16 + Math.random() * 0.38;
            s.pauseTimer = 35 + Math.floor(Math.random() * 80);
          }
        }
      }

      const tipY = s.length;
      const tipR = s.width * 0.92;

      const grad = ctx.createLinearGradient(s.x, 0, s.x, tipY);
      grad.addColorStop(0, `rgba(92, 3, 7, ${s.alpha * 0.85})`);
      grad.addColorStop(0.65, `rgba(148, 8, 14, ${s.alpha})`);
      grad.addColorStop(1, `rgba(186, 14, 20, ${Math.min(0.95, s.alpha + 0.15)})`);

      // Main viscous trail
      ctx.beginPath();
      ctx.moveTo(s.x - s.width * 0.55, 0);
      const midY = tipY * 0.55;
      const sway = Math.sin(s.wobblePhase + tipY * 0.015) * 1.8;
      ctx.quadraticCurveTo(s.x - s.width * 0.35 + sway, midY, s.x - s.width * 0.28, tipY - tipR * 0.4);
      ctx.lineTo(s.x + s.width * 0.28, tipY - tipR * 0.4);
      ctx.quadraticCurveTo(s.x + s.width * 0.35 + sway, midY, s.x + s.width * 0.55, 0);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Bulbous droplet tip
      ctx.beginPath();
      ctx.ellipse(s.x, tipY, tipR, tipR * 1.28, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(165, 10, 16, ${Math.min(0.95, s.alpha + 0.15)})`;
      ctx.fill();

      // Tiny glossy specular glint on the droplet
      ctx.beginPath();
      ctx.ellipse(s.x - tipR * 0.28, tipY - tipR * 0.22, tipR * 0.22, tipR * 0.4, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 165, 165, ${s.alpha * 0.48})`;
      ctx.fill();
    }

    // Update & draw detached falling blood droplets
    for (let i = this.fallingDrops.length - 1; i >= 0; i--) {
      const d = this.fallingDrops[i];
      if (!this.prefersReducedMotion) {
        d.vy += 0.085;
        d.y += d.vy;
        d.alpha *= 0.992;
      }

      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.radius, d.radius * 1.55, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(176, 12, 18, ${d.alpha})`;
      ctx.fill();

      if (d.y > this.height + 20 || d.alpha < 0.04) {
        this.fallingDrops.splice(i, 1);
      }
    }
  };
}
