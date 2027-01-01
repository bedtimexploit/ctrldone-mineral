import {frameClock} from './runtime.js';
import {initSmoothScroll} from './scroll.js';
import {initServiceExplorer} from './services.js';
import {initCinematic} from './cinematic.js';
export function initMotion(){
  const clock=frameClock();
  // Keep the entire Services route native, even over the header and footer.
  const disposeScroll=document.querySelector('service-reel') ? null : initSmoothScroll(clock);
  const disposeExplorers=[...document.querySelectorAll('[data-explorer]')].map(el=>initServiceExplorer(el,clock));
  const disposeCinematic=initCinematic();
  return()=>{disposeCinematic();disposeExplorers.forEach(fn=>fn());disposeScroll?.();clock.dispose()};
}
