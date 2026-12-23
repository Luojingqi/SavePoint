import { clamp, type Gust, type Weather } from "./world";
import type { titleDetails } from "./title";


const {sin,cos,round,random,abs,PI} = Math;
type Brush = CanvasRenderingContext2D;
type Ripple = (x:number,y:number,strength:number)=>void;
const amber = ["#e1ab43","#be5033","#f1c569","#cc7237","#a74329"];
const pink = ["#f58c9f","#ffadbd","#fff3e3","#ef8296","#ffd1d3"];

export function foliage(w:number,h:number,shore:number) {
  const depth = h-shore;
  const scale = clamp((w*h-175000)/570000);
  const trees = [.046,.073,.197,.738,.894,.926];
  function spawn(layer:number, initial=false) {
    const size = [1,3,6][layer]+random()*[1,2,4][layer];
    const fromTree = !initial && layer===0 && random()<.26;
    const end = shore + depth*(layer===0 ? random()*.14 : .04+random()*.93);
    return {
      x: fromTree ? trees[Math.floor(random()*trees.length)]*w : random()*w,
      y: initial ? random()*end : fromTree ? shore-18 : -size,
      size, layer, end, afloat:0, life:2+random()*4, bounced:false, turn:0,
      phase: random()*2*PI, spin: (random()<.5?-1:1)*(.9+random()*2.4),
      color:Math.floor(random()*pink.length),
      vx:0, vy:0, speed:(.06+random()*.07+layer*.043)*Math.min(680,h),
    };
  }
  const bands = [40+30*scale,25+15*scale,8+7*scale].map((n,i)=>
    Array.from({length:round(n)},()=>spawn(i,true)));
  const clusters = trees.map((x,i)=>({
    x:round(w*x),y:shore-3-round(h*(i%2 ? .019 : .012)),
    tufts:Array.from({length:25},()=>({
      x:round((random()-.5)*22),y:round((random()-.5)*10),size:2+round(random()*4),
    })),
  }));

  function grove(c:Brush,env:Weather) {
    c.save();
    if(env.winter===1) { c.restore(); return; }
    for (const tree of clusters) {
      c.globalAlpha=(1-env.winter)*(env.sun ? .92 : .53);
      c.fillStyle=env.sun?"#574943":"#182b39";
      c.fillRect(tree.x,tree.y,2,shore-tree.y);
      for(const tuft of tree.tufts) {
        const bright=tuft.y<0;
        const y=tree.y+tuft.y+round(abs(tuft.x)*.32);
        for(const [amount,color,tip] of [
          [env.spring,bright?"#fbc4c7":"#c97e8c","#ffe0d6"],
          [env.summer,bright?"#578958":"#295552","#85a75c"],
          [env.autumn,bright?amber[tree.x%5]:"#994632","#f3ba61"],
        ] as const) {
          if(!amount) continue;
          c.globalAlpha=amount*(env.sun ? .93 : .48);
          c.fillStyle=color;
          c.fillRect(tree.x+tuft.x,y,tuft.size,3);
          c.fillStyle=tip;
          c.fillRect(tree.x+tuft.x,y,tuft.size-1,1);
        }
      }
    }
    c.restore();
  }

  function paint(c:Brush,env:Weather,t:number,dt:number,ripple:Ripple,
    title:ReturnType<typeof titleDetails>, pointer:Gust|null) {
    const density=env.spring+env.autumn;
    if(!density)return;
    c.save();
    const gust=1+1.25*Math.max(0,sin(t*.59)+.4*cos(t*1.9));
    for (const band of bands) for(let i=0;i<band.length;i++) {
      const p=band[i];
      const a=t*p.spin+p.phase+p.turn;
      const autumn=p.phase*density < 2*PI*env.autumn;
      const opacity=density*(env.sun?1:.52);
      c.fillStyle=(autumn?amber:pink)[p.color];
      if(p.afloat>0) {
        p.afloat+=dt;
        const near = p.x<w*.15 || p.x>w*.84 || (abs(p.x-w*.81)<52 && p.y-shore<28);
        p.x+=dt*(near?1:env.wind*7+sin(a)*2);
        if(p.afloat>p.life*(near?1.7:1)) {
          band[i]=spawn(p.layer);
          continue;
        }
        c.globalAlpha=opacity*.82*clamp((p.life*(near?1.7:1)-p.afloat)*2);
        c.fillRect(round(p.x),round(p.y+sin(a*.6)),round(p.size*.76),1);
        continue;
      }
      const drag=1-Math.exp(-dt*3);
      p.vx+=drag*(p.speed*(env.wind*gust+.6*sin(a*.8))-p.vx);
      p.vy+=drag*(p.speed*(.87+.45*cos(a)-.93*Math.max(0,gust-1)*sin(p.phase+t))-p.vy);
      if(pointer) {
        const dx=p.x-pointer.x, dy=p.y-pointer.y;
        const force=clamp(1-Math.hypot(dx,dy)/65)*pointer.speed*dt*420;
        p.vx+=force*(pointer.dx+dx/65);
        p.vy+=force*(dy/65-.65);
      }
      const dx=dt*p.vx, dy=dt*p.vy;
      p.x+=dx;
      p.y+=dy;
      // After bouncing once the particle falls behind the lettering.
      if(!p.bounced && dy>0) {
        const contact=title.hit(p.x,p.y,dx,dy);
        if(contact) {
          p.bounced=true;
          p.x=contact.x;
          p.y=contact.y-p.size*.5-1;
          p.vy=-p.speed*(autumn ? .45 : .7);
          p.vx+=(p.vx<0?-1:1)*p.speed*.55;
        }
      }
      if(p.bounced && autumn) p.turn+=(PI-p.turn)*(1-Math.exp(-dt*6));
      if(p.x>w+10)p.x=-9;
      if(p.x< -10)p.x=w+9;
      if(p.y>=p.end) {
        p.y=p.end;
        p.afloat=.001;
        if(p.layer>0)ripple(p.x,p.y-shore,.095);
        continue;
      }
      const quiet=clamp((.32-abs(p.x/w-.5))*12)*clamp((.18-abs(p.y/h-.46))*12);
      c.globalAlpha=opacity*(.68+p.layer*.15)*(1-.67*quiet);
      if(!p.layer) {
        c.fillRect(round(p.x),round(p.y),round(p.size),2);
        continue;
      }
      c.save();
      c.translate(round(p.x),round(p.y));
      c.rotate(a*.76);
      const r=p.size*.5;
      c.scale(r,r*(.16+.61*abs(sin(a))));
      c.beginPath();
      if(autumn) {
        if(p.color%2) {
          c.moveTo(-1,0);
          c.lineTo(-.4,-.16);
          c.lineTo(-.65,-.9);
          c.lineTo(.26,-.44);
          c.lineTo(1.25,0);
          c.lineTo(.28,.44);
          c.lineTo(-.65,.9);
          c.lineTo(-.4,.16);
        } else {
          c.moveTo(-1,0);
          c.arc(-.54,0,1.35,-.84,.84);
        }
      } else {
        c.moveTo(-1,0);
        c.bezierCurveTo(-.3,-1.1,1.5,-.88,.76,-.08);
        c.lineTo(.5,0);
        c.bezierCurveTo(1.33,.48,.1,1.3,-1,0);
      }
      c.fill();
      c.restore();
    }
    c.restore();
  }
  return {grove,paint};
}
