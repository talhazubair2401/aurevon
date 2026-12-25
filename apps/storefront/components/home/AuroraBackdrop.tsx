"use client";

import { useEffect, useRef } from "react";
import { isLowPowerDevice, motionPaused, prefersReducedMotion } from "@/lib/motion";
import styles from "./Aurora.module.css";

/**
 * The hero's sky: slow curtains of amber and indigo light, drawn by one small WebGL shader in the brand palette
 * (Ink, Midnight Indigo, Indigo Veil, Amber, Soft Amber). Decorative, so hidden from assistive technology.
 *
 * Kept smooth and cheap: drawn at half resolution (the light is soft anyway), at most 60 frames a second, and
 * only while on screen in a visible tab. It holds a still frame when the shopper asked for reduced motion or
 * paused motion, on low-power phones, and if the first seconds show the device can't hold ~45 fps. Without
 * WebGL the CSS gradient underneath is the still image.
 */

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;

float hash(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}
// One curtain: a bright lower hem that wanders across the sky, light rising softly above it, folded into
// fine vertical rays that drift sideways.
float curtain(vec2 p, float t, float seed, float height, float rise) {
  float wave = fbm(vec2(p.x * 0.45 + seed, t * 0.06 + seed));
  float y = height + (wave - 0.5) * 0.6 + 0.07 * sin(p.x * 1.4 + t * 0.3 + seed * 5.0);
  float d = p.y - y;
  float hem = smoothstep(-0.03, 0.0, d);
  float body = exp(-max(d, 0.0) / rise);
  float edge = exp(-abs(d) * 28.0);
  float folds = fbm(vec2(p.x * 12.0 + wave * 6.0 + seed * 3.0 - t * 0.12, t * 0.18));
  float rays = 0.12 + 1.6 * folds * folds;
  return (hem * body + edge * 0.55) * rays;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2(uv.x * uRes.x / uRes.y, uv.y);
  float t = uTime;

  vec3 ink = vec3(0.039, 0.043, 0.086);       // Ink #0A0B16
  vec3 midnight = vec3(0.067, 0.075, 0.133);  // Midnight Indigo #111322
  vec3 veil = vec3(0.149, 0.169, 0.302);      // Indigo Veil #262B4D
  vec3 amber = vec3(0.851, 0.604, 0.196);     // Amber #D99A32
  vec3 soft = vec3(0.910, 0.725, 0.408);      // Soft Amber #E8B968
  vec3 lifted = vec3(0.42, 0.44, 0.86);       // Indigo Veil, lit from within

  vec3 col = mix(ink, midnight, smoothstep(0.0, 0.9, uv.y));
  col += veil * 0.35 * smoothstep(0.3, 1.0, uv.y); // the upper sky holds a little indigo

  float a = curtain(p, t, 0.0, 0.58, 0.26);
  float b = curtain(p + vec2(2.3, 0.0), t * 0.8, 4.1, 0.46, 0.18);
  float c = curtain(p + vec2(5.7, 0.0), t * 1.15, 8.3, 0.72, 0.16);
  float hue = fbm(vec2(p.x * 0.3 - t * 0.025, 3.0));

  col += mix(lifted, soft, smoothstep(0.4, 0.62, hue)) * a * 0.8;
  col += amber * b * 0.7;
  col += lifted * c * 0.55;
  col += amber * 0.1 * exp(-uv.y * 5.0);      // the lamp glow along the floor

  col = 1.0 - exp(-col * 1.5);                // soft roll-off: never clips to white
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 160.0; // dither against banding
  gl_FragColor = vec4(col, 1.0);
}
`;

/** Resolution of the drawing buffer relative to CSS pixels, and its ceiling in pixels. */
const SCALE = 0.5;
const MAX_PIXELS = 640_000;
/** Where the still image lands in the light's cycle: a full, balanced sky. */
const STILL_TIME = 14;
/** A frame budget a little over 60 fps, so 120 Hz screens draw every other frame. */
const MIN_FRAME_MS = 15;
/** Frames measured after start-up; slower than this on average and the sky holds still. */
const PROBE_FRAMES = 90;
const SLOW_FRAME_MS = 22;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function AuroraBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return; // the CSS gradient stays as the still image

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");

    // Still for good: reduced motion or a low-power device. Otherwise animate until told to stop.
    let stillOnly = prefersReducedMotion() || isLowPowerDevice();
    let onScreen = true;
    let frame = 0;
    let lost = false;
    let clock = STILL_TIME; // seconds of light shown so far; resumes where it paused
    let last = 0;
    let probed = 0;
    let probeTotal = 0;

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      let w = Math.max(1, Math.round(box.width * SCALE));
      let h = Math.max(1, Math.round(box.height * SCALE));
      if (w * h > MAX_PIXELS) {
        const k = Math.sqrt(MAX_PIXELS / (w * h));
        w = Math.round(w * k);
        h = Math.round(h * k);
      }
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    const draw = () => {
      if (lost) return;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, clock % 3600); // wrap hourly: keeps float precision on phones
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!canvas.hasAttribute("data-ready")) canvas.setAttribute("data-ready", "");
    };

    const running = () => !stillOnly && onScreen && !document.hidden && !motionPaused();

    const tick = (now: number) => {
      frame = 0;
      if (!running()) return;
      frame = requestAnimationFrame(tick);
      const delta = last ? now - last : MIN_FRAME_MS;
      if (delta < MIN_FRAME_MS) return; // cap at ~60 fps
      last = now;
      clock += Math.min(delta, 100) / 1000;
      draw();
      // Probe the first seconds: a device that can't keep up gets the still image instead of a stutter.
      if (probed < PROBE_FRAMES) {
        probed += 1;
        if (probed > 10) probeTotal += delta;
        if (probed === PROBE_FRAMES && probeTotal / (PROBE_FRAMES - 10) > SLOW_FRAME_MS) {
          stillOnly = true;
          clock = STILL_TIME;
          draw();
        }
      }
    };

    const sync = () => {
      if (running()) {
        if (!frame) {
          last = 0;
          frame = requestAnimationFrame(tick);
        }
      } else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    const onResize = () => {
      resize();
      draw(); // never leave a stretched frame, even while still
    };

    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = Boolean(entry?.isIntersecting);
            sync();
          });
    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onReduce = () => {
      stillOnly = prefersReducedMotion() || isLowPowerDevice();
      if (stillOnly) {
        clock = STILL_TIME;
        draw();
      }
      sync();
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      canvas.removeAttribute("data-ready"); // back to the CSS still image
      sync();
    };

    resize();
    draw();
    observer?.observe(canvas);
    resizeObserver?.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("aurevon:motion", sync);
    reduce?.addEventListener?.("change", onReduce);
    canvas.addEventListener("webglcontextlost", onLost);
    sync();

    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      resizeObserver?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      document.removeEventListener("aurevon:motion", sync);
      reduce?.removeEventListener?.("change", onReduce);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <div className={styles.aurora} aria-hidden="true">
      <canvas ref={ref} className={styles.canvas} />
      <div className={styles.scrim} />
    </div>
  );
}
