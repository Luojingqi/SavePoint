import { clamp, rgb, tint, type Weather, type Gust } from "./world";

type Brush = CanvasRenderingContext2D;
const { sin, cos, round, abs, min, max, floor } = Math;

function block(c: Brush, color: string, x: number, y: number, width = 1, height = 1) {
  c.fillStyle = color;
  c.fillRect(round(x), round(y), round(width), round(height));
}

// Each pair gives the width and height of a step in a cloud silhouette.
const banks = [
  [9,1, 5,3, 3,5, 7,6, 3,5, 2,9, 4,12, 3,15, 9,16, 5,14, 3,10, 4,11, 6,10, 3,6, 7,5, 4,3, 12,1],
  [5,1, 3,3, 5,5, 5,4, 2,7, 5,8, 3,10, 6,10, 2,8, 5,6, 4,7, 7,6, 4,3, 9,2, 7,1],
  [7,1, 9,2, 6,4, 5,3, 3,5, 7,6, 3,4, 7,3, 8,2, 13,1],
];

export function drawClouds(c: Brush, env: Weather) {
  const {width:w, height:h} = c.canvas;
  const {day,gold,overcast,drift} = env;
  const cloudTone = (color: number[], light: number) =>
    rgb(tint(color, tint([24,42,63], [111,135,153], day).map(v => v + light), overcast * .86));
  const top = cloudTone(tint(tint([80,114,141],[255,252,236],day),[255,211,146],gold), 19);
  const mid = cloudTone(tint(tint([38,68,96],[227,238,237],day),[229,158,117],gold), 0);
  const base = cloudTone(tint(tint([24,45,71],[153,186,202],day),[143,107,117],gold), -12);
  let transmission = 1;
  c.save();
  // Keep the middle third clear for the wordmark, including on narrow screens.
  for (const [start,altitude,shape,size,rate] of [
    [.04,.22,0,1,1],[.39,.14,2,.8,2],[.76,.275,1,1.15,1],
    [.21,.61,2,.72,3],[.63,.65,1,.63,2],[.9,.595,2,.53,3],
  ]) {
    const unit = min(w*.0034,h*.0042)*size;
    const bank = banks[shape];
    const y = round(h*(altitude + overcast*.033));
    let x = round((((start+drift*rate/16)%1+1)%1*1.48-.38)*w);
    const opacity = (.25+.52*day+.16*gold+.23*overcast)*(shape===2 ? .67:1);
    c.globalAlpha = clamp(opacity);
    const litLeft = env.x*w < x+unit*34;
    const startX = x;
    for (let i=0;i<bank.length;i+=2) {
      const length = max(1,round(bank[i]*unit));
      const rise = max(1,round(bank[i+1]*unit*(1+.75*overcast)));
      const rim = max(1,round(unit));
      const shade = round(rise*(.24+.09*sin(i*.7)));
      block(c,mid,x,y-rise,length,rise);
      block(c,base,x,y-shade,length,shade);
      block(c,top,x,y-rise,length,min(rise,rim));
      const step = bank[i+1]-(bank[i+(litLeft?-1:3)] ?? 0);
      if (step>0) block(c,top,litLeft?x:x+length-rim,y-rise,rim,step*unit);
      const distance = Math.hypot(max(0,x-env.x*w,env.x*w-x-length),max(0,y-rise-env.y*h,env.y*h-y));
      transmission = min(transmission,1-opacity*clamp(1-distance/(min(w,h)*.04)));
      x+=length;
    }
    block(c,mid,startX+unit*13,y+unit*1.5,unit*24);
    block(c,base,x+unit*2,y-unit*2,unit*6);
  }
  c.restore();
  return transmission;
}

export function valleyMist(c: Brush, env: Weather, shoreline: number, lake = false) {
  if (env.fog < .02) return;
  const w = c.canvas.width;
  c.save();
  for (let i=0;i<3;i++) {
    const x=w*(.24+i*.24+.07*sin(env.drift*6+i));
    const y=shoreline-(lake?2:12+i*4);
    c.translate(x,y);
    c.scale(w*.21,lake?5:9);
    const gradient=c.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,"#fff0d9");
    gradient.addColorStop(1,"#fff0d900");
    c.fillStyle=gradient;
    c.globalAlpha=env.fog*(lake ? .18:.34);
    c.fillRect(-1,-1,2,2);
    c.resetTransform();
  }
  c.restore();
}

// Distant wooden surfaces share the light and haze of the opposite shore.
function shoreTone(env: Weather, night: number[], day: number[]) {
  if (!env.sun) return rgb(night);
  const warm = tint(day,[172,136,91],env.gold*.26);
  return rgb(tint(warm,[73,103,112],env.overcast*.38));
}

export function cabin(c: Brush, env: Weather, shore: number, time: number) {
  const x=round(c.canvas.width*.81);
  const y=shore-4;
  const timber=shoreTone(env,[16,28,40],[82,109,100]);
  const roof=shoreTone(env,[32,49,61],[116,111,96]);
  const light=rgb(tint([255,196,99],[127,160,164],env.day*(1-env.rain*.28)));
  c.save();
  c.translate(x,y);
  c.scale(c.canvas.width>1050?2:1,c.canvas.width>1050?2:1);
  const snow=env.sun?"#e0eef0":"#98b8c8";
  const grain=shoreTone(env,[47,49,51],[109,120,106]);
  block(c,timber,-19,-1,42,3);
  // Split rails and stacked firewood, kept low against the skyline.
  for(const start of [-39,22]) {
    block(c,grain,start,-3,19);
    block(c,timber,start,-1,19);
    for(let j=0;j<4;j++) {
      block(c,timber,start+6*j,-5,2,7);
      c.globalAlpha=env.winter;
      block(c,snow,start+6*j,-6,2);
      c.globalAlpha=1;
    }
  }
  for(let j=0;j<3;j++) for(let i=0;i<4-j;i++) {
    const u=14+3*i+j,v=-2-j*2;
    block(c,timber,u,v,3,3);
    block(c,grain,u,v,2,2);
  }
  c.globalAlpha=env.winter;
  block(c,snow,15,-7,9);
  c.globalAlpha=1;
  if (env.sun && env.winter<.2 && env.rain<.04) {
    block(c,timber,-33,-11,1,12);
    for(let i=0;i<22;i++) block(c,grain,-33+i,-10+sin(i*.15));
    for(let i=0;i<3;i++) {
      const hue=["#acbcb0","#7eaaa4","#958e79"][i];
      for(let j=0;j<5;j++) block(c,hue,-30+i*6+j*env.wind*.42*sin(time*1.18+i),-9+j,4);
    }
  }
  if(env.autumn) {
    c.globalAlpha=env.autumn*(env.sun?.86:.46);
    for(let i=0;i<32;i++) {
      const offset=i%8;
      block(c,i%3?"#b45f34":"#dca447",(i<16?-35:23)+offset*1.5,-1-(i%5)*sin(offset*.4),2);
    }
    c.globalAlpha=1;
  }
  block(c,timber,-11,-10,24,10);
  block(c,timber,6,-17,3,8);
  block(c,roof,5,-18,5,2);
  for(let j=0;j<8;j++) {
    block(c,roof,-5-j,-16+j,12+j*2);
    block(c,timber,-5-j,-16+j,j*2+1);
  }
  if (env.winter > .02) {
    c.globalAlpha = env.winter;
    for (let j=0;j<8;j++) {
      block(c,"#d6e7e9",-6-j,-17+j,2);
      block(c,"#d6e7e9",5+j,-17+j,2);
    }
    block(c,snow,-6,-17,13);
    block(c,snow,-14,-10,30);
    for(const icicle of [-14,-10,-4,4,12,15]) {
      block(c,snow,icicle,-9,1,(2+Math.abs(icicle%4))*env.winter);
    }
    c.globalAlpha=1;
  }
  block(c,env.sun?"#384f50":"#121f2b",-14,-9,30);
  block(c,light,-8,-7,2,3);
  block(c,light,-5,-7,2,3);
  block(c,light,5,-7,5,3);
  block(c,timber,7,-7,1,3);
  block(c,env.sun?"#344d4c":"#101d28",-1,-6,4,6);
  block(c,light,-6,-12,2,2);
  if (!env.sun && time%19<3) {
    const u=5+floor(time%19*1.55);
    block(c,timber,u,-7,1,3);
  }
  if (env.sun && env.rain<.12 && env.winter<.2 && time%22>16) {
    block(c,"#132a32",-4,-19,3,2);
    block(c,"#132a32",-2,-20,2,2);
    block(c,grain,0,-19);
    block(c,"#132a32",-6,-20+sin(time*3),2);
  }
  if (env.rain > .05) {
    c.globalAlpha = env.rain*.8;
    for (const side of [-1,1]) {
      const age = (time*(side===1?1.67:1.23)+.37)%1;
      block(c,"#b6d2df",side===1?15:-14,-8+age*age*8,1,age>.65?2:1);
    }
  }
  for(let i=0;i<10;i++) {
    const age=(time*.085+i/10)%1;
    c.globalAlpha=(1-age)*.26;
    block(c,"#d9e3d7",6+age*env.wind*16+sin(age*7+time)*2,-20-age*23,2+age*5,2);
  }
  c.restore();
}

export function foreground(c: Brush, env: Weather, time: number, gust: Gust | null) {
  const {width:w,height:h}=c.canvas;
  const dark=rgb(tint([6,17,29],[21,53,51],env.day));
  const leaf=rgb(tint(tint([14,37,46],[48,96,74],env.day),[166,91,43],env.autumn*(.3+.7*env.day)));
  const rim=rgb(tint(tint([33,64,70],[113,150,89],env.day),[232,172,71],env.autumn*(.31+.69*env.day)));
  for(const [x,y,width] of [[-8,22,48],[26,13,31],[54,7,27]]) {
    for(let j=0;j<y;j++) {
      block(c,j<2?rim:j<6?leaf:dark,x-floor(j*.65),h-y+j,width+floor(j*.7));
    }
    c.save();
    c.globalAlpha=env.winter;
    block(c,env.sun?"#e4eef1":"#92aebc",x-1,h-y-2,width+2,3);
    c.restore();
  }
  for(let i=0;i<48;i++) {
    const left=i<16;
    const x=left?i*3:w-1-((i*37)%85);
    const length=left?12+i%11:12+((i*17)%39);
    const y=left?h-11:h;
    const push=gust?gust.dx*gust.speed*clamp(1-Math.hypot(x-gust.x,y-gust.y)/73):0;
    const lean=.24*sin(i*13)+.12*env.wind*sin(time*1.2+x*.045)+push*.58;
    for(let j=0;j<=length;j++) {
      const u=j/length;
      block(c,i%4===0?leaf:dark,x+u*u*lean*length,y-j,u<.35?2:1);
    }
    const tip=x+lean*length, top=y-length;
    if(!left && i%6===0) {
      block(c,env.sun?"#725137":"#172a35",tip-1,top-6,3,8);
      c.globalAlpha=env.winter;
      block(c,"#c2d5df",tip-1,top-7,3,2);
      c.globalAlpha=1;
    }
    if(left && i%3===1) {
      c.globalAlpha=env.spring+env.summer;
      block(c,leaf,tip-3,top+4,4,2);
      block(c,env.sun?"#fff3d3":"#71949c",tip-2,top-1,5,2);
      block(c,env.sun?"#fff3d3":"#71949c",tip-1,top-2,2,4);
      block(c,"#c99c56",tip,top);
      c.globalAlpha=1;
    }
  }
  c.save();
  for(let i=0;i<28;i++) {
    const reach=(i<12?i*7:w*(.04+.28*(i-12)/16));
    const x=i%2?w-14-reach:10+reach;
    const y=h-27-(i*17)%49;
    const scatter=gust?clamp(1-Math.hypot(x-gust.x,y-gust.y)/83)*gust.speed*32:0;
    c.globalAlpha=(1-env.day)*clamp(1-env.rain*3)*(i<12?.22*(1-env.winter)+.78*env.summer:env.summer)*(.51+.46*sin(time*1.5+i*4));
    block(c,"#ffdb89",x+sin(time+i)*6+cos(i*4)*scatter,y+cos(time*.63+i)*7-scatter,2,2);
  }
  c.restore();
}


export function landing(c: Brush, env: Weather, shore: number, time: number,
  frozen: (x:number,y:number)=>boolean) {
  const w=c.canvas.width;
  const unit=w>1050?2:1;
  const origin=round(w*.81);
  const dark=shoreTone(env,[8,21,32],[52,74,72]);
  const plank=shoreTone(env,[41,57,66],[109,120,106]);
  const rim=shoreTone(env,[76,90,99],[148,151,128]);
  const hull=shoreTone(env,[42,52,61],[103,96,78]);
  const snow=rgb(tint([163,190,204],[233,244,244],env.day));
  function rect(color:string,x:number,y:number,width=1,height=1) {
    c.fillStyle=color;
    c.fillRect(round(x),round(y),width,height);
  }

  c.save();
  c.translate(origin,shore);
  c.scale(unit,unit);
  // Steps descend from the door to a short pier running west.
  for(let i=0;i<8;i++) {
    rect(dark,-6-i,-4+2*i,11,2);
    rect(i%2?rim:plank,-5-i,-4+2*i,9);
  }
  c.globalAlpha=.29;
  rect(dark,-47,13,46,3);
  c.globalAlpha=1;
  rect(dark,-47,9,46,5);
  for(let j=0;j<11;j++) {
    rect(j%3?plank:rim,-46+j*4,8,3,4);
    rect(rim,-46+j*4,8,3);
    c.globalAlpha=env.winter;
    rect(snow,-46+j*4,8,3,j%3?2:3);
    c.globalAlpha=1;
  }
  for(const x of [-46,-29,-4]) {
    rect(dark,x,6,3,11);
    rect(plank,x,6,1,9);
    rect(rim,x,5,3);
    c.globalAlpha=env.winter;
    rect(snow,x,4,3);
    c.globalAlpha=1;
  }
  // A lantern and a narrow reflection below it.
  rect(dark,-29,-5,2,13);
  rect(dark,-31,-5,6);
  rect(dark,-30,-10,4,5);
  rect(dark,-31,-11,6);
  rect(env.sun?rim:"#ffd083",-29,-9,2,3);
  const still=frozen(origin-28*unit,18*unit);
  if(!env.sun) {
    for(let j=0;j<8;j++) {
      c.globalAlpha=(8-j)*.065;
      rect("#ffcb79",-29+(still?0:sin(j+time*.44)),18+j*2,2+j%3);
    }
    c.globalAlpha=1;
  }
  const locked=frozen(origin-51*unit,21*unit);
  const tide=locked?0:sin(time*.91)*.88;
  const sway=locked?0:cos(time*.72)*1.25;
  const bx=-52+sway, by=19+tide;
  for(let i=0;i<13;i++) {
    rect(dark,-45-i*.58,7+i+sin(i*.27)*2);
  }
  c.translate(round(bx),round(by));
  c.globalAlpha=locked ? .19:.36;
  for(let i=0;i<6;i++) rect(dark,-10+i+(locked?0:sin(time*.44+i)),4+i*2,21-2*i);
  c.globalAlpha=1;
  rect(dark,-13,-2,27,2);
  rect(dark,-11,0,23,3);
  rect(hull,-10,0,21,2);
  rect(dark,-9,3,19);
  rect(rim,-13,-3,27);
  rect(plank,-9,-4,17);
  rect(dark,-7,-4,5);
  rect(dark,0,-4,6);
  for(let j=0;j<12;j++) rect(rim,-4+j,-6+j*.45);
  c.globalAlpha=env.winter;
  rect(snow,-12,-4,24);
  rect(snow,-8,-5,14);
  c.restore();
}


// A short visit between the trees on the left bank.
export function distantShore(c: Brush, env: Weather, shore: number, time: number) {
  const t=(time+7)%47;
  if(t>26 || !env.sun || env.winter>.16 || env.rain>.4) return;
  const distance=Math.min(t,26-t,6);
  const walking=distance<6;
  const drink=walking?0:Math.max(0,sin((t-6)*.86));
  c.save();
  c.globalAlpha=Math.min(1,distance/2)*(1-env.winter/.16);
  c.translate(round(c.canvas.width*.16+distance*4),shore-1);
  c.scale(t>20?-1:1,1);
  c.fillStyle="#935e3d";
  c.fillRect(-5,-10,10,5);
  c.fillRect(-6,-9,2,3);
  for(let j=0;j<4;j++) {
    const x=[-5,-3,2,4][j];
    const stride=walking?round(sin(t*6+j*2)):0;
    c.fillRect(x,-6,1,4);
    c.fillRect(x+stride,-3,1,3);
  }
  for(let i=0;i<6;i++) c.fillRect(3+round(i*(.42+drink*.5)),-10+round(i*(drink*2-1)),3,3);
  const x=5+round(drink*3), y=-15+round(drink*10);
  c.fillRect(x,y,5,3);
  c.fillRect(x,y-2,1,2);
  c.fillRect(x+2,y-2,1,2);
  c.fillStyle="#d5b68c";
  c.fillRect(-6,-10,2,2);
  c.fillRect(-3,-9,1,1);
  c.fillRect(0,-8,1,1);
  c.fillStyle="#182a30";
  c.fillRect(x+3,y+1,1,1);
  c.restore();
}