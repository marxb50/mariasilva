const calendarUI=(()=>{
  const {pt}=demo;
  const {dateOf,month,dow,shift,format,period,firstOpen,schedule}=diary;
  const $=s=>document.querySelector(s);
  const t=(br,en)=>pt?br:en;
  const days=pt?['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const available=n=>n+' '+(n===1?t('vaga','place'):t('vagas','places'));
  const label={free:t('Com vagas','Available'),wait:t('Lista de espera','Waiting list'),closed:t('Fechado','Closed')};
  const publicLabel={free:t('Disponível','Available'),wait:t('Lista de espera','Waiting list'),closed:t('Fechado','Closed')};
  function create(root,admin,selected,pick){
    let current=month(firstOpen(dateOf()));
    function render(focus=''){
      const today=dateOf();
      let lookup;
      try{lookup=schedule()}catch{root.textContent=demo.problem;return}
      const firstMonth=month(today), lastMonth=month(today,35);
      if(current<firstMonth)current=firstMonth;
      if(current>lastMonth)current=lastMonth;
      const cap=str=>str?str[0].toLocaleUpperCase(document.documentElement.lang)+str.slice(1):str;
      const name=cap(demo.monthLabel(current.slice(0,7)));
      const monthControl=admin
        ? `<strong aria-live="polite">${name}</strong>`
        : `<select class="month-pick" aria-label="${t('Mês e ano','Month and year')}">${
            Array.from({length:36},(_,i)=>{
              const m=month(today,i), ym=m.slice(0,7);
              return `<option value="${m}"${m===current?' selected':''}>${cap(demo.monthLabel(ym))}</option>`;
            }).join('')
          }</select>`;
      const legendLabels=admin?label:publicLabel;
      const legend=`<div class="legend">${Object.entries(legendLabels).map(([k,v])=>`<span class="${k}">${v}</span>`).join('')}</div>`;
      root.innerHTML=`<div class="month-title">
        <button type="button" data-move="-1" aria-label="${t('Mês anterior','Previous month')}" ${current<=firstMonth?'disabled':''}>‹</button>
        ${monthControl}
        <button type="button" data-move="1" aria-label="${t('Próximo mês','Next month')}" ${current>=lastMonth?'disabled':''}>›</button>
        </div><div class="dates">${days.map(d=>`<span>${d}</span>`).join('')}</div>${legend}`;
      const grid=root.querySelector('.dates');
      for(let i=0;i<dow(current);i++)grid.append(document.createElement('span'));
      for(const date of period(current,'month')){
        const {slot,left}=lookup(date);
        const past=date<today;
        const off=dow(date)>3;
        const type=past?'past':(!slot||off)?'closed':left?'free':'wait';
        const button=document.createElement('button');
        button.type='button';
        button.className=type;
        button.dataset.date=date;
        button.disabled=past||off||(!admin&&!slot);
        button.setAttribute('aria-pressed',String(Boolean(selected(date))));
        if(date===today)button.setAttribute('aria-current','date');
        button.textContent=String(Number(date.slice(-2)));
        if(admin){
          const detail=past?t('Passou','Past'):left?available(left):label[type];
          const times=slot?slot.arrival+'–'+slot.departure:'';
          button.title=[format(date,{weekday:'long',day:'numeric',month:'long'}),detail,times].filter(Boolean).join(' · ');
          button.setAttribute('aria-label',button.title);
          const hint=document.createElement('small');
          hint.textContent=type==='free'?left:type==='wait'?'…':type==='closed'?'–':'';
          hint.setAttribute('aria-hidden','true');
          button.append(hint);
        }else{
          // Public calendar shows status colours synced with Admin, never vacancy or occupancy counts.
          const detail=past?t('Passou','Past'):publicLabel[type];
          button.title=[format(date,{weekday:'long',day:'numeric',month:'long'}),detail].filter(Boolean).join(' · ');
          button.setAttribute('aria-label',button.title);
        }
        grid.append(button);
      }
      if(focus)root.querySelector(focus)?.focus({preventScroll:true});
    }
    root.addEventListener('change',event=>{
      const select=event.target.closest('.month-pick');
      if(!select)return;
      current=select.value;
      render('.month-pick');
    });
    root.addEventListener('click',event=>{
      const btn=event.target.closest('button');
      if(!btn||btn.disabled)return;
      if(btn.dataset.move){
        current=month(current,Number(btn.dataset.move));
        if(admin){
          const day=firstOpen(current<dateOf()?dateOf():current);
          if(month(day)===current)pick(day);
          else{
            editing='';
            editor.hidden=true;
          }
        }
        render(`[data-move="${btn.dataset.move}"]`);
      }else{
        pick(btn.dataset.date);
        render(`[data-date="${btn.dataset.date}"]`);
      }
    });
    return {render,go(date){current=month(date);render()}};
  }

  const editor=$('#slot-editor'), fields=editor.elements;
  let editing=firstOpen(dateOf());
  const manage=create($('#manage-calendar'),true,d=>d===editing,select);
  const preview=$('#slot-preview'), feedback=editor.querySelector('.response');
  const dates=()=>Array.from({length:fields.repeat.checked?4:1},(_,i)=>shift(editing,i*7));
  function summary(){
    const closed=fields.capacity.value==='-1';
    fields.arrival.disabled=fields.departure.disabled=closed;
    for(const b of editor.querySelectorAll('[data-preset]')){
      b.setAttribute('aria-pressed',!closed&&b.dataset.preset===fields.arrival.value+','+fields.departure.value);
    }
    preview.textContent=dates().map(d=>format(d,{day:'numeric',month:'short'})).join(' · ')+'  ·  '+
      (closed?label.closed:(fields.capacity.value==='0'?label.wait:available(Number(fields.capacity.value)))+
       '  ·  '+fields.arrival.value+'–'+fields.departure.value);
    feedback.textContent='';
  }
  function select(d){
    editor.hidden=false;
    editing=d;
    const {slot,bookings,left}=schedule()(d);
    $('#edit-title').textContent=format(d,{weekday:'long',day:'numeric',month:'long'});
    fields.arrival.value=slot?.arrival||'08:00';
    fields.departure.value=slot?.departure||'17:30';
    fields.capacity.value=slot?.capacity??-1;
    fields.repeat.checked=false;
    $('#slot-note').textContent=t('Confirmadas','Confirmed')+' '+bookings.length+'  ·  '+t('Livres','Remaining')+' '+left;
    const matches=$('#matches');
    matches.replaceChildren();
    const families=diary.register();
    for(const family of families){
      const session=diary.session(family,d,true);
      if(!session)continue;
      const edit=document.createElement('button');
      edit.type='button';
      edit.className='link';
      const state=family.state==='waiting'?label.wait:t('Matrícula','Enrolment');
      edit.textContent=family.name+' · '+session.arrival+'–'+session.departure+' · '+state+' ↗';
      edit.onclick=()=>registerUI.open(family);
      matches.append(edit);
    }
    const waiting=demo.list().filter(row=>row.status===3&&!families.some(r=>r.enquiryId===row.id)&&
      (row.sessions?row.sessions.some(s=>s.date===d):
       row.days.includes(diary.dayName(d))&&(!row.start||row.start<=d.slice(0,7))));
    for(const row of waiting){
      const link=document.createElement('a');
      link.className='link';
      link.href='#admin/'+row.id;
      const ready=row.sessions?diary.check(row.sessions)==='ok':left&&diary.within(row,slot);
      link.textContent=row.name+' · '+(ready?t('Horário disponível','Time available'):label.wait)+' ↗';
      matches.append(link);
    }
    summary();
  }
  editor.addEventListener('input',summary);
  editor.addEventListener('click',e=>{
    const preset=e.target.closest('[data-preset]');
    if(!preset)return;
    [fields.arrival.value,fields.departure.value]=preset.dataset.preset.split(',');
    if(fields.capacity.value==='-1')fields.capacity.value=1;
    summary();
  });
  editor.addEventListener('submit',event=>{
    event.preventDefault();
    const capacity=Number(fields.capacity.value);
    const rule=capacity===-1?null:{capacity,arrival:fields.arrival.value,departure:fields.departure.value};
    if(rule&&!diary.valid(rule)){
      feedback.textContent=t('A saída precisa ser depois da entrada.','Pick-up must be after drop-off.');
      return;
    }
    try{
      const list=dates();
      if(!diary.saveDates(list,rule)){
        feedback.textContent=t('Há uma data passada ou uma reserva confirmada incompatível. Nenhum dia foi alterado.',
          'A date is in the past or conflicts with a confirmed booking. No dates changed.');
        return;
      }
      refresh();
      window.dispatchEvent(new Event('availabilitychange'));
      feedback.textContent=(list.length>1?t('Quatro datas salvas.','Four dates saved.'):t('Dia salvo.','Day saved.'))+
        t(' Calendário das famílias atualizado.',' Family calendar updated.');
    }catch{feedback.textContent=demo.problem}
  });
  function refresh(){
    if(editing<dateOf())editing=firstOpen(dateOf());
    manage.go(editing);
    select(editing);
  }
  return {create,refresh,current:()=>editing};
})();
