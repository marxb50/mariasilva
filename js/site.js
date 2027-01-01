(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const header = $('header'), toggle = $('.nav-toggle'), nav = $('nav'), lang = $('.language');
  const sections = $$('a',nav).map(a => [a, $(a.hash)]);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 1030px)');
  const seal = $('.seal');
  const badge = $('.assembly');
  const pieces = ['.blue','.red','.green','.yellow','.roof'].map(s=>$(s,seal));
  const limit = x => Math.max(0, Math.min(1,x));
  let ticking = false;
  const moves = [[-110,50,25],[100,85,-30],[-125,-60,-35],[100,-70,30],[0,-130,-12]];
  function draw() {
    ticking = false;
    const h = header.offsetHeight, y = window.scrollY;
    const progress = (innerHeight-seal.getBoundingClientRect().top)/(innerHeight*.65);
    let active = sections[0][0];
    for (const [a, section] of sections) {
      if(section.getBoundingClientRect().top<=h+66) active=a;
    }
    if(!active.hasAttribute('aria-current')){
      $('a[aria-current]',nav)?.removeAttribute('aria-current');
      active.setAttribute('aria-current','location');
    }
    header.classList.toggle('stuck', y>10);
    const frozen = reduced.matches || document.body?.classList.contains('motion-paused');
    badge.disabled = Boolean(frozen);
    badge.classList.toggle('assembled', !frozen && progress >= .90);
    pieces.forEach((part,index) => {
      const amount = frozen ? 0 : limit(1-(progress-index*.073)/.66)**2;
      const [x,y,r] = moves[index];
      part.style.transform = 'translate('+x*amount+'%,'+y*amount+'%) rotate('+r*amount+'deg)';
    });
  }
  badge.addEventListener('click', () => {
    if (badge.disabled) return;
    for (const part of pieces) {
      const slide = part.getAnimations().find(animation => animation.animationName === 'puzzle-fit');
      if (slide) slide.currentTime = 0;
    }
  });
  function schedule(){
    if(!ticking) {ticking=true; requestAnimationFrame(draw)}
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize',schedule);
  addEventListener('motionchange',schedule);
  reduced.addEventListener('change',schedule);
  document.fonts.ready.then(schedule);
  draw();
  function menu(open=false){
    nav.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
    if(open) {lang.open=false; $('a',nav).focus({preventScroll:true})}
  }
  toggle.addEventListener('click',()=>menu(!nav.classList.contains('open')));
  mobile.addEventListener('change',()=>menu());
  lang.addEventListener('toggle',()=>{if(lang.open) menu()});
  function closeOutside(e){
    if(!lang.contains(e.target)) lang.open=false;
    if(!toggle.contains(e.target)&&!nav.contains(e.target)) menu();
  }
  document.addEventListener('click',closeOutside);
  document.addEventListener('focusin',closeOutside);
  nav.addEventListener('click',()=>menu());
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape') return;
    if(lang.open){lang.open=false; $('summary',lang).focus()}
    if(nav.classList.contains('open')){menu();toggle.focus()}
  });
  for(const a of $$('a',lang)){
    a.addEventListener('click',()=>{
      const current = $('a[aria-current]',nav);
      a.hash=current?.hash||'';
    });
  }
  const viewer=$('.viewer'), photos=$$('.photos figure');
  let position=0;
  function show(i){
    position=(i+photos.length)%photos.length;
    const figure=photos[position], source=$('img',figure), output=$('img',viewer);
    output.src=source.src;
    output.alt=source.alt;
    $('strong',viewer).textContent=$('h3',figure).textContent;
    $('figcaption span',viewer).textContent=$('p',figure).textContent;
    $('.viewer-nav span',viewer).textContent=(position+1)+' / '+photos.length;
  }
  for (const button of $$('[data-photo]')) button.addEventListener('click',()=>{
    show(Number(button.dataset.photo));viewer.showModal();
  });
  $('.prev').onclick=()=>show(position-1);
  $('.next').onclick=()=>show(position+1);
  viewer.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft')show(position-1);
    if(e.key==='ArrowRight')show(position+1);
  });
  let start=null;
  const photo=$('img',viewer);
  photo.addEventListener('touchstart',e=>{start=e.touches[0].clientX},{passive:true});
  photo.addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-start;
    if(start!==null&&Math.abs(dx)>52)show(position-Math.sign(dx));
    start=null;
  });
  $$('.policy').forEach(b=>b.onclick=()=>$('#privacy').showModal());
  $$('dialog').forEach(d=>{
    $('.dismiss',d).onclick=()=>d.close();
    d.addEventListener('click',e=>{
      const r=d.getBoundingClientRect();
      if(e.target===d && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) d.close();
    });
  });
})();
