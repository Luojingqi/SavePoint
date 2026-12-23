import { fullscreenShader } from "./shader";

// Coordinates are in scene pixels, relative to the shoreline.
export type Wave = { x: number; y: number; start: number; strength: number };

// Draw into the reflection texture so ripples displace the highlights too.
export function drawGlints(lake: CanvasRenderingContext2D, time: number, x: number,
  radius: number, altitude: number, direct: number, day: number, rain: number) {
  if (direct < .01) return;
  const depth = lake.canvas.height;
  const low = 1 - altitude;
  const reach = .23 + .33*low;
  const strength = direct * (day ? .21 : .125) * (1-.76*rain) * (1-.24*low);
  lake.save();
  lake.fillStyle = day ? "#ffedbd" : "#acd2e3";
  for (let row=0; row<depth; row++) {
    const v = (row+.5)/depth;
    const distance = Math.abs(v - (.62-.19*low))/reach;
    if (distance >= 1) continue;
    // Fixed row phases avoid re-seeding the pattern on every frame.
    const phase = row*73.19 + Math.sin(row*9.37)*17;
    const pulse = Math.sin(phase + time*(.63+.21*Math.cos(phase*3)));
    if (pulse <= .36) continue;
    const span = radius*(.5+v)*(.92+.35*low);
    const center = x + span*(Math.sin(phase*2.7)+.17*Math.sin(time*.48+row));
    const length = Math.max(1, Math.round(span*(.12+.39*pulse)*(1-.56*rain)));
    lake.globalAlpha = strength * (1-distance*distance) * (pulse-.36)/.64;
    lake.fillRect(Math.round(center-length/2),row,length,1);
  }
  lake.restore();
}

const fragment = `
precision highp float;
uniform sampler2D reflection;
uniform vec2 size;
uniform float clock;
uniform float rain;
uniform float wind;
uniform vec3 disc;
uniform sampler2D normals;

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  float depth = p.y / size.y;
  float swell = sin(p.y * 0.48 + clock * .48 + sin(p.x * .023))
              + .54 * sin(p.y * 1.76 - clock * .65 + p.x * .04)
              + .28 * sin(p.y * 4.1 + clock * .41 + p.x * .12);
  swell *= .3+.45*clamp(abs(wind),0.,1.5);
  swell += rain * (.86 * sin(p.y * 2.32 + clock * 5.6 + p.x * .15)
                  + .73 * sin(p.y * 4.18 - clock * 4.4 + sin(p.x * .32)));
  vec2 slope = (texture2D(normals,p/size).ra * 255. - 128.) / 46.;
  float ripple = slope.y + .3 * slope.x;
  vec2 offset = vec2(swell * .82, swell * .48) * (.35 + depth + rain * .82)
              + slope * vec2(3., 3.6);
  vec2 uv = (p + offset) / size;
  vec3 color = texture2D(reflection, uv).rgb;
  // A low sun or moon can enter the mirrored strip of sky itself.
  // Compress only its bright pixels towards the adjacent reflected sky.
  vec2 delta = p + offset - disc.xy;
  if (abs(delta.x) < disc.z && abs(delta.y) < disc.z) {
    vec2 side = vec2(disc.z*1.2/size.x,0.);
    vec2 axis = vec2(disc.x/size.x,uv.y);
    vec3 sky = max(texture2D(reflection,axis-side).rgb,texture2D(reflection,axis+side).rgb);
    float mask = 1.-smoothstep(.88,1.,length(delta)/disc.z);
    color -= max(color-sky,vec3(0.)) * (.95*mask);
  }
  color += vec3(.78, .95, .94) * (.048 * ripple + .018 * max(0., swell - .5));
  gl_FragColor = vec4(color, 1.);
}`;

export function createWater() {
  const pass=fullscreenShader(fragment);
  if(!pass) return null;
  const {canvas:output,gl,program}=pass;
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const size = gl.getUniformLocation(program, "size");
  const intensity = gl.getUniformLocation(program, "rain");
  const breeze = gl.getUniformLocation(program, "wind");
  const disc = gl.getUniformLocation(program, "disc");
  const clock = gl.getUniformLocation(program, "clock");
  const normalMap = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, normalMap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program, "normals"), 1);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  let last = 0, carry = 0;
  let width = 0, height = 0;
  let current = new Float32Array(0), previous = new Float32Array(0);
  let normals = new Uint8Array(0);
  const applied = new WeakSet<Wave>();

  // A fixed time step keeps the damped wave equation stable across frame rates.
  function advance(dt: number, waves: Wave[], solid: Uint8Array) {
    for (const wave of waves) {
      if (applied.has(wave)) continue;
      applied.add(wave);
      const x = wave.x / 2, y = wave.y;
      for (let j = Math.max(1, Math.floor(y)-4); j <= Math.min(height-2, y+4); j++) {
        for (let i = Math.max(1, Math.floor(x)-5); i <= Math.min(width-2, x+5); i++) {
          const d = (i-x)**2 * .18 + (j-y)**2 * .32;
          current[j*width+i] += wave.strength * Math.exp(-d);
        }
      }
    }
    carry += Math.min(.08, Math.max(0, dt));
    while (carry >= 1/60) {
      for (let y=1;y<height-1;y++) {
        for (let i=y*width+1;i<(y+1)*width-1;i++) {
          if (solid[i]) { current[i]=previous[i]=0; continue; }
          const lap = current[i-1]+current[i+1]+current[i-width]+current[i+width]-4*current[i];
          previous[i] = current[i]+.963*(current[i]-previous[i])+.32*lap;
        }
      }
      const swap = previous;
      previous = current;
      current = swap;
      carry -= 1/60;
    }
    for (let i=width+1;i<current.length-width-1;i++) {
      normals[i*2] = Math.max(0, Math.min(255, Math.round(128+58*(current[i+1]-current[i-1]))));
      normals[i*2+1] = Math.max(0, Math.min(255, Math.round(128+58*(current[i+width]-current[i-width]))));
    }
  }

  return {
    render(source: HTMLCanvasElement, time: number, waves: Wave[], rain: number, solid: Uint8Array,
      wind:number, sunX:number, reflectedY:number, radius:number) {
      if (gl.isContextLost() || !gl.isProgram(program)) return null;
      if (!width || output.width !== source.width || output.height !== source.height) {
        output.width = source.width;
        output.height = source.height;
        gl.viewport(0, 0, output.width, output.height);
        gl.uniform2f(size, output.width, output.height);
        width = Math.ceil(output.width/2);
        height = output.height;
        previous = new Float32Array(width*height);
        current = new Float32Array(width*height);
        normals = new Uint8Array(width*height*2).fill(128);
      }
      advance(time-last,waves,solid);
      last=time;
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, width,height,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,normals);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1f(clock, time);
      gl.uniform1f(intensity, rain);
      gl.uniform1f(breeze,wind);
      gl.uniform3f(disc,sunX+.5,reflectedY-.5,radius+2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return output;
    },
    dispose() {
      gl.deleteTexture(normalMap);
      gl.deleteTexture(texture);
      pass.dispose();
    },
  };
}
