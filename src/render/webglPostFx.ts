import { ShockwaveEvent } from '../game/types';

interface ActiveWave {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  strength: number;
  maxRadius: number;
}

const VERT_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;

uniform sampler2D uScene;
uniform vec2 uResolution;
uniform float uChromatic;
uniform vec4 uWaves[4]; // xy = center UV, z = radius, w = strength
uniform float uBloomEnabled;

in vec2 vUv;
out vec4 fragColor;

vec3 sampleScene(vec2 uv) {
  return texture(uScene, clamp(uv, vec2(0.001), vec2(0.999))).rgb;
}

void main() {
  // Flip Y because Canvas2D origin is top-left
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float aspect = uResolution.x / max(1.0, uResolution.y);

  // Radial shockwave refraction distortion
  vec2 distort = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec4 w = uWaves[i];
    if (w.w > 0.0005) {
      vec2 diff = uv - w.xy;
      vec2 aspectDiff = vec2(diff.x * aspect, diff.y);
      float d = length(aspectDiff);
      float band = abs(d - w.z);
      if (band < 0.09) {
        float wave = cos((band / 0.09) * 1.5707963);
        vec2 dir = normalize(diff + vec2(0.0001));
        distort += dir * wave * w.w;
      }
    }
  }

  vec2 pUv = uv + distort;

  // Chromatic aberration pulse on flagship impact
  vec3 base;
  if (uChromatic > 0.005) {
    float shift = uChromatic * 0.0065;
    base.r = sampleScene(pUv + vec2(shift, 0.0)).r;
    base.g = sampleScene(pUv).g;
    base.b = sampleScene(pUv - vec2(shift, 0.0)).b;
  } else {
    base = sampleScene(pUv);
  }

  // Lightweight 9-tap multi-ring GPU bloom on high-luminance elements
  vec3 bloom = vec3(0.0);
  if (uBloomEnabled > 0.5) {
    vec2 px = vec2(2.6) / max(vec2(1.0), uResolution);
    vec2 offsets[8] = vec2[8](
      vec2( 1.0,  0.0), vec2(-1.0,  0.0),
      vec2( 0.0,  1.0), vec2( 0.0, -1.0),
      vec2( 1.4,  1.4), vec2(-1.4,  1.4),
      vec2( 1.4, -1.4), vec2(-1.4, -1.4)
    );
    for (int i = 0; i < 8; i++) {
      vec3 c = sampleScene(pUv + offsets[i] * px);
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      bloom += max(vec3(0.0), c - vec3(0.42)) * smoothstep(0.35, 0.95, lum);
    }
    bloom *= 0.14;
  }

  vec3 color = base + bloom;

  // Subtle tactical edge vignette
  vec2 centered = uv - 0.5;
  float vig = 1.0 - dot(centered, centered) * 0.36;
  color *= vig;

  fragColor = vec4(color, 1.0);
}`;

/**
 * Lightweight WebGL2 Post-Processing presenter for Canvas2D.
 * Adds real-time bloom, radial warp/explosion shockwave ripples,
 * and chromatic aberration pulses, with graceful fallback to pure Canvas2D.
 */
export class WebGLPostFx {
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private texture: WebGLTexture | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private uSceneLoc: WebGLUniformLocation | null = null;
  private uResLoc: WebGLUniformLocation | null = null;
  private uChromaticLoc: WebGLUniformLocation | null = null;
  private uWavesLoc: WebGLUniformLocation | null = null;
  private uBloomLoc: WebGLUniformLocation | null = null;

  private waves: ActiveWave[] = [];
  public supported = false;
  public enabled = true;

  constructor(private readonly glCanvas: HTMLCanvasElement) {
    try {
      const gl = glCanvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        powerPreference: 'high-performance',
      });
      if (!gl) return;
      this.gl = gl;
      this.initPipeline(gl);
      this.supported = true;
    } catch {
      this.supported = false;
    }
  }

  private initPipeline(gl: WebGL2RenderingContext): void {
    const vs = this.compile(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) ?? 'Shader link failed');
    }
    this.program = prog;

    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    this.vao = vao;

    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.texture = tex;

    this.uSceneLoc = gl.getUniformLocation(prog, 'uScene');
    this.uResLoc = gl.getUniformLocation(prog, 'uResolution');
    this.uChromaticLoc = gl.getUniformLocation(prog, 'uChromatic');
    this.uWavesLoc = gl.getUniformLocation(prog, 'uWaves');
    this.uBloomLoc = gl.getUniformLocation(prog, 'uBloomEnabled');
  }

  private compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) ?? 'Shader compile error');
    }
    return sh;
  }

  public addShockwave(ev: ShockwaveEvent): void {
    if (this.waves.length >= 4) this.waves.shift();
    this.waves.push({
      x: ev.x,
      y: ev.y,
      age: 0,
      maxAge: 0.65,
      strength: ev.strength,
      maxRadius: ev.radius,
    });
  }

  public resize(pixelWidth: number, pixelHeight: number): void {
    this.glCanvas.width = pixelWidth;
    this.glCanvas.height = pixelHeight;
    if (this.gl) {
      this.gl.viewport(0, 0, pixelWidth, pixelHeight);
    }
  }

  public render(
    sourceCanvas: HTMLCanvasElement,
    dt: number,
    chromaticPulse: number,
    reducedMotion: boolean,
  ): boolean {
    if (!this.supported || !this.enabled || !this.gl || !this.program) {
      return false;
    }

    const gl = this.gl;

    // Advance active shockwaves
    for (let i = this.waves.length - 1; i >= 0; i--) {
      this.waves[i].age += dt;
      if (this.waves[i].age >= this.waves[i].maxAge) {
        this.waves.splice(i, 1);
      }
    }

    const waveData = new Float32Array(16);
    if (!reducedMotion) {
      for (let i = 0; i < this.waves.length && i < 4; i++) {
        const w = this.waves[i];
        const t = w.age / w.maxAge;
        waveData[i * 4 + 0] = w.x;
        waveData[i * 4 + 1] = w.y;
        waveData[i * 4 + 2] = t * w.maxRadius;
        waveData[i * 4 + 3] = w.strength * (1 - t);
      }
    }

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      sourceCanvas,
    );

    gl.uniform1i(this.uSceneLoc, 0);
    gl.uniform2f(this.uResLoc, this.glCanvas.width, this.glCanvas.height);
    gl.uniform1f(this.uChromaticLoc, reducedMotion ? 0 : chromaticPulse);
    gl.uniform4fv(this.uWavesLoc, waveData);
    gl.uniform1f(this.uBloomLoc, 1.0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }
}
