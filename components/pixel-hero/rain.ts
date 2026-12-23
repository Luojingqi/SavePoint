import { clamp, type Weather } from "./world";
import type { Wave } from "./water";
import type { titleDetails } from "./title";

const { random, round, sin, min, max, abs } = Math;

// Distant rain falls behind the ridges. Only the two nearer layers can hit water.
const layers = [
  { share: .55, speed: .38, length: 1, spread: 2, alpha: .05, contrast: .07 },
  { share: .36, speed: .75, length: 3, spread: 4, alpha: .12, contrast: .13 },
  { share: .09, speed: 1.24, length: 7, spread: 8, alpha: .20, contrast: .20 },
];

export function rainfall(width: number, height: number, horizon: number) {
  const depth = height - horizon;
  const capacity = min(1500, width * height / 740);
  const margin = height * .36;
  const hits: Wave[] = [];

  function spawn(layer: number, initial: boolean) {
    const style = layers[layer];
    const size = random();
    const length = round(style.length + style.spread * size);
    const end = horizon + (layer === 0 ? 0 : depth * (layer === 1 ? random() ** 2 : .35 + .65 * random()));
    return {
      x: random() * (width + margin * 2) - margin,
      y: initial ? random() * end : -length - random() * height * .12,
      speed: height * style.speed * (.75 + size * .33 + random() * .24),
      alpha: style.alpha + style.contrast * random(),
      bias: (random() - .5) * .055,
      slope: 0, strength: 0, end, length,
    };
  }

  // Each slot has a stable activation threshold but a new trajectory on every pass.
  const drops = layers.map((style, layer) =>
    Array.from({ length: round(style.share * capacity) }, () => spawn(layer, true))
  );

  function update(dt: number, time: number, env: Weather, title:ReturnType<typeof titleDetails>) {
    while (hits.length && time - hits[0].start > .72) hits.shift();
    if (!env.rain) return;
    const density = Math.sqrt(env.rain);
    for (let layer = 0; layer < drops.length; layer++) {
      const pool = drops[layer];
      const count = min(pool.length, Math.ceil(pool.length * density));
      for (let i = 0; i < count; i++) {
        const drop = pool[i];
        const patch = sin(drop.x / width * 6.5 - time * .64 + layer * .23);
        const gust = env.wind * .105 + .055 * sin(time * 1.45 - drop.x / width * 3);
        drop.slope = gust + drop.bias;
        drop.strength = clamp((density * (.85 + .15 * patch) - i / pool.length) * 14);
        const dy = dt * drop.speed;
        drop.x += dy * drop.slope;
        drop.y += dy;
        if (layer && drop.strength>0) {
          const contact=title.hit(drop.x,drop.y,dy*drop.slope,dy);
          if(contact) {
            if(random()<.24*drop.strength) title.splash(contact.x,contact.y);
            pool[i]=spawn(layer,false);
            continue;
          }
        }
        if (drop.y < drop.end) continue;
        const x = drop.x - (drop.y - drop.end) * drop.slope;
        if (layer && x > 0 && x < width && random() < .27 * drop.strength) {
          const y = drop.end - horizon;
          hits.push({ x, y, start: time, strength: (.09 + .26 * y / depth) * (.72 + random() * .5) });
        }
        pool[i] = spawn(layer, false);
      }
    }
  }

  function paint(c: CanvasRenderingContext2D, env: Weather, layer: number) {
    if (!env.rain) return;
    const pool = drops[layer];
    const count = Math.ceil(pool.length * Math.sqrt(env.rain));
    c.save();
    c.fillStyle = env.day ? "#e3f4fa" : "#b1cedf";
    for (let i = 0; i < count; i++) {
      const d = pool[i];
      if (!d.strength || d.x < -6 || d.x > width + 6 || d.y < 0) continue;
      const quiet = clamp((.33 - abs(d.x / width - .5)) * 12) *
        clamp((.19 - abs(d.y / height - .46)) * 14);
      const alpha = d.alpha * d.strength * (1 - .7 * quiet);
      for (let j = 0; j < d.length; j++) {
        c.globalAlpha = alpha * (1 - .85 * j / d.length);
        c.fillRect(round(d.x - d.slope * j), round(d.y) - j, 1, 1);
      }
    }
    c.restore();
  }

  function splashes(c: CanvasRenderingContext2D, time: number) {
    if (!hits.length) return;
    c.save();
    c.beginPath();
    c.rect(0, horizon, width, depth);
    c.clip();
    c.strokeStyle = c.fillStyle = "#d1e7e8";
    for (const hit of hits) {
      const age = time - hit.start;
      const y = horizon + hit.y;
      if (age < .12 && hit.strength > .18) {
        const rise = round(3 * sin(age * Math.PI / .12));
        c.globalAlpha = .45;
        for (const side of [-1, 1]) c.fillRect(round(hit.x + side * age * 21), round(y) - rise, 1, 1);
      }
      const life = .38 + .34 * hit.y / depth;
      for (let ring = 0; ring < (hit.strength > .24 ? 2 : 1); ring++) {
        const phase = (age - ring * .115) / life;
        if (phase < 0 || phase >= 1) continue;
        const radius = 1 + (4 + hit.y / depth * 13) * phase;
        c.globalAlpha = max(0, (.31 - ring * .13) * (1 - phase));
        c.beginPath();
        c.ellipse(hit.x, y, radius, radius * .25, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
    c.restore();
  }

  return { update, paint, splashes, hits };
}
