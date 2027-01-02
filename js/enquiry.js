(() => {
  const $ = selector => document.querySelector(selector);
  const form = $('#enquiry');
  const fields = form.elements;
  const days = [...form.querySelectorAll('[name="days"]')];
  const thanks = $('#thanks');
  const error = $('#form-error');
  const {pt,weekly} = demo;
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
  form.addEventListener('input',refresh);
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
  function another(){
    thanks.hidden=true;
    form.hidden=false;
    fields.namedItem('name').focus({preventScroll:true});
  }
  $('#thanks button').addEventListener('click',another);
  $('#test-request').addEventListener('click',another);
  refresh();
  form.querySelector('[type="submit"]').disabled=false;
})();
