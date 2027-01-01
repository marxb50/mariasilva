(() => {
  const $ = selector => document.querySelector(selector);
  const form = $('#enquiry'), submit = $('#enquiry button[type="submit"]');
  const error = $('#form-error'), thanks = $('#thanks'), draft = $('#draft');
  const labels = form.dataset, caption = submit.querySelector('span');
  const server = document.body.hasAttribute('data-inbox');
  const mail = labels.email;
  if(!server){
    caption.textContent = labels.draft;
    $('.static-note').hidden=false;
  }
  async function copy(text, target, done) {
    try {
      await navigator.clipboard.writeText(text);
      const before = target.textContent;
      target.textContent=done;
      setTimeout(()=>target.textContent=before,2100);
    } catch {
      const range = document.createRange();
      const source = target=== $('#copied') ? $('address a') : $('#draft textarea');
      if (source.select) source.select();
      else {
        range.selectNodeContents(source);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }
  }
  $('#copy').onclick=()=>copy(mail,$('#copied'),$('#copied').dataset.message);
  $('#draft button').onclick=e=>copy($('#draft textarea').value,e.currentTarget,e.currentTarget.dataset.done);
  function openDraft(data){
    const title = data.lang==='pt-BR'?'Consulta sobre vagas':'Childcare enquiry';
    const info = [data.days.join(', '),data.start].filter(Boolean).join(' · ');
    const body = [data.message,info,data.name,data.email].filter(Boolean).join('\n\n');
    draft.hidden=false;
    $('#draft textarea').value=body;
    location.href='mailto:'+mail+'?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(body);
  }
  form.addEventListener('input',()=>{error.textContent='';draft.hidden=true});
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const fd = new FormData(form);
    const data = {...Object.fromEntries(fd),days:fd.getAll('days')};
    if(!data.name.trim()||!data.message.trim()||!/^\S+@[^@\s]+\.[^@\s]+$/.test(data.email)){
      error.textContent=labels.invalid;
      return;
    }
    if(!server){openDraft(data);return}
    const normal=caption.textContent;
    submit.disabled=true;caption.textContent=labels.sending;error.textContent='';
    try{
      const response=await fetch(form.action,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(data),signal:AbortSignal.timeout(10000)
      });
      if(response.status===201 && (await response.json()).saved===true){
        form.reset(); form.hidden=true; thanks.hidden=false; thanks.focus();
      }else{
        error.textContent=response.status===429?labels.rate:response.status===400?labels.invalid:labels.error;
      }
    }catch{error.textContent=labels.error}
    finally{submit.disabled=false;caption.textContent=normal}
  });
  $('#thanks button').onclick=()=>{
    thanks.hidden=true;form.hidden=false;form.elements.name.focus();
  };
})();
