const reports=(()=>{
  const $=s=>document.querySelector(s);
  const {pt}=demo;
  const t=(br,en)=>pt?br:en;
  const {cost,gbp,hours,duration,format,shift,month,dateOf}=diary;
  const ref=$('#reference'),dash=$('#dashboard');
  const estimate=$('#estimate'),fields=estimate.elements;
  let mode='week',snapshot;
  ref.value=dateOf();
  const cols=pt?['Data','Consultas','Sugestões','Vagas totais','Confirmadas','Livres','Minutos','Estimativa (GBP)','Presenças','Faltas','Recebido (GBP)','Acima da capacidade']:
    ['Date','Enquiries','Suggestions','Total places','Confirmed','Available','Minutes','Estimate (GBP)','Present','Absent','Paid (GBP)','Over capacity'];
  const stat=(label,value)=>`<div><dt>${label}</dt><dd>${value}</dd></div>`;
  function quote(){
    const result=$('#quote');
    const s={arrival:fields.arrival.value,departure:fields.departure.value};
    const days=estimate.querySelectorAll('[name=day]:checked').length;
    if(!diary.valid(s)||!estimate.checkValidity()||!days){
      result.textContent=t('Confira os dias, horários e valores.','Check your days, times and rates.');
      return;
    }
    const weeks=Number(fields.weeks.value);
    const hourly=Math.round(Number(fields.hourly.value)*100),daily=Math.round(Number(fields.daily.value)*100);
    const perDay=cost(s,hourly,daily);
    result.innerHTML=`<dl>${stat(t('Por dia','Per day'),gbp(perDay))}
      ${stat(t('Por semana','Per week'),gbp(days*perDay))}
      ${stat(t('Horas por semana','Weekly hours'),hours(days*duration(s)))}
      ${stat(t('Total de horas','Total hours'),hours(days*weeks*duration(s)))}
      ${stat(weeks+' '+(weeks===1?t('semana','week'):t('semanas','weeks')),gbp(days*weeks*perDay))}</dl>`;
  }
  estimate.addEventListener('input',quote);
  estimate.addEventListener('submit',e=>e.preventDefault());
  estimate.addEventListener('reset',()=>queueMicrotask(quote));
  quote();
  function bars(rows){
    const max=Math.max(1,...rows.map(r=>Math.max(r.capacity,r.booked)));
    const groups=rows.map((r,i)=>{
      const label=format(r.date,{day:'numeric',month:'short'});
      const caption=rows.length>7?(i%5===0?i+1:''):format(r.date,{weekday:'short'});
      const info=label+' · '+t('Confirmadas','Confirmed')+' '+r.booked+' · '+t('Livres','Free')+' '+r.free;
      return `<button type="button" class="bar" data-date="${r.date}" title="${info}" aria-label="${info}">
        <span class="tower"><b>${r.extra?'+'+r.extra:r.capacity||''}</b>
          <i class="unfilled" data-size="${100*r.free/max}"></i>
          <i class="taken" data-size="${100*r.booked/max}"></i>
        </span><small>${caption}</small></button>`;
    }).join('');
    return `<div class="histogram ${mode}">${groups}</div>
      <div class="key"><span class="used">${t('Confirmadas','Confirmed')}</span>
      <span class="remaining">${t('Livres','Available')}</span></div>`;
  }
  function ring(status,total){
    let start=0;
    const arcs=status.map((n,i)=>{
      const share=total?n*100/total:0;
      const result=`<circle cx="64" cy="64" r="52" pathLength="100" stroke-dasharray="${share} ${100-share}" stroke-dashoffset="${-start}" class="slice c${i}"/>`;
      start+=share;
      return result;
    }).join('');
    return `<div class="distribution"><div class="ring">
      <svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="52"/>${arcs}</svg>
      <strong>${total}</strong></div>
      <dl>${status.map((n,i)=>`<div class="c${i}"><dt>${demo.statuses[i]}</dt><dd>${n}</dd></div>`).join('')}</dl>
    </div>`;
  }
  function activity(rows){
    const max=Math.max(1,...rows.map(r=>r.enquiries.length+r.suggestions));
    const points=rows.map((r,i)=>[rows.length===1?150:6+i*288/(rows.length-1),94-83*(r.enquiries.length+r.suggestions)/max]);
    const line=points.map(([x,y])=>x+','+y).join(' ');
    const label=rows.map(r=>format(r.date,{day:'numeric',month:'short'})+' '+(r.enquiries.length+r.suggestions)).join(', ');
    return `<svg class="trend" viewBox="0 0 300 100" role="img" aria-label="${label}">
      <path d="M5 11H295 M5 52H295 M5 94H295" stroke="#c9dbd6" stroke-dasharray="3 4"/>
      <polygon points="6,94 ${line} 294,94" fill="#e2f4ef"/>
      <polyline points="${line}" fill="none" stroke="#007970" stroke-width="2.5" stroke-linejoin="round"/>
      ${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3" fill="#075d56">
        <title>${format(rows[i].date)} · ${rows[i].enquiries.length+rows[i].suggestions}</title></circle>`).join('')}
      </svg><div class="chosen"><small>${format(rows[0].date)}</small><strong>${max>1||rows.some(r=>r.enquiries.length+r.suggestions)?t('Pico de ','Peak of ')+max:'0'}</strong>
      <small>${rows.length>1?format(rows.at(-1).date):''}</small></div>`;
  }
  function draw(){
    const {rows,status,count,messages}=snapshot=diary.report(ref.value||dateOf(),mode);
    const from=rows[0].date,end=rows.at(-1).date;
    const title=mode==='month'?demo.monthLabel(from.slice(0,7)):
      (mode==='week'?format(from,{day:'numeric',month:'short'})+' – ':'')+format(end,{day:'numeric',month:'short',year:'numeric'});
    const capacity=count('capacity'),booked=count('booked');
    const share=capacity?Math.round(100*booked/capacity)+'%':'—';
    dash.innerHTML=`<h3 aria-live="polite">${title}</h3>
      <dl class="stats">${stat(t('Consultas','Enquiries'),messages)}
      ${stat(t('Sugestões','Suggestions'),count('suggestions'))}
      ${stat(t('Ocupação','Occupancy'),share)}
      ${stat(t('Horas confirmadas','Confirmed hours'),hours(count('minutes')))}
      ${stat(t('Valor estimado','Estimated fees'),gbp(count('fees')))}</dl>
      <dl class="checkins">${stat(t('Presenças','Present'),count('present'))}
        ${stat(t('Faltas','Absent'),count('absent'))}
        ${stat(t('Recebido','Paid'),gbp(count('paid')))}
        ${count('extra')?stat(t('Acima da capacidade','Over capacity'),count('extra')):''}</dl>
      <div class="plots">
        <section class="sheet"><h4>${t('Vagas por dia','Places by day')}</h4>
        <p>${booked} ${t('de','of')} ${capacity} ${t('vagas ocupadas','places booked')}</p>
        ${bars(rows)}
        ${mode==='day'?'':'<p class="help">'+t('Toque em uma barra para abrir o dia.','Select a bar to see that day.')+'</p>'}</section>
        <section class="sheet"><h4>${t('Situação das consultas','Enquiry status')}</h4>
        ${ring(status,messages)}</section>
        <section class="sheet"><h4>${t('Consultas e sugestões recebidas','Enquiries and suggestions received')}</h4>
        ${activity(rows)}</section>
        <section class="sheet"><h4>${t('Horas por dia da semana','Hours by weekday')}</h4>
        <p>${t('Somente atendimentos confirmados','Confirmed bookings only')}</p>
        ${demo.labels.map((name,i)=>{
          const minutes=diary.total(rows.filter(r=>diary.dow(r.date)===i),r=>r.minutes);
          return `<div class="hours-row"><span>${name}</span><div><i data-width="${100*minutes/(count('minutes')||1)}"></i></div><b>${hours(minutes)}</b></div>`;
        }).join('')}</section></div>`;
    for(const el of dash.querySelectorAll('[data-size]'))el.style.height=el.dataset.size+'%';
    for(const el of dash.querySelectorAll('[data-width]'))el.style.width=el.dataset.width+'%';
    for(const btn of document.querySelectorAll('[data-range]'))btn.setAttribute('aria-pressed',btn.dataset.range===mode);
  }
  dash.addEventListener('click',e=>{
    const day=e.target.closest('[data-date]');
    if(!day)return;
    ref.value=day.dataset.date;mode='day';draw();
    ref.focus({preventScroll:true});
  });
  for(const btn of document.querySelectorAll('[data-range]'))btn.onclick=()=>{mode=btn.dataset.range;draw()};
  for(const btn of document.querySelectorAll('[data-step]'))btn.onclick=()=>{
    const step=Number(btn.dataset.step),d=ref.value||dateOf();
    ref.value=mode==='month'?month(d,step):shift(d,mode==='week'?7*step:step);
    draw();
  };
  ref.onchange=()=>{if(!ref.value)ref.value=dateOf();draw()};
  $('#now').onclick=()=>{ref.value=dateOf();draw()};
  $('#print-report').onclick=()=>window.print();
  $('#export-csv').onclick=()=>{
    const rows=snapshot.rows;
    const records=[cols,...rows.map(r=>[r.date,r.enquiries.length,r.suggestions,r.capacity,r.booked,r.free,r.minutes,(r.fees/100).toFixed(2),r.present,r.absent,(r.paid/100).toFixed(2),r.extra])];
    const csv='\uFEFF'+records.map(row=>row.join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    a.download=`maria-silva-${rows[0].date}-${rows.at(-1).date}.csv`;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  return {draw};
})();
