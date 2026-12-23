const { sin, cos, PI, max, min, abs, floor, round } = Math;
export const clamp = (x: number) => max(0, min(1, x));

export const halfDay = 600;
export const orbitWidth = .784;

export const seasons = ["春", "夏", "秋", "冬"] as const;

function forecast() {
  const chance = (p: number) => Math.random() < p;
  return {
    rain: chance(.35), snow: chance(.8), mist: chance(.6), bow: chance(.5),
    galaxy: chance(.85), meteors: chance(.65), aurora: Math.random(),
  };
}

export function createWorld() {
  const current = floor((new Date().getMonth() + 10) % 12 / 3);
  // One extra ticket for the local season.
  const ticket = floor(Math.random() * 5);
  let season = ticket === 4 ? current : ticket;
  let thaw = 4;
  let snowAtThaw = 0;
  let sky = forecast();
  let remaining = 60;
  let elapsed = 0, drift = Math.random();
  const weights = seasons.map((_, i): number => Number(i === season));
  let rain = 0, snow = 0, bow = 0, mist = 0, galaxy = 0, meteors = 0, aurora = 0;
  let first = true;

  function sample(seconds: number, dt: number, night: boolean, reduced: boolean) {
    elapsed += dt;
    thaw = reduced ? 4 : min(4,thaw+dt);
    remaining -= dt;
    if (remaining <= 0) {
      sky = forecast();
      remaining = 45 + Math.random() * 40;
    }
    const blend = reduced || first ? 1 : 1 - Math.exp(-dt * .72);
    first = false;
    const ease = (value: number, target: number) =>
      abs(target - value) < .003 ? target : value + (target - value) * blend;
    weights.forEach((v, i) => { weights[i] = ease(v, Number(i === season)); });
    const [spring, summer, autumn, winter] = weights;
    rain = ease(rain, sky.rain ? 1 : 0);
    snow = ease(snow, sky.snow ? 1 : 0);
    bow = ease(bow, Number(sky.bow));
    mist = ease(mist, Number(sky.mist));
    galaxy = ease(galaxy, Number(sky.galaxy));
    meteors = ease(meteors, Number(sky.meteors));
    aurora = ease(aurora, Number(sky.aurora < (season === 3 ? .85 : .4)));

    const phase = seconds / halfDay;
    const altitude = sin(phase * PI);
    const day = Number(!night);
    const shower = rain * (1-winter) * (.56 + .21*sin(elapsed*.24) + .13*sin(elapsed*.63));
    const flakes = snow * winter * (.74 + .16*sin(elapsed*.23));
    const overcast = rain*(1-winter)*.74 + snow*winter*.45;
    const gold = day * clamp(1 - abs(altitude - .07)*3.5) * (1-.8*overcast);
    const wind = .68 + .5*sin(elapsed*.89) + .3*cos(elapsed*.33) + shower*.64;
    drift += dt * wind / 96;
    return {
      day, sun: !night, gold, wind, drift, overcast, rain: shower, snow: flakes,
      spring, summer, autumn, winter,
      thaw,
      titleSnow: season===3 ? winter : snowAtThaw*clamp((4-thaw)/2.6),
      // Finish thawing before the long tail of the seasonal crossfade.
      ice: clamp((winter - .16) / .84),
      fog: mist * day * clamp(1-phase*3) * (1-overcast),
      x: .5 + orbitWidth * (.5-phase), y: .84 - .66*altitude,
      bow: bow*day*(1-winter), meteors: meteors*(1-day),
      galaxy: galaxy*(1-day), aurora: aurora*(1-day)*(1-.55*overcast),
    };
  }

  return {
    sample,
    initialTime: halfDay * (sky.bow && season !== 3
      ? (Math.random() < .5 ? .16 : .72) + Math.random()*.12
      : .16 + Math.random()*.68),
    get season() { return season; },
    select(index: number) {
      if(season===3 && index!==3) {
        snowAtThaw=weights[3];
        thaw=0;
      }
      if(index===3) thaw=4;
      season=index;
    },
  };
}

export type World = ReturnType<typeof createWorld>;
export type Weather = ReturnType<World["sample"]>;
export type Gust = { x: number; y: number; speed: number; dx: number; start: number };

export function tint(a: number[], b: number[], t: number) {
  return a.map((v, i) => round(v + (b[i] - v) * clamp(t)));
}
export const rgb = (values: number[]) => "rgb(" + values.join(",") + ")";

export function surface(w: number, h: number) {
  const image = document.createElement("canvas");
  image.width = w;
  image.height = h;
  return image.getContext("2d")!;
}

type Bird = { x: number; y: number; vx: number; vy: number; beat: number; size: number };
export function flock(w: number, h: number) {
  let birds: Bird[] = [];
  let delay = 1 + Math.random()*2;
  let targetX = 0, targetY = 0, age = 0;
  const random = Math.random;
  return (ctx: CanvasRenderingContext2D, env: Weather, dt: number) => {
    delay -= dt;
    if (!birds.length && delay <= 0 && env.day > .45 && env.rain < .45) {
      const dir = random() > .5 ? 1 : -1;
      const shore = random() < .45;
      const x = dir > 0 ? (shore ? w*random()*.23 : -35) : (shore ? w*(1-random()*.23) : w+35);
      const y = shore ? h*.73 : h*(.12+.49*random());
      targetX = dir > 0 ? w+90 : -90;
      targetY = h*(.14 + .51*random());
      age = 0;
      birds = Array.from({length: 3+floor(random()*9+env.autumn*5)}, () => ({
        x:x+random()*33, y:y+random()*18, vx:dir*(13+random()*16),
        vy:shore ? -26 : random()*10-5, beat:random()*6, size:2+floor(random()*3),
      }));
    }
    if (!birds.length) return;
    age += dt;
    ctx.fillStyle = "#182e37";
    for (const bird of birds) {
      let ax=0, ay=0;
      for (const other of birds) {
        if (other === bird) continue;
        const dx=other.x-bird.x, dy=other.y-bird.y;
        const dist=dx*dx+dy*dy;
        if (dist > 4900) continue;
        const k = dist < 230 ? -65/(dist+3) : .05;
        ax += dx*k + (other.vx-bird.vx)*.14;
        ay += dy*k + (other.vy-bird.vy)*.14;
      }
      const tx=targetX-bird.x, ty=targetY-bird.y;
      const length=max(1,Math.hypot(tx,ty));
      bird.vx += dt*(ax+tx/length*34+env.wind*6-bird.vx);
      bird.vy += dt*(ay+ty/length*35+sin(age*.65)*7-bird.vy);
      bird.x += dt*bird.vx;
      bird.y += dt*bird.vy;
      bird.beat += dt*(10+bird.size);
      const glide = sin(age*.86+bird.size) > .58;
      const wing = glide ? -.22 : sin(bird.beat)*.72;
      for(let i=-bird.size;i<=bird.size;i++) {
        ctx.fillRect(round(bird.x)+i,round(bird.y+abs(i)*wing),1,1);
      }
    }
    if (age > 70 || birds.every(b => targetX < 0 ? b.x < -10 : b.x > w+10)) {
      birds=[];
      delay=8+random()*12;
    }
  };
}
