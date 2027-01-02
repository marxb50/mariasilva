(()=>{
  const $=s=>document.querySelector(s);
  const {pt}=demo;
  const {dateOf,shift,format,gbp,hours,cost,duration,total,dayName,schedule}=diary;
  const t=(br,en)=>pt?br:en;
  const form=$('#enquiry'),fields=form.elements,thanks=$('#thanks'),error=$('#form-error');
  const picked=$('#dates-picked'),suggest=$('#suggest-form');
  const pieces=['green','yellow','blue','red'].map(colour=>$('.week-total .'+colour));
  const choices=new Map();
  const sessions=()=>Array.from(choices.values()).sort((a,b)=>a.date.localeCompare(b.date));
  const submit=form.querySelector('[type="submit"]'),send=submit.querySelector('span'),normal=send.textContent;
  const calendar=calendarUI.create($('#family-calendar'),false,d=>choices.has(d),toggle);
  function toggle(date){
    if(choices.has(date))choices.delete(date);
    else{
      const {slot}=schedule()(date);
      if(!slot)return;
      choices.set(date,{date,arrival:slot.arrival,departure:slot.departure});
    }
    renderSelection();
  }
  function recalculate(){
    error.textContent='';
    const rows=sessions();
    const result=rows.length?diary.check(rows):'empty';
    const byWeek=$('#by-week');
    byWeek.replaceChildren();
    let text=t('Escolha um ou mais dias','Select one or more dates');
    if(result==='invalid')text=diary.conflict;
    else if(rows.length){
      const sum=total(rows,duration);
      text=hours(sum)+'  ·  '+gbp(total(rows,s=>cost(s)));
      const weeks=new Map();
      for(const s of rows){
        const start=shift(s.date,-diary.dow(s.date));
        weeks.set(start,(weeks.get(start)||0)+duration(s));
      }
      if(weeks.size>1)for(const [start,minutes] of weeks){
        const summary=document.createElement('small');
        summary.textContent=t('Semana de ','Week of ')+format(start,{day:'numeric',month:'short'})+' · '+hours(minutes);
        byWeek.append(summary);
      }
      if(result==='wait')text+='  ·  '+t('Lista de espera','Waiting list');
    }
    $('#hours').textContent=text;
    send.textContent=result==='wait'?t('Entrar na lista de teste','Join test waiting list'):normal;
    pieces.forEach((piece,i)=>piece.classList.toggle('selected',i<rows.length));
    $('.week-total .roof').classList.toggle('selected',!!rows.length);
    return result;
  }
  function renderSelection(){
    const state=schedule();
    picked.replaceChildren();
    for(const row of sessions()){
      const {slot,left}=state(row.date);
      const box=document.createElement('fieldset');
      const title=format(row.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
      const hint=!slot?t('Fechado','Closed'):(left?left+' '+(left===1?t('vaga','place'):t('vagas','places')):t('Lista de espera','Waiting list'))+
        ' · '+slot.arrival+'–'+slot.departure;
      box.innerHTML=`<legend>${title}</legend><div class="chosen">
        <strong>${hint}</strong><button type="button" class="link">${t('Remover','Remove')}</button></div>`;
      box.querySelector('button').onclick=()=>{toggle(row.date);calendar.render()};
      if(slot){
        const pair=document.createElement('div');
        pair.className='pair times';
        for(const key of ['arrival','departure']){
          const label=document.createElement('label');
          label.textContent=key==='arrival'?t('Entrada','Drop-off'):t('Saída','Pick-up');
          const input=document.createElement('input');
          input.type='time';input.required=true;
          input.min=slot.arrival;input.max=slot.departure;input.value=row[key];
          input.addEventListener('input',()=>{row[key]=input.value;recalculate()});
          label.append(input);pair.append(label);
        }
        box.append(pair);
      }
      picked.append(box);
    }
    recalculate();
  }
  function sync(){
    try{calendar.render();renderSelection();submit.disabled=false}
    catch{error.textContent=demo.problem;submit.disabled=true}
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
    if(!choices.size){
      const state=schedule();
      const monday=shift(dateOf(),(7-diary.dow(dateOf()))%7);
      for(let n=1;n<=35&&choices.size<2;n++){
        const date=shift(monday,n);
        const s={date,arrival:'08:30',departure:'15:30'};
        const {slot,left}=state(date);
        if(left&&diary.within(s,slot))choices.set(date,s);
      }
      if(choices.size)calendar.go(sessions()[0].date);
    }
    fields.message.value=t('Gostaríamos de visitar o espaço. Quando seria possível?','We’d love to visit. When would be a good time?');
    renderSelection();
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();
    try{
      const result=recalculate();
      if(result==='empty'||result==='invalid'){
        error.textContent=$('#hours').textContent;
        $('#family-calendar').scrollIntoView({block:'center'});
        return;
      }
      const data=Object.fromEntries(new FormData(form));
      data.name=data.name.trim();data.message=data.message.trim();
      if(!data.name||!data.message||!/^\S+@[^@\s]+\.[^@\s]+$/.test(data.email)){
        error.textContent=form.dataset.invalid;
        return;
      }
      data.sessions=sessions();
      const first=data.sessions[0];
      data.days=demo.weekdays.filter(d=>data.sessions.some(s=>dayName(s.date)===d));
      Object.assign(data,{arrival:first.arrival,departure:first.departure,start:first.date.slice(0,7),
        id:diary.identifier(),created:Date.now(),status:result==='wait'?3:0});
      demo.save(data);
      $('#thanks a').href='#admin/'+data.id;
      form.reset();
      choices.clear();sync();
      form.hidden=true;thanks.hidden=false;
      thanks.focus();
    }catch{error.textContent=demo.problem}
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
    const state=schedule()(date);
    if(state.slot){
      choices.set(date,{date,arrival:state.slot.arrival,departure:state.slot.departure});
    }else choices.delete(date);
    calendar.go(date);
    renderSelection();
    requestAnimationFrame(()=>$('#family-calendar').scrollIntoView({block:'start'}));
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
  window.addEventListener('availabilitychange',sync);
  window.addEventListener('storage',sync);
  window.addEventListener('pageshow',sync);
  fromLink();sync();
})();
