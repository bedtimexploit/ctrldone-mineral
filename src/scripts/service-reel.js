import { gsap } from 'gsap';
import { drawScene, signal } from './reel-art.js';

function makeTimeline(scene) {
  const q = s => [...scene.querySelectorAll(s)];
  const loop = gsap.timeline({paused:true, defaults:{ease:'power2.inOut'}});
  switch (scene.dataset.service) {
    case 'web': {
      const cards = q('.web-card');
      const cursor = q('.shop-cursor');
      const deploy = q('.deploy-pill');
      const [ready,live] = q('.deploy-pill span');
      if(cards.length){
        loop.fromTo(cards[0],{y:24,rotate:-7,opacity:.55},{y:0,rotate:-4,opacity:1,duration:1.1},0)
          .fromTo(cards[1],{y:42,rotate:8,opacity:.35},{y:0,rotate:3,opacity:1,duration:1.2},.35)
          .to(cards[0],{y:-10,rotate:-2,duration:2.4,ease:'sine.inOut'},1.2)
          .to(cards[1],{y:-22,rotate:1,duration:2.4,ease:'sine.inOut'},1.2);
      }
      if(cursor.length) loop.to(cursor,{x:'-62%',y:'-145%',duration:.76},.8).to(cursor,{x:0,y:0,duration:.6},2.1);
      if(deploy.length){
        loop.to(deploy,{scale:.93,duration:.14,yoyo:true,repeat:1},1.55)
          .to(ready,{y:-8,opacity:0,duration:.2},1.7)
          .fromTo(live,{opacity:0,y:8},{opacity:1,y:0,duration:.25,immediateRender:false},1.85)
          .to(ready,{opacity:1,y:0,duration:.25},3.2)
          .to(live,{opacity:0,duration:.2},3.2);
      }
      break;
    }
    case 'ai':
      loop.from(q('.ask'),{y:24,opacity:0,duration:.6},0)
        .from(q('.reply'),{y:32,scale:.8,opacity:0,duration:.6},1.35)
        .to(q('.reel-message'),{y:-18,opacity:0,stagger:.1,duration:.42},4.2);
      break;
    case 'security':
      loop.to(q('.knight-red'),{xPercent:3,scale:1.035,duration:3.8,yoyo:true,repeat:1},0)
        .to(q('.knight-blue'),{xPercent:-3,scale:1.035,duration:3.8,yoyo:true,repeat:1},0);
      break;
    case 'seo': {
      const photos = q('.photos img').reverse();
      const places = [
        {rotation:-4,xPercent:0,yPercent:0,scale:1,zIndex:3},
        {rotation:12,xPercent:13,yPercent:0,scale:.98,zIndex:2},
        {rotation:-12,xPercent:-13,yPercent:0,scale:.98,zIndex:1}
      ];
      photos.forEach((pic,i)=>loop.set(pic,{transform:'none',...places[i]},0));
      for (let i=0; i<3; i++) {
        const at = i*3.4;
        loop.fromTo(q('.reel-search span'),{width:'0%'},{width:'89%',duration:1.15,ease:'steps(14)',immediateRender:false},at)
          .to(photos[i],{xPercent:-58,yPercent:-25,rotation:-26,duration:.62},at+2.12)
          .set(photos[i],{zIndex:1},at+2.75)
          .to(photos[i],{...places[2],duration:.56},at+2.75)
          .to(photos[(i+1)%3],{...places[0],duration:.75},at+2.32)
          .to(photos[(i+2)%3],{...places[1],duration:.75},at+2.32);
      }
      break;
    }
  }
  return loop;
}

// Each scene has a still frame at its reading position. Scrub either way
// from that frame, without starting a clock or changing the scroll offset.
const cue = {
  web: phase => Math.max(0,phase)*10,
  ai: phase => 2.25+phase*2.1,
  security: phase => 3.6+phase*3.6,
  seo: phase => 5.15+phase*5
};

class ServiceReel extends HTMLElement {
  connectedCallback() {
    if (this.dispose) return;
    const controller = new AbortController();
    const on = (target,event,fn) => target.addEventListener(event,fn,{signal:controller.signal,passive:event==='scroll'});
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const scenes = [...this.querySelectorAll('.scene')];
    const anchors = [...this.querySelectorAll('.reel-anchor')];
    const canvases = scenes.map(scene => scene.querySelector('canvas'));
    const art = scenes.map(makeTimeline);
    const fields = canvases.map((canvas,i) => {
      if (!canvas) return null;
      const scene = scenes[i];
      const field = document.createElement('canvas');
      field.className='reel-signal';
      field.setAttribute('aria-hidden','true');
      field.width = Math.min(1280,scene.clientWidth);
      field.height = Math.min(900,scene.clientHeight);
      signal(field,0,getComputedStyle(scene).getPropertyValue('--tone'));
      scene.prepend(field);
      return field;
    });
    let frame = 0;
    const painted = [];
    const entries = scenes.map(()=>0);
    function ease(from,to) {
      if (Math.abs(to-from)<.002) return to;
      return from+(to-from)*.12;
    }
    function render() {
      frame = 0;
      const still = reduced.matches || document.hidden;
      const starts = anchors.map(anchor => anchor.getBoundingClientRect().top);
      const heights = scenes.map(scene => scene.offsetHeight);
      const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const bottom = innerHeight;
      const inset = top + parseFloat(getComputedStyle(anchors[0]).scrollMarginTop);
      let animating=false;
      for (const [i,start] of starts.entries()) {
        // Tall cards scroll to their bottom edge before pinning.
        const pin = Math.min(inset, bottom - heights[i]);
        const scene = scenes[i];
        scene.style.setProperty('--pin',pin+'px');
        entries[i] = still ? 1 : ease(entries[i], Math.max(0,Math.min(1,1.25-start/bottom)));
        if(!still&&Math.abs(entries[i]-Math.max(0,Math.min(1,1.25-start/bottom)))>.002)animating=true;
        scene.style.setProperty('--enter',entries[i].toFixed(3));
        if (start >= bottom || starts[i+1] <= 0 || !heights[i]) continue;
        const phase = still ? 0 : Math.max(-1,Math.min(1,(inset-start)/heights[i]));
        if (painted[i] !== phase) {
          painted[i] = phase;
          if (cue[scene.dataset.service]) art[i].time(cue[scene.dataset.service](phase));
          if (canvases[i]) {
            drawScene(canvases[i],2.4+phase*2.4);
            fields[i].style.transform = `translate3d(${phase*3}%,${phase*4}%,0) scale(1.12)`;
          }
        }
      }
      if(animating)schedule();
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(render);
    }
    on(window,'scroll',schedule);
    on(window,'wheel',schedule);
    on(window,'resize',schedule);
    on(window,'pageshow',schedule);
    on(document,'visibilitychange',schedule);
    const layout = new ResizeObserver(schedule);
    scenes.forEach(scene=>layout.observe(scene));
    scenes.forEach(scene=>scene.addEventListener('pointermove',e=>{
      const r=scene.getBoundingClientRect();
      scene.style.setProperty('--rx',`${((e.clientY-r.top)/r.height-.5)*-4}deg`);
      scene.style.setProperty('--ry',`${((e.clientX-r.left)/r.width-.5)*5}deg`);
    },{signal:controller.signal}));
    scenes.forEach(scene=>scene.addEventListener('pointerleave',()=>{
      scene.style.setProperty('--rx','0deg');scene.style.setProperty('--ry','0deg');
    },{signal:controller.signal}));

    const mode = () => {
      this.toggleAttribute('playing',!reduced.matches);
      schedule();
    };
    on(reduced,'change',mode);
    mode();
    this.dispose=()=>{
      controller.abort();
      layout.disconnect();
      cancelAnimationFrame(frame);
      art.forEach(loop=>loop.revert());
      fields.forEach(field=>field?.remove());
    };
  }
  disconnectedCallback() {
    this.dispose?.();
    this.dispose=null;
  }
}
if (!customElements.get('service-reel')) customElements.define('service-reel',ServiceReel);
