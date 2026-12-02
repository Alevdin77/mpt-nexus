import React, { useEffect, useRef, useState } from 'react';
import { BLACK_HOLE_SOURCE, getBlackHoleScene } from './blackHoleScene';

const vertex = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * .5 + .5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const fragment = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uImage;
uniform vec2 uResolution;
uniform vec3 uScene;
uniform float uTime;
uniform float uMotion;

const float IMAGE_ASPECT = ${BLACK_HOLE_SOURCE.aspect.toFixed(6)};
const vec2 SOURCE_CENTER = vec2(${BLACK_HOLE_SOURCE.x.toFixed(3)}, ${BLACK_HOLE_SOURCE.y.toFixed(3)});

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float cloud(vec2 p) {
  return noise(p) * .62 + noise(p * 2.13 + 9.17) * .25 + noise(p * 4.31 - 7.73) * .13;
}

float band(float value, float center, float width) {
  float d = (value - center) / width;
  return exp(-d * d);
}

vec3 sampleSky(vec2 uv) {
  return texture2D(uImage, vec2(clamp(uv.x, .001, .999), 1.0 - clamp(uv.y, .001, .999))).rgb;
}

void main() {
  float time = uTime * uMotion;
  vec2 screen = vec2(vUv.x, 1.0 - vUv.y);
  float aspect = uResolution.x / uResolution.y;
  float breath = 1.0 + sin(time * .17) * .009;
  vec2 p = (screen - uScene.xy) * vec2(aspect, 1.0) / (uScene.z * breath);
  float radius = length(p);
  float angle = atan(p.y, p.x);

  // Local turbulence moves the material; the horizon and overall silhouette stay fixed.
  float gasRegion = smoothstep(.14, .19, radius) * (1.0 - smoothstep(.63, .95, radius));
  float radialWave = sin(radius * 146.0 - time * 4.2 + angle * 4.0);
  float eddy = noise(p * 31.0 + vec2(time * .17, -time * .21)) - .5;
  float smallTwist = gasRegion * (sin(angle * 9.0 - time * .64 + radius * 18.0) * .011 + eddy * .018);
  float warpedRadius = radius + gasRegion * (radialWave * .0015 + eddy * .0025) * uMotion;
  vec2 warped = vec2(cos(angle + smallTwist * uMotion), sin(angle + smallTwist * uMotion)) * warpedRadius;
  vec3 color = sampleSky(SOURCE_CENTER + warped / vec2(IMAGE_ASPECT, 1.0));

  // Inclined disk: differential orbital velocities and turbulent, long gas filaments.
  float cs = cos(-.23), sn = sin(-.23);
  vec2 disk = vec2(cs * p.x + sn * p.y, -sn * p.x + cs * p.y);
  disk.y -= .055;
  vec2 orbit = vec2(disk.x, disk.y / .225);
  float diskRadius = length(orbit);
  float diskAngle = atan(orbit.y, orbit.x);
  float speed = 1.55 + .92 / (diskRadius + .22);
  vec2 flowing = vec2(diskAngle * 5.6 - time * speed, diskRadius * 40.0 + time * .12);
  float turbulence = cloud(flowing);
  float strands = pow(max(0.0, sin(diskRadius * 192.0 + turbulence * 10.5 + diskAngle * 3.0 - time * .65)), 5.0);
  float fine = pow(max(0.0, sin(diskRadius * 347.0 + turbulence * 17.0 - diskAngle * 8.0 + time * .9)), 10.0);
  float clumps = .30 + .70 * smoothstep(.23, .81, cloud(vec2(diskAngle * 9.0 - time * speed * 1.75, diskRadius * 25.0)));
  float diskMask = smoothstep(.105, .185, diskRadius) * (1.0 - smoothstep(.59, .86, diskRadius));
  float edge = smoothstep(.008, .03, abs(disk.y));
  float foreground = smoothstep(-.009, .023, disk.y);
  float horizon = 1.0 - smoothstep(.137, .149, radius);
  float visibleDisk = diskMask * (1.0 - horizon * (1.0 - foreground));
  float beaming = .60 + .70 * smoothstep(-.38, .50, -disk.x);
  vec3 warm = mix(vec3(1.0, .24, .055), vec3(1.0, .83, .48), smoothstep(.16, .68, turbulence));
  vec3 gasColor = mix(vec3(.28, .38, .95), warm, .75 + .25 * smoothstep(-.62, .15, disk.x));
  float flowLight = (strands * .72 + fine * .28 + turbulence * .10) * clumps;
  color += gasColor * visibleDisk * flowLight * beaming * (.82 + .18 * edge) * uMotion;

  // Light from the far disk bends into the bright upper/lower arcs around the sphere.
  float arcFlow = cloud(vec2(angle * 10.0 - time * (2.1 + .38 / (radius + .10)), radius * 91.0));
  float arcStrands = pow(max(0.0, sin(radius * 305.0 + arcFlow * 15.0 + angle * 4.0)), 7.0);
  float arcBand = band(radius, .190, .024) + band(radius, .222, .029) * .60;
  float arcVisible = smoothstep(.025, .11, abs(p.y)) * (.66 + .34 * sin(angle * 2.0));
  float arcHotspot = pow(max(0.0, cos(angle - time * 1.6)), 12.0);
  color += vec3(1.0, .55, .22) * arcBand * arcVisible *
    (arcStrands * .45 + arcFlow * .20 + arcHotspot * .36) * uMotion;

  // A crisp photon ring, travelling caustic glints and faint surrounding lens halo.
  float photon = band(radius, .148, .0019);
  float photonWide = band(radius, .149, .005);
  float photonFlow = .62 + .38 * cloud(vec2(angle * 12.0 - time * 5.6, radius * 83.0));
  float caustic = pow(max(0.0, cos(angle * 3.0 - time * 2.15)), 28.0);
  color += vec3(1.0, .83, .58) * (photon * 1.15 + photonWide * .34) * photonFlow;
  color += vec3(1.0, .64, .31) * band(radius, .155, .019) * caustic * .38 * uMotion;

  // Preserve the photographed horizon, darkening only behind the foreground stream.
  color *= 1.0 - horizon * (1.0 - foreground * diskMask) * .52;

  // Nebular illumination drifts gently, and sparse stars visibly glint away from the disk.
  float nebula = (noise(p * 5.5 + vec2(time * .019, time * .012)) - .5) * .055;
  color += vec3(.20, .28, .53) * nebula * smoothstep(.28, .68, radius) * uMotion;
  vec2 starGrid = (p + vec2(3.0, 2.0)) * 83.0;
  vec2 cell = floor(starGrid);
  vec2 local = fract(starGrid) - .5;
  float starSeed = hash(cell);
  float starExists = step(.992, starSeed) * smoothstep(.31, .60, radius);
  float starPulse = .24 + .76 * pow(.5 + .5 * sin(time * (1.0 + starSeed * 2.0) + starSeed * 113.0), 3.0);
  float starCore = exp(-dot(local, local) * 680.0);
  float starCross = exp(-abs(local.x) * 280.0 - abs(local.y) * 12.0) +
                    exp(-abs(local.y) * 280.0 - abs(local.x) * 12.0);
  color += vec3(.67, .79, 1.0) * starExists * starPulse * (starCore + starCross * .18);
  color *= 1.0 + sin(time * .68) * .025 * gasRegion;
  // Soft highlight roll-off keeps luminous gases detailed rather than clipping white.
  color = max(color, vec3(0.0));
  color = mix(color, color / (1.0 + color * .18), .46);
  gl_FragColor = vec4(color, 1.0);
}`;

function compile(gl, kind, source) {
  const shader = gl.createShader(kind);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

export function WebGLBlackHole({ cinematic = false, motionEnabled = true }) {
  const ref = useRef(null);
  const [contextVersion, setContextVersion] = useState(0);

  useEffect(() => {
    const canvas = ref.current;
    let disposed = false;
    let frame = 0;
    let ready = false;
    let pixelBudget = 1600000;
    let sampleStart = 0;
    let sampleFrames = 0;
    let lastAdjustment = 0;
    let drawnFrames = 0;
    let lastTelemetry = -1000;
    canvas.dataset.renderer = 'loading';
    canvas.dataset.motion = motionEnabled ? 'running' : 'paused';
    canvas.style.visibility = 'hidden';
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    if (!gl) { canvas.dataset.renderer = 'error'; return; }

    let program, buffer, texture;
    const shaders = [];
    const fail = error => {
      ready = false;
      cancelAnimationFrame(frame);
      frame = 0;
      canvas.dataset.renderer = 'error';
      canvas.style.visibility = 'hidden';
      console.warn('Black-hole scene fallback:', error);
    };
    try {
      program = gl.createProgram();
      const precision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
      shaders.push(compile(gl, gl.VERTEX_SHADER, vertex));
      shaders.push(compile(gl, gl.FRAGMENT_SHADER, precision?.precision ? fragment : fragment.replace('precision highp float;', 'precision mediump float;')));
      shaders.forEach(shader => gl.attachShader(program, shader));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'aPosition');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(gl.getUniformLocation(program, 'uImage'), 0);
    } catch (error) {
      fail(error);
      shaders.forEach(shader => gl.deleteShader(shader));
      if (program) gl.deleteProgram(program);
      if (buffer) gl.deleteBuffer(buffer);
      if (texture) gl.deleteTexture(texture);
      return;
    }

    const resolution = gl.getUniformLocation(program, 'uResolution');
    const scene = gl.getUniformLocation(program, 'uScene');
    const time = gl.getUniformLocation(program, 'uTime');
    const motion = gl.getUniformLocation(program, 'uMotion');
    const resize = () => {
      if (disposed || gl.isContextLost()) return;
      const width = window.innerWidth, height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(pixelBudget / Math.max(width * height, 1)));
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.uniform2f(resolution, canvas.width, canvas.height);
      const composition = getBlackHoleScene(width, height, cinematic);
      gl.uniform3f(scene, composition.centerX / width, composition.centerY / height, composition.scale);
    };
    const draw = now => {
      if (!ready || disposed || gl.isContextLost()) return;
      gl.uniform1f(time, motionEnabled ? now / 1000 : 0);
      gl.uniform1f(motion, motionEnabled ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      canvas.dataset.renderer = 'ready';
      canvas.style.visibility = 'visible';
      drawnFrames++;
      if (now - lastTelemetry > 500) {
        canvas.dataset.frame = String(drawnFrames);
        canvas.dataset.sceneTime = (motionEnabled ? now / 1000 : 0).toFixed(2);
        lastTelemetry = now;
      }
    };
    const animate = now => {
      frame = 0;
      if (disposed || !ready || document.hidden) return;
      draw(now);
      if (!sampleStart) sampleStart = now;
      sampleFrames++;
      if (sampleFrames >= 36 && now - lastAdjustment > 2400) {
        const interval = (now - sampleStart) / Math.max(sampleFrames - 1, 1);
        if (interval > 23 && pixelBudget > 520000) {
          pixelBudget = Math.max(520000, Math.round(pixelBudget * .78));
          resize();
          canvas.dataset.pixelBudget = String(pixelBudget);
        }
        sampleStart = now; sampleFrames = 0; lastAdjustment = now;
      }
      if (motionEnabled) frame = requestAnimationFrame(animate);
    };
    const resume = () => {
      cancelAnimationFrame(frame); frame = 0;
      if (!ready || disposed) return;
      draw(performance.now());
      sampleStart = 0; sampleFrames = 0;
      if (!document.hidden && motionEnabled) frame = requestAnimationFrame(animate);
    };
    const onResize = () => { resize(); resume(); };
    const onContextLost = event => { event.preventDefault(); fail('WebGL context lost'); };
    const onContextRestored = () => { if (!disposed) setContextVersion(value => value + 1); };
    const image = new Image();
    image.onload = () => {
      if (disposed || gl.isContextLost()) return;
      gl.useProgram(program);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      ready = true;
      resize();
      resume();
    };
    image.onerror = () => { if (!disposed) fail('Background image did not load'); };
    image.src = '/art/black-hole.png';
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', resume);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      image.onload = null; image.onerror = null;
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', resume);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      shaders.forEach(shader => gl.deleteShader(shader));
      gl.deleteProgram(program);
    };
  }, [cinematic, motionEnabled, contextVersion]);

  return <canvas ref={ref} className="cosmos-webgl" data-renderer="loading" style={{ visibility: 'hidden' }}/>;
}
