// Fluid passes adapted from the supplied React Bits SplashCursor source.
const createSplashCursor = (() => {
  const VERTEX = `#version 300 es
  precision highp float;
  in vec2 aPosition;
  uniform vec2 texelSize;
  out vec2 vUv;
  out vec2 vL;
  out vec2 vR;
  out vec2 vT;
  out vec2 vB;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    vL = vUv - vec2(texelSize.x, 0.0);
    vR = vUv + vec2(texelSize.x, 0.0);
    vT = vUv + vec2(0.0, texelSize.y);
    vB = vUv - vec2(0.0, texelSize.y);
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }`;

  const HEADER = `#version 300 es
  precision highp float;
  precision highp sampler2D;
  in vec2 vUv;
  in vec2 vL;
  in vec2 vR;
  in vec2 vT;
  in vec2 vB;
  out vec4 outColor;
  `;

  const SHADERS = {
    copy: `uniform sampler2D uTexture;
  void main() {
    outColor = texture(uTexture, vUv);
  }`,
    clear: `uniform sampler2D uTexture;
  uniform float value;
  void main() {
    outColor = value * texture(uTexture, vUv);
  }`,
    splat: `uniform sampler2D uTarget;
  uniform float aspectRatio;
  uniform vec3 color;
  uniform vec2 pointA;
  uniform vec2 pointB;
  uniform float radius;
  void main() {
    vec2 scale = vec2(aspectRatio, 1.0);
    vec2 pa = (vUv - pointA) * scale;
    vec2 ba = (pointB - pointA) * scale;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-9), 0.0, 1.0);
    vec2 d = pa - ba * h;
    vec3 base = texture(uTarget, vUv).xyz;
    outColor = vec4(base + exp(-dot(d, d) / radius) * color, 1.0);
  }`,
    burst: `uniform sampler2D uTarget;
  uniform float aspectRatio;
  uniform vec2 point;
  uniform float radius;
  uniform float strength;
  uniform float seed;
  void main() {
    vec2 d = (vUv - point) * vec2(aspectRatio, 1.0);
    float distance = length(d);
    vec2 direction = d / max(distance, 0.00001);
    float angle = atan(d.y, d.x);
    float petals = 0.78 + 0.22 * sin(angle * 5.0 + seed) * sin(angle * 3.0 - seed * 1.7);
    vec2 twist = vec2(-direction.y, direction.x) * 0.3 * sin(angle * 4.0 + seed * 2.3);
    float falloff = exp(-dot(d, d) / radius) * distance / sqrt(radius);
    outColor = vec4(texture(uTarget, vUv).xy + (direction * petals + twist) * falloff * strength, 0.0, 1.0);
  }`,
    crown: `uniform sampler2D uTarget;
  uniform float aspectRatio;
  uniform vec2 point;
  uniform float radius;
  uniform vec3 colorA;
  uniform vec3 colorB;
  uniform float seed;
  void main() {
    vec2 d = (vUv - point) * vec2(aspectRatio, 1.0);
    vec3 ink = exp(-dot(d, d) / (radius * 0.45)) * colorA;
    for (int i = 0; i < 7; i++) {
      float index = float(i);
      float angle = seed + index * 0.8975979 + sin(seed * 3.0 + index * 1.9) * 0.35;
      float reach = sqrt(radius) * (0.75 + 0.45 * fract(sin(seed * 7.1 + index * 3.7) * 43.7));
      float drop = radius * (0.08 + 0.12 * fract(sin(seed * 2.9 + index * 5.3) * 31.9));
      vec2 q = d - vec2(cos(angle), sin(angle)) * reach;
      ink += exp(-dot(q, q) / drop) * mix(colorA, colorB, fract(index * 0.37 + 0.2));
    }
    outColor = vec4(texture(uTarget, vUv).xyz + ink, 1.0);
  }`,
    advection: `uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 texelSize;
  uniform float dt;
  uniform float dissipation;
  void main() {
    vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * texelSize;
    outColor = texture(uSource, coord) / (1.0 + dissipation * dt);
  }`,
    divergence: `uniform sampler2D uVelocity;
  void main() {
    float L = texture(uVelocity, vL).x;
    float R = texture(uVelocity, vR).x;
    float T = texture(uVelocity, vT).y;
    float B = texture(uVelocity, vB).y;
    vec2 C = texture(uVelocity, vUv).xy;
    if (vL.x < 0.0) L = -C.x;
    if (vR.x > 1.0) R = -C.x;
    if (vT.y > 1.0) T = -C.y;
    if (vB.y < 0.0) B = -C.y;
    outColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
  }`,
    curl: `uniform sampler2D uVelocity;
  void main() {
    float L = texture(uVelocity, vL).y;
    float R = texture(uVelocity, vR).y;
    float T = texture(uVelocity, vT).x;
    float B = texture(uVelocity, vB).x;
    outColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
  }`,
    vorticity: `uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform float curl;
  uniform float dt;
  void main() {
    float L = texture(uCurl, vL).x;
    float R = texture(uCurl, vR).x;
    float T = texture(uCurl, vT).x;
    float B = texture(uCurl, vB).x;
    float C = texture(uCurl, vUv).x;
    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= curl * C;
    force.y *= -1.0;
    vec2 velocity = texture(uVelocity, vUv).xy + force * dt;
    outColor = vec4(clamp(velocity, -1000.0, 1000.0), 0.0, 1.0);
  }`,
    pressure: `uniform sampler2D uPressure;
  uniform sampler2D uDivergence;
  void main() {
    float L = texture(uPressure, vL).x;
    float R = texture(uPressure, vR).x;
    float T = texture(uPressure, vT).x;
    float B = texture(uPressure, vB).x;
    float divergence = texture(uDivergence, vUv).x;
    outColor = vec4((L + R + B + T - divergence) * 0.25, 0.0, 0.0, 1.0);
  }`,
    gradient: `uniform sampler2D uPressure;
  uniform sampler2D uVelocity;
  void main() {
    float L = texture(uPressure, vL).x;
    float R = texture(uPressure, vR).x;
    float T = texture(uPressure, vT).x;
    float B = texture(uPressure, vB).x;
    vec2 velocity = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
    outColor = vec4(velocity, 0.0, 1.0);
  }`,
    display: `uniform sampler2D uTexture;
  void main() {
    float density = texture(uTexture, vUv).r;
    float dx = texture(uTexture, vR).r - texture(uTexture, vL).r;
    float dy = texture(uTexture, vT).r - texture(uTexture, vB).r;
    vec3 normal = normalize(vec3(-dx * 17.0, -dy * 17.0, 1.0));
    vec3 light = normalize(vec3(-0.62, 0.72, 0.4));
    float rim = pow(max(dot(normal, light), 0.0), 4.0);
    float body = smoothstep(0.045, 0.47, density);
    vec3 color = mix(vec3(0.18, 0.048, 0.025), vec3(0.46, 0.19, 0.092), body);
    color += rim * vec3(0.39, 0.24, 0.13);
    float alpha = smoothstep(0.015, 0.19, density);
    outColor = vec4(color * alpha, alpha);
  }`
  };

  return function createSplashCursor(canvas) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false
    });
    if (!gl) return null;
    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('EXT_color_buffer_half_float');
    const parallel = gl.getExtension('KHR_parallel_shader_compile');

    const renderable = (internal, format) => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, 4, 4, 0, format, gl.HALF_FLOAT, null);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(texture);
      return complete;
    };
    const rgba = { internal: gl.RGBA16F, format: gl.RGBA };
    if (!renderable(rgba.internal, rgba.format)) return null;
    const rg = renderable(gl.RG16F, gl.RG) ? { internal: gl.RG16F, format: gl.RG } : rgba;
    const r = renderable(gl.R16F, gl.RED) ? { internal: gl.R16F, format: gl.RED } : rg;

    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const vertex = compile(gl.VERTEX_SHADER, VERTEX);
    const programs = {};
    Object.entries(SHADERS).forEach(([name, body]) => {
      const fragment = compile(gl.FRAGMENT_SHADER, HEADER + body);
      const program = gl.createProgram();
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.bindAttribLocation(program, 0, 'aPosition');
      gl.linkProgram(program);
      gl.deleteShader(fragment);
      programs[name] = { program, uniforms: {} };
    });
    gl.deleteShader(vertex);

    let ready = false;
    let broken = false;

    const complete = () =>
      !parallel ||
      Object.values(programs).every(item => gl.getProgramParameter(item.program, parallel.COMPLETION_STATUS_KHR));

    const finish = () => {
      if (!complete()) return false;
      Object.values(programs).forEach(item => {
        if (!gl.getProgramParameter(item.program, gl.LINK_STATUS)) broken = true;
        const count = gl.getProgramParameter(item.program, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < count; i++) {
          const info = gl.getActiveUniform(item.program, i);
          if (info) item.uniforms[info.name] = gl.getUniformLocation(item.program, info.name);
        }
      });
      ready = true;
      return true;
    };

    const buffer = gl.createBuffer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const targets = new Set();

    const retire = () => {
      if (gl.isContextLost()) return;
      if (!ready && !complete()) {
        requestAnimationFrame(retire);
        return;
      }
      Object.values(programs).forEach(item => gl.deleteProgram(item.program));
    };

    const release = () => {
      if (gl.isContextLost()) return;
      targets.forEach(target => {
        gl.deleteFramebuffer(target.fbo);
        gl.deleteTexture(target.texture);
      });
      targets.clear();
      retire();
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
    };

    if (!parallel) finish();
    if (broken) {
      release();
      return null;
    }

    const use = name => {
      const item = programs[name];
      gl.useProgram(item.program);
      return item.uniforms;
    };

    const blit = target => {
      if (target) {
        gl.viewport(0, 0, target.width, target.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      } else {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const createTarget = (width, height, format, filter) => {
      gl.activeTexture(gl.TEXTURE0);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, format.internal, width, height, 0, format.format, gl.HALF_FLOAT, null);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const target = {
        texture,
        fbo,
        width,
        height,
        texelX: 1 / width,
        texelY: 1 / height,
        attach: unit => {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          return unit;
        }
      };
      targets.add(target);
      return target;
    };

    const destroyTarget = target => {
      if (!target) return;
      gl.deleteFramebuffer(target.fbo);
      gl.deleteTexture(target.texture);
      targets.delete(target);
    };

    const reshape = (target, width, height, format) => {
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, format.internal, width, height, 0, format.format, gl.HALF_FLOAT, null);
      target.width = width;
      target.height = height;
      target.texelX = 1 / width;
      target.texelY = 1 / height;
    };

    const createDouble = (width, height, format, filter) => {
      const pair = {
        read: createTarget(width, height, format, filter),
        write: createTarget(width, height, format, filter),
        width,
        height,
        texelX: 1 / width,
        texelY: 1 / height,
        swap: () => {
          const current = pair.read;
          pair.read = pair.write;
          pair.write = current;
        }
      };
      return pair;
    };

    const resizeDouble = (pair, width, height, format, filter, keep) => {
      if (keep) {
        const next = createTarget(width, height, format, filter);
        const u = use('copy');
        gl.uniform1i(u.uTexture, pair.read.attach(0));
        blit(next);
        destroyTarget(pair.read);
        pair.read = next;
      } else {
        reshape(pair.read, width, height, format);
      }
      reshape(pair.write, width, height, format);
      pair.width = width;
      pair.height = height;
      pair.texelX = 1 / width;
      pair.texelY = 1 / height;
    };

    const resolution = base => {
      const width = gl.drawingBufferWidth;
      const height = gl.drawingBufferHeight;
      const aspect = Math.max(width, height) / Math.max(1, Math.min(width, height));
      const short = Math.round(base);
      const long = Math.round(base * aspect);
      return width > height ? { width: long, height: short } : { width: short, height: long };
    };

    const fit = () => {
      const area = canvas.clientWidth * canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(1050000 / Math.max(1, area)));
      const width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
    };

    const sizes = () => {
      const shortSide = Math.min(gl.drawingBufferWidth, gl.drawingBufferHeight);
      return { sim: resolution(64), ink: resolution(Math.max(64, Math.min(360, shortSide))) };
    };

    fit();
    const initial = sizes();
    const dye = createDouble(initial.ink.width, initial.ink.height, rgba, gl.LINEAR);
    const velocity = createDouble(initial.sim.width, initial.sim.height, rg, gl.LINEAR);
    const pressure = createDouble(initial.sim.width, initial.sim.height, r, gl.NEAREST);
    const divergence = createTarget(initial.sim.width, initial.sim.height, r, gl.NEAREST);
    const curl = createTarget(initial.sim.width, initial.sim.height, r, gl.NEAREST);

    const resize = () => {
      fit();
      const next = sizes();
      if (dye.width !== next.ink.width || dye.height !== next.ink.height) {
        resizeDouble(dye, next.ink.width, next.ink.height, rgba, gl.LINEAR, true);
      }
      if (velocity.width !== next.sim.width || velocity.height !== next.sim.height) {
        resizeDouble(velocity, next.sim.width, next.sim.height, rg, gl.LINEAR, true);
        resizeDouble(pressure, next.sim.width, next.sim.height, r, gl.NEAREST, false);
        reshape(divergence, next.sim.width, next.sim.height, r);
        reshape(curl, next.sim.width, next.sim.height, r);
      }
    };

    const radiusFor = scale => {
      const aspect = canvas.width / canvas.height;
      return ((0.14 * scale) / 100) * (aspect > 1 ? aspect : 1);
    };

    const splat = (ax, ay, bx, by, vx, vy, color, radius) => {
      const u = use('splat');
      gl.uniform1i(u.uTarget, velocity.read.attach(0));
      gl.uniform1f(u.aspectRatio, canvas.width / canvas.height);
      gl.uniform2f(u.pointA, ax, ay);
      gl.uniform2f(u.pointB, bx, by);
      gl.uniform3f(u.color, vx, vy, 0);
      gl.uniform1f(u.radius, radius);
      blit(velocity.write);
      velocity.swap();
      gl.uniform1i(u.uTarget, dye.read.attach(0));
      gl.uniform3f(u.color, color[0], color[1], color[2]);
      blit(dye.write);
      dye.swap();
    };

    const burst = (x, y) => {
      const seed = Math.random() * Math.PI * 2;
      const aspect = canvas.width / canvas.height;
      let u = use('burst');
      gl.uniform1i(u.uTarget, velocity.read.attach(0));
      gl.uniform1f(u.aspectRatio, aspect);
      gl.uniform2f(u.point, x, y);
      gl.uniform1f(u.radius, radiusFor(2));
      gl.uniform1f(u.strength, 540);
      gl.uniform1f(u.seed, seed);
      blit(velocity.write);
      velocity.swap();
      u = use('crown');
      gl.uniform1i(u.uTarget, dye.read.attach(0));
      gl.uniform1f(u.aspectRatio, aspect);
      gl.uniform2f(u.point, x, y);
      gl.uniform1f(u.radius, radiusFor(1.1));
      gl.uniform3f(u.colorA, 0.85, 0, 0);
      gl.uniform3f(u.colorB, 0.65, 0, 0);
      gl.uniform1f(u.seed, seed);
      blit(dye.write);
      dye.swap();
    };

    const step = dt => {
      gl.disable(gl.BLEND);

      let u = use('curl');
      gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
      gl.uniform1i(u.uVelocity, velocity.read.attach(0));
      blit(curl);

      u = use('vorticity');
      gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
      gl.uniform1i(u.uVelocity, velocity.read.attach(0));
      gl.uniform1i(u.uCurl, curl.attach(1));
      gl.uniform1f(u.curl, 13);
      gl.uniform1f(u.dt, dt);
      blit(velocity.write);
      velocity.swap();

      u = use('divergence');
      gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
      gl.uniform1i(u.uVelocity, velocity.read.attach(0));
      blit(divergence);

      u = use('clear');
      gl.uniform1i(u.uTexture, pressure.read.attach(0));
      gl.uniform1f(u.value, 0.1);
      blit(pressure.write);
      pressure.swap();

      u = use('pressure');
      gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
      gl.uniform1i(u.uDivergence, divergence.attach(0));
      for (let i = 0; i < 9; i++) {
        gl.uniform1i(u.uPressure, pressure.read.attach(1));
        blit(pressure.write);
        pressure.swap();
      }

      u = use('gradient');
      gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
      gl.uniform1i(u.uPressure, pressure.read.attach(0));
      gl.uniform1i(u.uVelocity, velocity.read.attach(1));
      blit(velocity.write);
      velocity.swap();

      u = use('advection');
      gl.uniform2f(u.texelSize, velocity.texelX, velocity.texelY);
      gl.uniform1i(u.uVelocity, velocity.read.attach(0));
      gl.uniform1i(u.uSource, velocity.read.attach(0));
      gl.uniform1f(u.dt, dt);
      gl.uniform1f(u.dissipation, 4.2);
      blit(velocity.write);
      velocity.swap();

      gl.uniform1i(u.uVelocity, velocity.read.attach(0));
      gl.uniform1i(u.uSource, dye.read.attach(1));
      gl.uniform1f(u.dissipation, 4.8);
      blit(dye.write);
      dye.swap();
    };

    let previous = null;
    let pending = null;
    let press = null;
    let activity = -Infinity;
    let lastFrame = 0;

    function pointFrom(event) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: (event.clientX - rect.left) / rect.width,
        y: 1 - (event.clientY - rect.top) / rect.height,
      };
    }

    function clear() {
      previous = pending = press = null;
      activity = -Infinity;
      lastFrame = 0;
      if (gl.isContextLost()) return;
      gl.clearColor(0, 0, 0, 0);
      targets.forEach(({ fbo }) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.clear(gl.COLOR_BUFFER_BIT);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }

    return {
      move(event) { pending = pointFrom(event); },
      splash(event) { press = pointFrom(event); },
      release() { previous = pending = null; },
      clear,
      draw(now) {
        if (gl.isContextLost()) return false;
        if (!ready && !finish()) return Boolean(pending || press);
        if (broken) {
          release();
          return null;
        }
        if (pending || press) activity = now;
        if (now - activity > 1580) {
          if (lastFrame) clear();
          return false;
        }

        resize();
        const dt = lastFrame ? Math.min(Math.max((now - lastFrame) / 1000, .001), .034) : 1 / 60;
        lastFrame = now;
        if (pending) {
          const from = previous ?? pending;
          const aspect = canvas.width / canvas.height;
          const dx = pending.x - from.x;
          const dy = pending.y - from.y;
          const length = Math.hypot(dx * aspect, dy);
          const start = length > .36 ? pending : from;
          const amount = .41 / Math.sqrt(1 + length * 17);
          splat(start.x, start.y, pending.x, pending.y, (pending.x - start.x) * 2100,
            (pending.y - start.y) * 2100 / Math.max(1, aspect), [amount, 0, 0], radiusFor(1));
          previous = pending;
          pending = null;
        }
        if (press) {
          burst(press.x, press.y);
          press = null;
        }
        step(dt);
        const u = use('display');
        gl.uniform2f(u.texelSize, dye.texelX, dye.texelY);
        gl.uniform1i(u.uTexture, dye.read.attach(0));
        blit(null);
        return true;
      },
    };
  };
})();
