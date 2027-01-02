/**
 * Leaving midnight. As you scroll, the whole hero (name, blood, portrait) breaks
 * into small tiles that drift and settle into the next sentence. Scroll position
 * drives everything, so it also plays backwards and nothing renders when still.
 *
 * Each particle carries its own piece of the picture, so before it moves the
 * particles look identical to the real hero and the swap can't be seen.
 */
const VERTEX = `
attribute vec2 aFrom, aTo;
attribute vec3 aRand;
uniform vec2 uView;
uniform float uP, uTile, uDot;
varying vec2 vCell;
varying float vInk, vGlow;
float ease(float t) { return t * t * (3.0 - 2.0 * t); }
void main() {
  vec2 at = aFrom / uView;
  float wait = at.x * 0.16 + at.y * 0.12 + aRand.z * 0.14;
  float t = clamp((uP - wait) / 0.5, 0.0, 1.0);
  float loose = ease(clamp(t * 3.0, 0.0, 1.0));
  float air = sin(t * 3.14159);
  float reach = min(uView.x, uView.y);

  vec2 p = mix(aFrom, aTo, ease(clamp((t - 0.12) / 0.88, 0.0, 1.0)));
  vec2 f = at * vec2(7.0, 5.0);
  p += vec2(sin(f.y * 1.7 + t * 4.0) + sin(f.x + f.y), cos(f.x * 1.3 - t * 3.0) - 0.5) * air * reach * 0.1;
  p += (aRand.xy - 0.5) * air * reach * 0.42;

  vec2 clip = p / uView * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  float small = mix(uTile, max(2.0, uTile * (0.45 + aRand.x * aRand.x * 0.65)), loose);
  gl_PointSize = mix(small, uDot, ease(clamp(t * 3.0 - 2.0, 0.0, 1.0)));
  vCell = aFrom;
  vInk = ease(clamp((t - 0.3) / 0.5, 0.0, 1.0));
  vGlow = air * 0.9;
}`;
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uArt;
uniform vec2 uArtView;
uniform vec3 uInk;
uniform float uArtTile, uFade;
varying vec2 vCell;
varying float vInk, vGlow;
void main() {
  vec4 art = texture2D(uArt, (vCell + (gl_PointCoord - 0.5) * uArtTile) / uArtView);
  // Loose pieces catch a little light, or the dark jacket would vanish into the night
  art.rgb = min(art.rgb * (1.0 + vGlow), vec3(art.a));
  gl_FragColor = mix(art, vec4(uInk, 1.0), vInk) * uFade;
}`;

const clamp01 = (n) => Math.min(1, Math.max(0, n));

export function initHeroShatter() {
  const zone = document.getElementById('hero');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.WebGLRenderingContext) return null;

  const $ = (selector) => zone.querySelector(selector);
  const stage = $('.midnight');
  const canvas = $('#shatter-canvas');
  const portrait = $('#hero-portrait');
  const blood = $('#blood-canvas');
  const foot = $('.hero-foot');
  const dawn = $('.hero-dawn');
  const belief = $('.belief p');
  const letters = [...zone.querySelectorAll('.hero-line i')];
  const words = [...belief.querySelectorAll('span')];

  // Until this class is on, the two sections simply follow each other
  zone.classList.add('can-shatter');
  const giveUp = () => {
    zone.classList.remove('can-shatter', 'is-broken');
    for (const el of [foot, dawn, belief]) el.style.opacity = '';
    foot.inert = false;
    gl = null;
  };

  let gl = null;
  let u = {};
  let count = 0;
  let size = '';
  let shownLook = '';
  let p = 0;
  let raf = 0;
  let ready = false;

  const setup = () => {
    gl = canvas.getContext('webgl', { alpha: true, antialias: false });
    if (!gl) return false;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    for (const name of ['uView', 'uP', 'uTile', 'uDot', 'uArtView', 'uArtTile', 'uFade', 'uInk']) {
      u[name] = gl.getUniformLocation(program, name);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    [['aFrom', 2, 0], ['aTo', 2, 8], ['aRand', 3, 16]].forEach(([name, n, offset]) => {
      const loc = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 28, offset);
    });
    canvas.addEventListener('webglcontextlost', giveUp);
    return true;
  };

  const sheet = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const useFont = (ctx, style) => {
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
  };
  /** Which cells of a picture have something in them, as [x, y] in cells. */
  const filled = (art, cols, rows, tile, min) => {
    const tiny = sheet(cols, rows);
    const ctx = tiny.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(art, 0, 0, cols * tile, rows * tile, 0, 0, cols, rows);
    const { data } = ctx.getImageData(0, 0, cols, rows);
    const cells = [];
    for (let i = 0; i < cols * rows; i++) if (data[i * 4 + 3] > min) cells.push([i % cols, Math.floor(i / cols)]);
    return cells;
  };

  /** Photograph the hero and the sentence, then pair every tile with a place in the sentence. */
  const capture = () => {
    const box = stage.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 2, 4096 / box.width);
    const w = Math.round(box.width * dpr);
    const h = Math.round(box.height * dpr);
    // Even, so tiles land exactly on device pixels
    const tile = Math.max(4, Math.round(Math.sqrt((w * h) / 110000) / 2) * 2);
    const cols = Math.ceil(w / tile);
    const rows = Math.ceil(h / tile);

    const art = sheet(w, h);
    let ctx = art.getContext('2d');
    ctx.scale(dpr, dpr);
    for (const line of letters) {
      const style = getComputedStyle(line);
      useFont(ctx, style);
      const m = ctx.measureText(line.textContent);
      const parent = line.offsetParent.getBoundingClientRect();
      const x = parent.left - box.left + line.offsetLeft;
      const y = parent.top - box.top + line.offsetTop;
      const glyph = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
      const ink = ctx.createLinearGradient(0, y, 0, y + line.offsetHeight);
      ink.addColorStop(0.7, getComputedStyle(belief).color);
      ink.addColorStop(0.9, '#c81e22');
      ctx.fillStyle = ink;
      ctx.fillText(line.textContent, x, y + (line.offsetHeight - glyph) / 2 + m.fontBoundingBoxAscent);
    }
    if (blood.width) ctx.drawImage(blood, 0, 0, box.width, box.height);
    const pic = portrait.getBoundingClientRect();
    const figure = sheet(Math.round(pic.width * dpr), Math.round(pic.height * dpr));
    const fc = figure.getContext('2d');
    if (portrait.width || portrait.naturalWidth) fc.drawImage(portrait, 0, 0, figure.width, figure.height);
    if (pic.bottom < box.bottom - 4) {
      // On phones the text covers his lower edge. It fades first, so soften that edge.
      const fade = fc.createLinearGradient(0, figure.height * 0.78, 0, figure.height);
      fade.addColorStop(0, 'transparent');
      fade.addColorStop(1, '#000');
      fc.globalCompositeOperation = 'destination-out';
      fc.fillStyle = fade;
      fc.fillRect(0, 0, figure.width, figure.height);
    }
    if (figure.width && figure.height) ctx.drawImage(figure, pic.left - box.left, pic.top - box.top, pic.width, pic.height);

    const text = sheet(w, h);
    ctx = text.getContext('2d');
    ctx.scale(dpr, dpr);
    useFont(ctx, getComputedStyle(belief));
    const ascent = ctx.measureText('M').fontBoundingBoxAscent;
    for (const word of words) {
      const r = word.getBoundingClientRect();
      ctx.fillText(word.textContent, r.left - box.left, r.top - box.top + ascent);
    }

    const from = filled(art, cols, rows, tile, 2);
    const dot = Math.max(2, tile / 2);
    const to = filled(text, Math.ceil(w / dot), Math.ceil(h / dot), dot, 110);
    if (!from.length || !to.length) return false;
    // Left goes left and right goes right, loosely, so the cloud flows instead of crossing itself
    const byX = (cells, spread) =>
      cells.map((c) => [c[0] + (Math.random() - 0.5) * spread, c]).sort((a, b) => a[0] - b[0]).map((c) => c[1]);
    const a = byX(from, cols * 0.2);
    const b = byX(to, (w / dot) * 0.02);
    const data = new Float32Array(a.length * 7);
    a.forEach((cell, i) => {
      const goal = b[Math.floor((i / a.length) * b.length)];
      data.set(
        [(cell[0] + 0.5) * tile, (cell[1] + 0.5) * tile, (goal[0] + 0.5) * dot, (goal[1] + 0.5) * dot, Math.random(), Math.random(), Math.random()],
        i * 7
      );
    });
    count = a.length;

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.uniform2f(u.uView, w, h);
    gl.uniform2f(u.uArtView, w, h);
    gl.uniform3fv(u.uInk, getComputedStyle(belief).color.match(/[\d.]+/g).slice(0, 3).map((n) => n / 255));
    gl.uniform1f(u.uTile, tile);
    gl.uniform1f(u.uArtTile, tile);
    gl.uniform1f(u.uDot, dot + 0.5);
    size = `${stage.offsetWidth}x${stage.offsetHeight}`;
    shownLook = look();
    return true;
  };

  const look = () => [portrait.currentSrc, blood.dataset.state, document.documentElement.dataset.palette].join();
  const isFresh = () =>
    size === `${stage.offsetWidth}x${stage.offsetHeight}` && shownLook === look();

  const paint = () => {
    const broken = p > 0.001;
    if (broken && !zone.classList.contains('is-broken') && !isFresh() && !capture()) return;
    const arrived = clamp01((p - 0.86) / 0.1);
    if (broken) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (arrived < 1) {
        gl.uniform1f(u.uP, p);
        gl.uniform1f(u.uFade, 1 - arrived);
        gl.drawArrays(gl.POINTS, 0, count);
      }
    }
    zone.classList.toggle('is-broken', broken);
    foot.style.opacity = broken ? 1 - clamp01(p / 0.14) : '';
    foot.inert = p > 0.1;
    dawn.style.opacity = clamp01((p - 0.2) / 0.6);
    belief.style.opacity = clamp01((p - 0.82) / 0.1);
  };

  const goal = () => {
    const r = zone.getBoundingClientRect();
    return clamp01(-r.top / Math.max(1, r.height - stage.offsetHeight));
  };
  const step = () => {
    raf = 0;
    if (!ready || !gl) return;
    const target = goal();
    const gap = target - p;
    // A short glide evens out mouse-wheel and touch steps
    p = Math.abs(gap) < 0.0008 ? target : p + gap * 0.22;
    paint();
    if (p !== target) raf = requestAnimationFrame(step);
  };
  const wake = () => {
    if (!raf && ready && (p !== goal() || p === 0)) raf = requestAnimationFrame(step);
  };

  addEventListener('scroll', wake, { passive: true });
  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!ready || !gl || isFresh()) return;
      if (capture()) paint();
    }, 150);
  });

  addEventListener('palettechange', () => {
    if (ready && gl && p > 0 && capture()) paint();
  });

  return {
    /** Get everything ready while the visitor is still looking at the hero. */
    async prepare() {
      if (ready || !zone.classList.contains('can-shatter')) return;
      await Promise.all([document.fonts.ready, portrait.decode().catch(() => {})]);
      if (!setup() || !capture()) return giveUp();
      ready = true;
      wake();
    },
  };
}
