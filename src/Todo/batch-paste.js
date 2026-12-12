// Only the main task input owns multi-line paste. A cancelled dialog leaves
// the input, its draft and the current selection untouched.
function todoPasteLines(raw) {
  return raw.split(/\r\n?|\n/).map(line => line.trim()
    .replace(/^(?:(?:[-*+•·▪◦●–—]\s+)|(?:[（(]\d+[）)]\s*)|(?:\d+[、)）]\s*)|(?:\d+[.．](?!\d)\s*)|(?:[一二三四五六七八九十]+、\s*))/, '')
    .replace(/^\[[xX ]\]\s*/, '').trim()).filter(Boolean);
}

L.addEventListener('paste',event=>{
  const raw=event.clipboardData?.getData('text/plain')||'';
  const lines=todoPasteLines(raw);
  if (lines.length<2 || todoConfirmOpen) return;
  event.preventDefault();
  const dialog=F('dialog','todo-sub-confirm todo-paste');
  dialog.setAttribute('aria-label','批量粘贴');
  const heading=F('strong','','粘贴 '+lines.length+' 条任务');
  const preview=F('div','todo-paste-preview');
  for(const line of lines.slice(0,3)) preview.append(F('div','',line));
  if(lines.length>3) preview.append(F('div','','…'));
  const title=F('input','todo-paste-parent');
  title.placeholder='主任务名称';
  title.setAttribute('aria-label','主任务名称');
  title.value=L.value.trim();
  const error=F('div','todo-paste-error');
  error.setAttribute('role','alert');
  let busy=false;
  function button(label,run){
    const el=F('button','',label);el.type='button';
    el.addEventListener('click',()=>{if(!busy)run();});
    return el;
  }
  async function save(mode){
    if(mode==='children'&&!title.value.trim()){
      error.textContent='请填写主任务名称';title.focus();return;
    }
    busy=true;
    const existing=L.value;
    const quadrant=U?0:er();
    const controls=[...dialog.querySelectorAll('button,input')];
    for(const el of controls) el.disabled=true;
    try{
      R=await t('create_batch',{mode,quadrant,title:title.value.trim(),lines:mode==='single'?[raw]:lines});
    }catch(ex){
      error.textContent=String(ex);
      for(const el of controls) el.disabled=false;
      busy=false;return;
    }
    if(mode==='children' && title.value.trim()===existing.trim()){
      L.value='';vr();or();ir();
    }
    if(H!==null && H!==quadrant) H=null;
    closePaste();K();
    Nr(mode==='tasks'?'已添加 '+lines.length+' 条任务':mode==='children'?'已添加主任务和 '+lines.length+' 条子任务':'已保留为一条任务');
  }
  dialog.append(heading,preview,button('创建 '+lines.length+' 条独立任务',()=>save('tasks')),
    title,button('创建主任务及 '+lines.length+' 条子任务',()=>save('children')),
    button('保留为一条文本',()=>save('single')),error,button('取消',closePaste));
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.target===title && e.key==='Enter' && !e.isComposing && !busy){e.preventDefault();save('children');}
  });
  function closePaste(){
    if(!dialog.isConnected) return;
    if(dialog.open) dialog.close();
    dialog.remove();todoConfirmOpen=false;todoSubHold();L.focus({preventScroll:true});
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy)closePaste();});
  dialog.addEventListener('close',closePaste,{once:true});
  document.body.append(dialog);todoConfirmOpen=true;todoSubHold();dialog.showModal();
});
