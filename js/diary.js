// Dates are London civil dates. Adding days in UTC avoids DST gaps.
const diary=(()=>{
  const {pt,weekdays}=demo;
  const lang=document.documentElement.lang;
  const prefix='mariasilva:demo:';
  const money=new Intl.NumberFormat(lang,{style:'currency',currency:'GBP'});
  const gbp=pence=>money.format(pence/100);
  const london=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Europe/London'});
  function dateOf(ms=Date.now()){
    const {year,month,day}=Object.fromEntries(london.formatToParts(ms).map(p=>[p.type,p.value]));
    return `${year}-${month}-${day}`;
  }
  const utc=d=>new Date(d+'T12:00:00Z');
  const iso=date=>date.toISOString().slice(0,10);
  const shift=(d,n)=>{const t=utc(d);t.setUTCDate(t.getUTCDate()+n);return iso(t)};
  const month=(d,n=0)=>{const t=utc(d);t.setUTCMonth(t.getUTCMonth()+n,1);return iso(t)};
  const dow=d=>(utc(d).getUTCDay()+6)%7;
  const dayName=d=>weekdays[dow(d)];
  const firstOpen=d=>dayName(d)?d:shift(d,7-dow(d));
  const format=(d,opts={weekday:'short',day:'numeric',month:'short'})=>
    new Intl.DateTimeFormat(lang,{...opts,timeZone:'UTC'}).format(utc(d));
  const read=(key,def)=>JSON.parse(localStorage.getItem(prefix+key)??'null')??def;
  const write=(key,value)=>localStorage.setItem(prefix+key,JSON.stringify(value));
  const identifier=()=>crypto.randomUUID?.()??crypto.getRandomValues(new Uint32Array(4)).join('-');
  const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
  const duration=s=>mins(s.departure)-mins(s.arrival);
  const hours=m=>Math.floor(m/60)+'h'+(m%60?' '+(m%60)+'min':'');
  const cost=(s,hourly=950,daily=9000)=>duration(s)===570?daily:Math.round(duration(s)*hourly/60);
  const total=(rows,fn)=>rows.reduce((sum,r)=>sum+fn(r),0);
  const valid=s=>/^(0[89]|1[0-7]):[0-5]\d$/.test(s.arrival)&&/^(0[89]|1[0-7]):[0-5]\d$/.test(s.departure)
    &&s.arrival<s.departure&&s.departure<='17:30';
  const within=(s,slot)=>valid(s)&&slot&&s.arrival>=slot.arrival&&s.departure<=slot.departure;
  const conflict=pt?'Confira as vagas e os horários destas datas.':'Check the available places and times for these dates.';
  function example(date){
    if(!dayName(date))return null;
    const thursday=dow(date)===3;
    return {arrival:'08:00',departure:thursday?'13:00':'17:30',
      capacity:thursday&&utc(date).getUTCDate()<=14?0:[2,2,1,1][dow(date)]};
  }
  function schedule(requests=demo.list(),except=''){
    const settings=read('slots',{});
    const booked=new Map();
    for(const row of requests){
      if(row.id===except||row.status!==4)continue;
      for(const s of row.sessions||[]){
        if(!booked.has(s.date))booked.set(s.date,[]);
        booked.get(s.date).push({...s,id:row.id,name:row.name});
      }
    }
    return date=>{
      const slot=Object.hasOwn(settings,date)?settings[date]:example(date);
      const bookings=booked.get(date)||[];
      return {slot,bookings,left:Math.max(0,(slot?.capacity||0)-bookings.length)};
    };
  }
  function saveDates(dates,rule){
    const current=schedule(),settings=read('slots',{});
    if(rule&&(!valid(rule)||!Number.isInteger(rule.capacity)||rule.capacity<0||rule.capacity>6))return false;
    for(const d of dates){
      const {bookings}=current(d);
      if(!dayName(d)||d<dateOf()||bookings.length>(rule?.capacity||0)||bookings.some(s=>!within(s,rule)))return false;
      settings[d]=rule;
    }
    write('slots',settings);
    return true;
  }
  function check(sessions,except=''){
    const state=schedule(demo.list(),except);
    if(!sessions?.length||new Set(sessions.map(s=>s.date)).size!==sessions.length)return 'invalid';
    let wait=false;
    for(const s of sessions){
      const {slot,left}=state(s.date);
      if(s.date<dateOf()||!within(s,slot))return 'invalid';
      if(!left)wait=true;
    }
    return wait?'wait':'ok';
  }
  const ideas=()=>read('ideas',[]);
  const categories=pt?['Atividades','Espaço','Horários','Comunicação','Outra ideia']:
    ['Activities','Play space','Opening hours','Communication','Other'];
  const stages=pt?['Nova','Em análise','Concluída']:['New','In review','Done'];
  const ideaUpdate=(id,patch)=>write('ideas',ideas().flatMap(s=>s.id!==id?[s]:patch?[{...s,...patch}]:[]));
  function period(d,kind){
    const start=kind==='month'?month(d):kind==='week'?shift(d,-dow(d)):d;
    const end=kind==='month'?month(start,1):shift(start,kind==='week'?7:1);
    const days=[];
    for(let day=start;day<end;day=shift(day,1))days.push(day);
    return days;
  }
  function report(d,kind){
    const days=period(d,kind), all=demo.list(),notes=ideas(),state=schedule(all);
    const rows=days.map(date=>{
      const {slot,bookings,left}=state(date);
      const enquiries=all.filter(r=>dateOf(r.created)===date);
      const suggestions=notes.filter(r=>dateOf(r.created)===date).length;
      return {date,enquiries,suggestions,capacity:slot?.capacity||0,free:left,booked:bookings.length,
        minutes:total(bookings,duration),fees:total(bookings,s=>cost(s))};
    });
    const count=key=>total(rows,v=>v[key]);
    const messages=rows.flatMap(r=>r.enquiries);
    const status=demo.statuses.map((_,index)=>messages.filter(r=>r.status===index).length);
    return {rows,status,count,messages:messages.length};
  }
  return {dateOf,shift,month,dow,dayName,firstOpen,format,read,write,identifier,duration,hours,cost,gbp,
    valid,total,within,schedule,saveDates,check,conflict,ideas,categories,stages,ideaUpdate,period,report};
})();
