(() => {
  const $ = selector=>document.querySelector(selector);
  const {pt,labels,weekdays,statuses} = demo;
  const desk=$('#admin'), list=$('#message-list'), detail=$('#message');
  const feedback=$('#desk-feedback'), search=$('#find-request'), filter=$('#filter-status');
  const views=[...desk.querySelectorAll('[data-view]')];
  const t=(br,en)=>pt?br:en;
  const titles=pt?['Consultas das famílias','Matrículas','Calendário de vagas','Pedidos por dia','Relatórios','Calculadora','Sugestões das famílias']:
    ['Family enquiries','Enrolments','Availability calendar','Requests by day','Reports','Calculator','Family suggestions'];
  const dayName=day=>labels[weekdays.indexOf(day)];
  const when=row=>row.arrival+' – '+row.departure;
  const rateLabel=s=>(s.mode==='daily'||(!s.mode&&diary.duration(s)===570))?t('Diária','Full day'):t('Por hora','Hourly');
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
    stage.value='';
  }
  function update(row,changes){
    try{
      if(changes.status===4&&diary.check(row.sessions,row.id)!=='ok'){
        feedback.textContent=t('Não foi possível confirmar. Revise as datas, os horários e as vagas no calendário.',
          'Unable to confirm. Review dates, times and available places in the calendar.');
        render();
        feedback.scrollIntoView({block:'center'});
        return;
      }
      demo.update(row,changes);
      window.dispatchEvent(new Event('availabilitychange'));
      if(changes.deleted)history.replaceState(null,'','#admin');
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
    history.replaceState(null,'','#admin/'+row.id);
    render();
    if(matchMedia('(max-width:760px)').matches)desk.scrollTop=0;
    detail.focus({preventScroll:true});
  }
  function rowButton(row,compact=false,session=null){
    const el=button(compact?'week-entry':'entry',undefined,()=>showRow(row));
    const name=element('strong','',row.name);
    const status=element('span','flag state-'+row.status,statuses[row.status]);
    if(compact){
      el.append(element('span','span-time',session?diary.format(session.date)+' · '+when(session):when(row)),name,status);
    }else{
      const head=element('span','entry-head');
      head.append(name,status);
      el.append(head,element('span','snippet',row.message),
        element('span','entry-time',row.sessions?diary.format(row.sessions[0].date)+' · '+rateLabel(row.sessions[0])+' ('+when(row.sessions[0])+')'+
          (row.sessions.length>1?' +'+(row.sessions.length-1):''):row.days.map(day=>dayName(day).slice(0,3)).join(' · ')+'   /   '+when(row)));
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
    const linked=diary.register().find(r=>r.enquiryId===row.id);
    if(!row.sessions)select.options[4].disabled=true;
    if(linked)select.disabled=true;
    select.value=String(row.status);
    select.setAttribute('aria-label',pt?'Situação da consulta':'Enquiry status');
    select.addEventListener('change',()=>{
      update(row,{status:Number(select.value)});
      detail.querySelector('.status')?.focus({preventScroll:true});
    });
    subject.append(who,select);
    const time=row.created&&!row.id.startsWith('sample-') ? dateFormat.format(row.created)+' · '+(pt?'Londres':'London') :
      (pt?'Exemplo fictício':'Sample enquiry');
    const plan=element('dl','plan');
    const month=row.start?demo.monthLabel(row.start):(pt?'A combinar':'Flexible');
    const lines=row.sessions?[
      ...row.sessions.map(s=>[diary.format(s.date,{weekday:'short',day:'numeric',month:'short',year:'numeric'}),rateLabel(s)+' · '+when(s)]),
      [t('Horas pedidas','Hours requested'),diary.hours(diary.total(row.sessions,diary.duration))],
      [t('Estimativa','Estimated fees'),diary.gbp(diary.total(row.sessions,s=>diary.cost(s)))]
    ]:[
      [pt?'Dias pedidos':'Requested days',row.days.map(dayName).join(', ')],
      [pt?'Entrada e saída':'Drop-off and pick-up',when(row)],
      [pt?'Início':'Start',month],
      [pt?'Total semanal':'Weekly hours',demo.weekly(row)]
    ];
    for(const [label,value] of lines){
      const block=element('div','');
      block.append(element('dt','',label),element('dd','',value));
      plan.append(block);
    }
    const enrol=button('btn convert',linked?t('Editar matrícula','Edit enrolment'):t('Matricular','Enrol'),()=>{
      registerUI.open(linked||null,row);
    });
    const actions=element('div','entry-actions');
    const remove=button('remove',pt?'Excluir consulta':'Delete enquiry',()=>{
      const confirm=button('remove confirm',pt?'Confirmar exclusão':'Confirm deletion',()=>update(row,{deleted:true}));
      const cancel=button('link',pt?'Cancelar':'Cancel',()=>{actions.replaceChildren(remove);remove.focus()});
      actions.replaceChildren(cancel,confirm);
      cancel.focus();
    });
    actions.append(remove);
    detail.replaceChildren(back,element('span','stamp-time',time),subject,enrol,plan,
      element('p','help',linked?t('Matrícula vinculada. Edite a ficha para atualizar o atendimento.','Linked enrolment. Edit the record to update care arrangements.'):row.sessions?t('Confirmar ocupa uma vaga em cada data. Mudar a situação libera as vagas.',
        'Confirming takes one place on each date. Changing the status releases the places.'):
        t('Preferência semanal sem datas específicas.','Weekly preference without specific dates.')),
      element('h4','',pt?'Mensagem':'Message'),element('p','message-body',row.message),actions);
  }
  const weekDate=$('#week-of');
  weekDate.value=diary.firstOpen(diary.dateOf());
  $('#week-prev').onclick=()=>{weekDate.value=diary.shift(weekDate.value,-7);render()};
  $('#week-next').onclick=()=>{weekDate.value=diary.shift(weekDate.value,7);render()};
  $('#this-week').onclick=()=>{weekDate.value=diary.dateOf();render()};
  weekDate.onchange=()=>{if(!weekDate.value)weekDate.value=diary.dateOf();render()};
  function showWeek(rows){
    const dates=diary.period(weekDate.value,'week');
    const enrolled=diary.register();
    const term=search.value.trim().toLocaleLowerCase();
    rows=rows.filter(row=>!enrolled.some(r=>r.enquiryId===row.id));
    const week=$('#week');
    week.replaceChildren();
    weekdays.forEach((day,index)=>{
      const column=element('section','day-column');
      const today=rows.flatMap(row=>row.sessions?
        row.sessions.filter(s=>s.date===dates[index]).map(s=>({row,s})):row.days.includes(day)?[{row}]:[]);
      today.sort((a,b)=>(a.s?.date||'').localeCompare(b.s?.date||'')||(a.s||a.row).arrival.localeCompare((b.s||b.row).arrival));
      const onDate=dates[index];
      const registrations=enrolled.flatMap(r=>{
        const s=diary.session(r,onDate,true);
        if(!s||![r.name,r.contact,r.phone,r.email].some(str=>str.toLocaleLowerCase().includes(term)))return [];
        const status=diary.enrolmentStatus(r);
        return filter.value&&filter.value!==String(status)?[]:[{s,r,status}];
      }).sort((a,b)=>a.s.arrival.localeCompare(b.s.arrival));
      const heading=element('h3','',labels[index]+' '+Number(onDate.slice(-2)));
      heading.append(element('span','day-count',today.length+registrations.length));
      column.append(heading);
      for(const {r,s,status} of registrations){
        const edit=button('week-entry registered',undefined,()=>registerUI.open(r));
        edit.append(element('span','span-time',when(s)),element('strong','',r.name),
          element('span','flag state-'+status,status===3?statuses[3]:t('Matrícula','Enrolled')));
        column.append(edit);
      }
      for(const {row,s} of today)column.append(rowButton(row,true,s));
      if(!today.length&&!registrations.length)column.append(element('p','',pt?'Sem pedidos':'No requests'));
      week.append(column);
    });
  }
  const stage=$('#idea-stage');
  diary.stages.forEach((label,i)=>stage.add(new Option(label,i)));
  stage.onchange=render;
  function showIdeas(items){
    const root=$('#ideas');
    root.replaceChildren();
    for(const idea of items){
      if(stage.value!==''&&String(idea.stage)!==stage.value)continue;
      const article=element('article','sheet idea');
      const top=element('div','chosen');
      const progress=element('select','status state-'+idea.stage);
      progress.setAttribute('aria-label',t('Situação da sugestão','Suggestion status'));
      diary.stages.forEach((label,i)=>progress.add(new Option(label,i)));
      progress.value=idea.stage;
      function edit(patch){
        try{diary.ideaUpdate(idea.id,patch);render()}
        catch{feedback.textContent=demo.problem}
      }
      progress.onchange=()=>edit({stage:Number(progress.value)});
      top.append(element('strong','',diary.categories[idea.topic]),progress);
      const actions=element('div','chosen');
      const remove=button('remove',t('Excluir','Delete'),()=>{
        const yes=button('remove confirm',t('Confirmar exclusão','Confirm deletion'),()=>edit(null));
        const no=button('link',t('Cancelar','Cancel'),()=>actions.replaceChildren(stamp,remove));
        actions.replaceChildren(no,yes);
      });
      const stamp=element('span','stamp-time',dateFormat.format(idea.created));
      actions.append(stamp,remove);
      article.append(top,element('p','message-body',idea.text),actions);
      root.append(article);
    }
    if(!root.children.length){
      const blank=element('div','sheet empty-ideas');
      blank.append(element('h3','',t('Nenhuma sugestão aqui ainda','No suggestions here yet')),
        button('link',t('Testar a aba de sugestões','Try the suggestions form'),()=>{
          close();location.hash='suggestions';$('#suggestions').click();$('#family').scrollIntoView();
        }));
      root.append(blank);
    }
  }
  function render(){
    let entries;
    try{
      const enrolled=diary.register();
      entries=demo.list().map(q=>{
        const link=enrolled.find(r=>r.enquiryId===q.id);
        return link?{...q,status:diary.enrolmentStatus(link)}:q;
      });
    }catch{feedback.textContent=demo.problem;entries=[]}
    const q=search.value.toLocaleLowerCase().trim();
    const rows=entries.filter(row=>
      (filter.value==='' || String(row.status)===filter.value) &&
      [row.name,row.email,row.message].some(s=>s.toLocaleLowerCase().includes(q)));
    $('#total').textContent=entries.length;
    for(const toggle of views)toggle.setAttribute('aria-pressed',String(toggle.dataset.view===view));
    $('#active-title').textContent=titles[views.findIndex(button=>button.dataset.view===view)];
    const messages=view==='week'||view==='inbox';
    $('.desk-tools').hidden=!messages;
    $('.desk-foot').hidden=view!=='inbox';
    $('#no-results').hidden=view!=='inbox'||rows.length!==0;
    const sections={enrolments:'#enrolments',calendar:'#availability',reports:'#reports',calculator:'#calculator',suggestions:'#suggestion-list'};
    for(const [name,id] of Object.entries(sections))$(id).hidden=view!==name;
    $('#inbox').hidden=!rows.length||view!=='inbox';
    $('#planner').hidden=view!=='week';
    try{
      const ideas=diary.ideas();
      const unread=ideas.filter(s=>s.stage===0).length;
      $('#idea-count').textContent=unread;
      $('#idea-count').hidden=!unread;
      if(view==='suggestions')showIdeas(ideas);
      if(view==='enrolments')registerUI.draw();
      if(view==='reports')reports.draw();
      if(view==='calendar')calendarUI.refresh();
    }catch(err){feedback.textContent=demo.problem;console.error(err)}
    if(!messages)return;
    if(view==='week')return showWeek(rows);
    if(!rows.length){
      detail.replaceChildren();
      list.replaceChildren();
      return;
    }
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
  views.forEach(el=>el.addEventListener('click',()=>{
    clearFilter();
    const key=el.dataset.view;
    history.replaceState(null,'',key==='inbox'?'#admin':'#admin/'+key);
    changeView(key);
    desk.scrollTop=0;
  }));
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
    if($('#record-editor').open)$('#record-editor').close();
    if(hash==='#admin' || hash.startsWith('#admin/')){
      clearFilter();
      const path=hash.split('/')[1]||'';
      const page=views.find(btn=>btn.dataset.view===path);
      changeView(page?path:'inbox');
      if(!page&&path){
        selected=path;
        mobileDetail=true;
        render();
      }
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
  $('#parent-preview').addEventListener('click',()=>{
    close();history.replaceState(null,'','#contact');
  });
  $('#test-request').addEventListener('click',e=>{
    e.preventDefault();
    close();
    location.hash='contact';
    $('#contact').scrollIntoView({block:'start'});
  });
  window.addEventListener('hashchange',route);
  window.addEventListener('storage',event=>{
    if(desk.open && (!event.key||event.key.startsWith('mariasilva:demo:')))render();
  });
  route();
})();
