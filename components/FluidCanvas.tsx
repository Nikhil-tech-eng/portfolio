"use client";

import { useEffect, useRef } from "react";

const SIM_RESOLUTION = 128;
const DYE_RESOLUTION = 1024;
const DENSITY_DISSIPATION = 0.7;
const VELOCITY_DISSIPATION = 0.4;
const PRESSURE = 0.8;
const PRESSURE_ITERATIONS = 20;
const CURL = 2.8;
const SPLAT_RADIUS = 0.055;
const SPLAT_FORCE = 2800;
const SPLAT_COLOR_INTENSITY = 0.55;

type Target = {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
};

type DoubleTarget = {
  read: Target;
  write: Target;
  swap: () => void;
};

type PointerState = {
  active: boolean;
  x: number;
  y: number;
};

const vertexShader = `#version 300 es
  precision highp float;
  in vec2 aPosition;
  out vec2 vUv;
  void main () {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const advectionShader = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 uVelocityTexelSize;
  uniform float uDt;
  uniform float uDissipation;
  void main () {
    vec2 velocity = texture(uVelocity, vUv).xy;
    vec2 coord = clamp(vUv - uDt * velocity * uVelocityTexelSize, vec2(0.001), vec2(0.999));
    fragColor = texture(uSource, coord) / uDissipation;
  }
`;

const splatShader = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uTarget;
  uniform float uAspect;
  uniform vec2 uPoint;
  uniform vec3 uColor;
  uniform float uRadius;
  void main () {
    vec2 p = vUv - uPoint;
    p.x *= uAspect;
    vec3 splat = exp(-dot(p, p) / uRadius) * uColor;
    fragColor = texture(uTarget, vUv) + vec4(splat, 0.0);
  }
`;

const curlShader = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;
  void main () {
    float left = texture(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).y;
    float right = texture(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).y;
    float bottom = texture(uVelocity, vUv - vec2(0.0, uTexelSize.y)).x;
    float top = texture(uVelocity, vUv + vec2(0.0, uTexelSize.y)).x;
    fragColor = vec4(0.5 * (right - left - top + bottom), 0.0, 0.0, 1.0);
  }
`;

const vorticityShader = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform vec2 uTexelSize;
  uniform float uCurlStrength;
  uniform float uDt;
  void main () {
    float left = abs(texture(uCurl, vUv - vec2(uTexelSize.x, 0.0)).x);
    float right = abs(texture(uCurl, vUv + vec2(uTexelSize.x, 0.0)).x);
    float bottom = abs(texture(uCurl, vUv - vec2(0.0, uTexelSize.y)).x);
    float top = abs(texture(uCurl, vUv + vec2(0.0, uTexelSize.y)).x);
    float center = texture(uCurl, vUv).x;
    vec2 force = uCurlStrength * normalize(vec2(top - bottom, right - left) + 0.0001) * center;
    force.y *= -1.0;
    fragColor = vec4(texture(uVelocity, vUv).xy + force * uDt, 0.0, 1.0);
  }
`;

const divergenceShader = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;
  void main () {
    float left = texture(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).x;
    float right = texture(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).x;
    float bottom = texture(uVelocity, vUv - vec2(0.0, uTexelSize.y)).y;
    float top = texture(uVelocity, vUv + vec2(0.0, uTexelSize.y)).y;
    fragColor = vec4(0.5 * (right - left + top - bottom), 0.0, 0.0, 1.0);
  }
`;

const pressureShader = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;
  uniform vec2 uTexelSize;
  void main () {
    float left = texture(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float right = texture(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float bottom = texture(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    float top = texture(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float divergence = texture(uDivergence, vUv).x;
    fragColor = vec4((left + right + bottom + top - divergence) * 0.25, 0.0, 0.0, 1.0);
  }
`;

const gradientShader = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;
  void main () {
    float left = texture(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float right = texture(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float bottom = texture(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    float top = texture(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    vec2 velocity = texture(uVelocity, vUv).xy - vec2(right - left, top - bottom);
    fragColor = vec4(velocity, 0.0, 1.0);
  }
`;

const clearShader = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uTexture;
  uniform float uValue;
  void main () {
    fragColor = uValue * texture(uTexture, vUv);
  }
`;

const displayShader = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uTexture;
  void main () {
    vec3 color = clamp(texture(uTexture, vUv).rgb, 0.0, 1.0);
    float alpha = clamp(max(color.r, max(color.g, color.b)), 0.0, 1.0);
    fragColor = vec4(color, alpha);
  }
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const value = gl.createShader(type);
  if (!value) throw new Error("shader");
  gl.shaderSource(value, source);
  gl.compileShader(value);
  if (!gl.getShaderParameter(value, gl.COMPILE_STATUS)) {
    gl.deleteShader(value);
    throw new Error("shader");
  }
  return value;
}

function createProgram(gl: WebGL2RenderingContext, fragmentSource: string) {
  const value = gl.createProgram();
  if (!value) throw new Error("program");
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShader);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  gl.attachShader(value, vertex);
  gl.attachShader(value, fragment);
  gl.bindAttribLocation(value, 0, "aPosition");
  gl.linkProgram(value);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(value, gl.LINK_STATUS)) {
    gl.deleteProgram(value);
    throw new Error("program");
  }
  return value;
}

function getResolution(base: number, width: number, height: number) {
  const aspect = width / height;
  return aspect >= 1
    ? { width: Math.round(base * aspect), height: base }
    : { width: base, height: Math.round(base / aspect) };
}

function hsvToRgb(hue: number, saturation: number, value: number) {
  const i = Math.floor(hue * 6);
  const f = hue * 6 - i;
  const p = value * (1 - saturation);
  const q = value * (1 - f * saturation);
  const t = value * (1 - (1 - f) * saturation);
  switch (i % 6) {
    case 0: return [value, t, p] as const;
    case 1: return [q, value, p] as const;
    case 2: return [p, value, t] as const;
    case 3: return [p, q, value] as const;
    case 4: return [t, p, value] as const;
    default: return [value, p, q] as const;
  }
}

export function FluidCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    });
    if (!gl || !gl.getExtension("EXT_color_buffer_float") || !gl.getExtension("OES_texture_float_linear")) return;

    let frame = 0;
    let disposed = false;
    let lastTime = performance.now();
    let hue = 0.22;
    let velocity: DoubleTarget | null = null;
    let dye: DoubleTarget | null = null;
    let pressure: DoubleTarget | null = null;
    let divergence: Target | null = null;
    let curl: Target | null = null;
    const mouse: PointerState = { active: false, x: 0, y: 0 };
    const touch: PointerState = { active: false, x: 0, y: 0 };
    const programs: WebGLProgram[] = [];

    const makeProgram = (source: string) => {
      const value = createProgram(gl, source);
      programs.push(value);
      return value;
    };

    let advectionProgram: WebGLProgram;
    let splatProgram: WebGLProgram;
    let curlProgram: WebGLProgram;
    let vorticityProgram: WebGLProgram;
    let divergenceProgram: WebGLProgram;
    let pressureProgram: WebGLProgram;
    let gradientProgram: WebGLProgram;
    let clearProgram: WebGLProgram;
    let displayProgram: WebGLProgram;

    try {
      advectionProgram = makeProgram(advectionShader);
      splatProgram = makeProgram(splatShader);
      curlProgram = makeProgram(curlShader);
      vorticityProgram = makeProgram(vorticityShader);
      divergenceProgram = makeProgram(divergenceShader);
      pressureProgram = makeProgram(pressureShader);
      gradientProgram = makeProgram(gradientShader);
      clearProgram = makeProgram(clearShader);
      displayProgram = makeProgram(displayShader);
    } catch {
      programs.forEach((value) => gl.deleteProgram(value));
      return;
    }

    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    if (!vao || !buffer) {
      programs.forEach((value) => gl.deleteProgram(value));
      return;
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const createTarget = (width: number, height: number, internalFormat: number, format: number) => {
      const texture = gl.createTexture();
      const framebuffer = gl.createFramebuffer();
      if (!texture || !framebuffer) throw new Error("target");
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, format, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        gl.deleteTexture(texture);
        gl.deleteFramebuffer(framebuffer);
        throw new Error("framebuffer");
      }
      return { texture, framebuffer, width, height };
    };

    const createDoubleTarget = (width: number, height: number, internalFormat: number, format: number): DoubleTarget => {
      const target = {
        read: createTarget(width, height, internalFormat, format),
        write: createTarget(width, height, internalFormat, format),
        swap() {
          const current = target.read;
          target.read = target.write;
          target.write = current;
        },
      };
      return target;
    };

    const deleteTarget = (target: Target | null) => {
      if (!target) return;
      gl.deleteTexture(target.texture);
      gl.deleteFramebuffer(target.framebuffer);
    };

    const deleteDoubleTarget = (target: DoubleTarget | null) => {
      if (!target) return;
      deleteTarget(target.read);
      deleteTarget(target.write);
    };

    const deleteFluidTargets = () => {
      deleteDoubleTarget(velocity);
      deleteDoubleTarget(dye);
      deleteDoubleTarget(pressure);
      deleteTarget(divergence);
      deleteTarget(curl);
      velocity = null;
      dye = null;
      pressure = null;
      divergence = null;
      curl = null;
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(window.innerWidth * ratio));
      const height = Math.max(1, Math.floor(window.innerHeight * ratio));
      if (canvas.width === width && canvas.height === height && velocity) return;
      canvas.width = width;
      canvas.height = height;
      deleteFluidTargets();

      const sim = getResolution(SIM_RESOLUTION, width, height);
      const color = getResolution(DYE_RESOLUTION, width, height);
      velocity = createDoubleTarget(sim.width, sim.height, gl.RG16F, gl.RG);
      pressure = createDoubleTarget(sim.width, sim.height, gl.R16F, gl.RED);
      divergence = createTarget(sim.width, sim.height, gl.R16F, gl.RED);
      curl = createTarget(sim.width, sim.height, gl.R16F, gl.RED);
      dye = createDoubleTarget(color.width, color.height, gl.RGBA16F, gl.RGBA);
    };

    const uniform = (activeProgram: WebGLProgram, name: string) => gl.getUniformLocation(activeProgram, name);
    const bindTexture = (activeProgram: WebGLProgram, name: string, target: Target, unit: number) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      gl.uniform1i(uniform(activeProgram, name), unit);
    };
    const draw = (activeProgram: WebGLProgram, target: Target | null) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null);
      gl.viewport(0, 0, target?.width ?? canvas.width, target?.height ?? canvas.height);
      gl.useProgram(activeProgram);
    };
    const finishDraw = () => gl.drawArrays(gl.TRIANGLES, 0, 6);

    const addSplat = (x: number, y: number, dx: number, dy: number, color: readonly number[], radius: number) => {
      if (!velocity || !dye) return;
      draw(splatProgram, velocity.write);
      bindTexture(splatProgram, "uTarget", velocity.read, 0);
      gl.uniform1f(uniform(splatProgram, "uAspect"), canvas.width / canvas.height);
      gl.uniform2f(uniform(splatProgram, "uPoint"), x, y);
      gl.uniform3f(uniform(splatProgram, "uColor"), dx, dy, 0);
      gl.uniform1f(uniform(splatProgram, "uRadius"), radius);
      finishDraw();
      velocity.swap();

      draw(splatProgram, dye.write);
      bindTexture(splatProgram, "uTarget", dye.read, 0);
      gl.uniform1f(uniform(splatProgram, "uAspect"), canvas.width / canvas.height);
      gl.uniform2f(uniform(splatProgram, "uPoint"), x, y);
      gl.uniform3f(uniform(splatProgram, "uColor"), color[0], color[1], color[2]);
      gl.uniform1f(uniform(splatProgram, "uRadius"), radius);
      finishDraw();
      dye.swap();
    };

    const injectPointer = (pointer: PointerState, clientX: number, clientY: number) => {
      if (!pointer.active) {
        pointer.active = true;
        pointer.x = clientX;
        pointer.y = clientY;
        hue = (hue + 0.024) % 1;
        const rgb = hsvToRgb(hue, 0.85, 1);
        const viewportScale = window.innerWidth < 640 ? 0.75 : 1;
        addSplat(
          clientX / window.innerWidth,
          1 - clientY / window.innerHeight,
          0,
          0,
          [
            rgb[0] * SPLAT_COLOR_INTENSITY,
            rgb[1] * SPLAT_COLOR_INTENSITY,
            rgb[2] * SPLAT_COLOR_INTENSITY,
          ],
          (SPLAT_RADIUS / 100) * viewportScale * 0.65,
        );
        return;
      }

      const deltaX = clientX - pointer.x;
      const deltaY = clientY - pointer.y;
      const distance = Math.hypot(deltaX, deltaY);
      if (distance < 0.5) return;
      const steps = Math.min(4, Math.max(1, Math.ceil(distance / 32)));
      const segmentX = deltaX / steps;
      const segmentY = deltaY / steps;
      const speedScale = 1 + Math.min(distance / 180, 0.9);
      const viewportScale = window.innerWidth < 640 ? 0.75 : 1;
      const radius = (SPLAT_RADIUS / 100) * speedScale * viewportScale;

      for (let index = 1; index <= steps; index += 1) {
        const x = (pointer.x + segmentX * index) / window.innerWidth;
        const y = 1 - (pointer.y + segmentY * index) / window.innerHeight;
        hue = (hue + 0.024 + distance * 0.000035) % 1;
        const rgb = hsvToRgb(hue, 0.85, 1);
        const color = [
          rgb[0] * SPLAT_COLOR_INTENSITY,
          rgb[1] * SPLAT_COLOR_INTENSITY,
          rgb[2] * SPLAT_COLOR_INTENSITY,
        ] as const;
        addSplat(
          x,
          y,
          (segmentX / window.innerWidth) * SPLAT_FORCE,
          (-segmentY / window.innerHeight) * SPLAT_FORCE,
          color,
          radius,
        );
      }

      pointer.x = clientX;
      pointer.y = clientY;
    };

    const handleMouseMove = (event: MouseEvent) => injectPointer(mouse, event.clientX, event.clientY);
    const handleTouchMove = (event: TouchEvent) => {
      const point = event.touches[0];
      if (point) injectPointer(touch, point.clientX, point.clientY);
    };
    const resetMouse = () => { mouse.active = false; };
    const resetTouch = () => { touch.active = false; };
    const handleResize = () => {
      try {
        resize();
      } catch {
        canvas.style.display = "none";
        window.cancelAnimationFrame(frame);
      }
    };

    const step = (dt: number) => {
      if (!velocity || !dye || !pressure || !divergence || !curl) return;
      const texelX = 1 / velocity.read.width;
      const texelY = 1 / velocity.read.height;

      draw(advectionProgram, velocity.write);
      bindTexture(advectionProgram, "uVelocity", velocity.read, 0);
      bindTexture(advectionProgram, "uSource", velocity.read, 1);
      gl.uniform2f(uniform(advectionProgram, "uVelocityTexelSize"), texelX, texelY);
      gl.uniform1f(uniform(advectionProgram, "uDt"), dt);
      gl.uniform1f(uniform(advectionProgram, "uDissipation"), 1 + VELOCITY_DISSIPATION * dt);
      finishDraw();
      velocity.swap();

      draw(curlProgram, curl);
      bindTexture(curlProgram, "uVelocity", velocity.read, 0);
      gl.uniform2f(uniform(curlProgram, "uTexelSize"), texelX, texelY);
      finishDraw();

      draw(vorticityProgram, velocity.write);
      bindTexture(vorticityProgram, "uVelocity", velocity.read, 0);
      bindTexture(vorticityProgram, "uCurl", curl, 1);
      gl.uniform2f(uniform(vorticityProgram, "uTexelSize"), texelX, texelY);
      gl.uniform1f(uniform(vorticityProgram, "uCurlStrength"), CURL);
      gl.uniform1f(uniform(vorticityProgram, "uDt"), dt);
      finishDraw();
      velocity.swap();

      draw(divergenceProgram, divergence);
      bindTexture(divergenceProgram, "uVelocity", velocity.read, 0);
      gl.uniform2f(uniform(divergenceProgram, "uTexelSize"), texelX, texelY);
      finishDraw();

      draw(clearProgram, pressure.write);
      bindTexture(clearProgram, "uTexture", pressure.read, 0);
      gl.uniform1f(uniform(clearProgram, "uValue"), PRESSURE);
      finishDraw();
      pressure.swap();

      for (let index = 0; index < PRESSURE_ITERATIONS; index += 1) {
        draw(pressureProgram, pressure.write);
        bindTexture(pressureProgram, "uPressure", pressure.read, 0);
        bindTexture(pressureProgram, "uDivergence", divergence, 1);
        gl.uniform2f(uniform(pressureProgram, "uTexelSize"), texelX, texelY);
        finishDraw();
        pressure.swap();
      }

      draw(gradientProgram, velocity.write);
      bindTexture(gradientProgram, "uPressure", pressure.read, 0);
      bindTexture(gradientProgram, "uVelocity", velocity.read, 1);
      gl.uniform2f(uniform(gradientProgram, "uTexelSize"), texelX, texelY);
      finishDraw();
      velocity.swap();

      draw(advectionProgram, dye.write);
      bindTexture(advectionProgram, "uVelocity", velocity.read, 0);
      bindTexture(advectionProgram, "uSource", dye.read, 1);
      gl.uniform2f(uniform(advectionProgram, "uVelocityTexelSize"), texelX, texelY);
      gl.uniform1f(uniform(advectionProgram, "uDt"), dt);
      gl.uniform1f(uniform(advectionProgram, "uDissipation"), 1 + DENSITY_DISSIPATION * dt);
      finishDraw();
      dye.swap();
    };

    const render = (time: number) => {
      if (disposed || document.hidden || reducedMotion.matches) return;
      try {
        resize();
        const dt = Math.min((time - lastTime) / 1000, 0.033);
        lastTime = time;
        step(dt);
        if (dye) {
          draw(displayProgram, null);
          bindTexture(displayProgram, "uTexture", dye.read, 0);
          gl.disable(gl.BLEND);
          finishDraw();
        }
      } catch {
        canvas.style.display = "none";
        return;
      }
      frame = window.requestAnimationFrame(render);
    };

    const handleVisibility = () => {
      window.cancelAnimationFrame(frame);
      if (!document.hidden && !reducedMotion.matches) {
        lastTime = performance.now();
        frame = window.requestAnimationFrame(render);
      }
    };

    const handlePreference = () => {
      canvas.style.display = reducedMotion.matches ? "none" : "block";
      window.cancelAnimationFrame(frame);
      if (!reducedMotion.matches) {
        lastTime = performance.now();
        frame = window.requestAnimationFrame(render);
      }
    };

    try {
      resize();
    } catch {
      deleteFluidTargets();
      programs.forEach((value) => gl.deleteProgram(value));
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      return;
    }

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", resetTouch, { passive: true });
    window.addEventListener("blur", resetMouse, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    reducedMotion.addEventListener("change", handlePreference);
    frame = window.requestAnimationFrame(render);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", resetTouch);
      window.removeEventListener("blur", resetMouse);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      reducedMotion.removeEventListener("change", handlePreference);
      deleteFluidTargets();
      programs.forEach((value) => gl.deleteProgram(value));
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
    };
  }, []);

  return <canvas ref={canvasRef} className="fluid-canvas" />;
}
