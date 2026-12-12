// Only the pending click-away grace period and the next visible deadline
// need page timers. The native scheduler owns Windows notifications.
let todoBackground=document.hidden,todoHoldQueued=false,todoHoldTimer=0,todoTemporaryHold=false;
let todoTaskDirty=false,todoTaskRefreshing=null,todoTaskRefreshTimer=0,todoNeedsSnapshot=false;
const todoChangedRows = new Set();
let todoDueTimer=0,todoDueAt=Infinity;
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
function todoTasksChanged(event) {
  const payload = event?.payload;
  if (!payload) todoNeedsSnapshot = true;
  else for (const delta of Array.isArray(payload) ? payload : [payload]) {
    const id = delta.taskDelta.id, old = todoFind(id);
    R = todoReceiveTasks('notification', delta);
    if (old?.status !== todoFind(id)?.status) todoChangedRows.add(null);
    todoChangedRows.add(id);
  }
  todoTaskDirty = true;
  todoQueueTaskRefresh();
}
function todoCanRender() {
  return !todoBackground && !V && !ve() && !todoSubEditor && !todoSubDrag && !todoConfirmOpen;
}
function todoQueueTaskRefresh() {
  if (todoTaskDirty && !todoTaskRefreshing && !todoTaskRefreshTimer && todoCanRender())
    todoTaskRefreshTimer = setTimeout(todoRefreshTasks, 0);
}
function todoRefreshTasks() {
  clearTimeout(todoTaskRefreshTimer);
  todoTaskRefreshTimer = 0;
  if (todoTaskRefreshing) return todoTaskRefreshing;
  if (!todoTaskDirty || !todoCanRender()) return;
  todoTaskRefreshing = todoRenderChanges().catch(error => Q(String(error))).finally(() => {
    todoTaskRefreshing = null;
    todoQueueTaskRefresh();
  });
  return todoTaskRefreshing;
}
async function todoRenderChanges() {
  todoTaskDirty = false;
  if (todoNeedsSnapshot) {
    todoNeedsSnapshot = false;
    R = await E.list();
    todoChangedRows.add(null);
  }
  if (!todoCanRender()) { todoTaskDirty = true; return; }
  const [id] = todoChangedRows;
  const single = todoChangedRows.size === 1 && id && z === 'todo' && !todoTrash;
  todoChangedRows.clear();
  if (single && todoTaskRow(id)) todoRefreshRow(id);
  else K();
}

function todoResetDueClock() {
  clearTimeout(todoDueTimer);
  todoDueTimer = 0;
  todoDueAt = Infinity;
}
function todoWatchDue(stamp) {
  if (todoBackground) return;
  const due = Date.parse(stamp), delay = due - Date.now();
  // Midnight maintenance updates date labels and schedules the following day.
  if (!Number.isFinite(due) || delay < 0 || delay > 26*3600000 || due >= todoDueAt) return;
  clearTimeout(todoDueTimer);
  todoDueAt = due;
  todoDueTimer = setTimeout(todoSyncDueClock, delay + 10);
}
function todoSyncDueClock() {
  todoResetDueClock();
  if (todoBackground) return;
  const now = Date.now();
  for (const node of I.querySelectorAll('.task__due, .todo-subtask-time')) {
    const main = node.classList.contains('task__due');
    const stamp = main ? node.dataset.due : node.dateTime;
    const active = main || !node.closest('.is-child-done');
    const late = active && Date.parse(stamp) <= now;
    node.classList.toggle('is-overdue', late);
    if (main) node.title = late ? '已过期' : '提醒时间';
    if (active && !late) todoWatchDue(stamp);
  }
}
o('clock-changed',todoSyncDueClock);
function todoSetBackground(hidden) {
  const changed = todoBackground !== hidden;
  todoBackground=hidden;clearTimeout(todoHoldTimer);todoHoldTimer=0;clearTimeout(todoTaskRefreshTimer);todoTaskRefreshTimer=0;
  todoPauseVirtual(hidden);
  if(hidden)todoResetDueClock();
  else {
    todoQueueHold();
    todoQueueTaskRefresh();
    if(changed)todoSyncDueClock();
  }
}
function todoStartBackgroundWork(){todoSetBackground(document.hidden);}
for(const event of ['focusin','focusout','input','pointerdown','pointerup','keydown','compositionstart','compositionend'])document.addEventListener(event,todoQueueHold,true);
window.addEventListener('blur',todoQueueHold);window.addEventListener('focus',todoQueueHold);
document.addEventListener('visibilitychange',()=>todoSetBackground(document.hidden));
new MutationObserver(todoQueueHold).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open']});
o('window-hidden',()=>todoSetBackground(true));
o('window-revealing',()=>todoSetBackground(false));
o('window-revealed',()=>todoSetBackground(false));
