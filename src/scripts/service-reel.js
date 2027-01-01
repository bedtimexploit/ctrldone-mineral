import { gsap } from 'gsap';
import { drawScene, signal } from './reel-art.js';

function makeTimeline(scene) {
  const q = s => [...scene.querySelectorAll(s)];
  const loop = gsap.timeline({paused:true, defaults:{ease:'power2.inOut'}});
  switch (scene.id) {
    case 'web': {
      const [bottles] = q('.bottles');
      const products = q('.bottles img');
      const swatches = q('.swatch i');
      const cursor = q('.shop-cursor');
      const [buy,added] = q('.basket span');
      products.forEach((item,i) => {
        const at = i*4, next = i+1;
        loop.to(cursor,{x:'-62%', y:'-145%', duration:.76},at+.2)
          .to(q('.basket'),{scale:.91,duration:.12,yoyo:true,repeat:1},at+.94)
          .to(buy,{y:-8,opacity:0,duration:.2},at+1)
          .fromTo(added,{opacity:0,y:8},{opacity:1,y:0,duration:.25,immediateRender:false},at+1.15)
          .to(cursor,{x:0,y:0,duration:.6},at+1.6)
          .to(added,{opacity:0,duration:.2},at+2.55)
          .to(buy,{opacity:1,y:0,duration:.25},at+2.74)
          .to(bottles,{yPercent:-4,rotation:5,duration:2.58},at);
        if (next === products.length) return;
        // One crisp silhouette even when scrolling stops halfway through a color change.
        loop.to(bottles,{yPercent:0,rotation:0,duration:1.15},at+2.65)
          .fromTo(item,{clipPath:'inset(0% 0% 0% 0%)'},
            {clipPath:'inset(0% 100% 0% 0%)',duration:.94,immediateRender:false},at+2.71)
          .fromTo(products[next],{clipPath:'inset(0% 0% 0% 100%)'},
            {clipPath:'inset(0% 0% 0% 0%)',duration:.94,immediateRender:false},at+2.71)
          .set(swatches,{outline:'none'},at+3.18)
          .set(swatches[next],{outline:'.3cqw solid currentColor'},at+3.18)
          .to(q('.blend-orbit'),{backgroundColor:['#b1cee1','#bfbfc2'][i], duration:.72},at+2.86);
      });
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
      const photos = q('img').reverse();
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
const clamp = n => Math.max(0,Math.min(1,n));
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
    const pauses = [...this.querySelectorAll('.reel-pause')];
    const canvases = scenes.map(scene => scene.querySelector('canvas'));
    const art = scenes.map(makeTimeline);
    const layers = scenes.map(scene => scene.querySelector('.bottles, .photos, .reel-depth canvas, .chess-field'));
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
    let paused = false, frame = 0, previousY = scrollY;
    const painted = [];
    const blurred = new Set();
    function sharpen() {
      for (const layer of blurred) layer.style.removeProperty('filter');
      blurred.clear();
    }
    function render() {
      frame = 0;
      const y = scrollY;
      const distance = Math.abs(y-previousY);
      previousY = y;
      const still = paused || reduced.matches || document.hidden;
      sharpen();
      const rects = scenes.map(scene => scene.getBoundingClientRect());
      const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const bottom = innerHeight;
      for (const [i,rect] of rects.entries()) {
        if (rect.bottom <= top || rect.top >= bottom || !rect.height) continue;
        const scene = scenes[i];
        const phase = still ? 0 : Math.max(-1,Math.min(1,(top-rect.top)/rect.height));
        if (painted[i] !== phase) {
          painted[i] = phase;
          if (cue[scene.id]) art[i].time(cue[scene.id](phase));
          if (canvases[i]) {
            drawScene(canvases[i],2.4+phase*2.4);
            fields[i].style.transform = `translate3d(${phase*3}%,${phase*4}%,0) scale(1.12)`;
          }
          if (i < scenes.length-1) {
            const exit = clamp((phase-.08)/.78);
            scene.style.setProperty('--fade',1-Math.pow(exit,1.65));
            scene.style.setProperty('--lift',21*exit+'svh');
            scene.style.setProperty('--mist',.15+2.5*clamp(phase/.8));
          }
        }
        // Apply blur only to artwork on frames with real viewport movement.
        if (!still && distance > 3 && distance < bottom*.6 && layers[i]) {
          const radius = Math.min(1.6,(distance-3)*.045);
          layers[i].style.filter = `var(--shadow, ) blur(${radius.toFixed(2)}px)`;
          blurred.add(layers[i]);
        }
      }
      // Check the next frame once. A stationary viewport is always sharp.
      if (blurred.size) frame = requestAnimationFrame(render);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(render);
    }
    function refresh() {
      previousY = scrollY;
      sharpen();
      schedule();
    }
    on(window,'scroll',schedule);
    on(window,'resize',refresh);
    on(window,'pageshow',refresh);
    on(document,'visibilitychange',refresh);
    const layout = new ResizeObserver(refresh);
    scenes.forEach(scene=>layout.observe(scene));

    // Only explicit navigation controls move the viewport. The browser
    // handles swipes, wheels, fragments, focus, and back/forward restoration.
    scenes.forEach((scene,index)=>{
      const controls = scene.querySelector('.reel-controls');
      const stops = [...controls.querySelectorAll('.stops button')];
      function go(target) {
        if (!scenes[target]) return;
        scenes[target].scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
        scenes[target].querySelector('.stops [aria-current=true]').focus({preventScroll:true});
      }
      stops.forEach((button,i)=>on(button,'click',()=>go(i)));
      controls.querySelectorAll('[data-step]').forEach(button=>{
        on(button,'click',()=>go(index+Number(button.dataset.step)));
      });
      on(controls,'keydown',event=>{
        if (event.key!=='ArrowRight' && event.key!=='ArrowLeft') return;
        event.preventDefault();
        go(index+(event.key==='ArrowRight'?1:-1));
      });
      on(pauses[index],'click',()=>{
        paused=!paused;
        this.toggleAttribute('paused',paused);
        for (const button of pauses) {
          button.setAttribute('aria-label',paused?'Play motion':'Pause motion');
        }
        refresh();
      });
    });
    const mode = () => {
      this.toggleAttribute('playing',!reduced.matches);
      refresh();
    };
    on(reduced,'change',mode);
    mode();
    this.dispose=()=>{
      controller.abort();
      layout.disconnect();
      cancelAnimationFrame(frame);
      sharpen();
      art.forEach(loop=>loop.revert());
      fields.forEach(field=>field?.remove());
      for (const scene of scenes) {
        for (const prop of ['--fade','--lift','--mist']) scene.style.removeProperty(prop);
      }
      this.removeAttribute('paused');
      pauses.forEach(button=>button.setAttribute('aria-label','Pause motion'));
    };
  }
  disconnectedCallback() {
    this.dispose?.();
    this.dispose=null;
  }
}
if (!customElements.get('service-reel')) customElements.define('service-reel',ServiceReel);
