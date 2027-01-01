(() => {
  const $ = s => document.querySelector(s);
  const dialog = $('dialog');
  const slides = [...document.querySelectorAll('.slide')];
  const articles = slides.map(a => $(a.hash));
  const deck = $('.deck'), dots = [...document.querySelectorAll('.dots button')];
  // The author's local copies start animated, regardless of which port serves them.
  // Hosted visitors retain their device preference unless they opt in.
  const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const localPreview=location.protocol==='file:'||
    ['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  const choice=$('#motion-choice');
  const reduced=new EventTarget();
  window.portfolioMotion=reduced;
  function setMotion(enabled){
    choice.hidden=!systemMotion.matches;
    choice.textContent=enabled?'Reduce page motion':'Enable page motion';
    reduced.matches=systemMotion.matches&&!enabled;
    document.documentElement.classList.toggle('motion-on',enabled);
    reduced.dispatchEvent(new Event('change'));
  }
  let animationOptIn=localPreview;
  function updateMotion(){setMotion(animationOptIn&&systemMotion.matches)}
  choice.onclick=()=>{
    animationOptIn=reduced.matches;
    updateMotion();
  };
  systemMotion.addEventListener('change',updateMotion);
  updateMotion();

  // Keep the document itself moving, so the lamp and gallery follow the
  // same scroll path as a wheel or swipe. Manual input always takes over.
  let navigation=0;
  function cancelNavigation(){
    if(navigation)cancelAnimationFrame(navigation);
    navigation=0;
  }
  for(const type of ['wheel','touchstart','pointerdown','popstate','pagehide']){
    window.addEventListener(type,cancelNavigation,{passive:true});
  }
  window.addEventListener('keydown',e=>{
    if(['Tab','Escape',' ','PageUp','PageDown','ArrowUp','ArrowDown','Home','End'].includes(e.key))cancelNavigation();
  });
  reduced.addEventListener('change',cancelNavigation);
  const destinations=['#work','#skills','#about','#contact','#top'];
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(!link||e.defaultPrevented||e.button||e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return;
    if(!destinations.includes(link.hash)||reduced.matches)return;
    const target=$(link.hash);
    if(!target)return;
    e.preventDefault();
    cancelNavigation();
    const from=scrollY;
    const destination=()=>Math.max(0,Math.min(scrollY+target.getBoundingClientRect().top,
      document.documentElement.scrollHeight-innerHeight));
    const distance=Math.abs(destination()-from);
    const duration=distance<3?0:Math.min(2100,570+530*Math.sqrt(distance/innerHeight));
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    const start=performance.now();
    function glide(now){
      const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
      const progress=(1-Math.cos(Math.PI*t))/2;
      window.scrollTo({top:from+(destination()-from)*progress,behavior:'instant'});
      if(t<1){navigation=requestAnimationFrame(glide);return}
      navigation=0;
      const focus=target===document.body?$('.brand'):target;
      if(!focus.hasAttribute('tabindex')&&focus===target)focus.tabIndex=-1;
      focus.focus({preventScroll:true});
    }
    navigation=requestAnimationFrame(glide);
  });
  let current=0, rows=false, pointer=null, swiped=false, opener, scrollFrame=0;
  function mark(i) {
    current=i;
    dots.forEach((dot,n)=>dot.setAttribute('aria-pressed',String(i===n)));
    $('#prev').disabled=i===0;
    $('#next').disabled=i===slides.length-1;
    $('#current').textContent=slides[i].dataset.name+' · '+(i+1)+' of '+slides.length;
  }
  mark(0);
  const position=i=>slides[i].offsetLeft-slides[0].offsetLeft;
  const work=$('#work'), showcase=$('.showcase'), last=slides.length-1;
  let pinned=false, travel=0, frame=0;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const workTop=()=>scrollY+work.getBoundingClientRect().top;
  let motionFrame=0;
  function stopSlide(){
    cancelAnimationFrame(motionFrame);
    motionFrame=0;
  }
  function settle(i,instant=false){
    stopSlide();
    if(current!==i)mark(i);
    const from=deck.scrollLeft;
    const end=Math.min(position(i),deck.scrollWidth-deck.clientWidth);
    const distance=end-from;
    if(instant||reduced.matches||Math.abs(distance)<1){
      deck.scrollLeft=end;
      measure();
      return;
    }
    // Ease from the actual position, including an interrupted glide or drag.
    const duration=260+240*Math.min(1,Math.abs(distance)/slides[0].offsetWidth);
    const start=performance.now();
    function glide(now){
      const t=clamp((now-start)/duration);
      const eased=t*t*t*(10+t*(-15+6*t));
      deck.scrollLeft=t===1?end:from+distance*eased;
      measure();
      motionFrame=t===1?0:requestAnimationFrame(glide);
    }
    motionFrame=requestAnimationFrame(glide);
  }
  function syncDeck(instant=false){
    frame=0;
    if(!pinned||(pointer&&swiped))return;
    // Scroll selects a whole project. Allow a small margin around each
    // midpoint so trackpad jitter cannot keep reversing the transition.
    const top=work.getBoundingClientRect().top;
    const progress=clamp(-top/travel)*last;
    const i=Math.round(progress);
    const outside=top>=showcase.offsetHeight||top<=-travel-showcase.offsetHeight;
    if(instant||outside&&motionFrame)settle(i,true);
    else if(i!==current&&Math.abs(progress-current)>.52)settle(i,outside);
  }
  function layout(){
    stopSlide();
    pinned=!rows&&!reduced.matches&&modal;
    work.classList.toggle('pinned',pinned);
    if(pinned&&showcase.offsetHeight>innerHeight+2){
      // A zoomed or very short viewport must still reach every control.
      pinned=false;
      work.classList.remove('pinned');
    }
    if(pinned){
      travel=Math.round(showcase.offsetHeight*last*1.1);
      work.style.setProperty('--travel',travel+'px');
      syncDeck(true);
    }else if(!rows)deck.scrollLeft=position(current);
    measure();
  }
  window.addEventListener('scroll',()=>{
    if(pinned&&!frame)frame=requestAnimationFrame(()=>syncDeck());
  },{passive:true});
  function go(i,instant=false){
    if(rows)return;
    i=Math.max(0,Math.min(last,i));
    const behavior=instant||reduced.matches?'instant':'smooth';
    if(pinned){
      const start=workTop();
      const inGallery=scrollY>=start-1&&scrollY<=start+travel+1;
      window.scrollTo({top:start+travel*i/last,behavior:inGallery?'instant':behavior});
      if(inGallery||instant)settle(i,instant);
    }else{
      mark(i);
      deck.scrollTo({left:position(i),behavior});
    }
  }
  function measure(){
    scrollFrame=0;
    if(rows)return;
    let nearest=0,min=Infinity;
    const offsets=slides.map((slide,i)=>(position(i)-deck.scrollLeft)/slide.offsetWidth);
    slides.forEach((slide,i)=>{
      const delta=offsets[i];
      if(Math.abs(delta)<min){min=Math.abs(delta);nearest=i}
      slide.style.setProperty('--distance',reduced.matches?0:Math.min(Math.abs(delta),1));
    });
    if(!pinned&&nearest!==current)mark(nearest);
  }
  deck.addEventListener('scroll',()=>{if((!pinned||pointer)&&!scrollFrame)scrollFrame=requestAnimationFrame(measure)},{passive:true});
  function mode(list,initial=false){
    if(!initial&&list===rows)return;
    const selected=current;
    rows=list;
    $('#gallery').setAttribute('aria-pressed',String(!list));
    $('#list').setAttribute('aria-pressed',String(list));
    deck.classList.toggle('rows',list);
    layout();
    if(!initial){
      if(pinned)go(selected,true);
      else window.scrollTo({top:workTop(),behavior:"instant"});
    }
  }
  $('#gallery').onclick=()=>mode(false);
  $('#list').onclick=()=>mode(true);
  $('#prev').onclick=()=>go(current-1);
  $('#next').onclick=()=>go(current+1);
  dots.forEach((dot,i)=>dot.onclick=()=>go(i));
  $('#work').addEventListener('keydown',e=>{
    if (rows||dialog.open||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    e.preventDefault();
    const i=e.key==='Home'?0:e.key==='End'?slides.length-1:current+(e.key==='ArrowRight'?1:-1);
    const next=slides[Math.max(0,Math.min(last,i))];
    if(deck.contains(document.activeElement)&&next!==document.activeElement)next.focus({preventScroll:true});
    else go(i);
  });
  deck.addEventListener('focusin',e=>{
    if(rows||pointer||!e.target.matches(':focus-visible'))return;
    const i=slides.indexOf(e.target);
    if(i>=0 && (current!==i||pinned))go(i);
  });
  deck.ondragstart=()=>false;
  deck.addEventListener('pointerdown',e=>{
    swiped=false;
    if(rows||(!pinned&&e.pointerType!=='mouse')||e.button!==0)return;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:deck.scrollLeft,slide:current};
  });
  deck.addEventListener('pointermove',e=>{
    if(pointer?.id!==e.pointerId)return;
    const x=e.clientX-pointer.x;
    if(!swiped && Math.abs(x)<7)return;
    if(!swiped && Math.abs(e.clientY-pointer.y)>Math.abs(x)){pointer=null;return}
    if(!swiped){
      stopSlide();
      pointer.start=deck.scrollLeft;
      deck.setPointerCapture(e.pointerId);
      deck.classList.add('dragging');
      swiped=true;
    }
    deck.scrollLeft=pointer.start-x;
  });
  function release(e){
    if(e.pointerId!==pointer?.id)return;
    const start=pointer;pointer=null;
    if(!swiped)return;
    const dx=e.type==='pointercancel'?0:start.x-e.clientX;
    deck.classList.remove('dragging');
    const i=Math.max(0,Math.min(last,start.slide+(Math.abs(dx)>34?Math.sign(dx):0)));
    if(pinned){
      window.scrollTo({top:workTop()+travel*i/last,behavior:'instant'});
      settle(i);
    }else go(i);
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  window.addEventListener('resize',layout);
  document.fonts?.ready.then(layout);
  reduced.addEventListener('change',()=>{
    const active=pinned&&work.getBoundingClientRect().top<=0&&work.getBoundingClientRect().bottom>=innerHeight-2;
    layout();
    if(active)window.scrollTo({top:workTop(),behavior:'instant'});
  });
  const modal = typeof dialog.showModal === 'function';
  if (modal) {
    $('.cases').hidden = true;
    $('.close').onclick = () => dialog.close();
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
    });
    dialog.addEventListener('close',()=>{
      if(dialog.open)return;
      opener?.focus({preventScroll:true});
      $('.content').replaceChildren();
    });
  }
  function show(e,i) {
    if(!modal)return;
    e.preventDefault();
    opener=e.currentTarget;
    const clone=articles[i].querySelector('.case-content').cloneNode(true);
    clone.querySelector('h2').id='case-title';
    dialog.setAttribute('aria-labelledby','case-title');
    $('.content').replaceChildren(clone);
    dialog.showModal();dialog.scrollTop=0;
    $('.close').focus({preventScroll:true});
  }

  slides.forEach((a,i)=>a.addEventListener('click',e=>{
    if(swiped && e.detail){e.preventDefault();swiped=false;return}
    if(!rows && current!==i){e.preventDefault();go(i);return}
    show(e,i)
  }));
  $('#work').classList.add('enhanced');
  mode(false,true);
  const filter=$('.filter select'), skills=Array.from(document.querySelectorAll('.skill-grid section'));
  const catalog={
    all:skills.map(el=>el.querySelector('p').textContent),
    career:['Python, JavaScript, TypeScript, SQL','React, TypeScript, Tailwind CSS','Node.js, Express, FastAPI, REST APIs','PostgreSQL, PGlite','NLP, Sentence Transformers, semantic similarity',''],
    watch:['Python, JavaScript, SQL','HTML, CSS, JavaScript, Globe.gl','FastAPI, WebSockets, APScheduler','SQLite','LLM summaries with Groq',''],
    twin:['Python, TypeScript, SQL','React, TypeScript, React Flow','FastAPI, REST APIs','SQLite','NetworkX, OR-Tools, CP-SAT','Pytest']
  };
  $('.filter').hidden=false;
  function filterSkills(){
    const items=catalog[filter.value]||catalog.all;
    skills.forEach((section,i)=>{
      section.hidden=!items[i];
      section.querySelector('p').textContent=items[i];
    });
    $('#filter-info').textContent='Showing '+filter.selectedOptions[0].textContent;
  }
  filter.onchange=filterSkills;
  filterSkills();
  let notice;
  const copy=$('#copy');
  copy.hidden=false;
  copy.onclick=async()=>{
    const addr=$('.email a'),status=$('.email span');
    try{await navigator.clipboard.writeText(addr.textContent);status.textContent='Copied'}
    catch{const range=document.createRange();range.selectNodeContents(addr);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);status.textContent='Email selected for copying'}
    clearTimeout(notice);notice=setTimeout(()=>status.textContent='',3200);
  };
})();
