import { gsap } from 'gsap';
import { drawScene, signal } from './reel-art.js';

function animateArt(scene) {
  const q = s => [...scene.querySelectorAll(s)];
  const loop = gsap.timeline({repeat:-1, paused:true, defaults:{ease:'power2.inOut'}});
  switch (scene.id) {
    case 'web': {
      const products = q('.bottles img');
      const swatches = q('.swatch i');
      const cursor = q('.shop-cursor');
      const [buy,added] = q('.basket span');
      products.forEach((item,i) => {
        const at = i*4, next = (i+1)%3;
        loop.to(cursor,{x:'-62%', y:'-145%', duration:.76},at+.2)
          .to(q('.basket'),{scale:.91,duration:.12,yoyo:true,repeat:1},at+.94)
          .to(buy,{y:-8,opacity:0,duration:.2},at+1)
          .fromTo(added,{opacity:0,y:8},{opacity:1,y:0,duration:.25,immediateRender:false},at+1.15)
          .to(cursor,{x:0,y:0,duration:.6},at+1.6)
          .to(added,{opacity:0,duration:.2},at+2.55)
          .to(buy,{opacity:1,y:0,duration:.25},at+2.74)
          .to(item,{yPercent:-5,rotation:5,duration:2.58},at)
          .to(item,{xPercent:-65,rotation:-24,opacity:0,duration:.65},at+2.75)
          .fromTo(products[next],{opacity:0,xPercent:64,yPercent:8,rotation:27},
            {opacity:1,xPercent:0,yPercent:0,rotation:0,duration:.8,immediateRender:false},at+2.9)
          .set(swatches,{outline:'none'},at+3)
          .set(swatches[next],{outline:'.3cqw solid currentColor'},at+3)
          .to(q('.blend-orbit'),{backgroundColor:['#b1cee1','#bfbfc2','#e2ada0'][i], duration:.72},at+2.86);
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
          .to(photos[i],{xPercent:-58,yPercent:-25,rotation:-26,opacity:0,duration:.62},at+2.12)
          .set(photos[i],places[2],at+2.76)
          .to(photos[i],{opacity:1,duration:.42},at+2.77)
          .to(photos[(i+1)%3],{...places[0],duration:.75},at+2.32)
          .to(photos[(i+2)%3],{...places[1],duration:.75},at+2.32);
      }
      break;
    }
  }
  return loop;
}

// Articles always occupy their actual position in the document. Observers
// control only playback and navigation indicators, never the scroll offset.
class ServiceReel extends HTMLElement {
  connectedCallback() {
    if (this.dispose) return;
    const controller = new AbortController();
    const on = (target,event,fn) => target.addEventListener(event,fn,{signal:controller.signal});
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const scenes = [...this.querySelectorAll('.scene')];
    const pauses = [...this.querySelectorAll('.reel-pause')];
    const canvases = scenes.map(scene => scene.querySelector('canvas'));
    const art = scenes.map(animateArt);
    const visible = new Set();
    let paused = false, current = -1, frame = 0, previous = 0, time = 0;
    const running = () => !paused && !reduced.matches && !document.hidden;

    function tick(now) {
      frame = 0;
      if (!running() || !canvases[current] || !visible.has(current)) return;
      if (now-previous >= 30) {
        time += Math.min(50, now-previous)/1000;
        previous = now;
        drawScene(canvases[current],time);
      }
      frame = requestAnimationFrame(tick);
    }

    function playback() {
      art.forEach((loop,i) => loop.paused(!running() || !visible.has(i)));
      if (running() && canvases[current] && visible.has(current) && !frame) {
        frame = requestAnimationFrame(tick);
      }
    }

    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const index = scenes.indexOf(entry.target);
        if (entry.isIntersecting) visible.add(index);
        else visible.delete(index);
      }
      playback();
    });
    const center = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= .45) current = scenes.indexOf(entry.target);
      }
      playback();
    }, {threshold:.45});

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
        playback();
      });
    });
    const mode = () => {
      this.toggleAttribute('playing',!reduced.matches);
      if (reduced.matches) art.forEach(loop=>loop.pause(2.3));
      playback();
    };
    on(reduced,'change',mode);
    on(document,'visibilitychange',playback);
    // One painted field per dark, digital scene; no text rasterization on scroll.
    const fields = [];
    scenes.forEach((scene,i)=>{
      visibility.observe(scene);
      center.observe(scene);
      if (canvases[i]) {
        drawScene(canvases[i],1);
        const field = document.createElement('canvas');
        field.className='reel-signal';
        field.setAttribute('aria-hidden','true');
        field.width = Math.min(1280,scene.clientWidth);
        field.height = Math.min(900,scene.clientHeight);
        signal(field,0,getComputedStyle(scene).getPropertyValue('--tone'));
        scene.prepend(field);
        fields.push(field);
      }
    });

    // Browsers without scroll timelines use the same passive, reversible fade.
    let fadeFrame = 0;
    if (!CSS.supports('animation-timeline:view()')) {
      const fade = () => {
        fadeFrame = 0;
        for (const i of visible) {
          const scene = scenes[i];
          const rect = scene.getBoundingClientRect();
          const fraction = Math.max(0,Math.min(1, -rect.top / rect.height));
          const alpha = reduced.matches || i===scenes.length-1 ? 1 : 1-fraction*fraction;
          for (const child of scene.children) {
            if (!child.matches('.reel-controls')) child.style.opacity = alpha;
          }
        }
      };
      on(window,'scroll',()=>{
        if (!fadeFrame) fadeFrame=requestAnimationFrame(fade);
      });
      on(reduced,'change',fade);
    }
    mode();
    this.dispose=()=>{
      controller.abort();
      visibility.disconnect();
      center.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(fadeFrame);
      art.forEach(loop=>loop.revert());
      fields.forEach(field=>field.remove());
    };
  }
  disconnectedCallback() {
    this.dispose?.();
    this.dispose=null;
  }
}
if (!customElements.get('service-reel')) customElements.define('service-reel',ServiceReel);
