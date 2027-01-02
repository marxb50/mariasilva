// The build embeds Blood's small WASM binary so the same page works over file://.
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const sky = $('.sky'), tools = $('.flight-tools'), more = $('.release'), toggle = $('.motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const count = 2048, stride = 6, floats = count * stride;
  const clamp = x => Math.min(1,Math.max(0,x));
  const smooth = x => x*x*(3-2*x);
  const data = new Float32Array(count * 8);
  const seed = (Math.random()*4294967296) >>> 0;
  function blood(){
    const bytes = Uint8Array.from(atob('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'), c=>c.charCodeAt(0));
    const e = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
    e.__wasm_call_ctors();
    const r = e.blood_alloc(floats*4,16), p = e.blood_alloc(floats*4,16);
    e.paper_seed(r,floats,seed);
    const frame = new Float32Array(e.memory.buffer,p,floats);
    return (n,t,w,h)=>{
      e.paper_frame(r,n*stride,p,n*stride,t,w,h);
      return frame;
    };
  }
  // Fallback for browsers that disallow WebAssembly.
  function basic(){
    const r = Float32Array.from({length:floats},Math.random), f = new Float32Array(floats);
    return (n,t,w,h)=>{
      for(let i=0;i<n*stride;i+=stride){
        const z=r[i+3], s=r[i+5]<.45 ? -1 : 1, u=(r[i]+t*(.026+.072*z))%1;
        const a=(u+r[i+2])*2*Math.PI, radius=(.04+r[i+4]*.105)*Math.min(w,h);
        const b=radius*2*Math.PI*Math.cos(a)/(w+120), k=1/Math.sqrt(1+b*b);
        f[i]=w*.5+s*(u-.5)*(w+120); f[i+1]=r[i+1]*h+radius*Math.sin(a);
        f[i+2]=s*k; f[i+3]=b*k; f[i+4]=.7*Math.sin(a); f[i+5]=z;
      }
      return f;
    };
  }
  let simulate;
  try {simulate=blood()} catch {simulate=basic()}

  // Sample the illustrated loop once. The plane and its dashed wake share the curve.
  const flight = $('.flight'), kite = $('.flight .kite'), curl = $('.flight .curl');
  const wake = document.querySelectorAll('.flight .wake');
  const curve = $('.flight .route'), length=curve.getTotalLength(), steps=480;
  const path=Array.from({length:steps+1},(_,i)=>curve.getPointAtLength(i*length/steps));
  let heroBox, heroX=0, heroY=0, heroRadius=0;
  function drawHero(t){
    if(window.origamiFlight?.active){
      heroX=window.origamiFlight.x;
      heroY=window.origamiFlight.y;
      heroRadius=window.origamiFlight.radius;
      return;
    }
    const time=t%12;
    const u=clamp((time-1.25)/9.5), f=smooth(u)*steps, i=Math.min(steps-1,Math.floor(f));
    const start=path[i], end=path[i+1], mix=f-i;
    const idle=1-clamp(Math.min(f,steps-f)/24), bob=time*Math.PI*2/3;
    const x=start.x+(end.x-start.x)*mix-14*idle*Math.sin(bob);
    const y=start.y+(end.y-start.y)*mix+10*idle*Math.sin(bob*2);
    const angle=36+Math.atan2(end.y-start.y,end.x-start.x)*180/Math.PI+6*idle*Math.cos(bob);
    const scale=1-.18*Math.sin(u*Math.PI)**2;
    const unit=(heroBox.right-heroBox.left)/202;
    heroX=heroBox.left+x*unit;
    heroY=heroBox.top+y*unit;
    heroRadius=58*unit*scale;
    kite.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+') scale('+scale+') translate(-73 -41)');
    curl.setAttribute('opacity',idle);
    curl.setAttribute('transform','translate('+((x-73)*idle)+' '+((y-41)*idle)+')');
    if(idle===1){
      for(const p of wake) p.removeAttribute('d');
    } else {
      let d='';
      for(let j=Math.max(0,i-58);j<=i-12;j+=2) d+=(d?'L':'M')+path[j].x.toFixed(1)+' '+path[j].y.toFixed(1);
      for(const p of wake){p.setAttribute('d',d);p.setAttribute('opacity',1-idle)}
    }
  }

  // Keep each illustration anchored to its section while the page scrolls.
  const gliders = Array.from(document.querySelectorAll('.glider'), (svg, index) => ({
    svg,
    kite: svg.querySelector('.kite'),
    wake: svg.querySelectorAll('.wake'),
    phase: [0.9, 3.9, 2.3, 5.5][index],
    waves: [2, 3, 2, 3][index],
    period: [16, 19, 17, 21][index]
  }));
  function sizeRoute(plane){
    const box=measure(plane.svg);
    const unit=(box.right-box.left)/202;
    const section=plane.svg.parentElement;
    const span=Math.min(section.clientWidth,1280);
    const padding=parseFloat(getComputedStyle(section).paddingTop);
    plane.box=box;
    plane.range=Math.max(0,span/2/unit-75);
    plane.lift=Math.max(0,padding/2/unit-42);
    plane.speed=2*Math.PI/plane.period;
  }
  function drawGliders(time){
    if(window.origamiFlight?.active)return;
    for(const plane of gliders){
      if(plane.box.bottom<scrollY-48 || plane.box.top>scrollY+height+48)continue;
      const {range,lift,waves,phase}=plane;
      const a=phase+time*plane.speed;
      const x=101+range*Math.sin(a);
      const y=67+lift*Math.sin(waves*a+phase);
      const heading=Math.atan2(lift*waves*Math.cos(waves*a+phase),range*Math.cos(a));
      // Turn the folded wings edge-on as the plane reverses direction.
      const bank=Math.tanh(12*Math.cos(a));
      const angle=heading*180/Math.PI+36*bank;
      plane.kite.setAttribute('transform',
        'translate('+x+' '+y+') rotate('+angle+') scale(.74 '+(.74*bank)+') translate(-73 -41)');
      let trail='';
      const gap=70/Math.max(110,range);
      for(let j=32;j>=0;j--){
        const t=a-gap*(.53+j/14);
        const px=101+range*Math.sin(t);
        const py=67+lift*Math.sin(waves*t+phase);
        trail+=(trail?'L':'M')+px.toFixed(1)+' '+py.toFixed(1);
      }
      for(const line of plane.wake)line.setAttribute('d',trail);
    }
  }

  // The same four folded paper triangles and palette are used by both renderers.
  const colours=[[.17,.70,.64],[.97,.40,.33],[.97,.69,.14],[.26,.60,.83]];
  const edge=[[-.50,-.42,.02],[-.26,-.05,.04],[-.38,0,-.30],[-.26,.05,.04],[-.50,.42,.02]];
  const tip=[.64,0,0], shades=[1,.72,.56,.86];
  const faces=shades.map((_,k)=>[tip,edge[k],edge[k+1]]);
  function canvasRenderer(){
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
    const sprites=[];
    // Pre-render small paper cut-outs. The frame loop only rotates and blits them.
    for(const rgb of colours) for(let j=0;j<=10;j++){
      const sprite=document.createElement('canvas');
      sprite.width=sprite.height=96;
      const c=sprite.getContext('2d'), bank=(j-5)*.16;
      c.setTransform(70,0,0,70,48,48);
      faces.forEach((face,k)=>{
        c.beginPath();
        for(const [x,y,z] of face)c.lineTo(x,y*Math.cos(bank)+z*Math.sin(bank));
        c.closePath();
        c.fillStyle='rgb('+rgb.map(v=>Math.round(255*v*shades[k])).join(',')+')';
        c.lineWidth=.018;c.strokeStyle=c.fillStyle;c.stroke();c.fill();
      });
      sprites.push(sprite);
    }
    return {
      canvas,
      resize(w,h,d){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)},
      render(n,d){
        ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
        for(let i=0;i<n*8;i+=8){
          const a=data[i+2]*d, b=data[i+3]*d, size=data[i+5]*(96/70);
          ctx.setTransform(a,b,-b,a,data[i]*d,data[i+1]*d);
          ctx.globalAlpha=data[i+6];
          ctx.drawImage(sprites[11*data[i+7]+Math.round(data[i+4]/.16)+5],-size/2,-size/2,size,size);
        }
      }
    };
  }

  // All visible planes share a single instanced draw call in WebGL 2.
  function threeRenderer(T,canvas,gl){
    const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    const scene=new T.Scene(), camera=new T.Camera(), geo=new T.InstancedBufferGeometry();
    const viewport=new T.Vector2(), points=[], shade=[];
    faces.forEach((face,k)=>face.forEach(v=>{points.push(...v);shade.push(shades[k])}));
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('shade',new T.Float32BufferAttribute(shade,1));
    const attribute=name=>{
      const a=new T.InstancedBufferAttribute(new Float32Array(4*count),4);
      a.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,a);
      return a;
    };
    const pos=attribute('pose'), style=attribute('paper');
    const material=new T.ShaderMaterial({
      uniforms:{viewport:{value:viewport},inks:{value:new Float32Array(colours.flat())}},
      transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,forceSinglePass:true,
      vertexShader:`
        attribute vec4 pose, paper;
        attribute float shade;
        uniform vec2 viewport;
        uniform vec3 inks[4];
        varying vec4 ink;
        void main(){
          vec2 wing = vec2(position.x, position.y*cos(paper.x) + position.z*sin(paper.x));
          vec2 xy = pose.xy + mat2(pose.z,pose.w,-pose.w,pose.z)*wing*paper.y;
          gl_Position = vec4(xy/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
          ink = vec4(inks[int(paper.w)]*shade,paper.z);
        }`,
      fragmentShader:`varying vec4 ink; void main(){gl_FragColor=ink;}`
    });
    const mesh=new T.Mesh(geo,material);
    mesh.frustumCulled=false;
    scene.add(mesh);
    return {
      canvas,
      resize(w,h,d){viewport.set(w,h);renderer.setPixelRatio(d);renderer.setSize(w,h,false)},
      render(n){
        for(let i=0;i<n;i++){
          const k=8*i;
          pos.setXYZW(i,data[k],data[k+1],data[k+2],data[k+3]);
          style.setXYZW(i,data[k+4],data[k+5],data[k+6],data[k+7]);
        }
        pos.needsUpdate=style.needsUpdate=true;
        geo.instanceCount=n;renderer.render(scene,camera);
      },
      dispose(){geo.dispose();material.dispose();renderer.dispose()}
    };
  }
  let painter, gpuTried=false, full=false, paused=reduced.matches, pending=0;
  let width,height,dpr,header,room,rects,visible=[],dirty=true;
  let last=0, elapsed=0, density=0;
  function install(next){
    painter?.dispose?.();
    painter=next;sky.replaceChildren(next.canvas);dirty=true;
  }
  async function accelerate(){
    if(gpuTried || location.protocol==='file:')return;
    gpuTried=true;
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:false});
    if(!gl)return;
    try{
      const T=await import('../vendor/three/three.js');
      if(gl.isContextLost())return;
      const gpu=threeRenderer(T,canvas,gl);
      canvas.addEventListener('webglcontextlost',()=>{
        if(painter===gpu)install(canvasRenderer());
      },{once:true});
      install(gpu);
    } catch {
      // A blocked module or incompatible GPU leaves the 2D renderer in place.
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  }

  // Keep the central text, real photographs and controls free of moving shapes.
  const protectedAreas=document.querySelectorAll([
    '.hero-copy','.gallery-btn','.scene figcaption','.facts li','.assembly','.biography',
    '.activities h2','.activities .wrap>p','.photos figure','.credit','.fees>div',
    '.reviews .wrap','.faq h2','.faq details','.contact .split>div','.contact-head>div','.contact-info','#family','footer .wrap'
  ].join(','));
  function measure(el){
    const r=el.getBoundingClientRect();
    return {left:r.left,right:r.right,top:r.top+scrollY,bottom:r.bottom+scrollY};
  }
  function layout(){
    const w=sky.clientWidth, h=sky.clientHeight, d=Math.min(devicePixelRatio||1,1.5);
    if(dirty||w!==width||h!==height||d!==dpr)painter.resize(w,h,d);
    width=w;height=h;dpr=d;header=$('header').offsetHeight;
    rects=Array.from(protectedAreas,measure);
    room=measure($('.room'));
    heroBox=measure(flight);
    gliders.forEach(sizeRoute);
    dirty=false;filterRects();
  }
  function filterRects(){
    if(rects)visible=rects.filter(r=>r.bottom>=scrollY-60&&r.top<=scrollY+height+60);
  }
  function fade(x,y,size){
    const r=size*.6;
    let clearance=55;
    const distance=(x-heroX)**2+(y-heroY)**2;
    if(distance<(heroRadius+55)**2)clearance=Math.sqrt(distance)-heroRadius;
    for(let i=0;i<visible.length;i++){
      const a=visible[i];
      const gap=Math.max(a.left-x,x-a.right,a.top-y,y-a.bottom);
      if(gap<r)return 0;
      if(gap<clearance)clearance=gap;
    }
    return clamp((clearance-r)/Math.min(width*.045,33));
  }
  function drawFleet(){
    const mobile=width<=760, light=mobile?12:18, total=density>0?count:light;
    const sizeFactor=Math.max(.48,Math.min(1,Math.sqrt(width*height/1240000)));
    const frame=simulate(total,elapsed,width,height);
    const scroll=scrollY;
    let k=0;
    for(let i=0;i<total;i++){
      const f=i*stride, x=frame[f], y=frame[f+1], z=frame[f+5], pageY=y+scroll;
      if(y<header-24||y>height+30||x< -30||x>width+30)continue;
      const base=i<light;
      const size=base ? (mobile?16:22)+z*(mobile?15:24) : (9+27*z*z*z)*sizeFactor;
      const transition=base?1:smooth(clamp(density*2.3-1.3*((i*137)%count)/count));
      let alpha=transition*fade(x,pageY,size)*(base ? .55+.32*z : .33+.50*z);
      if(alpha<=.015)continue;
      // The room is an illustration. Let a few planes skim it, leaving the sun clear.
      if(pageY>room.top-20 && pageY<room.bottom && x>room.left && x<room.right){
        const dx=x-room.left,dy=pageY-room.top,rw=room.right-room.left;
        if(dx<rw*.255&&dy<rw*.21)continue;
        const inside=Math.min(dx,rw-dx,dy,room.bottom-pageY);
        alpha*=1-clamp(inside/(rw*.14))*(1-.36*density);
      }
      if(alpha<=.015)continue;
      data[k++]=x;data[k++]=y;data[k++]=frame[f+2];data[k++]=frame[f+3];
      data[k++]=frame[f+4];data[k++]=size;data[k++]=alpha;data[k++]=i%4;
    }
    painter.render(k/8,dpr);
  }

  function tick(now){
    pending=requestAnimationFrame(tick);
    const delta=last?now-last:16;
    if(delta<1000/65)return;
    last=now;
    const dt=Math.min(.08,delta/1000);
    elapsed+=dt;
    density=clamp(density+dt*(full ? .75 : -1.4));
    if(!painter)install(canvasRenderer());
    if(dirty)layout();
    if(!width||!height)return;
    if(scrollY<room.bottom+50)drawHero(elapsed);
    drawGliders(elapsed);
    drawFleet();
  }
  function sync(){
    const still=paused||document.hidden||!!$('dialog[open]');
    document.body.classList.toggle('motion-paused',paused);
    document.body.classList.toggle('sky-still',still);
    sky.hidden=paused;
    const label=full?more.dataset.less:more.dataset.more;
    more.querySelector('span').textContent=label;
    more.classList.toggle('active',full);
    more.title=label;
    toggle.title=paused?toggle.dataset.play:toggle.dataset.pause;
    toggle.setAttribute('aria-label',toggle.title);
    if(still){
      cancelAnimationFrame(pending);
      pending=0;
    } else if(!pending) {
      dirty=true;last=0;
      pending=requestAnimationFrame(tick);
    }
  }
  function motion(next){
    paused=next;sync();
    window.dispatchEvent(new Event('motionchange'));
  }
  more.addEventListener('click',()=>{
    full=!full;
    if(full)accelerate();
    motion(false);
  });
  toggle.addEventListener('click',()=>motion(!paused));
  reduced.addEventListener('change',()=>motion(reduced.matches));
  const invalidate=()=>{dirty=true};
  addEventListener('resize',invalidate);
  addEventListener('scroll',filterRects,{passive:true});
  document.fonts.ready.then(invalidate);
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('toggle',invalidate,true);
  const observe=new MutationObserver(sync);
  for(const dialog of document.querySelectorAll('dialog'))observe.observe(dialog,{attributes:true,attributeFilter:['open']});
  const sizes=new ResizeObserver(invalidate);
  sizes.observe(document.body);
  sizes.observe(sky);
  document.body.classList.add('sky-ready');
  tools.hidden=false;
  sync();
})();
