import { halfDay, orbitWidth, seasons, type World } from "./world";
import styles from "./menu.module.css";

type Point = {x:number; y:number};

function positions( center:Point, radius:number, w:number, h:number) {
  const count = seasons.length;
  const point = (a:number,r:number) => ({
    x: center.x + Math.cos(a)*r, y: center.y + Math.sin(a)*r,
  });
  const fits = ({x,y}:Point) => x>=24 && x<=w-24 && y>=120 && y<=h-24;
  const circle = Array.from({length:count},(_,i)=>point(i*2*Math.PI/count-Math.PI/2,radius));
  if (circle.every(fits)) return circle;

  // A single fan for an edge, two short concentric arcs at a corner.
  const inward = Math.atan2(
    Math.max(0,120+radius-center.y)-Math.max(0,center.y+radius+24-h),
    Math.max(0,24+radius-center.x)-Math.max(0,center.x+radius+24-w),
  );
  for(const inner of [count, 2]) {
    const r = radius;
    for(let turn=0;turn<=36;turn++) {
      const axis = inward + (turn%2 ? 1 : -1)*Math.ceil(turn/2)*Math.PI/36;
      const arc = (n:number,r:number) => {
        const gap = 2*Math.asin(23/r);
        return Array.from({length:n},(_,i)=>point(axis+(i-(n-1)/2)*gap,r));
      };
      const points = [...arc(inner,r), ...arc(count-inner,r+46)];
      if (points.every(fits)) return points;
    }
  }
  return circle;
}

const icons = [
  "M12 8C5 -3 19 -3 12 8C21 -1 27 12 16 11C29 15 17 26 14 15C15 28 2 23 9 15C-3 21 -1 7 8 11C-2 3 10 -2 12 8Z",
  "M5 18Q0 6 13 5Q19 4 21 2Q23 23 5 18ZM3 21L16 9",
  "M12 22V16L4 18L6 15L1 9L7 10L6 5L10 8L12 1L14 8L18 5L17 10L23 9L18 15L20 18L12 16",
  "M12 1V23M9 4L12 7L15 4M9 20L12 17L15 20M2 6L22 18M2 18L22 6M3 10L7 9L6 5M18 19L17 15L21 14M3 14L7 15L6 19M18 5L17 9L21 10",
];

export function controls(host: HTMLElement, target: HTMLElement, world: World, repaint: () => void) {
  const scene = host.parentElement!;
  const events = new AbortController();
  const signal = events.signal;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let opened = false;
  let buttons: HTMLButtonElement[] = [];
  let pulseStart = -1000;
  let pulseDirection = 1;

  function layout() {
    if (!opened) return;
    const center = {x:target.offsetLeft, y:target.offsetTop};
    const radius = Math.max(49,Math.min(64,target.offsetWidth/2+14));
    const points = positions(center,radius,scene.clientWidth,scene.clientHeight);
    buttons.forEach((button,i)=>{
      button.style.left = Math.round(points[i].x-22)+"px";
      button.style.top = Math.round(points[i].y-22)+"px";
    });
  }

  function orbit(button:HTMLButtonElement, i:number, entering:boolean) {
    if (motion.matches) {
      if (!entering) button.remove();
      return;
    }
    const x = button.offsetLeft+22-target.offsetLeft;
    const y = button.offsetTop+22-target.offsetTop;
    const rotate = (angle:number, r:number, size:number) => {
      const dx = r*(x*Math.cos(angle)-y*Math.sin(angle))-x;
      const dy = r*(x*Math.sin(angle)+y*Math.cos(angle))-y;
      return `translate(${dx}px,${dy}px) scale(${size})`;
    };
    const folded = rotate(-.36,0,.22);
    const animation = button.animate(entering ? [
      {transform:folded,opacity:0},
      {transform:rotate(.035,1.06,1.06),opacity:1,offset:.74},
      {transform:"none",opacity:1},
    ] : [
      {transform:"none",opacity:1},
      {transform:folded,opacity:0},
    ], {
      duration:entering ? 260 : 155,
      delay:entering ? i*14 : i*7,
      fill:"backwards",easing:entering?"cubic-bezier(.22,.65,.4,1)":"ease-in",
    });
    if (!entering) animation.onfinish=()=>button.remove();
  }

  function retire() {
    for(const old of host.querySelectorAll("[inert]")) old.remove();
    buttons.forEach((button,i)=>{
      button.inert=true;
      orbit(button,i,false);
    });
    buttons=[];
  }

  function close() {
    if (!opened) return;
    if (host.contains(document.activeElement)) target.focus({preventScroll:true});
    opened=false;
    target.setAttribute("aria-expanded","false");
    retire();
    pulseStart=performance.now();
    pulseDirection=-1;
  }

  function toggle(focus = false) {
    if (opened) return close();
    opened = true;
    target.setAttribute("aria-expanded","true");
    pulseStart = performance.now();
    pulseDirection = 1;
    buttons = seasons.map((name,i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = styles.orb;
      button.setAttribute("aria-label",name+"季");
      button.setAttribute("aria-pressed",String(i === world.season));
      const face = document.createElement("span");
      const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
      svg.setAttribute("viewBox","0 0 24 24");
      svg.setAttribute("aria-hidden","true");
      const path = document.createElementNS(svg.namespaceURI,"path");
      path.setAttribute("d",icons[i]);
      svg.append(path);
      face.append(svg);
      button.append(face);
      button.onclick = () => {
        world.select(i);
        close();
        repaint();
      };
      host.append(button);
      return button;
    });
    layout();
    buttons.forEach((button,i)=>orbit(button,i,true));
    if (focus) buttons[world.season].focus({preventScroll:true});
  }

  scene.addEventListener("pointerdown",e=>{
    if(e.target!==target && !host.contains(e.target as Node)) close();
  },{signal});
  scene.addEventListener("keydown",e=>{
    if(!opened) return;
    if(e.key==="Escape") { e.preventDefault(); close(); }
    if(!host.contains(e.target as Node) || !e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const items=buttons;
    const step=e.key==="ArrowLeft"||e.key==="ArrowUp"?-1:1;
    items[(items.indexOf(e.target as HTMLButtonElement)+step+items.length)%items.length].focus();
  },{signal});
  scene.addEventListener("focusout",e=>{
    if (opened && e.relatedTarget && e.relatedTarget !== target &&
        !host.contains(e.relatedTarget as Node)) close();
  },{signal});
  const resize = new ResizeObserver(layout);
  resize.observe(scene);
  resize.observe(target);
  let displayed = world.initialTime;
  const limit = (value: number) => Math.max(0, Math.min(halfDay - 1, value));
  let drag: {
    id: number; start: number; x: number; width: number; moved: boolean;
  } | undefined;

  function seek(value: number) {
    close();
    displayed = limit(value);
    repaint();
  }

  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    target.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId, start: displayed, x: e.clientX,
      width: target.parentElement!.clientWidth * orbitWidth, moved: false,
    };
    repaint();
  }

  function move(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return;
    const dx = drag.x - e.clientX;
    if (!drag.moved && Math.abs(dx) < 3) return;
    if (!drag.moved) close();
    drag.moved = true;
    displayed = limit(drag.start + dx / drag.width * halfDay);
    repaint();
  }

  function end(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return;
    const moved = drag.moved;
    drag = undefined;
    if (!moved && e.type === "pointerup") toggle();
    repaint();
  }

  function keyboard(e: KeyboardEvent) {
    if (drag || e.altKey || e.ctrlKey || e.metaKey) return;
    const steps: Record<string, number> = {
      ArrowLeft: 12.5, ArrowRight: -12.5, ArrowUp: 12.5, ArrowDown: -12.5,
      PageUp: 50, PageDown: -50,
    };
    if (Object.hasOwn(steps, e.key)) seek(displayed + steps[e.key]);
    else if (e.key === "Home") seek(0);
    else if (e.key === "End") seek(halfDay - 1);
    else if (e.key === "Enter" || e.key === " ") {
      toggle(true);
    }
    else return;
    e.preventDefault();
  }

  const options = { signal };
  target.addEventListener("click", e => { if (e.detail === 0) toggle(true); }, options);
  target.addEventListener("pointerdown", down, options);
  target.addEventListener("pointermove", move, options);
  target.addEventListener("pointerup", end, options);
  target.addEventListener("pointercancel", end, options);
  target.addEventListener("lostpointercapture", end, options);
  target.addEventListener("keydown", keyboard, options);

  return {
    scale() {
      const progress = (performance.now()-pulseStart)/300;
      if (motion.matches || progress>=1) return 1;
      return 1-.06*pulseDirection*Math.sin(Math.PI*progress);
    },
    close,
    read(dt: number, reduced: boolean) {
      if (!drag && !opened && !reduced) displayed = (displayed + dt) % halfDay;
      return displayed;
    },
    get dragging() { return !!drag; },
    place(x: number, y: number, diameter: number, night: boolean) {
      const size = Math.max(56, Math.round(diameter + 28));
      target.style.width = target.style.height = size + "px";
      target.style.left = (100*x) + "%";
      target.style.top = (100*y) + "%";
      const minutes = Math.floor(displayed * 720 / halfDay);
      if (target.getAttribute("aria-valuenow") !== String(minutes) || target.dataset.night !== String(night)) {
        target.dataset.night = String(night);
        target.setAttribute("aria-valuenow", String(minutes));
        target.setAttribute("aria-valuetext", ((night ? 18 : 6) + Math.floor(minutes/60)) % 24 + "时" + minutes%60 + "分");
      }
    },
    dispose() {
      resize.disconnect();
      host.replaceChildren();
      events.abort();
      if (drag && target.hasPointerCapture(drag.id)) target.releasePointerCapture(drag.id);
    },
  };
}