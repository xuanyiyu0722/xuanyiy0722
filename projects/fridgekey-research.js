/* Horizontal navigation complements native touch, trackpad and keyboard scrolling. */
(() => {
  const section=document.querySelector('#user-journey-map');
  if(!section)return;
  const scroller=section.querySelector('.fk-journey-scroll');
  const prev=section.querySelector('[data-journey-prev]');
  const next=section.querySelector('[data-journey-next]');
  let frame = 0;
  const update = () => {
    frame = 0;
    const atStart = scroller.scrollLeft < 2;
    const atEnd = scroller.scrollLeft >= scroller.scrollWidth - scroller.clientWidth - 2;
    if (prev.disabled !== atStart) prev.disabled = atStart;
    if (next.disabled !== atEnd) next.disabled = atEnd;
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  const move=direction=>scroller.scrollBy({left:direction*Math.max(224,scroller.clientWidth*.7),behavior:window.matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  prev.addEventListener('click',()=>move(-1));
  next.addEventListener('click',()=>move(1));
  scroller.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('pagehide', () => { cancelAnimationFrame(frame); frame = 0; });
  window.addEventListener('pageshow',schedule);
  update();
})();
