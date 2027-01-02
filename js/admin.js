(() => {
  const $ = selector=>document.querySelector(selector);
  const {pt,labels,weekdays,statuses} = demo;
  const desk=$('#admin'), list=$('#message-list'), detail=$('#message');
  const feedback=$('#desk-feedback'), search=$('#find-request'), filter=$('#filter-status');
  const views=[...desk.querySelectorAll('[data-view]')];
  const dayName=day=>labels[weekdays.indexOf(day)];
  const when=row=>row.arrival+' – '+row.departure;
  const locale=document.documentElement.lang;
  const dateFormat=new Intl.DateTimeFormat(locale,{
    day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'
  });
  let view='inbox',selected='',previousHash='',mobileDetail=false;

  function element(tag,cls,text){
    const el=document.createElement(tag);
    el.className=cls;
    if(text!==undefined)el.textContent=text;
    return el;
  }
  function button(cls,text,action){
    const el=element('button',cls,text);
    el.type='button';
    el.addEventListener('click',action);
    return el;
  }
  function options(select){
    statuses.forEach((label,index)=>select.add(new Option(label,String(index))));
  }
  options(filter);
  function clearFilter(){
    search.value='';
    filter.value='';
  }
  function update(row,changes){
    try{
      demo.update(row,changes);
      feedback.textContent=changes.deleted ? (pt?'Consulta excluída.':'Enquiry deleted.') :
        (pt?'Situação atualizada.':'Status updated.');
    }catch{
      feedback.textContent=demo.problem;
    }
    if(changes.deleted || filter.value)mobileDetail=false;
    render();
  }
  function showRow(row){
    selected=row.id;
    mobileDetail=true;
    view='inbox';
    render();
    if(matchMedia('(max-width:760px)').matches)desk.scrollTop=0;
    detail.focus({preventScroll:true});
  }
  function rowButton(row,compact=false){
    const el=button(compact?'week-entry':'entry',undefined,()=>showRow(row));
    const name=element('strong','',row.name);
    const status=element('span','flag state-'+row.status,statuses[row.status]);
    if(compact){
      el.append(element('span','span-time',when(row)),name,status);
    }else{
      const head=element('span','entry-head');
      head.append(name,status);
      el.append(head,element('span','snippet',row.message),
        element('span','entry-time',row.days.map(day=>dayName(day).slice(0,3)).join(' · ')+'   /   '+when(row)));
      if(row.id===selected)el.setAttribute('aria-current','true');
    }
    return el;
  }
  function showDetail(row){
    const back=button('message-back link',pt?'Todas as mensagens':'All messages',()=>{
      mobileDetail=false;render();list.querySelector('[aria-current]')?.focus();
    });
    const subject=element('div','subject');
    const who=element('div','');
    who.append(element('h3','',row.name),element('span','address',row.email));
    const select=element('select','status state-'+row.status);
    options(select);
    select.value=String(row.status);
    select.setAttribute('aria-label',pt?'Situação da consulta':'Enquiry status');
    select.addEventListener('change',()=>{
      update(row,{status:Number(select.value)});
      detail.querySelector('.status')?.focus({preventScroll:true});
    });
    subject.append(who,select);
    const time=row.created ? dateFormat.format(row.created)+' · '+(pt?'Londres':'London') :
      (pt?'Exemplo fictício':'Sample enquiry');
    const plan=element('dl','plan');
    const month=row.start?demo.monthLabel(row.start):(pt?'A combinar':'Flexible');
    for (const [label,value] of [
      [pt?'Dias pedidos':'Requested days',row.days.map(dayName).join(', ')],
      [pt?'Entrada e saída':'Drop-off and pick-up',when(row)],
      [pt?'Início':'Start',month],
      [pt?'Total semanal':'Weekly hours',demo.weekly(row)]
    ]){
      const block=element('div','');
      block.append(element('dt','',label),element('dd','',value));
      plan.append(block);
    }
    const actions=element('div','entry-actions');
    const remove=button('remove',pt?'Excluir consulta':'Delete enquiry',()=>{
      const confirm=button('remove confirm',pt?'Confirmar exclusão':'Confirm deletion',()=>update(row,{deleted:true}));
      const cancel=button('link',pt?'Cancelar':'Cancel',()=>{actions.replaceChildren(remove);remove.focus()});
      actions.replaceChildren(cancel,confirm);
      cancel.focus();
    });
    actions.append(remove);
    detail.replaceChildren(back,element('span','stamp-time',time),subject,plan,
      element('h4','',pt?'Mensagem':'Message'),element('p','message-body',row.message),actions);
  }
  function showWeek(rows){
    const week=$('#week');
    week.replaceChildren();
    weekdays.forEach((day,index)=>{
      const column=element('section','day-column');
      const today=rows.filter(row=>row.days.includes(day)).sort((a,b)=>a.arrival.localeCompare(b.arrival));
      const heading=element('h3','',labels[index]);
      heading.append(element('span','day-count',today.length));
      column.append(heading);
      for(const row of today)column.append(rowButton(row,true));
      if(!today.length)column.append(element('p','',pt?'Sem pedidos':'No requests'));
      week.append(column);
    });
  }
  function render(){
    let entries;
    try{entries=demo.list()}catch{feedback.textContent=demo.problem;entries=[]}
    const q=search.value.toLocaleLowerCase().trim();
    const rows=entries.filter(row=>
      (filter.value==='' || String(row.status)===filter.value) &&
      [row.name,row.email,row.message].some(s=>s.toLocaleLowerCase().includes(q)));
    $('#total').textContent=entries.length;
    for(const toggle of views)toggle.setAttribute('aria-pressed',String(toggle.dataset.view===view));
    $('#no-results').hidden=rows.length!==0;
    $('#inbox').hidden=!rows.length||view!=='inbox';
    $('#planner').hidden=!rows.length||view!=='week';
    if(!rows.length){
      detail.replaceChildren();
      list.replaceChildren();
      return;
    }
    if(view==='week')return showWeek(rows);
    const row=rows.find(item=>item.id===selected)||rows[0];
    selected=row.id;
    $('#inbox').classList.toggle('show-detail',mobileDetail);
    list.replaceChildren(...rows.map(item=>rowButton(item)));
    showDetail(row);
  }
  function changeView(name){
    view=name;
    mobileDetail=false;
    feedback.textContent='';
    render();
  }
  views.forEach(el=>el.addEventListener('click',()=>changeView(el.dataset.view)));
  search.addEventListener('input',()=>changeView(view));
  filter.addEventListener('change',()=>changeView(view));
  $('#samples').addEventListener('click',()=>{
    try{
      demo.restore();clearFilter();mobileDetail=false;render();
      feedback.textContent=pt?'Exemplos restaurados.':'Samples restored.';
    }catch{feedback.textContent=demo.problem}
  });
  function route(){
    const hash=location.hash;
    if(hash==='#admin' || hash.startsWith('#admin/')){
      clearFilter();
      selected=hash.split('/')[1]||'';
      mobileDetail=!!selected;
      changeView('inbox');
      if(!desk.open)desk.showModal();
      desk.scrollTop=0;
    }else{
      if(desk.open)desk.close();
      previousHash=hash;
    }
  }
  function close(){
    history.replaceState(null,'',location.pathname+location.search+previousHash);
    desk.close();
  }
  $('.close-desk').addEventListener('click',close);
  desk.addEventListener('cancel',event=>{event.preventDefault();close()});
  $('#test-request').addEventListener('click',e=>{
    e.preventDefault();
    close();
    location.hash='contact';
    $('#contact').scrollIntoView({block:'start'});
  });
  window.addEventListener('hashchange',route);
  window.addEventListener('storage',event=>{
    if(desk.open && (event.key===demo.key || event.key===null))render();
  });
  route();
})();
