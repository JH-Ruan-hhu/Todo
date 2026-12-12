// Added to the recovered module so view and filtering state stay in one owner.
let todoBrowsing={pages:{}}, todoLoaded=false, todoRendering=false, todoViewKey='', todoSaveTimer;
const todoOriginalRender=K, todoOriginalSwitch=Xn, todoOriginalSettings=Vt;
const todoKey=()=>todoTrash?'trash':z+':'+(H??'all');
const todoVisible=()=>I.clientHeight>0&&I.getClientRects().length>0;
function todoAnchor(){
  const top=I.getBoundingClientRect().top, rows=[...I.querySelectorAll('[data-id]')];
  const i=rows.findIndex(el=>el.getBoundingClientRect().bottom>top+1), row=rows[i];
  return {top:I.scrollTop,id:row?.dataset.id,offset:row?row.getBoundingClientRect().top-top:0,neighbors:rows.slice(Math.max(0,i),i+5).map(el=>el.dataset.id)};
}
function todoRemember(){if(todoLoaded&&!todoRendering&&todoVisible())todoBrowsing.pages[todoViewKey||todoKey()]=todoAnchor();}
function todoRestore(){
  if(!todoLoaded||!todoVisible())return;const saved=todoBrowsing.pages[todoKey()];if(!saved){I.scrollTop=0;return;}
  if(saved.id)todoEnsureVirtualTask(saved.id);
  const find=id=>id&&I.querySelector('[data-id="'+CSS.escape(id)+'"]');
  const row=find(saved.id)||(saved.neighbors||[]).map(find).find(Boolean);
  I.scrollTop=Number.isFinite(saved.top)?saved.top:0;
  if(row)I.scrollTop+=row.getBoundingClientRect().top-I.getBoundingClientRect().top-(saved.offset||0);
}
function todoCapture(){todoRemember();return {...todoBrowsing,view:z,filter:H,trash:todoTrash};}
function todoSave(){clearTimeout(todoSaveTimer);todoSaveTimer=setTimeout(()=>t('save_browser_state',{state:todoCapture()}).catch(()=>{}),250);}
K=function(){
  const focus=document.activeElement,child=focus?.matches('.todo-subtask-title')?focus.closest('.todo-subtask'):null;
  const childId=child?.dataset.subtaskId,parentId=child?.closest('.todo-subtasks')?.dataset.parentId;
  if(todoViewKey===todoKey())todoRemember();todoRendering=true;
  try{
    todoResetDueClock();todoStopVirtual();todoOriginalRender();todoRenderSubtasks();todoViewKey=todoKey();todoRestore();
    if(childId&&parentId)todoTaskRow(parentId)?.querySelector('[data-subtask-id="'+CSS.escape(childId)+'"] .todo-subtask-title')?.focus({preventScroll:true});
  }finally{todoRendering=false;}
};
Xn=async function(...args){await todoCommitSubEditor();todoRemember();const wasTrash=todoTrash;todoTrash=false;todoTrashRows=[];await todoOriginalSwitch(...args);if(wasTrash&&todoViewKey==="trash")K();todoSave();};
Vt=function(options){
  const cleanup=todoOriginalSettings(options), anchor=pt.children[pt.children.length-2];
  const startupRow=[...pt.querySelectorAll('.settings-row')].find(row=>row.querySelector('.settings-row__title')?.textContent==='开机自启');
  if(startupRow)startupRow.querySelector('.settings-row__text').append(F('div','settings-row__hint','登录后延迟 15 秒启动'));
  const dataButton=F('button','settings-about__check','打开数据目录');dataButton.type='button';dataButton.addEventListener('click',()=>t('open_data_directory').catch(error=>Q(String(error))));
  for(const node of Mt('数据',[Nt('任务与设置',dataButton)]))pt.insertBefore(node,anchor);
  const trashButton=F('button','settings-about__check todo-trash-open','查看');trashButton.type='button';trashButton.addEventListener('click',()=>window.todoOpenTrash().catch(error=>Q(String(error))));
  pt.insertBefore(Nt('回收站',trashButton),anchor);
  const altTab=Pt(todoNativeSettings.hide_from_alt_tab===true,'在 Alt + Tab 中隐藏',async on=>{
    altTab.el.disabled=true;
    try{const saved=await t('set_hide_from_alt_tab',{on});todoNativeSettings.hide_from_alt_tab=saved;altTab.set(saved);}catch(error){Q(String(error));}finally{altTab.el.disabled=false;}
  });
  for(const node of Mt('窗口',[Nt('在 Alt + Tab 中隐藏',altTab.el)]))pt.insertBefore(node,anchor);
  const setting=(name,key,choices,fallback)=>{
    const select=F('select','todo-setting-select');select.setAttribute('aria-label',name);
    for(const [value,label]of choices){const option=F('option','',label);option.value=String(value);select.append(option);}
    const saved=todoNativeSettings[key];select.value=String(choices.some(([value])=>value===saved)?saved:fallback);
    select.addEventListener('change',async()=>{select.disabled=true;const prior=todoNativeSettings[key]??fallback;try{todoNativeSettings=await t('set_setting',{key,value:Number(select.value)});}catch(error){select.value=String(prior);Q(String(error));}finally{select.disabled=false;}});
    return Nt(name,select);
  };
  for(const node of Mt('贴边交互',[
    setting('展开延迟','edge_reveal_delay_ms',[[0,'0 ms'],[50,'50 ms'],[100,'100 ms'],[200,'200 ms']],0),
    setting('隐藏延迟','edge_hide_delay_ms',[[0,'0 秒'],[300,'0.3 秒'],[500,'0.5 秒'],[1000,'1 秒'],[2000,'2 秒'],[3000,'3 秒']],300),
    setting('动画时长','edge_animation_ms',[[-1,'默认（133 / 167 ms）'],[0,'关闭'],[80,'80 ms'],[120,'120 ms'],[160,'160 ms'],[180,'180 ms'],[200,'200 ms']],-1),
  ]))pt.insertBefore(node,anchor);
  const avoid=Pt(todoNativeSettings.fullscreen_avoid!==false,'全屏时自动避让',async on=>{try{todoNativeSettings=await t('set_setting',{key:'fullscreen_avoid',value:on});avoid.set(on);}catch(e){Q(String(e));}});
  const quiet=Pt(todoNativeSettings.dnd===true,'勿扰模式',async on=>{try{quiet.set(await t('set_dnd',{on}));}catch(e){Q(String(e));}});
  const blacklist=F('input','todo-blacklist');blacklist.type='text';blacklist.setAttribute('aria-label','不显示 Todo 的应用');blacklist.placeholder='game.exe, example.exe';blacklist.value=(todoNativeSettings.app_blacklist||[]).join(', ');
  blacklist.addEventListener('change',async()=>{try{todoNativeSettings=await t('set_setting',{key:'app_blacklist',value:blacklist.value.split(/[,，;；\n]/).map(s=>s.trim()).filter(Boolean)});}catch(e){Q(String(e));}});
  const listrow=Nt('不显示 Todo 的应用',null,'填写进程名，以逗号分隔。应用在前台时暂停贴边唤醒。');listrow.classList.add('is-stacked');listrow.append(blacklist);
  for(const node of Mt('游戏与全屏',[Nt('全屏时自动避让',avoid.el),Nt('勿扰模式',quiet.el,'Ctrl + Alt + D'),listrow]))pt.insertBefore(node,anchor);
  const off=o('dnd-changed',event=>quiet.set(event.payload));return()=>{cleanup();off.then(fn=>fn());};
};
let todoNativeSettings={};
let todoPendingNotificationTask;
async function todoOpenNotificationTask(id,subtaskId){
  if(!todoLoaded){todoPendingNotificationTask={id,subtaskId};return;}
  Ut();
  await Xn('todo',null);
  if (todoTaskDirty || todoTaskRefreshing) await todoRefreshTasks();
  if (subtaskId && todoFind(id)?.subtasks_expanded !== true)
    await todoSubMutate('set_subtasks_expanded',{id,expanded:true});
  q(id);
  const row=I.querySelector('[data-id="'+CSS.escape(id)+'"]');if(row)row.scrollIntoView({block:'center'});
  if(subtaskId){const child=row?.querySelector('[data-subtask-id="'+CSS.escape(subtaskId)+'"] .todo-subtask-title');child?.focus({preventScroll:true});child?.scrollIntoView({block:'nearest'});}
  todoRemember();todoSave();
}
o('notification-open-task',event=>{todoOpenNotificationTask(event.payload.id,event.payload.subtaskId).catch(error=>Q(String(error)));});
async function todoLoadBrowsing(){
  const [saved,settings]=await Promise.all([t('get_browser_state'),E.settings()]);todoNativeSettings=settings;
  if(saved&&typeof saved==='object')todoBrowsing={...saved,pages:saved.pages||{}};
  if(saved?.view===z)H=saved.filter??null;todoLoaded=true;
  if(saved?.trash===true){todoTrashRows=await t('list_deleted_tasks');todoTrash=true;}
  window.todoCaptureState=todoCapture;
  window.todoSnapshotState=()=>({browser:todoCapture(),draft:tr?(L.value?{text:L.value,quadrant:Qn,due_override:pr,due_dismissed:mr}:{}):null});
  I.addEventListener('scroll',()=>{todoRemember();todoSave();},{passive:true});
  for(const event of ['window-hiding','window-hidden','window-away'])o(event,()=>{todoRemember();todoSave();});
  o('window-revealed',()=>todoRestore());
  o('dnd-changed',event=>{todoNativeSettings.dnd=event.payload;});
  const close=Ut;Ut=function(){close();todoRestore();};
  document.fonts.ready.then(()=>{todoRestore();todoSave();});
  if(todoPendingNotificationTask){const pending=todoPendingNotificationTask;todoPendingNotificationTask=null;await todoOpenNotificationTask(pending.id,pending.subtaskId);}
  // Native hit testing is initiated by these narrow handles; list controls stay usable.
  for(const [name,hit]of [['n',12],['s',15],['w',10],['e',11],['nw',13],['ne',14],['sw',16],['se',17]]){
    const handle=F('div','todo-resize todo-resize-'+name);handle.setAttribute('aria-hidden','true');
    handle.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();event.stopPropagation();t('resize_window',{hit}).catch(e=>Q(String(e)));});document.body.append(handle);
  }
}
