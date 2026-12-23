import { clamp, type Weather } from "./world";

const { abs, ceil, cos, floor, max, min, round, sin } = Math;
type Brush = CanvasRenderingContext2D;
type Flake = {
  x:number; y:number; vx:number; vy:number; age:number;
  color:string; kind:"spray"|"snow"|"chip"; size:number;
};

export function titleDetails(mask:Brush, size:number, tx:number, ty:number) {
  const {width:w,height:h} = mask.canvas;
  const pixels = mask.getImageData(0,0,w,h).data;
  const filled = (x:number,y:number) => pixels[(y*w+x)*4+3] >= 128;
  const unit = max(.65,min(1.65,size/64));
  const top = new Int32Array(w).fill(-1);
  const bottom = new Int32Array(w).fill(-1);
  const upper=new Path2D(), lower=new Path2D();
  const left=new Path2D(), right=new Path2D();
  // Trace once per font/layout change. Interior counters never hold snow.
  for(let x=1;x<w-1;x++) {
    for(let y=1;y<h-1;y++) {
      if(!filled(x,y)) continue;
      if(top[x]<0) top[x]=y;
      bottom[x]=y;
      // Assign corners once, so no pixel receives two layers of light.
      if(!filled(x,y-1)) upper.rect(x,y,1,1);
      else if(!filled(x,y+1)) lower.rect(x,y,1,1);
      else if(!filled(x-1,y)) left.rect(x,y,1,1);
      else if(!filled(x+1,y)) right.rect(x,y,1,1);
    }
  }

  function ledges(profile:Int32Array) {
    const sites = [];
    for(let start=0;start<w;) {
      const y=profile[start];
      let end=start+1;
      while(end<w && profile[end]===y) end++;
      if(y>=0 && end-start>=max(3,round(unit*3))) {
        const count=ceil((end-start)/(14*unit));
        for(let i=0;i<count;i++) {
          const a=start+round((end-start)*i/count);
          const b=start+round((end-start)*(i+1)/count);
          const seed=sin(a*17.27+y*5.33)*43758.5;
          const bias=seed-floor(seed);
          const corner=bias<.5?a:b-1;
          const x=profile===bottom ? corner : a+floor((b-a)*(.22+.56*bias));
          sites.push({a,b,x,y,bias,growth:1,hit:0});
        }
      }
      start=end;
    }
    return sites;
  }
  const caps=ledges(top);
  // Spread the melt points across the text instead of clustering on one glyph.
  const tips=ledges(bottom);
  const count=min(tips.length,max(4,min(8,round(w/85))));
  const icicles=Array.from({length:count},(_,i)=>{
    const site=tips[floor((i+.5)*tips.length/count)];
    const phase=(i+site.bias)/count;
    return {...site, released:-1, times:[.62+phase*.83,1.55+phase*.76,2.42+phase*.57]};
  });
  const sites=[...caps,...icicles];
  const drops:{x:number;y:number;age:number;depth:number;size:number;drift:number}[]=[];
  const particles:Flake[]=[];
  // Sweep the actual path so fast drops cannot skip a narrow stroke.
  function hit(x:number,y:number,dx:number,dy:number) {
    x-=tx;
    y-=ty;
    if(max(y,y-dy)<0 || min(y,y-dy)>=h || max(x,x-dx)<0 || min(x,x-dx)>=w) return;
    const steps=ceil(max(abs(dx),abs(dy)));
    for(let i=1;i<=steps;i++) {
      const px=round(x-dx*(1-i/steps)), py=round(y-dy*(1-i/steps));
      if(px>=0 && px<w && py>=0 && py<h && filled(px,py)) {
        return {x:px+tx,y:py+ty};
      }
    }
  }

  function splash(x:number,y:number) {
    for(const side of [-1,1]) release("spray",x-tx,y-ty-1,"#c4e2e7",side);
  }

  function brush(x:number,y:number,dx:number,dy:number) {
    const range=13*unit;
    if(min(y,y-dy)>h+range || max(y,y-dy)<-range ||
       min(x,x-dx)>w+range || max(x,x-dx)<-range) return;
    for(const site of sites) {
      const u=clamp(((x-site.x)*dx+(y-site.y)*dy)/(dx*dx+dy*dy || 1));
      if(Math.hypot(x-u*dx-site.x,y-u*dy-site.y)<range) {
        site.hit=dx<0?-1:1;
      }
    }
  }

  function release(kind:Flake["kind"], x:number,y:number,color:string,push:number) {
    if(particles.length>=48) return;
    const speed = push*(14+Math.random()*26);
    particles.push({kind,x,y,color,age:0,vx:speed,
      vy:-8-Math.random()*18,size:unit*(1.3+Math.random())});
  }

  function bead(c:Brush,x:number,y:number,size:number,stretch:number,day:number) {
    const r=floor(size/2);
    x=round(x);
    y=round(y);
    c.fillStyle=day?"#244955":"#102b40";
    c.fillRect(x-r,y+1,size,size-2+stretch);
    c.fillRect(x-r+1,y,size-2,size+stretch);
    c.fillStyle=day?"#87ccdfda":"#9fdceede";
    c.fillRect(x-r+1,y+1,size-2,size-2+stretch);
    c.fillStyle="#f3ffff";
    c.fillRect(x-r+1,y+1,1,1);
  }

  function draw(c:Brush,env:Weather,dt:number,direct:number) {
    const side=(env.x-.5)*2;
    c.save();
    c.globalCompositeOperation="source-atop";
    const edge=(path:Path2D,weight:number)=>{
      c.fillStyle=weight>0 ? (env.sun?"#ffedc2":"#ecfbff") : "#102731";
      c.globalAlpha=abs(weight)*(.06+.15*direct);
      c.fill(path);
    };
    edge(upper,1-abs(side)*.6);
    edge(lower,-.8);
    edge(left,-side);
    edge(right,side);
    c.globalCompositeOperation="source-over";
    const snow=env.sun?"#fffefa":"#dff4ff";
    const cover=env.titleSnow;
    const t=env.thaw;
    if(t===4) drops.length=0;
    for(const s of caps) {
      const {a,b,y,bias}=s;
      const shed=1.5+bias*1.3;
      const loose=bias>.62 && t>=shed && t-dt<shed;
      if(dt && (s.hit || loose) && s.growth>.65 && cover>.25) {
        for(let i=0;i<3;i++) release("snow",a+(b-a)*i/3,y-1,snow,s.hit || (i-1));
        s.growth=0;
      }
      s.hit=0;
      s.growth=min(1,s.growth+dt*(.18+.12*env.snow));
      if(!cover) continue;
      const growth=clamp((s.growth-.15)/.85);
      const height=unit*(1.6+env.snow*1.65+bias)*growth*Math.sqrt(cover);
      c.globalAlpha=min(1,cover*1.6)*min(1,growth*3);
      for(let i=a;i<b;i++) {
        const mound=round(height*(.76+.2*sin(i*.59)+.12*cos(i*1.2)));
        if(mound<1) continue;
        c.fillStyle="#8eb7c9";
        c.fillRect(i,y,1,1);
        c.fillStyle=snow;
        c.fillRect(i,y-mound,1,mound);
      }
    }

    for(const s of icicles) {
      const {x,y,bias,hit}=s;
      s.hit=0;
      if(t===4 || t<=dt) s.released=-1;
      if(!cover) continue;
      const length=round(unit*(3+6*bias)*Math.sqrt(cover));
      if(length>0) {
        c.globalAlpha=cover*.83;
        c.fillStyle="#7aafc9";
        c.fillRect(x-1,y+1,3,ceil(length*.35));
        c.fillStyle="#b9dfef";
        c.fillRect(x,y+1,2,ceil(length*.7));
        c.fillStyle=snow;
        c.fillRect(x,y+1,1,length);
      }
      if(t===4) continue;
      for(let i=0;i<s.times.length;i++) {
        const end=s.times[i];
        const duration=i===0 ? .84 : .59;
        if(i<=s.released || t<end-duration || t-dt>=end) continue;
        const progress=clamp(1-(end-t)/duration);
        const size=3+round(2*bias);
        const tip=y+length+1;
        if(t>=end || (hit && progress>.16)) {
          s.released=i;
          drops.push({x,y:tip,age:0,size,depth:.04+Math.random()*.68,
            drift:unit*(env.wind*9+hit*10+Math.random()*6-3)});
        } else {
          c.globalAlpha=clamp(progress*3);
          const stretch=round(3*clamp((progress-.7)/.3));
          bead(c,x,tip,3+round((size-3)*progress),stretch,env.day);
        }
        break;
      }
    }
    c.restore();
  }

  function fall(c:Brush,env:Weather,dt:number,horizon:number,impact:(x:number,y:number)=>boolean) {
    if(!particles.length && !drops.length) return;
    c.save();
    c.translate(tx,ty);
    for(let i=drops.length-1;i>=0;i--) {
      const p=drops[i];
      p.age+=dt;
      const depth=p.depth*(c.canvas.height-horizon);
      const end=horizon+depth-ty;
      const progress=clamp(p.age/(.62+.12*p.depth));
      const x=p.x+p.drift*progress;
      const y=p.y+(end-p.y)*progress*progress;
      if(progress===1) {
        drops.splice(i,1);
        const frozen=impact(tx+x,depth);
        for(const push of [-1,-.45,.45,1]) {
          release(frozen?"chip":"spray",x,end,frozen?"#deeff4":"#b3e1ed",push);
        }
        continue;
      }
      const tail=round(7*progress);
      c.fillStyle="#b8ebfa85";
      c.fillRect(round(x),round(y)-tail,1,tail);
      bead(c,x,y,p.size,round(progress*2),env.day);
    }
    for(let i=particles.length-1;i>=0;i--) {
      const p=particles[i];
      p.age+=dt;
      const spray=p.kind==="spray";
      const life=spray ? .2 : p.kind==="chip" ? .32 : .82;
      if(p.age>=life) {
        particles.splice(i,1);
        continue;
      }
      p.vy+=dt*190;
      p.x+=dt*(p.vx+env.wind*11);
      p.y+=dt*p.vy;
      c.fillStyle=p.color;
      c.globalAlpha=clamp((life-p.age)*6);
      const size=spray?1:round(p.size);
      c.fillRect(round(p.x),round(p.y),size,size);
    }
    c.restore();
  }

  return {draw,brush,fall,hit,splash};
}
