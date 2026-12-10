import { useCallback, useEffect, useRef, useState } from 'react';
import { DF_IMAGES, type DfImageKey } from '../../data/dfImages';
import { useProjectPlate } from '../../hooks/useProjectPlate';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useIntro } from '../intro/IntroContext';
import { ResponsiveImage, type ResponsiveImageProps } from '../ui/ResponsiveImage';

const SIM_SIZE = 256;
const IDLE_DISPOSE_MS = 4000;
const SLOW_FRAME_THRESHOLD_MS = 4.2;
const SLOW_FRAME_STRIKE_LIMIT = 14;

// Enforce at most 1 active WaterMedia WebGL2 context globally at any time.
let releaseActiveWebGLContext: (() => void) | null = null;

interface WaterMediaProps extends ResponsiveImageProps {
  imageKey: DfImageKey;
}

const VERT_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// 16-bit RG (current height) + BA (previous height) ping-pong height field
// so Ping-Pong FBOs work identically on all WebGL2 GPUs without float FBO extensions.
const SIM_FRAG_SRC = `#version 300 es
precision highp float;
uniform sampler2D uState;
uniform vec2 uTexel;
uniform vec2 uDrop;
uniform float uDropStrength;
uniform float uDamping;
in vec2 vUv;
out vec4 outColor;

float decode16(vec2 rg) {
  float n = floor(rg.r * 255.0 + 0.5) * 256.0 + floor(rg.g * 255.0 + 0.5);
  return (n - 32768.0) / 32767.0;
}

vec2 encode16(float h) {
  float n = clamp(floor(h * 32767.0 + 32768.0 + 0.5), 0.0, 65535.0);
  float hi = floor(n / 256.0);
  float lo = n - hi * 256.0;
  return vec2(hi / 255.0, lo / 255.0);
}

void main() {
  vec4 center = texture(uState, vUv);
  float hCurr = decode16(center.rg);
  float hPrev = decode16(center.ba);

  float hLeft = decode16(texture(uState, vUv - vec2(uTexel.x, 0.0)).rg);
  float hRight = decode16(texture(uState, vUv + vec2(uTexel.x, 0.0)).rg);
  float hDown = decode16(texture(uState, vUv - vec2(0.0, uTexel.y)).rg);
  float hUp = decode16(texture(uState, vUv + vec2(0.0, uTexel.y)).rg);

  float hNext = ((hLeft + hRight + hDown + hUp) * 0.5 - hPrev) * uDamping;

  if (uDropStrength > 0.0001) {
    float dist = length(vUv - uDrop);
    float drop = smoothstep(0.048, 0.0, dist);
    hNext += drop * uDropStrength;
  }

  // Gentle soft reflection damping near edges
  float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  hNext *= smoothstep(0.0, 0.035, edge);
  hNext = clamp(hNext, -1.0, 1.0);

  outColor = vec4(encode16(hNext), encode16(hCurr));
}
`;

const RENDER_FRAG_SRC = `#version 300 es
precision highp float;
uniform sampler2D uState;
uniform sampler2D uPhoto;
uniform vec2 uTexel;
uniform vec2 uScale;
uniform vec2 uFocal;
uniform float uMix;
in vec2 vUv;
out vec4 outColor;

float decode16(vec2 rg) {
  float n = floor(rg.r * 255.0 + 0.5) * 256.0 + floor(rg.g * 255.0 + 0.5);
  return (n - 32768.0) / 32767.0;
}

void main() {
  float hL = decode16(texture(uState, vUv - vec2(uTexel.x * 1.5, 0.0)).rg);
  float hR = decode16(texture(uState, vUv + vec2(uTexel.x * 1.5, 0.0)).rg);
  float hD = decode16(texture(uState, vUv - vec2(0.0, uTexel.y * 1.5)).rg);
  float hU = decode16(texture(uState, vUv + vec2(0.0, uTexel.y * 1.5)).rg);

  vec2 grad = vec2(hL - hR, hD - hU);

  // Match CSS object-cover alignment so WebGL matches underlying ResponsiveImage seamlessly
  vec2 photoUv = vec2(vUv.x, 1.0 - vUv.y);
  photoUv = (photoUv - uFocal) * uScale + uFocal;
  photoUv = clamp(photoUv + grad * 0.065 * uMix, vec2(0.0), vec2(1.0));

  vec3 color = texture(uPhoto, photoUv).rgb;

  // Subtle brushed platinum specular highlight along wave crests
  vec3 normal = normalize(vec3(grad.x * 1.8, grad.y * 1.8, 0.28));
  vec3 lightDir = normalize(vec3(-0.45, 0.58, 0.68));
  float spec = pow(max(dot(normal, lightDir), 0.0), 22.0) * min(1.0, length(grad) * 6.0);
  color += vec3(0.95, 0.96, 0.98) * (spec * 0.22 * uMix);

  outColor = vec4(color, uMix);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string
): WebGLProgram | null {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vert || !frag) {
    if (vert) gl.deleteShader(vert);
    if (frag) gl.deleteShader(frag);
    return null;
  }
  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    return null;
  }
  gl.attachShader(prog, vert);
  gl.attachShader(prog, frag);
  gl.linkProgram(prog);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function parseFocalRatio(focal: string): [number, number] {
  const parts = focal.trim().split(/\s+/);
  const parsePart = (p?: string) => {
    if (!p) return 0.5;
    if (p.endsWith('%')) {
      const n = Number.parseFloat(p);
      return Number.isFinite(n) ? n / 100 : 0.5;
    }
    return 0.5;
  };
  return [parsePart(parts[0]), parsePart(parts[1])];
}

export function WaterMedia({
  imageKey,
  className = '',
  overlayScrim = 'radial-edge',
  ...imgProps
}: WaterMediaProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotion();
  const { isActive: introActive, introWebGLDisposed } = useIntro();

  const [finePointer, setFinePointer] = useState(false);
  const [glActive, setGlActive] = useState(false);
  const [glFailed, setGlFailed] = useState(false);

  const dropQueueRef = useRef<{ x: number; y: number; strength: number } | null>(null);
  const lastActivityRef = useRef<number>(0);

  const {
    ref: plateRef,
    canTrack,
    plateStyle,
    handlers: plateHandlers,
  } = useProjectPlate<HTMLDivElement>({
    enabled: imgProps.interactive ?? true,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setFinePointer(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const canEnableWater =
    !reducedMotion &&
    finePointer &&
    !introActive &&
    introWebGLDisposed &&
    !glFailed;

  const disposeEffect = useCallback(() => {
    setGlActive(false);
  }, []);

  // Ensure intro or reduced-motion transition tears down any active context cleanly
  useEffect(() => {
    if (!canEnableWater && glActive) {
      disposeEffect();
    }
  }, [canEnableWater, glActive, disposeEffect]);

  useEffect(() => {
    if (!glActive || !canEnableWater) return;
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    // Enforce single-WebGL-context invariant
    if (releaseActiveWebGLContext && releaseActiveWebGLContext !== disposeEffect) {
      releaseActiveWebGLContext();
    }
    releaseActiveWebGLContext = disposeEffect;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    });

    if (!gl) {
      setGlFailed(true);
      setGlActive(false);
      return;
    }

    const simProg = createProgram(gl, VERT_SRC, SIM_FRAG_SRC);
    const renderProg = createProgram(gl, VERT_SRC, RENDER_FRAG_SRC);
    if (!simProg || !renderProg) {
      if (simProg) gl.deleteProgram(simProg);
      if (renderProg) gl.deleteProgram(renderProg);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      setGlFailed(true);
      setGlActive(false);
      return;
    }

    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const createStateTexture = () => {
      const tex = gl.createTexture();
      if (!tex) return null;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      // Neutral zero-height state: 16-bit 32768 -> [128, 0, 128, 0]
      const init = new Uint8Array(SIM_SIZE * SIM_SIZE * 4);
      for (let i = 0; i < init.length; i += 4) {
        init[i] = 128;
        init[i + 1] = 0;
        init[i + 2] = 128;
        init[i + 3] = 0;
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SIM_SIZE, SIM_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, init);
      return tex;
    };

    const texA = createStateTexture();
    const texB = createStateTexture();
    const fboA = gl.createFramebuffer();
    const fboB = gl.createFramebuffer();

    if (!texA || !texB || !fboA || !fboB) {
      if (texA) gl.deleteTexture(texA);
      if (texB) gl.deleteTexture(texB);
      if (fboA) gl.deleteFramebuffer(fboA);
      if (fboB) gl.deleteFramebuffer(fboB);
      gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(simProg);
      gl.deleteProgram(renderProg);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      setGlFailed(true);
      setGlActive(false);
      return;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, fboA);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texA, 0);
    const statusA = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texB, 0);
    const statusB = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    if (statusA !== gl.FRAMEBUFFER_COMPLETE || statusB !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteTexture(texA);
      gl.deleteTexture(texB);
      gl.deleteFramebuffer(fboA);
      gl.deleteFramebuffer(fboB);
      gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(simProg);
      gl.deleteProgram(renderProg);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      setGlFailed(true);
      setGlActive(false);
      return;
    }

    const photoTex = gl.createTexture();
    let photoReady = false;
    let disposed = false;
    const meta = DF_IMAGES[imageKey];

    const uploadPhoto = (source: TexImageSource) => {
      if (disposed || !photoTex) return;
      gl.bindTexture(gl.TEXTURE_2D, photoTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      photoReady = true;
    };

    const existingImg = host.querySelector('img');
    if (existingImg && existingImg.complete && existingImg.naturalWidth > 0) {
      uploadPhoto(existingImg);
    } else {
      const loader = new Image();
      loader.decoding = 'async';
      loader.onload = () => uploadPhoto(loader);
      loader.src = existingImg?.currentSrc || `${meta.base}.webp`;
    }

    const syncCanvasSize = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    syncCanvasSize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => syncCanvasSize())
        : null;
    resizeObserver?.observe(host);

    const simPosLoc = gl.getAttribLocation(simProg, 'aPos');
    const renderPosLoc = gl.getAttribLocation(renderProg, 'aPos');

    const uSimState = gl.getUniformLocation(simProg, 'uState');
    const uSimTexel = gl.getUniformLocation(simProg, 'uTexel');
    const uSimDrop = gl.getUniformLocation(simProg, 'uDrop');
    const uSimDropStrength = gl.getUniformLocation(simProg, 'uDropStrength');
    const uSimDamping = gl.getUniformLocation(simProg, 'uDamping');

    const uRenderState = gl.getUniformLocation(renderProg, 'uState');
    const uRenderPhoto = gl.getUniformLocation(renderProg, 'uPhoto');
    const uRenderTexel = gl.getUniformLocation(renderProg, 'uTexel');
    const uRenderScale = gl.getUniformLocation(renderProg, 'uScale');
    const uRenderFocal = gl.getUniformLocation(renderProg, 'uFocal');
    const uRenderMix = gl.getUniformLocation(renderProg, 'uMix');

    let ping = true;
    let rafId = 0;
    let fadeMix = 0;
    let slowStrikes = 0;
    lastActivityRef.current = performance.now();

    const frame = () => {
      if (disposed) return;
      const startMs = performance.now();
      const idleFor = startMs - lastActivityRef.current;

      if (idleFor >= IDLE_DISPOSE_MS) {
        setGlActive(false);
        return;
      }

      if (document.visibilityState === 'visible') {
        const readTex = ping ? texA : texB;
        const writeFbo = ping ? fboB : fboA;
        const nextReadTex = ping ? texB : texA;
        const drop = dropQueueRef.current;
        dropQueueRef.current = null;

        gl.disable(gl.BLEND);

        // Pass 1: 256x256 Ping-pong height simulation
        gl.bindFramebuffer(gl.FRAMEBUFFER, writeFbo);
        gl.viewport(0, 0, SIM_SIZE, SIM_SIZE);
        gl.useProgram(simProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
        gl.enableVertexAttribArray(simPosLoc);
        gl.vertexAttribPointer(simPosLoc, 2, gl.FLOAT, false, 0, 0);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, readTex);
        gl.uniform1i(uSimState, 0);
        gl.uniform2f(uSimTexel, 1 / SIM_SIZE, 1 / SIM_SIZE);
        gl.uniform2f(uSimDrop, drop ? drop.x : 0.5, drop ? drop.y : 0.5);
        gl.uniform1f(uSimDropStrength, drop ? drop.strength : 0);
        gl.uniform1f(uSimDamping, 0.976);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        // Pass 2: Render refracted photo
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);

        if (photoReady) {
          fadeMix = idleFor > IDLE_DISPOSE_MS - 600
            ? Math.max(0, (IDLE_DISPOSE_MS - idleFor) / 600)
            : Math.min(1, fadeMix + 0.14);

          const canvasAspect = canvas.width / Math.max(1, canvas.height);
          const photoAspect = meta.width / Math.max(1, meta.height);
          const scaleX = canvasAspect < photoAspect ? canvasAspect / photoAspect : 1;
          const scaleY = canvasAspect > photoAspect ? photoAspect / canvasAspect : 1;
          const isDesktop = window.innerWidth >= 768;
          const [fx, fy] = parseFocalRatio(
            isDesktop
              ? imgProps.focalDesktop ?? meta.focalDesktop
              : imgProps.focalMobile ?? meta.focalMobile
          );

          gl.useProgram(renderProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
          gl.enableVertexAttribArray(renderPosLoc);
          gl.vertexAttribPointer(renderPosLoc, 2, gl.FLOAT, false, 0, 0);

          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, nextReadTex);
          gl.uniform1i(uRenderState, 0);

          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, photoTex);
          gl.uniform1i(uRenderPhoto, 1);

          gl.uniform2f(uRenderTexel, 1 / SIM_SIZE, 1 / SIM_SIZE);
          gl.uniform2f(uRenderScale, scaleX, scaleY);
          gl.uniform2f(uRenderFocal, fx, fy);
          gl.uniform1f(uRenderMix, fadeMix);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        ping = !ping;
      }

      const workMs = performance.now() - startMs;
      if (workMs > SLOW_FRAME_THRESHOLD_MS) {
        slowStrikes += 1;
        if (slowStrikes >= SLOW_FRAME_STRIKE_LIMIT) {
          setGlFailed(true);
          setGlActive(false);
          return;
        }
      } else if (slowStrikes > 0) {
        slowStrikes = Math.max(0, slowStrikes - 1);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      if (releaseActiveWebGLContext === disposeEffect) {
        releaseActiveWebGLContext = null;
      }
      gl.deleteTexture(texA);
      gl.deleteTexture(texB);
      if (photoTex) gl.deleteTexture(photoTex);
      gl.deleteFramebuffer(fboA);
      gl.deleteFramebuffer(fboB);
      gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(simProg);
      gl.deleteProgram(renderProg);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [
    canEnableWater,
    disposeEffect,
    glActive,
    imageKey,
    imgProps.focalDesktop,
    imgProps.focalMobile,
  ]);

  const queuePointerDrop = (clientX: number, clientY: number, strength: number) => {
    const host = hostRef.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.max(0.02, Math.min(0.98, (clientX - rect.left) / rect.width));
    const y = Math.max(0.02, Math.min(0.98, 1 - (clientY - rect.top) / rect.height));
    dropQueueRef.current = { x, y, strength };
    lastActivityRef.current = performance.now();
  };

  const setRefs = (node: HTMLDivElement | null) => {
    hostRef.current = node;
    plateRef.current = node;
  };

  return (
    <div
      ref={setRefs}
      style={plateStyle}
      className={`relative overflow-hidden df-project-plate ${className}`}
      onPointerEnter={(e) => {
        if (!canEnableWater || e.pointerType === 'touch') return;
        lastActivityRef.current = performance.now();
        if (!glActive) setGlActive(true);
        queuePointerDrop(e.clientX, e.clientY, 0.28);
      }}
      onPointerMove={(e) => {
        if (canTrack) plateHandlers.onPointerMove(e);
        if (!canEnableWater || e.pointerType === 'touch') return;
        if (!glActive) setGlActive(true);
        queuePointerDrop(e.clientX, e.clientY, 0.16);
      }}
      onPointerLeave={() => {
        plateHandlers.onPointerLeave();
      }}
      onPointerCancel={() => {
        plateHandlers.onPointerCancel();
      }}
    >
      <div className="df-project-plate-inner h-full w-full">
        <div className="df-project-plate-img h-full w-full">
          <ResponsiveImage
            imageKey={imageKey}
            overlayScrim="none"
            interactive={false}
            className="h-full w-full"
            {...imgProps}
          />

          {glActive && canEnableWater && (
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full z-10"
            />
          )}
        </div>

        {overlayScrim === 'radial-edge' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(circle_at_center,transparent_52%,rgba(8,9,11,0.55)_86%,#08090B_100%)]"
          />
        )}
        <div aria-hidden="true" className="df-project-plate-sheen" />
      </div>
    </div>
  );
}
