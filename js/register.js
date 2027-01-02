const registerUI=(()=>{
  const $=s=>document.querySelector(s);
  const {pt,weekdays,labels}=demo;
  const t=(br,en)=>pt?br:en;
  const {dateOf,shift,firstOpen,format,gbp,session,cost,duration,total}=diary;
  const modal=$('#record-editor'),form=$('#record-form'),f=form.elements;
  const feedback=$('#record-feedback'),error=$('#record-error'),warning=$('#record-warning');
  const dayButtons=[...form.querySelectorAll('[name=day]')];
  const lines=$('#time-lines'),filter=$('#record-filter'),search=$('#find-record');
  const records=$('#records'),date=$('#roll-date'),summary=$('#register-summary');
  const locale=document.documentElement.lang;
  const short=d=>format(d,{day:'numeric',month:'short',year:'numeric'});
  const presets={arrival:'08:00',departure:'17:30'};
  const stateLabel=key=>[...f.state.options].find(o=>o.value===key).textContent;
  const sourceLabel=key=>[...f.source.options].find(o=>o.value===key)?.textContent;
  let editing=null,pattern='weekly',weekly=[],fixed=[],mode='list';
  date.value=firstOpen(dateOf());

  function el(tag,cls,txt){
    const node=document.createElement(tag);
    node.className=cls;
    if(txt!==undefined)node.textContent=txt;
    return node;
  }
  function button(cls,label,fn){
    const b=el('button',cls,label);
    b.type='button';b.onclick=fn;
    return b;
  }
  function times(){
    return pattern==='fixed'?fixed:weekly.filter(s=>dayButtons[weekdays.indexOf(s.day)].checked);
  }
  function calculate(){
    const entries=times(),out=$('#record-price');
    if(!entries.length||!entries.every(diary.valid)||!f.hourly.value||!f.daily.value){
      out.textContent=t('Escolha os dias e confira os horários.','Select days and check the times.');
      return;
    }
    const price=total(entries,s=>cost(s,Math.round(f.hourly.value*100),Math.round(f.daily.value*100)));
    out.textContent=diary.hours(total(entries,duration))+' · '+gbp(price)+(pattern==='weekly'?t(' por semana',' per week'):t(' no total',' in total'));
  }
  function dirty(){
    warning.hidden=true;f.override.checked=false;
    error.textContent='';calculate();
  }
  function paintTimes(){
    const isFixed=pattern==='fixed';
    $('#weekly-slots').hidden=isFixed;
    f.from.disabled=f.until.disabled=isFixed;
    $('#add-date').hidden=!isFixed;
    for(const b of form.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===pattern);
    lines.replaceChildren();
    const entries=times();
    entries.forEach((s,i)=>{
      const row=el('div','time-line'+(isFixed?' individual':''));
      const name=isFixed?t('Data','Date')+' '+(i+1):labels[weekdays.indexOf(s.day)];
      function add(key,title){
        const label=el('label','',title);
        const input=el('input','');
        input.type=key==='date'?'date':'time';
        input.required=true;input.value=s[key];
        if(key!=='date'){input.min='08:00';input.max='17:30'}
        input.setAttribute('aria-label',key==='date'?name:name+' · '+title);
        input.oninput=()=>{s[key]=input.value};
        label.append(input);row.append(label);
      }
      if(isFixed)add('date',name);
      else row.append(el('strong','',name));
      add('arrival',t('Entrada','Drop-off'));add('departure',t('Saída','Pick-up'));
      if(isFixed){
        const remove=button('remove',t('Remover','Remove'),()=>{fixed.splice(i,1);paintTimes()});
        row.append(remove);
      }
      lines.append(row);
    });
    dirty();
  }
  function addDate(){
    const last=fixed.at(-1);
    const next=last?.date?firstOpen(shift(last.date,1)):firstOpen(f.from.value||dateOf());
    fixed.push({date:next,arrival:last?.arrival||presets.arrival,departure:last?.departure||presets.departure});
    paintTimes();
  }
  $('#add-date').onclick=addDate;
  for(const b of form.querySelectorAll('[data-mode]'))b.onclick=()=>{
    pattern=b.dataset.mode;
    if(pattern==='fixed'&&!fixed.length)addDate();
    else paintTimes();
  };
  dayButtons.forEach(b=>b.onchange=paintTimes);
  form.addEventListener('input',e=>{if(e.target!==f.override)dirty()});
  function open(record=null,enquiry=null){
    form.reset();
    editing=record;
    const today=dateOf(),start=enquiry?.start?enquiry.start+'-01':today;
    $('#record-heading').textContent=record?t('Editar matrícula','Edit enrolment'):t('Nova matrícula','New enrolment');
    $('#record-example').hidden=!!(record||enquiry);
    $('#past-option').hidden=!record||record.from>=today;
    f.alias.value=record?.name||enquiry?.name||'';
    f.contact.value=record?.contact||enquiry?.name||'';
    f.phone.value=record?.phone||'';
    f.email.value=record?.email||enquiry?.email||'';
    f.source.value=record?.source||(enquiry?'website':'direct');
    f.state.value=record?.state||(enquiry?.status===3?'waiting':'active');
    f.notes.value=record?.notes??enquiry?.message??'';
    f.hourly.value=((record?.hourly??950)/100).toFixed(2);
    f.daily.value=((record?.daily??9000)/100).toFixed(2);
    f.from.value=record?.from||firstOpen(start<today?today:start);
    f.until.value=record?.until||'';
    form.dataset.link=record?.enquiryId||enquiry?.id||'';
    const old=record?.times||enquiry?.sessions||[];
    fixed=old.filter(s=>s.date).map(({date,arrival,departure})=>({date,arrival,departure}));
    pattern=fixed.length?'fixed':'weekly';
    weekly=weekdays.map((day,index)=>{
      const item=old.find(s=>s.day===day);
      dayButtons[index].checked=!!(item||enquiry?.days?.includes(day));
      return {day,arrival:item?.arrival||enquiry?.arrival||presets.arrival,departure:item?.departure||enquiry?.departure||presets.departure};
    });
    paintTimes();
    modal.showModal();modal.scrollTop=0;
  }
  $('#record-example').onclick=()=>{
    f.alias.value=t('Família Oliveira','Oliveira family');
    f.contact.value='Sam Oliveira';f.email.value='sam@example.com';
    f.source.value='phone';
    f.notes.value=t('Exemplo de matrícula por telefone.','Sample telephone enrolment.');
    dayButtons.forEach((d,i)=>d.checked=i<2);
    weekly.forEach(s=>Object.assign(s,{arrival:'08:30',departure:'15:30'}));
    pattern='weekly';paintTimes();
  };
  $('#new-enrolment').onclick=$('#first-enrolment').onclick=()=>open();
  $('#cancel-record').onclick=()=>modal.close();
  function notify(text){
    feedback.textContent=text;
    window.dispatchEvent(new Event('availabilitychange'));
  }
  function save(e){
    e.preventDefault();
    const slots=times().map(s=>({...s}));
    const dates=slots.map(s=>s.date).filter(Boolean).sort();
    const record={
      id:editing?.id||diary.identifier(),enquiryId:form.dataset.link,name:f.alias.value.trim(),
      contact:f.contact.value.trim(),email:f.email.value.trim(),phone:f.phone.value.trim(),
      source:f.source.value,state:f.state.value,notes:f.notes.value.trim(),
      from:dates[0]||f.from.value,until:dates.at(-1)||f.until.value,times:slots,
      hourly:Math.round(f.hourly.value*100),daily:Math.round(f.daily.value*100)
    };
    try{
      const result=diary.saveRegistration(record,f.override.checked,f.applyPast.checked);
      if(result.conflicts){
        const conflicts=result.conflicts.slice(0,4).map(d=>format(d,{day:'numeric',month:'short',year:'numeric'})).join(' · ');
        warning.querySelector('p').textContent=t('Há dias sem vaga ou fora do horário publicado, incluindo ',
          'Some days are full or outside published hours, including ')+conflicts+
          t('. Ajuste o horário, escolha Em espera ou registre a exceção.','. Adjust the times, select Waiting list or record an exception.');
        warning.hidden=false;warning.scrollIntoView({block:'center'});return;
      }
      if(!result.ok){
        error.textContent=result.duplicate?t('Esta consulta já tem matrícula.','This enquiry is already linked.') :
          t('Informe o nome e ao menos um dia válido no período. Confira datas repetidas e horários de entrada e saída.',
            'Enter a name and at least one valid day in the period. Check for duplicate dates or invalid times.');
        error.scrollIntoView({block:'center'});return;
      }
      modal.close();
      filter.value=search.value='';
      mode='list';
      const next=nextDay(record);
      if(next)date.value=next;
      $('[data-view="enrolments"]').click();
      notify(t('Matrícula salva.','Enrolment saved.'));
    }catch{error.textContent=demo.problem}
  }
  form.addEventListener('submit',save);

  function nextDay(r){
    if(r.state!=='active')return '';
    const start=r.from>dateOf()?r.from:dateOf();
    if(r.times[0].date)return r.times.map(s=>s.date).sort().find(d=>d>=start)||'';
    for(let i=0;i<7;i++){
      const d=shift(start,i);
      if(session(r,d))return d;
    }
    return '';
  }
  function showCard(r){
    const card=el('article','record-row');
    const who=el('div','record-who');
    const state=r.until&&r.until<dateOf()?'ended':r.state;
    who.append(el('h4','',r.name),el('span','reg-tag '+state,stateLabel(state)));
    const contact=[r.contact,r.phone,r.email].filter(Boolean).join(' · ');
    const plan=el('div','record-plan');
    const label=s=>s.date?short(s.date):labels[weekdays.indexOf(s.day)];
    const rates=gbp(r.hourly)+' / '+t('hora','hour')+' · '+gbp(r.daily)+' / '+t('dia','day');
    const more=el('details','');
    more.append(el('summary','',t('Ver ficha','View details')));
    more.append(el('p','',contact||t('Sem contato informado','No contact provided')),
      el('p','',sourceLabel(r.source)+' · '+rates),el('p','message-body',r.notes));
    const actions=el('div','record-buttons');
    const edit=button('subtle',t('Editar','Edit'),()=>open(r));
    const remove=button('remove',t('Excluir','Delete'),()=>{
      const yes=button('remove confirm',t('Excluir matrícula e histórico','Delete enrolment and history'),()=>{
        try{diary.removeRegistration(r.id);draw();notify(t('Matrícula excluída.','Enrolment deleted.'))}
        catch{feedback.textContent=demo.problem}
      });
      const no=button('link',t('Cancelar','Cancel'),()=>actions.replaceChildren(edit,remove));
      actions.replaceChildren(no,yes);no.focus();
    });
    actions.append(edit,remove);
    const next=nextDay(r);
    plan.append(el('p','',short(r.from)+(r.until?' – '+short(r.until):t(' · sem término',' · ongoing'))));
    for(const s of r.times){
      const txt=el('span','',label(s)+' '+s.arrival+'–'+s.departure);
      plan.append(txt);
    }
    if(next)plan.append(button('link',t('Próxima chamada','Next session')+' · '+format(next),()=>{
      date.value=next;mode='roll';draw();$('#enrolments').scrollIntoView({block:'start'});
    }));
    const name=el('div','');
    name.append(who,more);
    card.append(name,plan,actions);
    records.append(card);
  }
  function showRoll(all){
    const d=date.value||dateOf();
    const rows=all.map(r=>session(r,d)).filter(Boolean).sort((a,b)=>a.arrival.localeCompare(b.arrival));
    const arrived=rows.filter(s=>s.attendance==='present').length;
    const paid=total(rows,s=>s.received);
    summary.textContent=format(d,{weekday:'long',day:'numeric',month:'long'})+' · '+arrived+'/'+rows.length+
      t(' presentes · ',' present · ')+gbp(paid)+t(' recebidos',' paid');
    if(!rows.length)records.append(el('p','no-records',t('Nenhuma matrícula agendada para este dia.','No enrolments scheduled for this date.')));
    for(const s of rows){
      const line=el('article','record-row roll-row');
      const name=el('div','');
      name.append(el('h4','',s.name),el('p','',s.arrival+'–'+s.departure+' · '+gbp(s.fee)));
      const select=el('select','status');
      select.setAttribute('aria-label',t('Presença de ','Attendance for ')+s.name);
      const options=pt?['Prevista','Presente','Faltou']:['Expected','Present','Absent'];
      ['','present','absent'].forEach((key,i)=>select.add(new Option(options[i],key)));
      select.value=s.attendance;
      const paidLabel=el('label','tick');
      const check=el('input','');check.type='checkbox';check.checked=s.paid;
      check.setAttribute('aria-label',t('Pagamento de ','Payment for ')+s.name);
      paidLabel.append(check,document.createTextNode(t('Pago','Paid')+(s.paid&&s.received!==s.fee?' '+gbp(s.received):'')));
      function update(patch){
        try{
          if(!diary.mark(s.id,d,patch))throw new Error();
          const control='attendance' in patch?select:check;
          const i=rows.indexOf(s);
          draw();
          records.children[i]?.querySelector(control===select?'select':'input')?.focus({preventScroll:true});
          feedback.textContent=t('Registro atualizado.','Record updated.');
        }catch{feedback.textContent=demo.problem}
      }
      select.onchange=()=>update({attendance:select.value});
      check.onchange=()=>update({paid:check.checked});
      line.append(name,select,paidLabel);
      records.append(line);
    }
  }
  function draw(){
    const all=diary.register(),roll=mode==='roll';
    records.replaceChildren();feedback.textContent='';
    $('#record-filters').hidden=roll;
    $('#roll-controls').hidden=!roll;
    $('#register-empty').hidden=roll||!!all.length;
    for(const b of document.querySelectorAll('[data-register]'))b.setAttribute('aria-pressed',b.dataset.register===mode);
    summary.hidden=false;
    if(roll)return showRoll(all);
    summary.hidden=!all.length;
    const term=search.value.toLocaleLowerCase(locale).trim();
    const results=all.filter(r=>{
      const state=r.until&&r.until<dateOf()?'ended':r.state;
      return (!filter.value||state===filter.value)&&
        [r.name,r.contact,r.phone,r.email,r.notes].join(' ').toLocaleLowerCase(locale).includes(term);
    });
    summary.textContent=results.length+(results.length===1?t(' matrícula',' enrolment'):t(' matrículas',' enrolments'));
    if(all.length&&!results.length)records.append(el('p','no-records',t('Nenhuma matrícula encontrada.','No matching enrolments.')));
    results.forEach(showCard);
  }
  for(const b of document.querySelectorAll('[data-register]'))b.onclick=()=>{mode=b.dataset.register;draw()};
  search.oninput=filter.onchange=draw;
  date.onchange=()=>{if(!date.value)date.value=dateOf();draw()};
  $('#previous-day').onclick=()=>{date.value=shift(date.value,-1);draw()};
  $('#next-day').onclick=()=>{date.value=shift(date.value,1);draw()};
  $('#roll-today').onclick=()=>{date.value=dateOf();draw()};
  return {draw,open};
})();
