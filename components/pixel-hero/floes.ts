import { clamp, type Weather } from "./world";
import type { Wave } from "./water";


const {max,min,round,sin,cos,random,hypot,PI} = Math;
type Ripple = (x:number,y:number,strength:number)=>void;
type Point = { x:number; y:number };

function piece(x:number,y:number,r:number,fragment=false) {
  return {
    x,y,r,vx:random()*4-2,vy:0,angle:random()*6,spin:(random()-.5)*.18,
    shape:Array.from({length:9},()=>.75+random()*.29),
    age:0, melt:1, dip:0, pressed:0, fragment, cracked:false, sinking:false, lastSplash:-1,
  };
}
type Floe = ReturnType<typeof piece>;

export function driftIce(w:number,h:number,solid:(x:number,y:number)=>boolean) {
  let pieces:Floe[]=[];
  let previous=0, issued=0;
  const limit = min(26,round(w/58)+6);
  const scale = min(1.45,w/630,h/95);
  let held: {id:number; item:Floe; offset:Point; goal:Point; start:Point; moved:boolean} | null=null;

  function open(x:number,y:number,r:number) {
    return x>r && x<w-r && y>r*.5 && y<h-r*.5 &&
      !solid(x,y) && !solid(x-r,y) && !solid(x+r,y) && !solid(x,y-r*.42);
  }

  function spawn(tiny:boolean,source?:Point) {
    if(pieces.length>=limit+14)return;
    for(let i=0;i<36;i++) {
      const x=source?source.x+random()*26-13:random()*w;
      const y=source?source.y+random()*12-6:(.22+.76*random())*h;
      const r=max(3,scale*(tiny?4+random()*5:10+random()*14)*(.62+.61*y/h));
      if(open(x,y,r) && pieces.every(p=>hypot(p.x-x,(p.y-y)*2)>p.r+r)) {
        const p=piece(x,y,r);
        if(source)p.vx=(w*.5-x)*.05;
        pieces.push(p);
        return;
      }
    }
  }

  function step(env:Weather,t:number,dt:number,waves:Wave[],ripple:Ripple) {
    const amount=env.ice;
    const thawing=amount<previous;
    previous=amount;
    if(!amount) {
      pieces=[];
      held=null;
      issued=0;
      return;
    }
    // Only advancing ice supplies new floes. Broken pieces stay gone.
    while (issued < Math.round(limit*amount)) {
      spawn(issued++ % 3 === 0);
    }
    if (!dt) pieces.forEach(p=>p.age=1);
    for(const p of pieces) {
      p.age+=dt;
      p.dip*=Math.exp(-dt*3.4);
      if(p.sinking) p.melt-=dt*2.7;
      if(thawing) p.melt=min(p.melt,Math.sqrt(amount));
      if(!open(p.x,p.y,p.r*.32)) {
        p.vx+=(p.x<w*.5?1:-1)*dt*35;
        p.vy+=dt*18;
        if(solid(p.x,p.y)) p.melt-=dt*1.4;
      }
      const drag=held?.item===p?held:null;
      if(drag) {
        p.vx=max(-320,min(320,(drag.goal.x-p.x)*16));
        p.vy=max(-165,min(165,(drag.goal.y-p.y)*16));
      } else {
        p.vx+=(env.wind*2+sin(t*.34+p.angle)*3-p.vx)*dt*.74;
        p.vy+=(cos(t*.31+p.angle)*1.3-p.vy)*dt*.84;
        for(const wave of waves) {
          const dx=p.x-wave.x,dy=(p.y-wave.y)*2;
          const d=hypot(dx,dy)||1;
          const age=t-wave.start;
          if(age<1 && Math.abs(d-age*65)<7) {
            const force=dt*wave.strength*46*(1-age)*min(2,12/p.r);
            p.vx+=force*dx/d;
            p.vy+=force*dy/d*.5;
          }
        }
      }
      p.angle+=p.spin*dt;
      p.spin+=(sin(t*.3+p.x)*.054-p.spin)*dt*.34;
      const x=p.x+p.vx*dt, y=p.y+p.vy*dt;
      if(open(x,y,p.r*.56) || solid(p.x,p.y)) {
        p.x=max(p.r,min(w-p.r,x));
        p.y=max(p.r*.5,min(h-p.r*.5,y));
      } else { p.vx*=-.34; p.vy*=-.34; }
    }
    pieces=pieces.filter(p=>p.melt>.06);
    for(let i=0;i<pieces.length;i++) for(let j=0;j<i;j++) {
      const a=pieces[i], b=pieces[j];
      const dx=b.x-a.x,dy=2*(b.y-a.y),d=hypot(dx,dy)||.01;
      const overlap=(a.r*a.melt+b.r*b.melt)*.92-d;
      if(overlap<=0)continue;
      const nx=dx/d,ny=dy/d;
      const ratio=b.r*b.r/(a.r*a.r+b.r*b.r);
      const speed=max(0,(a.vx-b.vx)*nx+(a.vy-b.vy)*ny*2);
      for(const p of [a,b]) {
        const weight=p===a?-ratio:1-ratio;
        const x=p.x+nx*weight*overlap,y=p.y+ny*weight*overlap*.5;
        if(open(x,y,p.r*.44)) {p.x=x;p.y=y;}
        p.vx+=nx*weight*speed*1.3;
        p.vy+=ny*weight*speed*.65;
        p.spin+=weight*min(1,speed*.012);
      }
      if(speed>4 && t-a.lastSplash>.45) {
        ripple((a.x+b.x)/2,(a.y+b.y)/2,.26);
        a.lastSplash=t;
      }
    }
  }

  function hit(x:number,y:number,pad:number) {
    return pieces.find(p=>!p.sinking && hypot(p.x-x,(p.y-y)*1.85)<p.r*p.melt+pad);
  }

  function pointer(id:number,x:number,y:number,down:boolean,t:number,ripple:Ripple) {
    if(held) {
      if(held.id!==id)return false;
      if(hypot(x-held.start.x,y-held.start.y)>3)held.moved=true;
      held.goal={x:x+held.offset.x,y:y+held.offset.y};
      return true;
    }
    if(!down)return false;
    const item=hit(x,y,4);
    if(!item)return false;
    held={id,item,offset:{x:item.x-x,y:item.y-y},goal:{x:item.x,y:item.y},start:{x,y},moved:false};
    item.dip=1;
    item.pressed=t;
    item.lastSplash=t;
    ripple(item.x,item.y,.34);
    return true;
  }
  function release(id:number,cancel:boolean,ripple:Ripple) {
    if(held?.id!==id)return;
    const {item:p,moved}=held;
    held=null;
    p.vx*=.35;
    p.vy*=.35;
    if(cancel || moved || !pieces.includes(p))return;
    if(p.r<=8 || pieces.length>=limit+12) {
      p.sinking=true;
      p.spin=2;
      ripple(p.x,p.y,.62);
      return;
    }
    if(!p.fragment && p.r>=12 && !p.cracked) {
      p.cracked=true;
      return;
    }
    pieces.splice(pieces.indexOf(p),1);
    for(const side of [-1,1]) {
      const chip=piece(p.x+side*p.r*.53,p.y,p.r*.58,true);
      chip.vx=side*12;
      chip.spin=side*.9;
      pieces.push(chip);
    }
  }

  function paint(c:CanvasRenderingContext2D,shore:number,env:Weather,t:number) {
    if(!pieces.length)return;
    c.save();
    c.translate(0,shore);
    c.beginPath();
    c.rect(0,0,w,h);
    c.clip();
    pieces.sort((a,b)=>a.y-b.y);
    for(const p of pieces) {
      const r=p.r*p.melt;
      const y=p.y+sin(t*1.46+p.angle*4)*.74+p.dip*cos((t-p.pressed)*10)*2.3;
      const thickness=max(1,round(r*.18));
      const points=p.shape.map((k,i)=>{
        const a=i*PI*2/p.shape.length+p.angle;
        return {x:p.x+r*k*cos(a),y:y+r*k*sin(a)*.41};
      });
      c.globalAlpha=clamp(p.age*3)*clamp(r/3)*clamp(env.ice*4);
      // Scan horizontal spans so each layer shares the scene's pixel grid.
      for(let row=Math.floor(y-r*.46);row<=y+r*.46;row++) {
        let l=w,right=0;
        for(let i=0;i<points.length;i++) {
          const a=points[i], b=points[(i+1)%points.length];
          if((a.y>row)===(b.y>row))continue;
          const u=round(a.x+(b.x-a.x)*(row-a.y)/(b.y-a.y));
          l=min(l,u);right=max(right,u);
        }
        if(l>=right)continue;
        c.fillStyle="#0a27395e";
        c.fillRect(l+2,row+thickness+2,right-l,2);
        c.fillStyle=env.sun?"#528caa":"#254962";
        c.fillRect(l,row+1,right-l,thickness);
        c.fillStyle=env.sun?"#b2d9df":"#668da4";
        c.fillRect(l,row,right-l,1);
        const cap=round((right-l)*(.7+.14*sin(row*.77+p.angle))*env.winter);
        c.fillStyle=env.sun?"#edf8f5":"#a5bed1";
        if(row<y+r*.22)c.fillRect(l+1,row,cap,1);
        const seam=round(p.x+(row-y)*.48+sin(row*1.7));
        if(p.cracked && seam>l && seam<right) {
          c.fillStyle="#4069869c";
          c.fillRect(seam,row,1,1);
        }
        c.fillStyle=env.sun?"#ecffff":"#b4d9e7";
        c.fillRect(env.x*w<p.x?l:right-1,row,1,1);
      }
      c.fillStyle="#c6effb61";
      c.fillRect(round(p.x-r*.51),round(y+r*.45+thickness+2),round(r*.84),1);
    }
    c.restore();
  }
  return {step,paint,pointer,release,hit,spawn};
}
