(() => {
  const $ = selector => document.querySelector(selector);
  const form = $('#enquiry');
  const fields = form.elements;
  const days = [...form.querySelectorAll('[name="days"]')];
  const thanks = $('#thanks');
  const error = $('#form-error');
  const {pt,weekly} = demo;
  const suggest=$('#suggest-form');
  const t=(br,en)=>pt?br:en;
  const pieces = ['green','yellow','blue','red'].map(colour=>$('.week-total .'+colour));
  const picked = () => days.filter(day=>day.checked).map(day=>day.value);

  // Use the site's language even when the device's native month picker uses another one.
  for(let i=0;i<36;i++){
    const value=demo.nextMonth(i);
    fields.start.add(new Option(demo.monthLabel(value),value));
  }

  function refresh(){
    error.textContent='';
    const selection=picked();
    const arrival=fields.arrival.value;
    const departure=fields.departure.value;
    const valid=arrival>='08:00' && departure<='17:30' && departure>arrival;
    const timesError=pt?'Escolha um período entre 8h e 17h30, com a saída depois da entrada.':
      'Choose a time between 8am and 5:30pm, with pick-up after drop-off.';
    const daysError=pt?'Escolha os dias da semana':'Choose your days';
    days[0].setCustomValidity(selection.length?'':daysError);
    fields.departure.setCustomValidity(valid?'':timesError);
    $('#hours').textContent=!selection.length ? daysError :
      valid ? weekly({arrival,departure,days:selection}) : timesError;
    const hint=$('#week-hint');
    hint.textContent='';
    if(valid&&selection.length){
      try{
        const period=fields.start.value||demo.nextMonth(0);
        const slots=diary.schedule();
        const dates=diary.period(period+'-01','month').filter(d=>d>=diary.dateOf());
        const next=selection.map(day=>{
          const first=dates.find(date=>{
            if(diary.dayName(date)!==day)return false;
            const {slot,left}=slots(date);
            return left&&diary.within({arrival,departure},slot);
          });
          const label=demo.labels[demo.weekdays.indexOf(day)].slice(0,3);
          return first?diary.format(first):label+t(' a consultar',' on request');
        });
        const price=diary.gbp(diary.cost({arrival,departure})*selection.length);
        hint.textContent=t('Estimativa de ','Estimate of ')+price+t(' por semana. Próximas opções em ',' per week. Next options in ')+demo.monthLabel(period)+' · '+next.join(' · ');
      }catch{hint.textContent=demo.problem}
    }
    days.forEach((day,index)=>pieces[index].classList.toggle('selected',day.checked));
    $('.week-total .roof').classList.toggle('selected',selection.length>0);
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
    fields.start.value=demo.nextMonth();
    days.forEach(day=>day.checked=['Tue','Wed'].includes(day.value));
    fields.arrival.value='08:30';
    fields.departure.value='15:30';
    fields.message.value=pt?'Precisamos de dois dias por semana. Podemos fazer uma visita na terça?':
      'We’re looking for two days a week. Could we visit on Tuesday?';
    refresh();
  });
  form.addEventListener('input',event=>{if(!['name','email','message'].includes(event.target.name))refresh()});
  form.addEventListener('change',refresh);
  form.addEventListener('submit',e=>{
    e.preventDefault();
    refresh();
    if(!form.reportValidity())return;
    const data=Object.fromEntries(new FormData(form));
    data.name=data.name.trim();
    data.message=data.message.trim();
    data.days=picked();
    if(!data.name || !data.message || !/^\S+@[^@\s]+\.[^@\s]+$/.test(data.email)){
      error.textContent=form.dataset.invalid;
      return;
    }
    data.id=crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-');
    data.created=Date.now();
    data.status=0;
    try{demo.save(data)}
    catch{error.textContent=demo.problem;return}
    $('#thanks a').href='#admin/'+data.id;
    form.reset();
    refresh();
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
    if(date){
      const {slot}=diary.schedule()(date);
      fields.start.value=date.slice(0,7);
      days.forEach(day=>day.checked=day.value===diary.dayName(date));
      fields.arrival.value=slot?.arrival||'08:00';
      fields.departure.value=slot?.departure||'17:30';
      refresh();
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
  window.addEventListener('availabilitychange',refresh);
  window.addEventListener('storage',refresh);
  window.addEventListener('pageshow',refresh);
  fromLink();refresh();
  form.querySelector('[type=submit]').disabled=false;
})();
