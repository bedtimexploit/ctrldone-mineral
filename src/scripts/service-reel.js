import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { drawScene, signal } from './reel-art.js';

gsap.registerPlugin(CustomEase);
const glide = CustomEase.create('reelGlide', '0.38,0.08,0.2,1');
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

// Slide a pre-painted fog strip with the card. Only transform and opacity
// change on the large layers, avoiding a new full-screen mask each frame.
function transition(old, next, slice, direction, controls) {
  const color = getComputedStyle(next).getPropertyValue('--surface');
  const edge = direction > 0 ? 'bottom' : 'top';
  slice.style.background = `linear-gradient(to ${edge},transparent,${color} 98%)`;
  slice.style.top = direction > 0 ? '-32%' : '100%';
  return gsap.timeline({defaults:{ease:glide}})
    .to(old.children,{yPercent:-direction*12,scale:.92,opacity:0,duration:.48},0)
    .fromTo(next,{yPercent:direction*100},{yPercent:0,duration:.56},0)
    .fromTo(slice,{yPercent:direction*312.5},{yPercent:0,duration:.56},0)
    .fromTo(slice,{autoAlpha:0},{autoAlpha:1,duration:.1,ease:'none'},0)
    .to(controls,{color:getComputedStyle(next).color,duration:.14},direction>0?.04:.29)
    .from(next.querySelector('.reel-art'),{yPercent:-direction*25,scale:1.12,rotation:direction*5,duration:.68},0)
    .from(next.querySelectorAll('small,h2 span,p,a'),
      {opacity:0,y:direction*34,stagger:.026,duration:.4,ease:'power2.out'},.17);
}

// Convert a wheel burst or one finger swipe into a single service change.
// Leave page boundaries, pinch zoom, horizontal gestures and normal links alone.
function gestures(target, navigate, signal) {
  let lastWheel = -Infinity, distance = 0, consumed = false, touch;
  const options = {signal, passive:false};
  target.addEventListener('wheel', event => {
    if (!event.cancelable || event.ctrlKey || event.shiftKey || event.metaKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    const direction = Math.sign(delta);
    if (event.timeStamp-lastWheel > 160 || direction*distance < 0) {
      consumed = false;
      distance = 0;
    }
    lastWheel = event.timeStamp;
    distance += delta;
    if (consumed) {
      event.preventDefault();
      return;
    }
    const ready = Math.abs(distance) >= 32;
    if (navigate(direction,ready)) {
      event.preventDefault();
      consumed = ready;
    }
  },options);

  target.addEventListener('touchstart', event => {
    const point = event.touches[0];
    touch = event.touches.length===1 ? {x:point.clientX,y:point.clientY,handled:false} : null;
  }, {signal,passive:true});
  target.addEventListener('touchmove', event => {
    if (!touch || !event.cancelable || event.touches.length!==1) return;
    const dx = touch.x-event.touches[0].clientX;
    const dy = touch.y-event.touches[0].clientY;
    if (touch.handled) {
      event.preventDefault();
      return;
    }
    if (Math.abs(dx)>=Math.abs(dy)) {
      touch=null;
      return;
    }
    const ready = Math.abs(dy)>=34;
    if (navigate(Math.sign(dy),ready)) {
      event.preventDefault();
      touch.handled=ready;
    } else touch=null;
  },options);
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
    let raf = 0, previous = 0, time = 0;
    let move, tilt;
    const top = () => this.getBoundingClientRect().top - parseFloat(getComputedStyle(stage).top);
    function finish() {
      if (!move) return;
      move.kill();
      move = null;
      slice.style.visibility='hidden';
      const scene = scenes[current];
      const old = stage.querySelector('.exiting');
      old.classList.remove('exiting');
      gsap.set([scene,...old.children,...scene.querySelectorAll('.reel-art,small,h2 span,p,a')],
        {clearProps:'transform,opacity'});
      playback();
    }
    function running() {
      return !paused && visible && !document.hidden && current>=0;
    }
    function tick(now) {
      raf = 0;
      if (!running() || move || !canvases[current]) return;
      if (now-previous>=30) {
        time += Math.min(50,now-previous)/1000;
        previous=now;
        drawScene(canvases[current],time);
      }
      raf=requestAnimationFrame(tick);
    }
    function playback() {
      art.forEach((loop,i)=>loop.paused(!running() || i!==current));
      if (running() && canvases[current] && !move && !raf) raf=requestAnimationFrame(tick);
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
      signal(field,0,getComputedStyle(next).getPropertyValue('--tone'));
      if (canvases[index]) drawScene(canvases[index],time);
      playback();
      if (paused && !art[index].time()) art[index].pause(2.3);
      if (old && animate && !paused) {
        old.classList.add('exiting');
        move=transition(old,next,slice,dir,controls);
        move.eventCallback('onComplete',finish);
      } else controls.style.color=getComputedStyle(next).color;
    }
    // Keep the browser scrollbar, history and direct service links in sync.
    const sample = () => {
      if (step) select(clamp(0,last,Math.round(-top()/step)));
    };
    const jump = index => {
      if (!step || index<0 || index>last) return;
      window.scrollTo({top:scrollY + top() + index*step,behavior:'instant'});
      select(index);
    };
    const navigate = (direction,ready)=>{
      if (!step || document.body.matches('.menu-open,.chat-open')) return false;
      const offset=-top();
      if (offset < -2) return false;
      // A fling up from the footer should land at the last card first.
      const index=offset>last*step+2 && direction<0 ? last : current+direction;
      if (index<0 || index>last) return false;
      if (ready) jump(index);
      return true;
    };
    for (const target of [stage,document.querySelector('.site-header'),document.querySelector('.site-footer')]) {
      if (target) gestures(target,navigate,controller.signal);
    }
    const hashJump = () => jump(scenes.findIndex(s=>'#'+s.id===location.hash));
    const layout = () => {
      const stack = reduced.matches || innerHeight < (innerWidth<=780 ? 635 : 560);
      // The mobile browser chrome can resize without changing the svh stage.
      if (step && !stack && field.height===stage.offsetHeight &&
          field.width===Math.min(stage.offsetWidth,1680)) return;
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
      const preserve = step && Math.abs(top()+step*current)<2;
      step=Math.round(height*.78);
      this.style.height=height+last*step+'px';
      field.width=Math.min(stage.offsetWidth,1680);
      field.height=height;
      if (preserve) jump(current);
      else sample();
      controls.style.color=getComputedStyle(scenes[current]).color;
      signal(field,0,getComputedStyle(scenes[current]).getPropertyValue('--tone'));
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
      if (!running() || move || e.pointerType!=='mouse') return;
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
      visible=false;
      finish();
      cancelAnimationFrame(raf);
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
