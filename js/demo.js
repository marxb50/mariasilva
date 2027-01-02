// Browser-only demo. Never read from the operational inbox or send contact details.
const demo = (() => {
  const pt = document.documentElement.lang === 'pt-BR';
  const key = 'mariasilva:demo:requests:1';
  const weekdays = ['Mon','Tue','Wed','Thu'];
  const labels = pt ? ['Segunda','Terça','Quarta','Quinta'] : ['Monday','Tuesday','Wednesday','Thursday'];
  const statuses = pt ? ['Nova','Em conversa','Respondida','Em espera','Confirmada'] : ['New','In discussion','Replied','Waiting list','Confirmed'];
  const problem = pt
    ? 'Não foi possível salvar aqui. Verifique se o navegador permite o armazenamento local.'
    : 'Unable to save here. Check that your browser allows local storage.';

  const samples = [
    {id:'sample-1',name:'Alice Bennett',email:'alice@example.com',days:['Mon','Wed','Thu'],
      arrival:'08:30',departure:'16:30',status:0,
      message:pt?'Gostaríamos de conhecer o espaço. Podemos marcar uma visita na quarta à tarde?':
        'We’d love to have a look around. Could we visit on Wednesday afternoon?'},
    {id:'sample-2',name:'Lucas Alves',email:'lucas@example.com',days:['Tue','Thu'],
      arrival:'09:00',departure:'13:30',status:1,
      message:pt?'Buscamos duas manhãs por semana. Como funcionam os primeiros dias de adaptação?':
        'We’re looking for two mornings a week. How do settling-in sessions work?'},
    {id:'sample-3',name:'Nadia Shah',email:'nadia@example.com',days:['Mon','Tue','Wed','Thu'],
      arrival:'08:00',departure:'17:30',status:2,
      message:pt?'Obrigada pelas informações sobre a rotina. Podemos conversar sobre as refeições?':
        'Thanks for explaining the daily routine. Could we have a chat about meals?'}
  ];
  function minutes(value){
    const [hours,mins] = value.split(':').map(Number);
    return hours * 60 + mins;
  }
  function weekly({arrival,departure,days}){
    const total = (minutes(departure)-minutes(arrival))*days.length;
    const h = Math.floor(total/60);
    const m = total%60;
    return h+'h'+(m?' '+m+'min':'')+(pt?' por semana':' per week');
  }
  const london=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'numeric',timeZone:'Europe/London'});
  const {month,year}=Object.fromEntries(london.formatToParts(new Date()).map(part=>[part.type,Number(part.value)]));
  const monthFormat=new Intl.DateTimeFormat(document.documentElement.lang,{month:'long',year:'numeric',timeZone:'UTC'});
  const monthLabel=value=>monthFormat.format(new Date(value+'-01T00:00Z'));
  function nextMonth(offset=1){
    return new Date(Date.UTC(year,month-1+offset,1)).toISOString().slice(0,7);
  }
  function read(){
    const list=JSON.parse(localStorage.getItem(key) || '[]');
    if(!Array.isArray(list))throw new Error(problem);
    return list;
  }
  function list(){
    const saved=read();
    const stampKey=key+':examples';
    let stamp=Number(localStorage.getItem(stampKey));
    if(!stamp){
      stamp=Date.now();
      localStorage.setItem(stampKey,String(stamp));
    }
    const examples=samples.map((sample,i)=>{
      const change=saved.find(row=>row.id===sample.id);
      return {...sample,created:stamp-i*86400000,start:nextMonth(i+1),status:change?.status??sample.status,deleted:change?.deleted};
    });
    return [...saved.filter(row=>!row.id.startsWith('sample-')), ...examples.filter(row=>!row.deleted)];
  }
  function save(row){
    const saved=read().filter(entry=>entry.id!==row.id);
    saved.unshift(row);
    localStorage.setItem(key,JSON.stringify(saved));
  }
  function update(row,changes){
    if(row.id.startsWith('sample-')){
      save({id:row.id,...changes});
      return;
    }
    const saved=read();
    const index=saved.findIndex(entry=>entry.id===row.id);
    if(index<0)return;
    if(changes.deleted)saved.splice(index,1);
    else Object.assign(saved[index],changes);
    localStorage.setItem(key,JSON.stringify(saved));
  }
  function restore(){
    const tests=read().filter(row=>!row.id.startsWith('sample-'));
    localStorage.setItem(key,JSON.stringify(tests));
  }
  return {pt,key,weekdays,labels,statuses,problem,weekly,nextMonth,monthLabel,list,save,update,restore};
})();
