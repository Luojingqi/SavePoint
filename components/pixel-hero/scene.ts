import { foliage } from "./foliage";
import { titleDetails } from "./title";
import { driftIce } from "./floes";
import { frozenLake } from "./ice";
import { createAurora } from "./aurora";
import { controls } from "./controls";
import { sceneEffects } from "./effects";
import { rainfall } from "./rain";
import { createWater, drawGlints, type Wave } from "./water";
import { distantShore, landing, cabin, drawClouds, foreground, valleyMist } from "./art";
import { clamp, createWorld, flock, rgb, surface, tint, type Gust } from "./world";

const { round, sin, cos, abs, floor } = Math;
function landscape(width: number, height: number) {
  const horizon = floor(height * .817);
  let seed = 679;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const ridges = [
    { peaks: [11, 9, 12, 8, 15, 7, 4, 8, 13, 10, 16, 11, 12] },
    { peaks: [9, 12, 8, 4, 6, 3, 1, 3, 8, 6, 7, 10, 14] },
    { peaks: [9, 7, 4, 4, 2, 1, 0, 1, 3, 4, 6, 5, 8] },
    { peaks: [7, 4, 1, 0, 0, 0, 0, 0, 0, 1, 1, 3, 5] },
  ];
  const mountains = ridges.map(({ peaks }, layer) => {
    const brush = surface(width, horizon);
    const heights = new Int32Array(width);
    let edge = 0;
    for (let x = 0; x < width; x++) {
      const u = x / (width) * (peaks.length - 1);
      const i = floor(u);
      const slope = peaks[i + 1] - peaks[i];
      const elevation = peaks[i] + slope * (u - i);
      edge = edge * .75 + random() - .5;
      const depth = Math.max(0, round(height * elevation / 100 + edge * .95 + sin(x * .094 + layer) * 1.6 + sin(x * .043) * 2.2));
      const y = horizon - depth;
      brush.fillStyle = "#000";
      brush.fillRect(x, y, 1, depth);
      heights[x] = y;
      if (layer >= 2 && depth > 4 && random() < .16 + .1 * sin(x * .075) && abs(x / width - .81) > .042) {
        const tree = floor(random() * (layer === 3 ? 23 : 9)) + 3;
        for (let j = 0; j < tree; j++) {
          const half = floor(j / 6 + (j % 5) * .36);
          brush.fillRect(x - half, y - tree + j, half * 2 + 1, 1);
        }
      }
    }
    return {brush, heights};
  });


  const stars = Array.from({length:floor(width*height/2050)},()=>({
    x:floor(random()*width),y:floor(random()*height*.68),pulse:random()*7,
  }));
  const ice = frozenLake(width,height-horizon);
  return { horizon, mountains, stars, ice, foliage:foliage(width,height,horizon),
    floes:driftIce(width,height-horizon,ice.contains), lake:surface(width,height-horizon),
    effects:sceneEffects(width,height), shower:rainfall(width,height,horizon), birds:flock(width,height) };
}

export function mountStarLake(canvas: HTMLCanvasElement, heading: HTMLHeadingElement, celestial: HTMLElement, menuHost: HTMLElement) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let scene: ReturnType<typeof landscape>;
  let visible = false;
  let frame = 0;
  let last = 0;
  let time = 0;
  let pointer: Gust | null = null;
  let response: Gust | null = null;
  const subtitle = heading.nextElementSibling as HTMLElement | null;
  const arrow = canvas.parentElement?.querySelector("button");
  const water = createWater();
  let aurora: ReturnType<typeof createAurora> | undefined;
  const world = createWorld();
  const repaint = () => {
    if (motion.matches && visible && scene) restart();
  };
  const clock = controls(menuHost, celestial, world, repaint);
  let waves: Wave[] = [];
  let letters = surface(1,1);
  let type = surface(1, 1);
  let titleX = 0, titleY = 0;
  let details: ReturnType<typeof titleDetails>;
  const padding = 16;
  let fish = 0;
  let jumpX = 0;

  function paintTitle() {
    const rect = heading.getBoundingClientRect();
    const bounds = canvas.getBoundingClientRect();
    const scale = canvas.width / bounds.width;
    const style = getComputedStyle(heading);
    const size = parseFloat(style.fontSize) * scale;
    type = surface(Math.ceil(rect.width * scale) + 12 + padding*2, Math.ceil(rect.height * scale) + 6 + padding*2);
    const w = type.canvas.width, h = type.canvas.height;
    titleX = round((canvas.width-w)/2);
    titleY = round((rect.top - bounds.top) * canvas.height / bounds.height) - padding;
    type.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
    type.textAlign = "center";
    type.textBaseline = "middle";
    if ("letterSpacing" in type) {
      type.letterSpacing = (parseFloat(style.letterSpacing) || 0) * scale + "px";
    }
    const text = heading.textContent ?? "";
    const y = round(h/2) - 3;
    type.fillText(text, w/2, y, w-8-padding*2);
    letters = surface(w,h);
    details = titleDetails(type,size,titleX,titleY);
  }

  const draw = (now: number) => {
    if (!motion.matches) frame = requestAnimationFrame(draw);
    if (last && !clock.dragging && now - last < 32) return;
    const dt = last ? Math.min(.08,(now-last)/1000) : 0;
    last = now;
    time += dt;
    const night = document.documentElement.classList.contains("dark");
    const env = world.sample(clock.read(dt, motion.matches),dt,night,motion.matches);
    // Keep the highest point clear of the navigation bar in landscape orientation.
    const apex = Math.min(.31, 122 / canvas.clientHeight);
    env.y += Math.max(0, apex - .18) * (.84 - env.y) / .66;
    const { day, gold, wind, rain, overcast } = env;
    const { width:w, height:h } = canvas;
    const { horizon, stars, mountains, birds, lake, shower } = scene;
    const {ice} = scene;
    ice.update(env.ice);
    shower.update(dt, time, env, details);
    const active = pointer && time-pointer.start < .14 ? pointer : null;
    if (active && !response) response = {...active, speed: 0};
    if (response) {
      const ease = 1 - Math.exp(-dt * (active ? 14 : 5));
      response.speed += ((active?.speed ?? 0) - response.speed) * ease;
      if (active) {
        response.dx += (active.dx-response.dx)*ease;
        response.x += (active.x-response.x)*ease;
        response.y += (active.y-response.y)*ease;
      } else if (response.speed < .005) response = null;
    }
    const sunX = round(w*env.x), sunY = round(h*env.y);
    const sky = ctx.createLinearGradient(0,0,0,horizon);
    const zenith = tint([105,174,198],[150,182,199],env.winter);
    sky.addColorStop(0,rgb(tint([7,15,34],zenith,day)));
    sky.addColorStop(.64,rgb(tint(tint([20,44,70],tint([201,228,224],[244,212,167],env.autumn),day),[233,154,117],gold*.62)));
    sky.addColorStop(1,rgb(tint(tint([80,124,147],[255,243,208],day),[255,177,93],gold)));
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,w,horizon);
    const rainSky = ctx.createLinearGradient(0,0,0,horizon);
    rainSky.addColorStop(0, day ? "#637c90" : "#0c1929");
    rainSky.addColorStop(1, day ? "#bfd0d4" : "#39536b");
    ctx.globalAlpha = overcast * .88;
    ctx.fillStyle = rainSky;
    ctx.fillRect(0,0,w,horizon);
    if (env.aurora > 0) {
      aurora ??= createAurora();
      aurora.sky(ctx,time,env.aurora);
    }
    if (env.sun) {
      const warm = ctx.createLinearGradient(0,0,w,0);
      const power = (.10+.18*gold)*(1-overcast);
      warm.addColorStop(0, `rgba(255,213,145,${power*(1-env.x)})`);
      warm.addColorStop(1, `rgba(255,213,145,${power*env.x})`);
      ctx.globalAlpha=1;
      ctx.fillStyle=warm;
      ctx.fillRect(0,0,w,horizon);
    }
    ctx.fillStyle="#d5ece2";
    for (const star of stars) {
      ctx.globalAlpha=(1-day)*(1-overcast)**2*(.48+.35*sin(time*star.pulse*.3+star.pulse));
      ctx.fillRect(star.x,star.y,1,1);
    }
    ctx.globalAlpha=1;
    scene.effects.sky(ctx,env,time,dt);
    const radius = round(Math.min(w,h)*.036);
    const ridgeY = Math.min(...mountains.map(m => m.heights[sunX]));
    clock.place(env.x, Math.min(sunY, ridgeY) / h, radius * 2 * canvas.clientWidth / w, night);
    ctx.globalAlpha = 1 - overcast * .83;
    ctx.fillStyle = env.sun ? "#fff5cf" : "#d7efea";
    const disk = round(radius * clock.scale());
    for(let i=-disk;i<=disk;i++) {
      const half=round(Math.sqrt(disk*disk-i*i));
      ctx.fillRect(sunX-half,sunY+i,2*half+1,1);
    }
    ctx.globalAlpha = 1;
    const visibility = drawClouds(ctx,env) * (1 - overcast * .93);
    shower.paint(ctx,env,0);
    birds(ctx,env,dt);

    const direct = visibility*clamp((ridgeY-sunY+radius)/(radius*2));
    const daylight = day*(1-.32*rain-.09*env.snow);
    mountains.forEach(({brush,heights},i)=>{
      const base=tint([[58,92,117],[36,65,88],[21,45,63],[9,27,40]][i],
        [[147,180,174],[99,149,140],[60,106,100],[33,75,75]][i],daylight);
      brush.globalCompositeOperation="source-in";
      const lit = tint(base,[187,120,79],gold*(4-i)*.105);
      const haze = day ? [151,174,182] : [54,79,102];
      const shaded = tint(lit,haze,overcast*(.48-i*.15));
      const green = tint(shaded, day ? [51,121,80] : [19,59,66], env.summer*.35);
      const seasonal = tint(green, day ? [178,201,211] : [78,104,132], env.winter*.38);
      if (env.autumn > 0) {
        const canopy = brush.createLinearGradient(0,0,w,0);
        const amber = day ? [209,147,67] : [106,81,65];
        const rust = day ? [162,73,43] : [77,48,52];
        for(let j=0;j<=48;j++) {
          const patch = sin(j*1.32+i*9)+.6*cos(j*.72-i);
          const tone = tint(rust,amber,.5+.5*cos(j*.85+i));
          const density = clamp(.58+patch*.42)*[.34,.69,.86,.58][i];
          canopy.addColorStop(j/48,rgb(tint(seasonal,tone,env.autumn*density)));
        }
        brush.fillStyle=canopy;
      } else brush.fillStyle=rgb(seasonal);
      brush.fillRect(0,0,w,horizon);
      brush.globalCompositeOperation="source-atop";
      brush.fillStyle=env.sun?"#ffdf98":"#b2d6dd";
      // Sample broad slopes so individual treetops don't cast vertical stripes.
      const span = Math.max(6,round(w*.017));
      for(let x=0;x<w;x++) {
        const rise=heights[Math.min(w-1,x+span)]-heights[Math.max(0,x-span)];
        const facing=clamp(rise/span*(env.x-x/w)*1.7);
        const light=facing*direct*(1-i*.19);
        if(light<.01) continue;
        brush.globalAlpha=light*(env.sun ? .18 : .06);
        brush.fillRect(x,heights[x],1,horizon-heights[x]);
        brush.globalAlpha=light*(env.sun ? .34 : .14);
        brush.fillRect(x,heights[x],1,1);
      }
      brush.globalAlpha=1;
      if (env.aurora > 0 && i < 2) {
        brush.fillStyle="#75c9ae";
        for(let x=0;x<w;x++) {
          brush.globalAlpha=env.aurora*.062*(1-i*.45)*Math.abs(x/w-.5)*2;
          brush.fillRect(x,heights[x],1,Math.max(1,round(h*.005)));
        }
        brush.globalAlpha=1;
      }
      if (env.winter > .02) {
        brush.fillStyle = "#e0eef0";
        brush.globalAlpha = env.winter * (day ? .93 : .62);
        for (let x = 0; x < w; x++) {
          const snowline = horizon - h * (.145 - env.winter * .095) + 3*sin(x*.08);
          const thickness = (snowline-heights[x])*.48;
          if (thickness>0) brush.fillRect(x, heights[x], 1, Math.ceil(thickness));
          if (i>=2 && heights[x]<horizon-4) {
            for(let y=heights[x]-28;y<heights[x];y+=5) brush.fillRect(x,y,1,1);
          }
        }
        brush.globalAlpha=1;
      }
      ctx.drawImage(brush.canvas,0,0);
      if(i===1) {
        const falls=round(w*.285);
        const top=heights[falls]+4;
        ctx.save();
        ctx.globalAlpha=.28;
        ctx.fillStyle=day?"#d2e4dd":"#8caeba";
        ctx.fillRect(falls,top,3,horizon-top);
        ctx.globalAlpha=.46*(1-env.winter);
        for(let j=0;j<9;j++) {
          const y=top+(j*13+time*36)%Math.max(1,horizon-top);
          ctx.fillRect(falls+j%3,floor(y),1,3);
        }
        ctx.restore();
        valleyMist(ctx,env,horizon);
      }
    });
    distantShore(ctx,env,horizon,time);
    scene.foliage.grove(ctx,env);
    cabin(ctx,env,horizon,time);
    // Fixed glyph mask, lit from the same direction as the ridges.
    const tx=titleX, ty=titleY;
    const base=day ? [16,47,50] : [237,248,238];
    const spring=day ? [24,87,76] : [205,232,226];
    const summer=day ? [16,63,55] : [193,222,222];
    const autumn=day ? [96,65,46] : [217,228,227];
    const tone=base.map((v,i)=>Math.round((v*env.winter + spring[i]*env.spring +
      summer[i]*env.summer + autumn[i]*env.autumn)*(1-.12*rain)));
    letters.globalCompositeOperation="copy";
    letters.drawImage(type.canvas,0,0);
    letters.globalCompositeOperation="source-in";
    letters.fillStyle=rgb(tone);
    letters.fillRect(0,0,type.canvas.width,type.canvas.height);
    details.draw(letters,env,dt,direct);

    if (heading.style.opacity !== "0") heading.style.opacity="0";
    if(subtitle) {
      subtitle.style.color=day?"#102f32":"#edf8ee";
      subtitle.style.textShadow=day?"0 1px 3px #edf6ed":"0 1px 3px #10212f";
    }
    if(arrow) arrow.style.color="#f0fffa";

    const depth=h-horizon;
    lake.fillStyle=rgb(tint([11,28,39],[58,105,119],daylight));
    lake.fillRect(0,0,w,depth);
    lake.save();
    lake.translate(0,depth);
    lake.scale(1,-1);
    lake.globalAlpha=.83-.22*rain;
    lake.drawImage(canvas,0,horizon-depth,w,depth,0,0,w,depth);
    lake.globalAlpha=.105*(1-rain);
    lake.drawImage(letters.canvas,tx,round(depth*.15-padding*.42),type.canvas.width,round(type.canvas.height*.42));
    lake.restore();
    if (env.aurora > 0) aurora?.water(lake,time,env.aurora);
    const altitude=clamp((.84-env.y)/(.84-Math.max(.18,apex)));
    drawGlints(lake,time,sunX,radius,altitude,direct,day,rain);
    const openWater = (wave:Wave) => !ice.contains(wave.x,wave.y);
    waves=waves.filter(wave=>time-wave.start<1.8 && openWater(wave));
    if (jumpX && ice.contains(jumpX+12,depth*.42)) {
      jumpX=0;
      fish=10;
    }
    scene.floes.step(env,time,dt,waves,drop);
    fish-=dt;
    if (fish <= 0 && !jumpX) {
      const spot = (.5 + (Math.random()-.5)*(.55-env.winter*.32)) * w - 12;
      if ([0,6,12,18,24].every(dx=>!ice.contains(spot+dx, depth*.42) && !scene.floes.hit(spot+dx,depth*.42,3))) {
        jumpX=spot;
        drop(jumpX, depth*.42, .58);
      } else fish=.25;
    }
    if (jumpX && fish < -.65) {
      drop(jumpX + 24, depth * .42, 1.1);
      jumpX = 0;
      fish = 5 + Math.random() * 10;
    }
    const impacts = shower.hits.length ? waves.concat(shower.hits.filter(openWater)) : waves;
    const rendered=water?.render(lake.canvas,time,impacts,rain,ice.solid,wind,sunX,horizon-sunY,disk);
    if(rendered) ctx.drawImage(rendered,0,horizon);
    else {
      for(let i=0;i<depth;i++) {
        const offset=round((.4+wind*.48+rain)*sin(i*.42+time*.52));
        ctx.drawImage(lake.canvas,4+offset,i,w-8,1,0,horizon+i,w,1);
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,horizon,w,depth);
      ctx.clip();
      ctx.strokeStyle="#d7f3e9";
      for(const wave of waves) {
        const age=time-wave.start;
        ctx.globalAlpha=.34*(1-age/1.8);
        ctx.beginPath();
        ctx.ellipse(wave.x,horizon+wave.y,age*46,age*14,0,0,Math.PI*2);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (jumpX) {
      const progress = -fish / .65;
      const x = round(jumpX + progress * 24);
      const y = round(horizon + depth * .42 - sin(progress * Math.PI) * 12);
      ctx.fillStyle = "#102932";
      ctx.fillRect(x, y, 5, 2);
      ctx.fillRect(x - 2, y - 1, 2, 4);
      ctx.fillStyle = "#a2cec0";
      ctx.fillRect(x + 1, y, 2, 1);
    }
    shower.splashes(ctx,time);
    ice.draw(ctx,horizon,day,dt,direct,env.x);
    scene.floes.paint(ctx,horizon,env,time);
    landing(ctx,env,horizon,time,ice.contains);
    valleyMist(ctx,env,horizon,true);
    shower.paint(ctx,env,1);
    scene.effects.foreground(ctx,env,time,dt);
    scene.foliage.paint(ctx,env,time,dt,drop,details,response);
    foreground(ctx,env,time,response);
    shower.paint(ctx,env,2);
    ctx.drawImage(letters.canvas,tx,ty);
    details.fall(ctx,env,dt,horizon,meltImpact);
  };

  function restart() {
    cancelAnimationFrame(frame);
    last = 0;
    if (visible && scene) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const scale = Math.max(1, round(clientHeight / 620), Math.ceil(clientWidth / 1536));
    const width = round(clientWidth / scale), height = round(clientHeight / scale);
    if (!scene || width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
      scene = landscape(width, height);
      pointer = response = null;
      waves = [];
      jumpX = 0;
      fish = 1 + Math.random()*2;
    }
    paintTitle();
    restart();
  }

  function meltImpact(x:number,y:number) {
    if(scene.ice.contains(x,y) || scene.floes.hit(x,y,1)) return true;
    drop(x,y,.74);
    return false;
  }

  function drop(x:number,y:number,strength:number) {
    if(waves.length<60 && !scene.ice.contains(x,y)) waves.push({x,y,start:time,strength});
  }

  function endDrag(event: PointerEvent) {
    scene?.floes.release(event.pointerId,event.type!=="pointerup",drop);
  }

  // Keep page scrolling available everywhere except on a grabbed floe.
  function touchStart(event: TouchEvent) {
    if (!scene || motion.matches || !event.cancelable || event.touches.length!==1) return;
    const touch=event.touches[0];
    const rect=canvas.getBoundingClientRect();
    const x=(touch.clientX-rect.left)*canvas.width/rect.width;
    const y=(touch.clientY-rect.top)*canvas.height/rect.height-scene.horizon;
    if(scene.floes.hit(x,y,4))event.preventDefault();
  }

  function point(event: PointerEvent) {
    if (motion.matches || !scene) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    const click=event.type==="pointerdown";
    const localY=y-scene.horizon;
    if (click && (event.button!==0 || !event.isPrimary)) return;
    if (scene.floes.pointer(event.pointerId,x,localY,click,time,drop)) {
      if(click)canvas.setPointerCapture(event.pointerId);
      pointer=null;
      return;
    }
    if (pointer && time - pointer.start > .22) pointer = null;
    const dx = pointer ? x - pointer.x : 0;
    const dy = pointer ? y - pointer.y : 0;
    if (click || dx || dy) details.brush(x-titleX,y-titleY,dx,dy);
    const speed = clamp(Math.hypot(dx,dy) / (Math.max(.012,time-(pointer?.start ?? time))*500));
    pointer = { x, y, speed, dx: Math.sign(dx), start: time };
    if (y < scene.horizon || (!dx && !dy && event.type !== "pointerdown")) return;
    if (scene.ice.contains(x,localY)) {
      if(click) {
        const chip=scene.ice.detach(x,localY);
        if(chip) {
          scene.floes.spawn(true,chip);
          drop(chip.x,chip.y,.35);
        }
      }
      return;
    }
    const previous = waves[waves.length - 1];
    if (!click && previous && (time - previous.start < .023 ||
      Math.hypot(previous.x - x, previous.y + scene.horizon - y) < 4)) return;
    const steps = !click && y-dy >= scene.horizon ? Math.min(12,Math.ceil(Math.hypot(dx,dy)/5)) : 1;
    for (let i=0;i<steps;i++) {
      if (scene.ice.contains(x-dx*i/steps,localY-dy*i/steps)) continue;
      waves.push({ x: x-dx*i/steps, y: localY-dy*i/steps, start: time,
        strength: click ? 1.65 : (.16+speed*.42)/Math.sqrt(steps) });
    }
    if (waves.length > 60) waves.splice(0,waves.length-60);
  }

  function leave(event: PointerEvent) {
    if (event.pointerType !== "touch") pointer = null;
  }

  // Follow the resolved next-themes class even when the scene is paused.
  const theme = new MutationObserver(restart);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  const size = new ResizeObserver(resize);
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) clock.close();
    restart();
  });
  size.observe(canvas);
  size.observe(heading);
  document.fonts.addEventListener("loadingdone", resize);
  view.observe(canvas);
  motion.addEventListener("change", resize);
  canvas.addEventListener("touchstart",touchStart,{passive:false});
  canvas.addEventListener("pointerup",endDrag);
  canvas.addEventListener("pointercancel",endDrag);
  canvas.addEventListener("lostpointercapture",endDrag);
  canvas.addEventListener("pointermove", point);
  canvas.addEventListener("pointerdown", point);
  canvas.addEventListener("pointerleave", leave);
  return () => {
    cancelAnimationFrame(frame);
    clock.dispose();
    aurora?.dispose();
    water?.dispose();
    heading.style.removeProperty("opacity");
    subtitle?.style.removeProperty("color");
    subtitle?.style.removeProperty("text-shadow");
    arrow?.style.removeProperty("color");
    document.fonts.removeEventListener("loadingdone", resize);
    theme.disconnect();
    size.disconnect();
    view.disconnect();
    motion.removeEventListener("change", resize);
    canvas.removeEventListener("touchstart",touchStart);
    canvas.removeEventListener("pointerup",endDrag);
    canvas.removeEventListener("pointercancel",endDrag);
    canvas.removeEventListener("lostpointercapture",endDrag);
    canvas.removeEventListener("pointermove", point);
    canvas.removeEventListener("pointerdown", point);
    canvas.removeEventListener("pointerleave", leave);
  };
}
