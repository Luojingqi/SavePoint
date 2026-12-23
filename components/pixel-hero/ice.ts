import { clamp, surface } from "./world";

const { sin, cos, round, min, max, floor } = Math;
type Brush = CanvasRenderingContext2D;

// Lake coordinates start at the opposite shore. One field controls the visible
// edge, the wave solver and pointer hit testing, even during a thaw.
export function frozenLake(w: number, h: number) {
  const threshold = new Uint8Array(w*h);
  const solid = new Uint8Array(Math.ceil(w/2)*h);
  const frost = surface(w,h);
  const mask = surface(w,h);
  const image = mask.createImageData(w,h);
  const sheet = surface(w,h);
  const edge = surface(w,h);
  let seed = 8307;
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  let level = 0;
  let ready = false;
  let dirty = false;

  // Irregular cells are invisible until a click exposes a nearby seam.
  const cells: {x:number;y:number}[]=[];
  const seams: {x:number;y:number;length:number;age:number}[]=[];
  function prepare() {
    frost.clearRect(0,0,w,h);
    cells.length=0;
    for(let y=-12;y<h+20;y+=13) for(let x=-24;x<w+34;x+=27) {
      cells.push({x:x+random()*21,y:y+random()*11});
    }
    ready=true;
    for(let y=0;y<h;y++) {
      for(let x=0;x<w;x++) {
        const u=x/w, v=y/h;
        const side = min(u,1-u);
        const headland = .265+.038*sin(v*9+u*8)+.018*cos(v*28);
        const bank = .265+.045*cos(u*18)+.023*sin(u*49);
        const chip=.045*sin(x*.09+y*.22)+.026*cos(y*.68-x*.17)+random()*.015;
        const extent=min(side/headland,v/bank)+chip;
        threshold[y*w+x]=extent>1 ? 255 : 1+round(249*clamp(extent));
      }
    }
    for(let i=0;i<w/2;i++) {
      const x=random()*w, y=random()*h;
      frost.fillStyle="#deffff75";
      for(let j=0;j<3;j++) frost.fillRect(round(x+random()*8),round(y+random()*5),1+j%2,1);
    }
    // Scattered frosted patches with soft, broken edges.
    for(let i=0;i<w/7;i++) {
      const x=random()*w,y=random()**2*h;
      const radius=4+random()*16;
      frost.save();
      frost.translate(x,y);
      frost.scale(radius,radius*(.26+random()*.37));
      const patch=frost.createRadialGradient(0,0,0,0,0,1);
      patch.addColorStop(0,"#daedf84a");
      patch.addColorStop(.6,"#daedf81c");
      patch.addColorStop(1,"#daedf800");
      frost.fillStyle=patch;
      frost.fillRect(-1,-1,2,2);
      frost.restore();
    }
  }

  function crack(x:number,y:number) {
    const seam=seams.find(s=>Math.hypot(s.x-x,s.y-y)<16);
    if(seam) {
      seam.length=min(38,seam.length+10);
      seam.age=0;
    } else {
      seams.push({x,y,length:13,age:0});
      if(seams.length>9)seams.shift();
    }
  }

  function drawSeams(dt:number) {
    for(let i=seams.length-1;i>=0;i--) {
      const s=seams[i];
      s.age+=dt;
      if(s.age>8) { seams.splice(i,1); continue; }
      const r=s.length;
      const nearby=cells.filter(p=>Math.abs(p.x-s.x)<r+55 && Math.abs(p.y-s.y)<r+32);
      sheet.globalAlpha=.5*clamp((8-s.age)/3);
      for(let y=floor(s.y-r*.6);y<s.y+r*.6;y++) {
        for(let x=floor(s.x-r);x<s.x+r;x++) {
          if((x-s.x)**2+3*(y-s.y)**2>r*r)continue;
          let first=Infinity, second=Infinity;
          for(const p of nearby) {
            const d=(x-p.x)**2+3*(y-p.y)**2;
            if(d<first){second=first;first=d;}
            else if(d<second)second=d;
          }
          if(second-first>27)continue;
          sheet.fillStyle="#214756";
          sheet.fillRect(x,y,1,1);
          sheet.fillStyle="#c1e5ec";
          sheet.fillRect(x,y+1,1,1);
        }
      }
    }
  }

  function update(progress:number) {
    const next=round(progress*252);
    if (next===level && !dirty) return;
    dirty=false;
    level=next;
    if (!level) {
      ready=false;
      seams.length=0;
      solid.fill(0);
      return;
    }
    if (!ready) prepare();
    for(let i=0;i<threshold.length;i++) {
      const distance=level-threshold[i];
      image.data[i*4+3]=distance<0 ? 0 : min(255,120+distance*68);
    }
    mask.putImageData(image,0,0);
    // A displaced silhouette gives the frozen bank a submerged lip.
    edge.clearRect(0,0,w,h);
    const thickness = min(1,level/100);
    edge.drawImage(mask.canvas,0,round(4*thickness));
    edge.globalCompositeOperation="source-in";
    edge.fillStyle="#12395096";
    edge.fillRect(0,0,w,h);
    edge.globalCompositeOperation="source-over";
    edge.drawImage(mask.canvas,0,round(2*thickness));
    edge.globalCompositeOperation="source-in";
    edge.fillStyle="#5488a1";
    edge.fillRect(0,0,w,h);
    edge.globalCompositeOperation="source-over";
    for(let y=0;y<h;y++) for(let x=0;x<w;x+=2) {
      solid[y*Math.ceil(w/2)+x/2]=Number(threshold[y*w+x]<=level);
    }
  }

  function contains(x:number,y:number) {
    return level>0 && x>=0 && x<w && y>=0 && y<h && threshold[floor(y)*w+floor(x)]<=level;
  }

  function detach(x:number,y:number) {
    if(!contains(x,y))return;
    crack(x,y);
    const r=min(13,round(w*.032));
    for(let i=0;i<=r;i+=2) {
      for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]) {
        const u=round(x+i*dx),v=round(y+i*dy);
        if(u<1||u>=w-1||v<1||v>=h-1||contains(u,v))continue;
        for(let b=max(0,v-6);b<min(h,v+7);b++) {
          for(let a=max(0,u-12);a<min(w,u+13);a++) {
            if((a-u)**2+4*(b-v)**2<98+random()*28)threshold[b*w+a]=255;
          }
        }
        dirty=true;
        return {x:u,y:v};
      }
    }
  }

  function draw(ctx:Brush,shore:number,day:number,dt:number,direct:number,lightX:number) {
    if(!level) return;
    const fade=clamp(level/100);
    ctx.save();
    ctx.globalAlpha=fade*fade;
    ctx.drawImage(edge.canvas,0,shore);
    sheet.save();
    const base = sheet.createLinearGradient(0,0,0,h);
    base.addColorStop(0,day?"#c1dce2":"#597d96");
    base.addColorStop(1,day?"#e3f1ee":"#7d9baf");
    sheet.fillStyle=base;
    sheet.fillRect(0,0,w,h);
    // Broad ambient tint only. The opaque sheet covers moving water highlights.
    const light = sheet.createLinearGradient(0,0,w,0);
    const tint = day ? "255,227,172" : "180,215,237";
    light.addColorStop(0,`rgba(${tint},${.09*(1-lightX)})`);
    light.addColorStop(lightX,`rgba(${tint},.09)`);
    light.addColorStop(1,`rgba(${tint},${.09*lightX})`);
    sheet.fillStyle=light;
    sheet.globalAlpha=direct*(day ? 1 : .55);
    sheet.fillRect(0,0,w,h);
    sheet.globalAlpha=1;
    sheet.drawImage(frost.canvas,0,0);
    drawSeams(dt);
    sheet.globalCompositeOperation="destination-in";
    sheet.globalAlpha=1;
    sheet.drawImage(mask.canvas,0,0);
    sheet.restore();
    ctx.globalAlpha=fade;
    ctx.drawImage(sheet.canvas,0,shore);
    ctx.restore();
  }
  return {update,contains,detach,draw,solid};
}
