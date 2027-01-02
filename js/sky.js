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

  // All small background planes use the 3D Model 279 Origami mesh in the Maria Silva logo palette
  // (green, yellow, sky blue, red, brand teal and warm ivory) with zero dotted trails.
  const colours=[[.031,.635,.384],[1,.812,.204],[.031,.686,.890],[.918,.212,.275],[.040,.560,.515],[1,.961,.855]];
  const edge=[[-.50,-.42,.02],[-.26,-.05,.04],[-.38,0,-.30],[-.26,.05,.04],[-.50,.42,.02]];
  const tip=[.64,0,0], shades=[1,.72,.56,.86];
  const faces=shades.map((_,k)=>[tip,edge[k],edge[k+1]]);
  function canvasRenderer(){
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
    const sprites=[];
    const bankSteps=13, bankSpan=1.05;
    const orig=window.origamiFlight;
    const paletteCount=orig?.smallPalettes?.length || colours.length;
    // Pre-render crisp 3D origami sprites across logo colors & bank angles once at startup.
    if(orig?.renderSmallSprite){
      for(let p=0;p<paletteCount;p++){
        for(let j=0;j<bankSteps;j++){
          const bank=((j/(bankSteps-1))*2-1)*bankSpan;
          sprites.push(orig.renderSmallSprite(p,bank,112));
        }
      }
    } else {
      for(const rgb of colours) for(let j=0;j<bankSteps;j++){
        const sprite=document.createElement('canvas');
        sprite.width=sprite.height=96;
        const c=sprite.getContext('2d'), bank=((j/(bankSteps-1))*2-1)*bankSpan;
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
    }
    return {
      canvas,
      resize(w,h,d){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)},
      render(n,d){
        ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
        for(let i=0;i<n*8;i+=8){
          const dx=data[i+2], dy=data[i+3], size=data[i+5]*1.62;
          const flip=dx<0 ? -1 : 1;
          const bIdx=Math.max(0,Math.min(bankSteps-1,Math.round(((data[i+4]*flip/bankSpan)+1)*(bankSteps-1)*0.5)));
          const pIdx=Math.round(data[i+7])%paletteCount;
          ctx.setTransform(dx*d, dy*d, -dy*d*flip, dx*d*flip, data[i]*d, data[i+1]*d);
          ctx.globalAlpha=data[i+6];
          ctx.drawImage(sprites[bankSteps*pIdx+bIdx], -size*0.5, -size*0.5, size, size);
        }
      }
    };
  }

  // All 2,048 visible 3D origami planes share a single instanced draw call in WebGL 2.
  function threeRenderer(T,canvas,gl){
    const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    const scene=new T.Scene(), camera=new T.Camera(), geo=new T.InstancedBufferGeometry();
    const viewport=new T.Vector2();
    const orig=window.origamiFlight;
    const pals=orig?.smallPalettes || colours.map(c=>({front:c,back:c.map(v=>v*0.65),dart:[1,.96,.86],accent:[1,.81,.2]}));
    const mesh=orig?.getMesh?.();
    const points=[], norms=[], mats=[], tones=[];
    if(mesh){
      const d=mesh.data, st=mesh.stride;
      for(let i=0;i<mesh.count;i++){
        const o=i*st;
        // Scale local origami mesh (length ~2.66) to unit diameter so paper.y controls pixel size cleanly
        points.push(d[o]*0.42, d[o+1]*0.42, d[o+2]*0.42);
        norms.push(d[o+3], d[o+4], d[o+5]);
        mats.push(d[o+9]);
        tones.push(d[o+10]);
      }
    } else {
      faces.forEach((face,k)=>face.forEach(v=>{points.push(...v);norms.push(0,1,0);mats.push(0);tones.push(shades[k]-1)}));
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('norm',new T.Float32BufferAttribute(norms,3));
    geo.setAttribute('mat',new T.Float32BufferAttribute(mats,1));
    geo.setAttribute('tone',new T.Float32BufferAttribute(tones,1));
    const attribute=name=>{
      const a=new T.InstancedBufferAttribute(new Float32Array(4*count),4);
      a.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,a);
      return a;
    };
    const pos=attribute('pose'), style=attribute('paper');
    const frontArr=new Float32Array(pals.flatMap(p=>p.front));
    const backArr=new Float32Array(pals.flatMap(p=>p.back));
    const dartArr=new Float32Array(pals.flatMap(p=>p.dart));
    const accentArr=new Float32Array(pals.flatMap(p=>p.accent));
    const material=new T.ShaderMaterial({
      uniforms:{
        viewport:{value:viewport},
        frontCols:{value:frontArr},
        backCols:{value:backArr},
        dartCols:{value:dartArr},
        accentCols:{value:accentArr}
      },
      transparent:true,depthWrite:true,depthTest:true,side:T.DoubleSide,
      vertexShader:`
        attribute vec3 norm;
        attribute float mat, tone;
        attribute vec4 pose, paper;
        uniform vec2 viewport;
        varying vec3 vNorm;
        varying float vMat, vTone, vAlpha, vPal;
        void main(){
          // Right-handed 3D basis oriented cleanly along (pose.z, -pose.w) so left & right flights stay upright
          vec3 F = normalize(vec3(pose.z, -pose.w, 0.14));
          vec3 Uref = vec3(0.0, 0.56, 0.83);
          vec3 R0 = normalize(cross(Uref, F));
          vec3 U0 = cross(F, R0);
          float bank = paper.x * (pose.z < 0.0 ? -1.0 : 1.0);
          float cb = cos(bank), sb = sin(bank);
          vec3 R = R0 * cb + U0 * sb;
          vec3 U = U0 * cb - R0 * sb;
          mat3 rot = mat3(R, U, F);
          vec3 wp = rot * position;
          vNorm = normalize(rot * norm);
          vMat = mat;
          vTone = tone;
          vAlpha = paper.z;
          vPal = paper.w;
          vec2 xy = pose.xy + vec2(wp.x, -wp.y) * paper.y * 1.48;
          // Separate instances slightly in depth while preserving true per-plane self-occlusion
          float zClip = clamp(-wp.z * 0.08 + (1.0 - paper.z) * 0.45, -0.95, 0.95);
          gl_Position = vec4(xy / viewport * vec2(2.0, -2.0) + vec2(-1.0, 1.0), zClip, 1.0);
        }`,
      fragmentShader:`
        uniform vec3 frontCols[6], backCols[6], dartCols[6], accentCols[6];
        varying vec3 vNorm;
        varying float vMat, vTone, vAlpha, vPal;
        void main(){
          if (vAlpha < 0.02) discard;
          int idx = int(clamp(floor(vPal + 0.5), 0.0, 5.0));
          vec3 N = gl_FrontFacing ? normalize(vNorm) : -normalize(vNorm);
          vec3 L = normalize(vec3(-0.46, 0.72, 0.52));
          vec3 base;
          if (vMat > 1.5) base = accentCols[idx];
          else if (vMat > 0.5) base = gl_FrontFacing ? dartCols[idx] : frontCols[idx];
          else base = gl_FrontFacing ? frontCols[idx] : backCols[idx];
          base *= (1.0 + vTone * 1.1);
          float ndl = dot(L, N);
          vec3 lit = base * (0.64 + 0.44 * max(0.0, ndl)) + backCols[idx] * (0.09 * max(0.0, -ndl));
          gl_FragColor = vec4(lit, vAlpha);
        }`
    });
    const meshObj=new T.Mesh(geo,material);
    meshObj.frustumCulled=false;
    scene.add(meshObj);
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
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true});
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

  // Keep real photographs and interactive booking controls completely unobstructed,
  // while letting small 3D planes glide softly across open space and lightly past text on mobile too.
  const hardProtected=document.querySelectorAll([
    '.gallery-btn','.photos figure','#family','footer .wrap'
  ].join(','));
  const softProtected=document.querySelectorAll([
    '.hero-copy','.scene figcaption','.facts li','.assembly','.biography',
    '.activities h2','.activities .wrap>p','.credit','.fees>div',
    '.reviews .wrap','.faq h2','.faq details','.contact-head>div','.contact-info'
  ].join(','));
  let hardRects=[], softRects=[], visHard=[], visSoft=[];
  function measure(el){
    const r=el.getBoundingClientRect();
    return {left:r.left,right:r.right,top:r.top+scrollY,bottom:r.bottom+scrollY};
  }
  function layout(){
    const w=sky.clientWidth, h=sky.clientHeight, d=Math.min(devicePixelRatio||1,1.5);
    if(dirty||w!==width||h!==height||d!==dpr)painter.resize(w,h,d);
    width=w;height=h;dpr=d;header=$('header').offsetHeight;
    hardRects=Array.from(hardProtected,measure);
    softRects=Array.from(softProtected,measure);
    room=measure($('.room'));
    heroBox=measure(flight);
    gliders.forEach(sizeRoute);
    dirty=false;filterRects();
  }
  function filterRects(){
    visHard=hardRects.filter(r=>r.bottom>=scrollY-60&&r.top<=scrollY+height+60);
    visSoft=softRects.filter(r=>r.bottom>=scrollY-60&&r.top<=scrollY+height+60);
  }
  function fade(x,y,size,mobile){
    const r=size*.55;
    let hardGap=55;
    const distance=(x-heroX)**2+(y-heroY)**2;
    if(distance<(heroRadius+48)**2)hardGap=Math.sqrt(distance)-heroRadius;
    for(let i=0;i<visHard.length;i++){
      const a=visHard[i];
      const gap=Math.max(a.left-x,x-a.right,a.top-y,y-a.bottom);
      if(gap<r)return 0;
      if(gap<hardGap)hardGap=gap;
    }
    const hardAlpha=clamp((hardGap-r)/Math.min(width*.045,30));
    if(hardAlpha<=0.01)return 0;
    let softGap=55;
    for(let i=0;i<visSoft.length;i++){
      const a=visSoft[i];
      const gap=Math.max(a.left-x,x-a.right,a.top-y,y-a.bottom);
      if(gap<softGap)softGap=gap;
    }
    const softClear=clamp((softGap-r)/Math.min(width*.045,28));
    // On mobile let small 3D planes cross freely across the screen with a gentle translucent glide over text
    const textFloor=mobile ? (density>0.1 ? 0.14 : 0.28) : (density>0.1 ? 0.08 : 0.16);
    return hardAlpha * (textFloor + (1 - textFloor) * softClear);
  }
  function drawFleet(){
    const mobile=width<=760, light=mobile?10:16, total=density>0?count:light;
    const sizeFactor=Math.max(.52,Math.min(1,Math.sqrt(width*height/1240000)));
    const frame=simulate(total,elapsed,width,height);
    const scroll=scrollY;
    const palCount=window.origamiFlight?.smallPalettes?.length || colours.length;
    let k=0;
    for(let i=0;i<total;i++){
      const f=i*stride, x=frame[f], y=frame[f+1], z=frame[f+5], pageY=y+scroll;
      if(y<header-20||y>height+28||x<-28||x>width+28)continue;
      const base=i<light;
      const size=base ? (mobile?16:20)+z*(mobile?13:18) : (10+24*z*z*z)*sizeFactor;
      const transition=base?1:smooth(clamp(density*2.3-1.3*((i*137)%count)/count));
      let alpha=transition*fade(x,pageY,size,mobile)*(base ? .68+.28*z : .40+.50*z);
      if(alpha<=.015)continue;
      // The room is an illustration. Let a few small planes skim past while keeping the sun clear.
      if(pageY>room.top-20 && pageY<room.bottom && x>room.left && x<room.right){
        const dx=x-room.left,dy=pageY-room.top,rw=room.right-room.left;
        if(dx<rw*.255&&dy<rw*.21)continue;
        const inside=Math.min(dx,rw-dx,dy,room.bottom-pageY);
        alpha*=1-clamp(inside/(rw*.16))*(1-.45*density);
      }
      if(alpha<=.015)continue;
      data[k++]=x;data[k++]=y;data[k++]=frame[f+2];data[k++]=frame[f+3];
      data[k++]=frame[f+4];data[k++]=size;data[k++]=alpha;data[k++]=i%palCount;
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
