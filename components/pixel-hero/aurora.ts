import { fullscreenShader } from "./shader";
import { surface } from "./world";

// Store only emitted light. Black is neutral when composited with "screen".
const fragment = `
precision highp float;
uniform sampler2D field;
uniform vec2 size;
uniform float time;

float noise(vec2 p) {
  vec2 f = fract(p);
  return texture2D(field,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
}

vec3 veil(vec2 p,float seed,float direction) {
  float slow = time * direction;
  float x = p.x + .055*(.3-p.y)*direction;
  float warp = noise(vec2(x*3.8+slow*.012,seed+time*.019))-.5;
  float u = x + warp*.19 + .023*noise(vec2(x*17.,seed+slow*.046));
  float fold = noise(vec2(u*14.+seed,slow*.05));
  float crest = .28 + .22*warp + .085*(fold-.5)
              + .048*(noise(vec2(u*33.,time*.067+seed))-.5);
  float d = crest + seed*.003 - p.y;
  float lengthScale = .17+.16*noise(vec2(u*8.,seed+time*.04));
  float fade = smoothstep(-.045,.018,d)*(1.-smoothstep(.005,lengthScale,d));
  float fringe = noise(vec2(x*264.+warp*7.+seed,slow*.13+p.y*1.7));
  float fine = noise(vec2(x*510.+warp*13.,time*.18+seed));
  float textureLight = .35+.44*fringe+.21*fine;
  float mass = smoothstep(.12,.86,noise(vec2(u*5.4+slow*.025,seed+8.)));
  float power = (.24+.76*mass)*(.68+.32*fold);
  vec3 haze = vec3(.21,.42,.47)*.078*exp(-38.*d*d);
  vec3 tint = mix(vec3(.34,.79,.63),vec3(.38,.55,.71),smoothstep(.04,.22,d));
  vec3 threads = vec3(.57,.91,.74)*.095*fringe*fringe*exp(-16.*abs(d));
  return power*(haze + fade*(tint*.21*textureLight+threads));
}

void main(){
  vec2 uv = vec2(gl_FragCoord.x, size.y-gl_FragCoord.y)/size;
  vec2 p = vec2(uv.x,uv.y*.58);
  float sides = smoothstep(.06,.4,abs(p.x-.5));
  float crown = 1.-smoothstep(.04,.33,p.y);
  float mask = mix(.035,1.,max(sides,crown*.66))*(1.-smoothstep(.4,.57,p.y));
  vec3 light = veil(p,2.,1.) + .54*veil(p,23.,-.73);
  gl_FragColor = vec4(min(light,vec3(.19,.29,.26))*mask,1.);
}`;

function createCurtain(noise: Uint8Array) {
  const pass=fullscreenShader(fragment);
  if(!pass) return null;
  const {canvas,gl,program}=pass;
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,noise);
  const size=gl.getUniformLocation(program,"size");
  const time=gl.getUniformLocation(program,"time");
  return {
    render(w:number,h:number,t:number) {
      if (gl.isContextLost() || !gl.isProgram(program)) return null;
      if (canvas.width!==w || canvas.height!==h) {
        canvas.width=w;
        canvas.height=h;
      }
      gl.viewport(0,0,w,h);
      gl.uniform2f(size,w,h);
      gl.uniform1f(time,t);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return canvas;
    },
    dispose() {
      gl.deleteTexture(texture);
      pass.dispose();
    },
  };
}

type Brush = CanvasRenderingContext2D;

export function createAurora() {
  let seed = 3479;
  const noise = Uint8Array.from({length:65536},()=>{
    seed = seed * 16807 % 2147483647;
    return seed & 255;
  });
  const shader = createCurtain(noise);
  const light = surface(1,1);
  const reflection = surface(1,1);
  let last = -1;

  function sample(n:number) {
    const i = Math.floor(n);
    const f = n-i;
    return (noise[i&65535]+(noise[(i+1)&65535]-noise[i&65535])*f*f*(3-2*f))/255;
  }

  function fallback(w:number,h:number,t:number) {
    light.fillStyle="#000";
    light.fillRect(0,0,w,h);
    const tint=light.createLinearGradient(0,-h*.52,0,0);
    tint.addColorStop(0,"#000000");
    tint.addColorStop(.58,"#0d1a22");
    tint.addColorStop(.88,"#184334");
    tint.addColorStop(1,"#000000");
    light.fillStyle=tint;
    for(let x=0;x<w;x++) {
      const u=x/w;
      const warp=sample(u*5+t*.046);
      const fold=sample(27+u*16+warp*2+t*.08);
      const y=h*(.37+.27*warp+.13*fold);
      light.save();
      light.translate(x,Math.round(y));
      light.globalAlpha=Math.min(1,Math.abs(u-.5)**2*7)*(.4+.38*fold+.2*sample(x*.53+t*.14));
      light.fillRect(0,-h*.52,1,h*.52);
      light.restore();
    }
  }

  function update(w:number,h:number,t:number) {
    if (light.canvas.width===w && light.canvas.height===h && t-last<1/15) return;
    last=t;
    if (light.canvas.width!==w || light.canvas.height!==h) {
      light.canvas.width=w;
      light.canvas.height=h;
      reflection.canvas.width=Math.max(1,Math.round(w/8));
      reflection.canvas.height=18;
    }
    const frame=shader?.render(w,h,t);
    if(frame) light.drawImage(frame,0,0);
    else fallback(w,h,t);
    // The lake carries the broad colors, not the full-resolution sky.
    reflection.drawImage(light.canvas,0,0,reflection.canvas.width,reflection.canvas.height);
  }

  return {
    sky(ctx:Brush,t:number,intensity:number) {
      update(ctx.canvas.width,Math.ceil(ctx.canvas.height*.58),t);
      ctx.save();
      ctx.globalCompositeOperation="screen";
      ctx.globalAlpha=intensity;
      ctx.drawImage(light.canvas,0,0);
      ctx.restore();
    },
    water(ctx:Brush,t:number,intensity:number) {
      const {width,height}=ctx.canvas;
      ctx.save();
      ctx.globalCompositeOperation="screen";
      for(let y=0;y<height;y+=2) {
        const depth=y/height;
        const row=Math.floor(14-depth*11);
        const chop=sample(y*.71+t*.4);
        const shift=Math.round((chop-.5)*width*.035);
        ctx.globalAlpha=intensity*(.09+.33*chop)*Math.sin(depth*Math.PI);
        ctx.drawImage(reflection.canvas,0,row,reflection.canvas.width,1,
          shift-width*.025,y,width*1.05,2);
      }
      ctx.restore();
    },
    dispose(){shader?.dispose();},
  };
}
