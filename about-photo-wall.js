/* Three slow photo columns: adjacent columns always use different photos. */
(() => {
  const mosaic=document.querySelector('.about-mosaic');
  const originals=[...mosaic?.querySelectorAll('.about-mosaic__tile') || []];
  const caption=document.querySelector('.about-photo-caption');
  if (originals.length < 4 || !caption || typeof Element.prototype.animate !== 'function') return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const stage=document.createElement('div');
  stage.className='about-photo-wall'; stage.tabIndex=0;
  stage.setAttribute('role','region'); stage.setAttribute('aria-label','Photos of Alicia and her doll collection');
  stage.setAttribute('aria-describedby',caption.id);
  const columns=document.createElement('div'); columns.className='about-photo-columns';
  const split=Math.ceil(originals.length/2),sets=[originals.slice(0,split),originals.slice(split)];
  const portrait=originals.find(source=>source.className.includes('about-mosaic__portrait')) || originals[0];
  const portraitSet=sets.findIndex(set=>set.includes(portrait));
  const initial=[.12,.53,.37],speeds=[-18,15,-16];
  const entries=Array.from({length:3},(_,index) => {
    const column=document.createElement('div'); column.className='about-photo-column';
    const track=document.createElement('div'); track.className='about-photo-track';
    const sources=sets[index===1 ? portraitSet : 1-portraitSet],offset=index>1 ? 2%sources.length : 0;
    let group,opening;
    for (let copy=0;copy<2;copy++) {
      const current=document.createElement('div'); current.className='about-photo-group';
      if (copy || index>=2) current.setAttribute('aria-hidden','true');
      sources.forEach((_,position) => {
        const source=sources[(position+offset)%sources.length];
        const figure=document.createElement('figure');
        figure.className='about-photo-card '+source.className.replace('about-mosaic__tile','');
        const image=source.querySelector('img').cloneNode(); image.draggable=false;
        figure.append(image); current.append(figure);
        if (!copy && index===1 && source===portrait) opening=figure;
      });
      if (!copy) group=current;
      track.append(current);
    }
    column.append(track); columns.append(column);
    return {track,group,opening,index,animation:null,duration:0,phase:null,distance:0,reduced:reduce.matches};
  });
  stage.append(columns,caption); mosaic.replaceChildren(stage); mosaic.classList.add('about-mosaic--wall');
  const root=document.documentElement;
  let visible=true,drag=null,arriving=root.classList.contains('page-arrival-active');
  let dragFrame=0,measureFrame=0,pointerY=0,suspended=false;
  const updatePlayback=() => entries.forEach(({animation}) => {
    if (!animation) return;
    if (reduce.matches || document.hidden || !visible || drag || arriving || suspended) animation.pause();
    else animation.play();
  });
  const measure=({reset=false}={}) => {
    measureFrame=0;
    // Snapshot every column before canceling animations or changing transforms.
    const stageHeight=stage.getBoundingClientRect().height;
    const plans=entries.map(entry => ({
      entry,
      groupBox:entry.group.getBoundingClientRect(),
      openingBox:entry.opening && (reset || entry.phase===null) ? entry.opening.getBoundingClientRect() : null
    }));
    plans.forEach(({entry,groupBox,openingBox}) => {
      const distance=groupBox.height;
      if (!distance || (!reset && entry.distance===distance && entry.reduced===reduce.matches)) return;
      let phase=reset ? initial[entry.index] : entry.phase ?? initial[entry.index];
      if (!reset && entry.animation && entry.duration) phase=(((Number(entry.animation.currentTime)||0)%entry.duration+entry.duration)%entry.duration)/entry.duration;
      entry.animation?.cancel(); entry.animation=null;
      const from=speeds[entry.index]<0 ? 0 : -distance,to=speeds[entry.index]<0 ? -distance : 0;
      if (openingBox) {
        const centered=stageHeight/2-(openingBox.top-groupBox.top+openingBox.height/2);
        // Pick the matching copy inside the endless loop, centered at entry.
        const shift=((centered%distance)+distance)%distance-distance;
        phase=(shift-from)/(to-from);
      }
      entry.phase=phase;
      entry.distance=distance;
      entry.reduced=reduce.matches;
      if (reduce.matches) { entry.track.style.transform=`translateY(${from+(to-from)*phase}px)`; return; }
      entry.track.style.removeProperty('transform');
      entry.duration=distance/Math.abs(speeds[entry.index])*1000;
      entry.animation=entry.track.animate([{transform:`translateY(${from}px)`},{transform:`translateY(${to}px)`}],{duration:entry.duration,iterations:Infinity,easing:'linear'});
      entry.animation.currentTime=phase*entry.duration;
    });
    updatePlayback();
  };
  const scheduleMeasure=() => {
    if (!measureFrame && !document.hidden && !suspended) measureFrame=requestAnimationFrame(measure);
  };
  const paintDrag=() => {
    dragFrame=0;
    if (!drag) return;
    const dy=pointerY-drag.y;
    entries.forEach((entry,index) => {
      if (entry.animation) entry.animation.currentTime=((drag.times[index]+dy/speeds[index]*1000)%entry.duration+entry.duration)%entry.duration;
    });
  };
  stage.addEventListener('pointerdown',event => {
    if (event.button!==0 || event.pointerType==='touch' || reduce.matches) return;
    event.preventDefault(); stage.focus({preventScroll:true});
    drag={id:event.pointerId,y:event.clientY,times:entries.map(entry=>Number(entry.animation?.currentTime)||0)};
    pointerY=event.clientY;
    stage.setPointerCapture(event.pointerId); stage.classList.add('is-dragging'); updatePlayback();
  });
  stage.addEventListener('pointermove',event => {
    if (!drag || event.pointerId!==drag.id) return;
    pointerY=event.clientY;
    if (!dragFrame) dragFrame=requestAnimationFrame(paintDrag);
  });
  const release=event => {
    if (!drag || event.pointerId!==drag.id) return;
    if (event.type==='pointerup' && Number.isFinite(event.clientY)) pointerY=event.clientY;
    cancelAnimationFrame(dragFrame);
    paintDrag();
    drag=null; stage.classList.remove('is-dragging');
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    updatePlayback();
  };
  for (const type of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(type,release);
  stage.addEventListener('keydown',event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    entries.forEach(entry => {
      if (entry.animation) entry.animation.currentTime=(Number(entry.animation.currentTime)||0)+(event.key==='ArrowDown'?6000:-6000);
    });
  });
  if ('ResizeObserver' in window) new ResizeObserver(scheduleMeasure).observe(stage);
  else window.addEventListener('resize',scheduleMeasure,{passive:true});
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; updatePlayback(); }).observe(stage);
  const suspend=() => {
    cancelAnimationFrame(dragFrame);
    cancelAnimationFrame(measureFrame);
    dragFrame=measureFrame=0;
    if (drag && stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
    drag=null;
    stage.classList.remove('is-dragging');
    updatePlayback();
  };
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) suspend();
    else { scheduleMeasure(); updatePlayback(); }
  });
  window.addEventListener('pagehide',() => { visible=false; suspended=true; suspend(); });
  window.addEventListener('pageshow',() => { visible=true; suspended=false; measure({reset:true}); });
  if (arriving) {
    const arrivalObserver=new MutationObserver(() => {
      if (root.classList.contains('page-arrival-active')) return;
      arrivalObserver.disconnect(); arriving=false; measure({reset:true});
    });
    arrivalObserver.observe(root,{attributes:true,attributeFilter:['class']});
  }
  reduce.addEventListener('change',measure);
  measure();
})();
