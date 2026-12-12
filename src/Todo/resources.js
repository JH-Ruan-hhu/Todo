// Input/state events replace the recovered 150 ms polling loop. Timers only
// exist for a pending click-away grace period or the next visible minute.
let todoBackground=document.hidden,todoHoldQueued=false,todoHoldTimer=0,todoMinuteTimer=0,todoTemporaryHold=false;
let todoTaskDirty=false,todoTaskRefreshing=false,todoTaskRefreshTimer=0,todoLastMinuteKey='';
function todoHoldUpdate(){
  todoHoldQueued=false;clearTimeout(todoHoldTimer);todoHoldTimer=0;if(todoBackground)return;
  const reason=ni();if(reason!==ri){ri=reason;E.setEdgeHold(reason!==null,reason).catch(()=>{});}
  const temporary=ei||ve()||Fi()||!!I.querySelector(tn),now=performance.now();
  if(temporary||todoTemporaryHold!==temporary)ai=now;todoTemporaryHold=temporary;
  const held=temporary||now-ai<300;
  if(held!==ii){ii=held;E.setClickAwayHold(held).catch(()=>{});}
  if(held&&!temporary)todoHoldTimer=setTimeout(todoHoldUpdate,Math.max(1,301-(now-ai)));
  if(todoTaskDirty&&!V&&!ve())todoQueueTaskRefresh();
  if(!V)todoQueueVirtual();
}
function todoQueueHold(){if(!todoHoldQueued&&!todoBackground){todoHoldQueued=true;queueMicrotask(todoHoldUpdate);}}
function todoTasksChanged(){todoTaskDirty=true;todoQueueTaskRefresh();}
function todoQueueTaskRefresh(){if(!todoBackground&&!todoTaskRefreshing&&!todoTaskRefreshTimer&&!V&&!ve())todoTaskRefreshTimer=setTimeout(todoRefreshTasks,0);}
async function todoRefreshTasks(){
  todoTaskRefreshTimer=0;if(todoBackground||!todoTaskDirty||todoTaskRefreshing||V||ve())return;
  todoTaskRefreshing=true;todoTaskDirty=false;
  try{R=await E.list();if(!todoBackground&&!V&&!ve())K();else todoTaskDirty=true;}catch(error){Q(String(error));}
  finally{todoTaskRefreshing=false;if(todoTaskDirty)todoQueueTaskRefresh();}
}
function todoMinuteKey(){return new Date().toDateString()+':'+R.filter(row=>row.status==='todo'&&row.due_at&&new Date(row.due_at)<new Date()).length;}
function todoVisibleMinute(){
  todoMinuteTimer=0;if(todoBackground)return;Ln();const key=todoMinuteKey();
  if(todoLastMinuteKey&&key!==todoLastMinuteKey&&!V)K();todoLastMinuteKey=key;
  todoMinuteTimer=setTimeout(todoVisibleMinute,60010-Date.now()%60000);
}
function todoSetBackground(hidden){
  todoBackground=hidden;clearTimeout(todoHoldTimer);todoHoldTimer=0;clearTimeout(todoMinuteTimer);todoMinuteTimer=0;clearTimeout(todoTaskRefreshTimer);todoTaskRefreshTimer=0;
  todoPauseVirtual(hidden);
  if(!hidden){todoQueueHold();todoQueueTaskRefresh();todoVisibleMinute();}
}
function todoStartBackgroundWork(){todoSetBackground(document.hidden);}
for(const event of ['focusin','focusout','input','pointerdown','pointerup','keydown','compositionstart','compositionend'])document.addEventListener(event,todoQueueHold,true);
window.addEventListener('blur',todoQueueHold);window.addEventListener('focus',todoQueueHold);
document.addEventListener('visibilitychange',()=>todoSetBackground(document.hidden));
new MutationObserver(todoQueueHold).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open']});
o('window-hidden',()=>todoSetBackground(true));
o('window-revealing',()=>todoSetBackground(false));
o('window-revealed',()=>todoSetBackground(false));
