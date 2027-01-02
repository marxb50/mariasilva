(() => {
  const $ = selector => document.querySelector(selector);
  const form = $('#enquiry');
  const fields = form.elements;
  const thanks = $('#thanks');
  const error = $('#form-error');
  const pickedBox = $('#dates-picked');
  const emptyPrompt = $('#dates-empty');
  const {pt} = demo;
  const suggest=$('#suggest-form');
  const t=(br,en)=>pt?br:en;
  const pieces = ['green','yellow','blue','red'].map(colour=>$('.week-total .'+colour));
  const timesError=pt?'Escolha um horário entre 8h e 17h30, com a saída depois da entrada.':
    'Choose a time between 8am and 5:30pm, with pick-up after drop-off.';
  const daysError=pt?'Escolha um ou mais dias no calendário':'Choose one or more days on the calendar';
  const chosen=new Map();
  let lastChoice={mode:'daily',arrival:'08:00',departure:'17:30'};

  const sorted=()=>[...chosen.values()].sort((a,b)=>a.date.localeCompare(b.date));
  const longDate=date=>diary.format(date,{weekday:'short',day:'numeric',month:'short',year:'numeric'});

  function sessionSummary(item){
    if(item.mode==='daily'){
      return t('Diária · 08:00–17:30 (9h 30min)','Full day · 08:00–17:30 (9h 30min)');
    }
    if(!diary.valid(item))return timesError;
    return t('Por hora · ','Hourly · ')+item.arrival+'–'+item.departure+' ('+diary.hours(diary.duration(item))+')';
  }

  function toggleDate(date){
    if(chosen.has(date)){
      chosen.delete(date);
    }else{
      const hourly=lastChoice.mode==='hourly';
      chosen.set(date,{
        date,
        mode:lastChoice.mode,
        arrival:hourly?lastChoice.arrival:'08:00',
        departure:hourly?lastChoice.departure:'17:30',
        lastHourly:{arrival:hourly?lastChoice.arrival:'08:00',departure:hourly?lastChoice.departure:'13:00'}
      });
    }
    paintPicked();
    refreshSummary();
  }

  const familyCalendar=calendarUI.create($('#family-calendar'),false,d=>chosen.has(d),toggleDate);

  function updateCard(card,item){
    const isDaily=item.mode==='daily';
    const summary=card.querySelector('.session-summary');
    const timesBox=card.querySelector('.times');
    const arrivalInput=card.querySelector('[data-field="arrival"]');
    const departureInput=card.querySelector('[data-field="departure"]');
    for(const btn of card.querySelectorAll('[data-rate]')){
      btn.setAttribute('aria-pressed',String(btn.dataset.rate===item.mode));
    }
    timesBox.hidden=isDaily;
    arrivalInput.disabled=departureInput.disabled=isDaily;
    if(!isDaily){
      if(arrivalInput.value!==item.arrival)arrivalInput.value=item.arrival;
      if(departureInput.value!==item.departure)departureInput.value=item.departure;
    }
    const valid=isDaily||diary.valid(item);
    departureInput.setCustomValidity(valid?'':timesError);
    summary.textContent=sessionSummary(item);
    summary.classList.toggle('invalid',!valid);
  }

  function buildCard(item,waiting){
    const set=document.createElement('fieldset');
    set.dataset.date=item.date;
    const labelText=longDate(item.date);
    const legend=document.createElement('legend');
    legend.textContent=labelText;

    const top=document.createElement('div');
    top.className='chosen';
    const meta=document.createElement('div');
    meta.className='chosen-meta';
    const summary=document.createElement('span');
    summary.className='session-summary';
    meta.append(summary);
    if(waiting){
      const pill=document.createElement('span');
      pill.className='wait-pill';
      pill.textContent=t('Lista de espera','Waiting list');
      meta.append(pill);
    }
    const remove=document.createElement('button');
    remove.type='button';
    remove.className='link remove-date';
    remove.textContent=t('Remover','Remove');
    remove.setAttribute('aria-label',t('Remover ','Remove ')+labelText);
    remove.addEventListener('click',()=>{
      chosen.delete(item.date);
      familyCalendar.render();
      paintPicked();
      refreshSummary();
    });
    top.append(meta,remove);

    const toggle=document.createElement('div');
    toggle.className='presets rate-choice';
    toggle.setAttribute('role','group');
    toggle.setAttribute('aria-label',labelText+' · '+t('Tipo de período','Session type'));
    for(const [rate,text] of [['daily',t('Diária','Full day')],['hourly',t('Por hora','Hourly')]]){
      const btn=document.createElement('button');
      btn.type='button';
      btn.dataset.rate=rate;
      btn.textContent=text;
      btn.addEventListener('click',()=>{
        if(rate==='daily'){
          item.mode='daily';
          item.arrival='08:00';
          item.departure='17:30';
          lastChoice={mode:'daily',arrival:'08:00',departure:'17:30'};
        }else{
          item.mode='hourly';
          item.arrival=item.lastHourly.arrival;
          item.departure=item.lastHourly.departure;
          lastChoice={mode:'hourly',arrival:item.arrival,departure:item.departure};
        }
        updateCard(set,item);
        refreshSummary();
      });
      toggle.append(btn);
    }

    const timesBox=document.createElement('div');
    timesBox.className='pair times';
    const addTime=(key,title,min,max)=>{
      const lab=document.createElement('label');
      lab.textContent=title;
      const input=document.createElement('input');
      input.type='time';
      input.required=true;
      input.min=min;
      input.max=max;
      input.dataset.field=key;
      input.value=item.lastHourly[key];
      input.setAttribute('aria-label',labelText+' · '+title);
      input.addEventListener('input',()=>{
        item[key]=input.value;
        if(diary.valid(item)){
          item.lastHourly={arrival:item.arrival,departure:item.departure};
          lastChoice={mode:'hourly',arrival:item.arrival,departure:item.departure};
        }
        updateCard(set,item);
        refreshSummary();
      });
      lab.append(input);
      return lab;
    };
    timesBox.append(
      addTime('arrival',t('Das','From'),'08:00','17:29'),
      addTime('departure',t('Até','To'),'08:01','17:30')
    );

    set.append(legend,top,toggle,timesBox);
    updateCard(set,item);
    return set;
  }

  function paintPicked(){
    const entries=sorted();
    let lookup=null;
    try{lookup=diary.schedule()}catch{}
    if(emptyPrompt)emptyPrompt.hidden=entries.length>0;
    pickedBox.replaceChildren(...entries.map(item=>{
      const waiting=lookup?!lookup(item.date).left:false;
      return buildCard(item,waiting);
    }));
  }

  function refreshSummary(){
    error.textContent='';
    const entries=sorted();
    const allValid=entries.length>0&&entries.every(diary.valid);
    const hoursEl=$('#hours');
    const hint=$('#week-hint');
    hint.textContent='';
    if(!entries.length){
      hoursEl.textContent=daysError;
    }else if(!allValid){
      hoursEl.textContent=timesError;
    }else{
      const mins=diary.total(entries,diary.duration);
      const price=diary.gbp(diary.total(entries,s=>diary.cost(s)));
      const countText=entries.length+' '+(entries.length===1?t('dia','day'):t('dias','days'));
      hoursEl.textContent=countText+' · '+diary.hours(mins);
      hint.textContent=t('Estimativa de ','Estimate of ')+price+t(' · Sujeito à confirmação da Maria',' · Subject to confirmation by Maria');
    }
    const activeWeekdays=new Set(entries.map(s=>diary.dayName(s.date)));
    demo.weekdays.forEach((day,index)=>pieces[index].classList.toggle('selected',activeWeekdays.has(day)));
    $('.week-total .roof').classList.toggle('selected',entries.length>0);
  }

  function syncCalendar(){
    const today=diary.dateOf();
    let lookup=null;
    try{lookup=diary.schedule()}catch{}
    for(const date of [...chosen.keys()]){
      const closed=lookup?!lookup(date).slot:false;
      if(date<today||!diary.dayName(date)||closed){
        chosen.delete(date);
      }
    }
    familyCalendar.render();
    paintPicked();
    refreshSummary();
  }

  $('#copy').addEventListener('click',async()=>{
    const address=$('address a');
    try{
      await navigator.clipboard.writeText(address.textContent);
      const copied=$('#copied');
      copied.textContent=copied.dataset.message;
      setTimeout(()=>copied.textContent='',2100);
    }catch{
      const range=document.createRange();
      range.selectNodeContents(address);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
    }
  });
  $('#fill-example').addEventListener('click',()=>{
    fields.namedItem('name').value='Alex Morgan';
    fields.email.value='alex@example.com';
    let lookup=null;
    try{lookup=diary.schedule()}catch{}
    const candidates=[];
    const base=diary.shift(diary.dateOf(),7);
    for(let i=0;i<60&&candidates.length<2;i++){
      const d=diary.shift(base,i);
      if(!diary.dayName(d))continue;
      if(candidates.length&&d<=diary.shift(candidates[0],1))continue;
      const state=lookup?lookup(d):{slot:{},left:1};
      if(state.slot&&state.left)candidates.push(d);
    }
    if(candidates.length<2){
      for(let i=0;i<60&&candidates.length<2;i++){
        const d=diary.shift(base,i);
        if(!diary.dayName(d)||candidates.includes(d))continue;
        if(!lookup||lookup(d).slot)candidates.push(d);
      }
    }
    const [d1,d2]=candidates.length>=2?candidates:[diary.firstOpen(base),diary.firstOpen(diary.shift(diary.firstOpen(base),2))];
    chosen.clear();
    chosen.set(d1,{date:d1,mode:'daily',arrival:'08:00',departure:'17:30',lastHourly:{arrival:'08:00',departure:'13:00'}});
    chosen.set(d2,{date:d2,mode:'hourly',arrival:'08:30',departure:'13:30',lastHourly:{arrival:'08:30',departure:'13:30'}});
    lastChoice={mode:'hourly',arrival:'08:30',departure:'13:30'};
    fields.message.value=pt?'Precisamos destes dias. Podemos agendar uma visita para conhecer o espaço?':
      'We’re looking for these dates. Could we arrange a visit to look around?';
    familyCalendar.go(d1);
    paintPicked();
    refreshSummary();
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();
    refreshSummary();
    const entries=sorted();
    if(!entries.length){
      error.textContent=t('Escolha ao menos um dia no calendário.','Choose at least one day on the calendar.');
      $('#family-calendar button:enabled')?.focus();
      return;
    }
    if(!form.reportValidity())return;
    if(!entries.every(diary.valid)){
      error.textContent=timesError;
      return;
    }
    const name=fields.namedItem('name').value.trim();
    const email=fields.email.value.trim();
    const message=fields.message.value.trim();
    if(!name || !message || !/^\S+@[^@\s]+\.[^@\s]+$/.test(email)){
      error.textContent=form.dataset.invalid;
      return;
    }
    const sessions=entries.map(({date,mode,arrival,departure})=>({date,mode,arrival,departure}));
    const days=demo.weekdays.filter(w=>sessions.some(s=>diary.dayName(s.date)===w));
    const data={
      id:diary.identifier(),
      created:Date.now(),
      status:0,
      lang:fields.lang.value,
      name,
      email,
      message,
      days,
      start:sessions[0].date.slice(0,7),
      arrival:sessions[0].arrival,
      departure:sessions[0].departure,
      sessions
    };
    try{demo.save(data)}
    catch{error.textContent=demo.problem;return}
    $('#thanks a').href='#admin/'+data.id;
    chosen.clear();
    lastChoice={mode:'daily',arrival:'08:00',departure:'17:30'};
    form.reset();
    familyCalendar.render();
    paintPicked();
    refreshSummary();
    form.hidden=true;
    thanks.hidden=false;
    thanks.focus();
  });
  function switchForm(ideas){
    $('#booking').hidden=ideas;
    suggest.hidden=!ideas;
    $('#places-tab').setAttribute('aria-pressed',!ideas);
    $('#suggestions').setAttribute('aria-pressed',ideas);
  }
  function selectPublic(ideas){
    switchForm(ideas);
    history.replaceState(null,'',ideas?'#suggestions':'#contact');
  }
  $('#suggestions').onclick=()=>selectPublic(true);
  $('#places-tab').onclick=()=>selectPublic(false);
  function another(){
    switchForm(false);
    thanks.hidden=true;form.hidden=false;
  }
  $('#thanks button').onclick=()=>{another();$('#family').scrollIntoView()};
  $('#test-request').addEventListener('click',another);
  $('#parent-preview').addEventListener('click',()=>{
    another();
    const date=calendarUI.current();
    if(date&&date>=diary.dateOf()&&diary.dayName(date)){
      let open=true;
      try{open=Boolean(diary.schedule()(date).slot)}catch{}
      if(open&&!chosen.has(date)){
        chosen.set(date,{date,mode:'daily',arrival:'08:00',departure:'17:30',lastHourly:{arrival:'08:00',departure:'13:00'}});
      }
      familyCalendar.go(date);
      paintPicked();
      refreshSummary();
    }
    requestAnimationFrame(()=>$('#family').scrollIntoView({block:'start'}));
  });
  const ideaText=suggest.elements.idea;
  const response=suggest.querySelector('.response'),link=suggest.querySelector('a');
  diary.categories.forEach((name,i)=>suggest.elements.topic.add(new Option(name,i)));
  suggest.addEventListener('input',()=>{response.textContent='';link.hidden=true});
  suggest.addEventListener('submit',e=>{
    e.preventDefault();
    const text=ideaText.value.trim();
    if(!text){response.textContent=t('Escreva a sua ideia.','Please enter your idea.');return}
    try{
      diary.write('ideas',[{id:diary.identifier(),created:Date.now(),topic:Number(suggest.elements.topic.value),text,stage:0},...diary.ideas()]);
      suggest.reset();link.hidden=false;
      response.textContent=t('Sugestão salva neste navegador.','Suggestion saved in this browser.');
    }catch{response.textContent=demo.problem}
  });
  suggest.querySelector('[type="submit"]').disabled=false;
  function fromLink(){
    if(location.hash==='#suggestions')switchForm(true);
    if(location.hash==='#contact')switchForm(false);
  }
  window.addEventListener('hashchange',fromLink);
  window.addEventListener('availabilitychange',syncCalendar);
  window.addEventListener('storage',syncCalendar);
  window.addEventListener('pageshow',syncCalendar);
  fromLink();syncCalendar();
  form.querySelector('[type=submit]').disabled=false;
})();
