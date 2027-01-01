import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { drawScene, signal } from './reel-art.js';

gsap.registerPlugin(CustomEase);
const glide = CustomEase.create('reelGlide', '0.68,0.04,0.18,1');
const clamp = gsap.utils.clamp;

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
    case 'security': {
      const [red,blue] = q('img');
      loop.fromTo(red,{xPercent:-9},{xPercent:0,duration:1.35},0)
        .fromTo(blue,{xPercent:9},{xPercent:0,duration:1.35},0)
        .fromTo(q('.scan'),{top:'7%',opacity:0},{top:'89%',opacity:1,duration:1.18},.64)
        .to(q('.scan'),{opacity:0,duration:.25},1.82)
        .from(q('.seal'),{scale:0,rotationY:180,duration:.6,ease:'back.out(2)'},1.45)
        .to(q('.seal'),{opacity:0,duration:.35},3.4)
        .to(red,{xPercent:-9,duration:1.24},3.5)
        .to(blue,{xPercent:9,duration:1.24},3.5);
      break;
    }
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

// A soft, travelling edge reveals the incoming panel. Its leading haze
// matches the destination surface in either scroll direction.
function transition(old, next, slice, direction, controls) {
  const from = direction>0 ? 'bottom' : 'top';
  const color = getComputedStyle(next).getPropertyValue('--surface');
  const motion = gsap.timeline({defaults:{ease:glide}});
  const front = {y:0};
  const mask = () => {
    next.style.maskImage = `linear-gradient(to ${from==='bottom'?'top':'bottom'},black ${front.y-22}%, transparent ${front.y}%)`;
  };
  mask();
  slice.style.background = `linear-gradient(to ${from}, transparent, ${color} 60%, transparent)`;
  return motion
    .to(old.children,{yPercent:-direction*20,scale:.82,opacity:0,duration:.82},0)
    .fromTo(slice,{yPercent:direction>0?200:-100,autoAlpha:.92},
      {yPercent:direction>0?-100:200,duration:.96},0)
    .to(front,{y:125,duration:.9,onUpdate:mask},.04)
    .to(controls,{color:getComputedStyle(next).color,duration:.18},direction>0?.22:.53)
    .from(next.querySelector('.reel-art'),{yPercent:direction*45,scale:1.24,rotation:direction*9,duration:1.06},.03)
    .from(next.querySelectorAll('small,h2 span,p,a'),
      {opacity:0,y:direction*64,rotationX:direction*48,stagger:.046,duration:.7,ease:'power3.out'},.45);
}

class ServiceReel extends HTMLElement {
  connectedCallback() {
    if (this.dispose) return;
    const controller = new AbortController();
    const on = (target, event, fn) => target.addEventListener(event, fn, {signal:controller.signal});
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const stage = this.querySelector('.reel-stage');
    const scenes = [...stage.querySelectorAll('.scene')];
    const controls = stage.querySelector('.reel-controls');
    const stops = [...controls.querySelectorAll('.stops button')];
    const pause = controls.querySelector('.reel-pause');
    const slice = stage.querySelector('.slice');
    const canvases = scenes.map(scene => scene.querySelector('canvas'));
    const field = document.createElement('canvas');
    field.className='reel-signal';
    field.setAttribute('aria-hidden','true');
    const art = scenes.map(animateArt);
    const last = scenes.length-1;
    let current = -1, step = 0, paused = false, visible = true;
    let raf = 0, previous = 0, lastSignal = -100, time = 0;
    let move, tilt, accent;
    const top = () => this.getBoundingClientRect().top - parseFloat(getComputedStyle(stage).top);
    function finish() {
      if (!move) return;
      move.kill();
      move = null;
      slice.style.visibility='hidden';
      for (const scene of scenes) {
        scene.classList.remove('exiting');
        scene.style.maskImage='';
        gsap.set([...scene.children,...scene.querySelectorAll('small,h2 span,p,a')],{clearProps:'transform,opacity'});
      }
    }
    function running() {
      return !paused && visible && !document.hidden && current>=0;
    }
    function tick(now) {
      raf = 0;
      if (!running()) return;
      if (now-previous>=30) {
        time += Math.min(50,now-previous)/1000;
        previous=now;
        if (canvases[current]) drawScene(canvases[current],time);
        if (now-lastSignal>90) {
          signal(field,time,accent);
          lastSignal=now;
        }
      }
      raf=requestAnimationFrame(tick);
    }
    function playback() {
      art.forEach((loop,i)=>loop.paused(!running() || i!==current));
      if (running() && !raf) raf=requestAnimationFrame(tick);
    }
    function select(index, animate=true) {
      if (index===current) return;
      const old=scenes[current], next=scenes[index];
      finish();
      tilt?.kill();
      old?.querySelector('.reel-depth').removeAttribute('style');
      const dir = Math.sign(index-current);
      current=index;
      scenes.forEach((scene,i)=>{
        scene.classList.toggle('active',i===index);
        scene.inert=i!==index;
        stops[i].setAttribute('aria-current', String(i===index));
      });
      controls.querySelector('[data-step="-1"]').disabled=index===0;
      controls.querySelector('[data-step="1"]').disabled=index===last;
      controls.querySelector('[role=status]').textContent=next.querySelector('h2').textContent.trim();
      next.prepend(field);
      accent=getComputedStyle(next).getPropertyValue('--tone');
      signal(field,time,accent);
      if (canvases[index]) drawScene(canvases[index],time);
      playback();
      if (paused && !art[index].time()) art[index].pause(2.3);
      if (old && animate && !paused) {
        old.classList.add('exiting');
        move=transition(old,next,slice,dir,controls);
        move.eventCallback('onComplete',finish);
      } else controls.style.color=getComputedStyle(next).color;
    }
    // Read native scrolling without cancelling wheel, touch or keyboard events.
    const sample = () => {
      if (step) select(clamp(0,last,Math.round(-top()/step)));
    };
    const jump = index => {
      if (!step || index<0 || index>last) return;
      window.scrollTo({top:scrollY + top() + index*step,behavior:'instant'});
      select(index);
    };
    const hashJump = () => jump(scenes.findIndex(s=>'#'+s.id===location.hash));
    const layout = () => {
      const stack = reduced.matches || innerHeight < (innerWidth<=780 ? 635 : 560);
      this.toggleAttribute('playing',!stack);
      finish();
      tilt?.kill();
      if (stack) {
        step=0;
        current=-1;
        this.style.height='';
        field.remove();
        scenes.forEach((s,i)=>{
          s.inert=false;
          s.querySelector('.reel-depth').removeAttribute('style');
          s.classList.remove('active');
          art[i].pause(2.3);
          if (canvases[i]) drawScene(canvases[i],1);
        });
        return;
      }
      const height=stage.offsetHeight;
      step=Math.round(height*.78);
      this.style.height=height+(last+.48)*step+'px';
      field.width=Math.min(stage.offsetWidth,1680);
      field.height=height;
      sample();
      controls.style.color=getComputedStyle(scenes[current]).color;
      signal(field,time,accent);
    };
    on(window,'scroll',sample);
    on(window,'resize',layout);
    on(window,'hashchange',hashJump);
    on(reduced,'change',layout);
    on(document,'visibilitychange',playback);
    stops.forEach((button,i)=>on(button,'click',()=>jump(i)));
    controls.querySelectorAll('[data-step]').forEach(button=>{
      on(button,'click',()=>jump(current+Number(button.dataset.step)));
    });
    on(controls,'keydown',e=>{
      if (e.key==='ArrowRight'||e.key==='ArrowLeft') {
        e.preventDefault();
        jump(current+(e.key==='ArrowRight'?1:-1));
        stops[current].focus({preventScroll:true});
      }
    });
    on(pause,'click',()=>{
      paused=!paused;
      this.toggleAttribute('paused',paused);
      tilt?.kill();
      if (paused) scenes[current].querySelector('.reel-depth').removeAttribute('style');
      pause.setAttribute('aria-label',paused?'Play motion':'Pause motion');
      finish();
      controls.style.color=getComputedStyle(scenes[current]).color;
      playback();
    });
    on(stage,'pointermove',e=>{
      if (!running() || e.pointerType!=='mouse') return;
      tilt=gsap.to(scenes[current].querySelector('.reel-depth'),{
        '--ry':(e.clientX/innerWidth-.5)*18+'deg',
        '--rx':(.5-e.clientY/innerHeight)*12+'deg',
        overwrite:true,duration:.58,ease:'power2.out'
      });
    });
    const observer = new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      playback();
    });
    observer.observe(stage);
    layout();
    // Native fragment positioning runs after custom elements connect.
    if (location.hash) {
      if (document.readyState==='complete') hashJump();
      else on(window,'load',hashJump);
    }
    this.dispose=()=>{
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(raf);
      finish();
      tilt?.kill();
      art.forEach(loop=>loop.revert());
      field.remove();
    };
  }
  disconnectedCallback() {
    this.dispose?.();
    this.dispose=null;
  }
}
if (!customElements.get('service-reel')) customElements.define('service-reel', ServiceReel);
