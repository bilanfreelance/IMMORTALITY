/* IMMORTALITY — hero WebGL: liquid displacement + RGB split following the cursor,
   and a slow "living" flow on the lime ribbon. Pure WebGL1, no dependencies.
   At rest (no mouse movement) it renders the image 1:1 with the <img> it replaces. */
(function () {
  'use strict';

  const VERT = `
    attribute vec2 p;
    varying vec2 vUv;
    void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

  const FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes, uImg, uMouse;
    uniform float uTime, uForce, uFlow;
    uniform vec2 uVel;

    vec2 cover(vec2 uv){
      float rs = uRes.x / uRes.y, ri = uImg.x / uImg.y;
      vec2 s = rs > ri ? vec2(1., ri / rs) : vec2(rs / ri, 1.);
      return (uv - .5) * s + .5;
    }
    float limeMask(vec3 c){ return clamp((c.g - c.b) * 2.2 - .9, 0., 1.) * step(c.b, .45); }

    void main(){
      vec2 uv = vUv; uv.y = 1. - uv.y;
      vec2 asp = vec2(uRes.x / uRes.y, 1.);
      vec2 m = uMouse;
      float d = distance(uv * asp, m * asp);
      float infl = smoothstep(.42, 0., d) * uForce;

      // ripple + push along velocity
      vec2 dir = normalize(uv - m + 1e-4);
      float wave = sin(d * 38. - uTime * 6.) * .5 + .5;
      vec2 disp = dir * infl * .018 * wave + uVel * infl * .06;

      vec2 tuv = cover(uv + disp);
      vec4 base = texture2D(uTex, tuv);

      // living ribbon: liquid flow only where the image is lime
      float lm = limeMask(base.rgb / max(base.a, .001)) * uFlow;
      vec2 flow = vec2(sin(uv.y * 24. + uTime * 1.6), cos(uv.x * 18. - uTime * 1.2)) * .0028 * lm;
      tuv = cover(uv + disp + flow);

      float split = infl * .012 + lm * .0012;
      vec4 cr = texture2D(uTex, tuv + vec2(split, 0.));
      vec4 cg = texture2D(uTex, tuv);
      vec4 cb = texture2D(uTex, tuv - vec2(split, 0.));
      vec4 col = vec4(cr.r, cg.g, cb.b, max(max(cr.a, cg.a), cb.a));
      gl_FragColor = col; // premultiplied
    }`;

  function HeroGL(canvas, src) {
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(prog, n);
    const u = { res: U('uRes'), img: U('uImg'), mouse: U('uMouse'), time: U('uTime'), force: U('uForce'), vel: U('uVel'), flow: U('uFlow') };

    const state = { mx: .5, my: .5, tx: .5, ty: .5, vx: 0, vy: 0, force: 0, tForce: 0, running: false, ready: false, t0: performance.now() };
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform2f(u.img, img.naturalWidth, img.naturalHeight);
      state.ready = true; resize(); draw(); canvas.parentElement.classList.add('gl-ready'); document.documentElement.classList.add('gl-ready');
    };
    img.src = src;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      if (state.ready) draw();
    }
    function draw() {
      const t = (performance.now() - state.t0) / 1000;
      state.mx += (state.tx - state.mx) * .08; state.my += (state.ty - state.my) * .08;
      state.vx *= .9; state.vy *= .9;
      state.force += (state.tForce - state.force) * .06; state.tForce *= .965;
      gl.uniform2f(u.mouse, state.mx, state.my);
      gl.uniform2f(u.vel, state.vx, state.vy);
      gl.uniform1f(u.time, t);
      gl.uniform1f(u.force, state.force);
      gl.uniform1f(u.flow, 1);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function loop() { if (!state.running) return; draw(); requestAnimationFrame(loop); }

    const hero = canvas.closest('section');
    hero.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      state.vx += (x - state.tx) * .6; state.vy += (y - state.ty) * .6;
      state.tx = x; state.ty = y; state.tForce = Math.min(1, state.tForce + .08);
    });
    new IntersectionObserver(([en]) => { const v = en.isIntersecting; if (v && !state.running) { state.running = true; loop(); } else if (!v) state.running = false; }).observe(hero);
    window.addEventListener('resize', resize);
    return { resize };
  }

  window.HeroGL = HeroGL;
})();
