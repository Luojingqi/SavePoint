import type { Weather } from "./world";

const { sin, cos, round, floor, PI, random } = Math;
type Brush = CanvasRenderingContext2D;

export function sceneEffects(w: number, h: number) {
  const particles = Array.from({length:Math.min(760,round(w*h/750))},()=>({
    x:random()*w, y:random()*h, z:random(), phase:random()*2*PI,
  }));
  let travel = 0;
  let nextMeteor = 0;
  let meteor = { x:0, y:0, slope:0, length:0, age:0 };

  function sky(c: Brush, env: Weather, t: number, dt: number) {
    c.save();
    if (env.bow) {
      // Project the antisolar point below the horizon as the sun climbs.
      const altitude = Math.max(0, (.84-env.y)/.66);
      const x = w*(.5+(.5-env.x)*.78);
      const radius = Math.min(h*.325,w*.49);
      const y = h*.817+radius*(.06+altitude**2*1.08);
      const bow = c.createRadialGradient(x,y,radius*.84,x,y,radius);
      bow.addColorStop(0,"#94b0ef00");
      bow.addColorStop(.19,"#95a8deac");
      bow.addColorStop(.36,"#8dd5dacc");
      bow.addColorStop(.52,"#9fddafdb");
      bow.addColorStop(.68,"#f8dd91de");
      bow.addColorStop(.83,"#faac87ba");
      bow.addColorStop(1,"#ef908b00");
      c.globalAlpha=env.bow*(1-altitude**3)*(.68-.3*env.overcast);
      c.fillStyle=bow;
      c.fillRect(0,0,w,h*.817);
    }
    if (env.galaxy) {
      c.fillStyle="#c9deff";
      for (const p of particles) {
        const u=p.x/w;
        const axis=.61-.48*u+.042*sin(11*u);
        const distance=(.5-p.z)*p.y*.36;
        const dust=Math.abs(distance-h*.013*sin(23*u))<h*.018;
        c.globalAlpha=env.galaxy*(dust ? .12:.72)*(.73+.23*sin(t*.45+p.phase));
        c.fillRect(round(p.x),round(h*axis+distance),1,1);
        if (p.z>.9) {
          for(let j=0;j<6;j++) c.fillRect(round(p.x+13*sin(j*p.x)),round(h*axis+13*cos(j*p.y)),1,1);
        }
      }
    }
    if (env.meteors) {
      nextMeteor-=dt;
      if(nextMeteor<=0) {
        nextMeteor=3+random()*5;
        meteor={x:(.28+random()*.7)*w,y:random()*h*.32,
          slope:.3+random()*.48,length:48+floor(random()*55),age:.14};
      }
      meteor.age+=dt;
      if(meteor.age<1) {
        c.fillStyle="#d4f7f4";
        for(let j=0;j<meteor.length;j++) {
          c.globalAlpha=env.meteors*sin(meteor.age*PI)*(1-j/meteor.length);
          const d=meteor.age*w*.21-j;
          c.fillRect(round(meteor.x-d),round(meteor.y+d*meteor.slope),1,1);
        }
      }
    } else nextMeteor=0;
    c.restore();
  }

  function foreground(c: Brush, env: Weather, time: number, dt: number) {
    travel+=env.wind*dt;
    c.save();
    const flakes=floor(env.snow*particles.length);
    for(let i=0;i<flakes;i++) {
      const p=particles[i];
      const phase=time*(.64+p.z)+p.phase;
      const size=p.z>.8?2:1;
      const x=(p.x+travel*(17+p.z*31)+sin(phase)*16+cos(phase*.42)*13+w)%w;
      const y=(p.y+time*(32+p.z*68)+sin(phase)*4+h)%h;
      c.fillStyle="#effaff";
      c.globalAlpha=(.34+.55*p.z)*
        (Math.abs(x/w-.5)<.3 && y/h>.32 && y/h<.57 ? .36:1);
      c.fillRect(round(x),round(y),size,size);
      if(p.z>.92) {
        c.fillRect(round(x+cos(phase)*2),round(y+sin(phase)*2),1,2);
      }
    }
    c.restore();
  }
  return {sky,foreground};
}