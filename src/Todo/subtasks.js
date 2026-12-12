// Extends the recovered task rows, menus, data service and undo affordance.
const todoChildIcon=D('<path d="M3 3v7h5M9 6h5M11.5 3.5v5M9 12h5"/>');
const todoChevron=D('<path d="m6 3 5 5-5 5"/>');
const todoGrip=D('<path d="M5 4h1m4 0h1M5 8h1m4 0h1M5 12h1m4 0h1"/>');
const todoPlus=D('<path d="M8 3v10M3 8h10"/>');
let todoSubEditor=null,todoSubDrag=null,todoConfirmOpen=false,todoSubQueue=Promise.resolve();
let todoTrash=false,todoTrashRows=[];
const todoChildren=task=>(Array.isArray(task?.subtasks)?task.subtasks:[]).filter(child=>!child.deleted).sort((a,b)=>(a.order??0)-(b.order??0));
const todoParent=todoFind;
const todoTaskRow=id=>I.querySelector('.task[data-id="'+CSS.escape(id)+'"]');
const todoNi=ni;
ni=function(){return todoSubEditor?'subtask-edit':todoSubDrag?'subtask-drag':todoConfirmOpen?'subtask-confirm':todoNi();};
function todoSubHold(){ri=ni();E.setEdgeHold(ri!==null,ri).catch(()=>{});}
function todoStop(event){event.stopPropagation();}
function todoButton(label,icon,action,className=''){
  const button=F('button','todo-sub-icon '+className);button.type='button';button.title=label;button.setAttribute('aria-label',label);button.innerHTML=icon;
  button.addEventListener('pointerdown',todoStop);button.addEventListener('click',event=>{event.stopPropagation();Promise.resolve(action(event)).catch(error=>Q(String(error)));});return button;
}
function todoSubMutate(command,args){
  const work=todoSubQueue.then(()=>t(command,args)).then(rows=>{R=rows;todoPatchParent(args.id);todoSave();return rows;});
  todoSubQueue=work.catch(()=>{});return work;
}
function todoMoveNode(container,node,reference){if(container.moveBefore&&node.parentNode&&node.isConnected===container.isConnected)container.moveBefore(node,reference);else container.insertBefore(node,reference);}
function todoPatchParent(id){
  if(todoTrash){K();return;}
  const task=todoParent(id);if(!task)return;
  const row=todoTaskRow(id);if(row)todoEnhanceTask(row,task);
  const card=I.querySelector('.quad__item[data-id="'+CSS.escape(id)+'"]');if(card)todoCounter(card,task,true);
}
function todoCounter(row,task,compact=false){
  const children=todoChildren(task);let count=row.querySelector(':scope '+(compact?'.todo-child-count':'.todo-main-line .todo-child-count'));
  if(!children.length){count?.remove();return;}
  if(!count){count=F('span','todo-child-count');(compact?row:row.querySelector('.todo-main-line')).append(count);}
  count.textContent=children.filter(child=>child.completed).length+'/'+children.length;count.setAttribute('aria-label','子任务完成 '+count.textContent);
}
function todoEnhanceTask(row,task){
  const children=todoChildren(task),body=row.querySelector('.task__body');if(!body)return;
  const editing=todoSubEditor?.parentId===task.id;
  if(!row.querySelector(':scope > .todo-add-child')){
    const add=todoButton('添加子任务',todoChildIcon,()=>todoStartAdd(task.id),'todo-add-child');row.append(add);
  }
  let line=body.querySelector(':scope > .todo-main-line');
  if(children.length){
    if(!line){
      line=body.querySelector(':scope > .task__line');
      if(!line){line=F('div','task__line');const title=body.querySelector(':scope > .task__title');title.before(line);line.append(title);}
      line.classList.add('todo-main-line');
    }
    let toggle=line.querySelector('.todo-child-toggle');
    if(!toggle){toggle=todoButton('展开子任务',todoChevron,()=>todoToggleChildren(task.id),'todo-child-toggle');line.prepend(toggle);}
    const expanded=task.subtasks_expanded===true||editing;
    toggle.setAttribute('aria-expanded',String(expanded));toggle.setAttribute('aria-controls','children-'+task.id);
    toggle.title=expanded?'折叠子任务':'展开子任务';toggle.setAttribute('aria-label',toggle.title);
    todoCounter(row,task);
  }else if(line){line.querySelector('.todo-child-toggle')?.remove();line.querySelector('.todo-child-count')?.remove();}
  const open=task.subtasks_expanded===true&&(children.length>0||editing)||editing;
  // Span the entire row below the header, including its due time and actions.
  let panel=row.querySelector(':scope > .todo-subtasks');
  if(!open){panel?.remove();return;}
  if(!panel){
    panel=F('div','todo-subtasks');panel.id='children-'+task.id;panel.dataset.parentId=task.id;
    for(const type of ['pointerdown','click','dblclick','keydown','contextmenu'])panel.addEventListener(type,todoStop);
    const items=F('ul','todo-subtask-items');items.setAttribute('aria-label','子任务');panel.append(items,F('div','todo-subtask-feedback'),F('div','todo-subtask-footer'));row.append(panel);
  }
  const list=panel.querySelector('.todo-subtask-items'),existing=new Map([...list.children].map(node=>[node.dataset.subtaskId,node]));
  let cursor=list.firstElementChild;
  for(const child of children){
    let item=existing.get(child.id);if(!item)item=todoCreateChild(task.id,child);
    existing.delete(child.id);
    if(item!==cursor)todoMoveNode(list,item,cursor);else cursor=cursor.nextElementSibling;
    item.classList.toggle('is-child-done',child.completed===true);item.querySelector('input[type=checkbox]').checked=child.completed===true;
    const label=item.querySelector('.todo-subtask-title');
    if(label)label.textContent=child.title;
    todoChildDate(item,child);
    item.querySelector('.todo-subtask-grip').setAttribute('aria-label','拖动排序：'+child.title);
  }
  for(const item of existing.values())item.remove();
  const feedback=panel.querySelector('.todo-subtask-feedback');
  if(children.length&&children.every(child=>child.completed)&&task.status!=='done'){
    if(!feedback.firstChild){const text=F('span','','子任务已全部完成');feedback.setAttribute('role','status');const finish=F('button','todo-subtask-link','完成主任务');finish.type='button';finish.addEventListener('click',()=>Ir(task.id));feedback.append(text,finish);}
  }else feedback.replaceChildren();
  const footer=panel.querySelector('.todo-subtask-footer');
  if(todoSubEditor?.parentId===task.id&&!todoSubEditor.childId){if(footer.firstChild!==todoSubEditor.form)footer.replaceChildren(todoSubEditor.form);}
  else if(!footer.querySelector('.todo-subtask-add')){const add=todoButton('添加子任务',todoPlus,()=>todoStartAdd(task.id),'todo-subtask-add');add.append(F('span','','添加子任务'));footer.replaceChildren(add);}
}
function todoCreateChild(parentId,child){
  const item=F('li','todo-subtask');item.dataset.subtaskId=child.id;
  const check=F('input','todo-subtask-check');check.type='checkbox';check.setAttribute('aria-label','完成子任务：'+child.title);
  check.addEventListener('change',async()=>{check.disabled=true;try{await todoSubMutate('set_subtask_done',{id:parentId,subtaskId:child.id,completed:check.checked});}catch(error){check.checked=!check.checked;Q(String(error));}finally{check.disabled=false;}});
  const copy=F('div','todo-subtask-copy'),title=F('span','todo-subtask-title',child.title);title.tabIndex=0;
  title.addEventListener('dblclick',()=>todoStartEdit(parentId,child.id));
  title.addEventListener('keydown',event=>{if(event.key==='F2'){event.preventDefault();todoStartEdit(parentId,child.id);}});
  const grip=todoButton('拖动排序（Alt+上下键）',todoGrip,()=>{},'todo-subtask-grip');
  grip.addEventListener('pointerdown',event=>todoBeginSubDrag(event,parentId,child.id));
  grip.addEventListener('keydown',event=>{if(event.altKey&&(event.key==='ArrowUp'||event.key==='ArrowDown')){event.preventDefault();todoNudgeChild(parentId,child.id,event.key==='ArrowUp'?-1:1).catch(error=>Q(String(error)));}});
  const remove=todoButton('删除子任务',O.trash,()=>todoDeleteChild(parentId,child.id),'todo-subtask-delete');
  copy.append(title);item.append(check,copy,grip,remove);return item;
}
function todoChildDate(item,child){
  let stamp=item.querySelector('.todo-subtask-time');const date=child.due_at?new Date(child.due_at):null;
  if(!date||!Number.isFinite(date.getTime())){stamp?.remove();return;}
  if(!stamp){stamp=F('time','todo-subtask-time');item.querySelector('.todo-subtask-copy').append(stamp);}
  const today=new Date(),tomorrow=new Date(today);tomorrow.setDate(today.getDate()+1);
  const day=date.toDateString()===today.toDateString()?'今天':date.toDateString()===tomorrow.toDateString()?'明天':(date.getFullYear()===today.getFullYear()?'':date.getFullYear()+'/')+(date.getMonth()+1)+'/'+date.getDate();
  stamp.textContent=day+' '+String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0');stamp.dateTime=child.due_at;stamp.title=date.toLocaleString();
  stamp.classList.toggle('is-overdue',!child.completed&&date<today);
  if(!child.completed)todoWatchDue(child.due_at);
}
async function todoToggleChildren(id){
  if(todoSubEditor?.parentId===id)await todoFinishSubEditor(true,false);
  await todoSubMutate('set_subtasks_expanded',{id,expanded:!todoParent(id)?.subtasks_expanded});
}
async function todoStartAdd(id){
  A();
  await todoCommitSubEditor();
  if(V)return;
  const task=todoParent(id);if(!task)return;
  if(z==='quadrant')await Xn('todo',null);
  if(!todoTaskRow(id))await Xn(task.status==='done'?'done':'todo',null);
  await todoSubMutate('set_subtasks_expanded',{id,expanded:true});
  todoCreateEditor(id,null,'');
}
async function todoStartEdit(parentId,childId){
  await todoCommitSubEditor();if(V)return;
  const child=todoChildren(todoParent(parentId)).find(child=>child.id===childId);if(child)todoCreateEditor(parentId,childId,child.title);
}
function todoCreateEditor(parentId,childId,value){
  const form=F('form','todo-subtask-editor is-editing');
  const input=F('input','row-input todo-subtask-input');input.type='text';input.value=value;input.autocomplete='off';input.spellcheck=false;input.placeholder=childId?'编辑子任务':'添加子任务';input.setAttribute('aria-label',childId?'子任务标题':'新子任务标题');
  const save=F('button','todo-subtask-save','保存');save.type='submit';
  form.append(input,save);form.addEventListener('submit',event=>{event.preventDefault();todoFinishSubEditor(true,!childId).catch(error=>Q(String(error)));});
  input.addEventListener('keydown',event=>{event.stopPropagation();if(event.isComposing||event.keyCode===229)return;if(event.key==='Enter'){event.preventDefault();todoFinishSubEditor(true,!childId).catch(error=>Q(String(error)));}else if(event.key==='Escape'){event.preventDefault();todoFinishSubEditor(false,false).catch(error=>Q(String(error)));}});
  input.addEventListener('blur',()=>{queueMicrotask(()=>{if(todoSubEditor?.form===form&&!form.contains(document.activeElement))todoFinishSubEditor(true,false).catch(error=>Q(String(error)));});});
  todoSubEditor={parentId,childId,form,input,busy:false};V=true;todoPatchParent(parentId);
  if(childId){const item=todoTaskRow(parentId)?.querySelector('[data-subtask-id="'+CSS.escape(childId)+'"]');item?.querySelector('.todo-subtask-title')?.replaceWith(form);}
  todoSubHold();input.focus({preventScroll:true});form.scrollIntoView({block:'nearest'});if(childId)input.select();
}
async function todoFinishSubEditor(save,continuous){
  const editor=todoSubEditor;if(!editor||editor.busy)return;const value=editor.input.value.trim();
  if(save&&continuous&&!value){editor.input.focus();return;}
  editor.busy=true;
  try{
    if(save&&value){editor.input.disabled=true;await todoSubMutate(editor.childId?'rename_subtask':'create_subtask',{id:editor.parentId,...(editor.childId?{subtaskId:editor.childId}:{}),title:value});}
    if(continuous&&!editor.childId){editor.input.value='';editor.input.disabled=false;editor.busy=false;editor.input.focus({preventScroll:true});todoPatchParent(editor.parentId);return;}
    todoSubEditor=null;V=false;
    if(editor.childId){const label=F('span','todo-subtask-title');label.tabIndex=0;label.addEventListener('dblclick',()=>todoStartEdit(editor.parentId,editor.childId));label.addEventListener('keydown',event=>{if(event.key==='F2'){event.preventDefault();todoStartEdit(editor.parentId,editor.childId);}});editor.form.replaceWith(label);}
    else editor.form.remove();
    todoPatchParent(editor.parentId);todoSubHold();
  }catch(error){editor.busy=false;editor.input.disabled=false;editor.input.focus();throw error;}
}
async function todoCommitSubEditor(){await todoSubQueue;if(todoSubEditor)await todoFinishSubEditor(true,false);}
async function todoDeleteChild(parentId,childId){
  if(todoSubEditor)await todoFinishSubEditor(true,false);
  await todoSubMutate('delete_subtask',{id:parentId,subtaskId:childId});
  const deleted=todoParent(parentId)?.subtasks?.find(child=>child.id===childId),remaining=Math.max(0,(deleted?.undo_until??Date.now()+8000)-Date.now());
  Mr('已删除子任务',async()=>{R=await t('restore_subtask',{id:parentId,subtaskId:childId});return R;},remaining);
}
async function todoNudgeChild(parentId,childId,direction){
  const ids=todoChildren(todoParent(parentId)).map(child=>child.id),at=ids.indexOf(childId),next=at+direction;if(at<0||next<0||next>=ids.length)return;
  [ids[at],ids[next]]=[ids[next],ids[at]];await todoSubMutate('reorder_subtasks',{id:parentId,ids});
  todoTaskRow(parentId)?.querySelector('[data-subtask-id="'+CSS.escape(childId)+'"] .todo-subtask-grip')?.focus({preventScroll:true});
  todoSubStatus.textContent='子任务已移到第 '+(next+1)+' 项';
}
const todoSubStatus=F('div','todo-visually-hidden');todoSubStatus.setAttribute('role','status');document.body.append(todoSubStatus);
function todoBeginSubDrag(event,parentId,childId){
  if(event.button!==0||todoSubDrag||todoSubEditor)return;
  event.preventDefault();event.stopPropagation();
  const handle=event.currentTarget,item=handle.closest('.todo-subtask'),list=item.parentElement;
  const drag={parentId,childId,handle,item,list,pointerId:event.pointerId,startY:event.clientY,y:event.clientY,startScroll:I.scrollTop,before:null,moved:false,raf:0,time:performance.now(),priorV:V};
  todoSubDrag=drag;V=true;handle.setPointerCapture(event.pointerId);todoSubHold();
  function spot(){
    const rect=list.getBoundingClientRect(),y=Math.max(rect.top,Math.min(drag.y,rect.bottom));
    const others=[...list.children].filter(node=>node!==item);
    drag.before=others.find(node=>y<rect.top+node.offsetTop+node.offsetHeight/2)??null;
    const noOp=drag.before===item.nextElementSibling||!drag.before&&!item.nextElementSibling;
    list.toggleAttribute('data-drop',drag.moved&&!noOp);
    const beforeRect=drag.before?.getBoundingClientRect(),last=others.at(-1)?.getBoundingClientRect();
    list.style.setProperty('--child-drop-y',((beforeRect?.top??last?.bottom??rect.top)-rect.top)+'px');
    item.style.translate='0 '+(drag.y-drag.startY+I.scrollTop-drag.startScroll)+'px';
  }
  function move(e){if(e.pointerId!==drag.pointerId)return;drag.y=e.clientY;if(Math.abs(drag.y-drag.startY)>3)drag.moved=true;if(drag.moved){document.documentElement.classList.add('todo-child-dragging');item.classList.add('is-child-dragging');spot();}}
  function scroll(now){if(todoSubDrag!==drag)return;const rect=I.getBoundingClientRect(),zone=Math.min(36,rect.height/3),delta=Math.min(32,now-drag.time);drag.time=now;
    if(drag.moved){let speed=drag.y<rect.top+zone?-Math.min(1,(rect.top+zone-drag.y)/zone):drag.y>rect.bottom-zone?Math.min(1,(drag.y-rect.bottom+zone)/zone):0;I.scrollTop+=speed*delta*.45;spot();}drag.raf=requestAnimationFrame(scroll);}
  async function end(cancel=false){
    if(todoSubDrag!==drag)return;todoSubDrag=null;cancelAnimationFrame(drag.raf);document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',cancelDrag);document.removeEventListener('keydown',key,true);window.removeEventListener('blur',cancelDrag);handle.removeEventListener('lostpointercapture',cancelDrag);
    if(handle.hasPointerCapture(drag.pointerId))handle.releasePointerCapture(drag.pointerId);
    const moved=drag.moved&&!cancel&&list.hasAttribute('data-drop');const from=item.getBoundingClientRect();
    if(moved)todoMoveNode(list,item,drag.before);
    item.style.translate='';item.classList.remove('is-child-dragging');list.removeAttribute('data-drop');document.documentElement.classList.remove('todo-child-dragging');V=drag.priorV;todoSubHold();
    if(moved){const to=item.getBoundingClientRect();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)item.animate([{translate:`0 ${from.top-to.top}px`},{translate:'0 0'}],{duration:120,easing:'ease-out'});
      try{await todoSubMutate('reorder_subtasks',{id:parentId,ids:[...list.children].map(node=>node.dataset.subtaskId)});todoSubStatus.textContent='子任务顺序已保存';}catch(error){todoPatchParent(parentId);Q(String(error));}}
    handle.focus({preventScroll:true});
  }
  function up(e){if(e.pointerId===drag.pointerId)void end();}function cancelDrag(){void end(true);}function key(e){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();void end(true);}}
  document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',cancelDrag);document.addEventListener('keydown',key,true);window.addEventListener('blur',cancelDrag);handle.addEventListener('lostpointercapture',cancelDrag);drag.raf=requestAnimationFrame(scroll);
}
const todoOriginalIr=Ir,todoConfirmedParents=new Set(),todoParentActions=new Map();
E.complete=id=>T('complete_task',{id,confirm_subtasks:todoConfirmedParents.has(id)});
Ir=function(id){
  const pending=todoParentActions.get(id);
  if(pending)return todoParent(id)?.status==='done'?pending.then(()=>Ir(id)):pending;
  const work=(async()=>{
    try{
      await todoCommitSubEditor();await todoSubQueue;
      const task=todoParent(id),remaining=todoChildren(task).filter(child=>!child.completed).length;
      if(task?.status==='done'){Y(await E.reopen(id));return;}
      if(remaining&&!await todoConfirmParent(remaining))return;
      todoConfirmedParents.add(id);await todoOriginalIr(id);
    }catch(error){Q(String(error));}
    finally{todoConfirmedParents.delete(id);}
  })();
  const settled=work.finally(()=>todoParentActions.delete(id));todoParentActions.set(id,settled);return settled;
};
const todoOriginalPr=Pr;
Pr=async function(id){await todoParentActions.get(id);await todoCommitSubEditor();return todoOriginalPr(id);};
function todoConfirmParent(count){
  return new Promise(resolve=>{
    const dialog=F('dialog','todo-sub-confirm');dialog.setAttribute('aria-labelledby','todo-sub-confirm-title');
    const title=F('p','',`还有 ${count} 项子任务未完成，仍要完成主任务吗？`);title.id='todo-sub-confirm-title';
    const actions=F('div','todo-confirm-actions'),cancel=F('button','','取消'),complete=F('button','','完成主任务');cancel.type=complete.type='button';cancel.autofocus=true;
    let finished=false;
    function finish(accepted){if(finished)return;finished=true;dialog.close(accepted?'complete':'cancel');dialog.remove();todoConfirmOpen=false;todoSubHold();resolve(accepted);}
    cancel.addEventListener('click',()=>finish(false));complete.addEventListener('click',()=>finish(true));
    dialog.addEventListener('cancel',event=>{event.preventDefault();finish(false);});dialog.addEventListener('keydown',event=>event.stopPropagation());dialog.addEventListener('close',()=>finish(dialog.returnValue==='complete'),{once:true});
    actions.append(cancel,complete);dialog.append(title,actions);document.body.append(dialog);todoConfirmOpen=true;todoSubHold();dialog.showModal();
  });
}
function todoAddContextChild(menu,id){const action=j(todoChildIcon,'添加子任务',()=>todoStartAdd(id));action.dataset.action='add-subtask';menu.prepend(action);}

window.todoOpenTrash=async function(){
  Ut();todoRemember();q(null);todoTrashRows=await t('list_deleted_tasks');todoTrash=true;K();todoSave();
};
function todoTrashRow(task){
    const {row,body}=$t(task,'');row.querySelector('.task__check').remove();row.classList.add('todo-trash-task');for(const type of ['click','pointerdown','keydown','contextmenu'])row.addEventListener(type,todoStop);
    const count=todoChildren(task);if(count.length)body.append(F('span','todo-trash-summary',count.filter(child=>child.completed).length+'/'+count.length+' 子任务'));
    const restore=F('button','todo-subtask-link','恢复');restore.type='button';restore.addEventListener('pointerdown',todoStop);restore.addEventListener('click',async event=>{event.stopPropagation();try{R=await T('restore_task',{id:task.id});todoTrashRows=task.repeat?await t('list_deleted_tasks'):todoTrashRows.filter(row=>row.id!==task.id);K();Nr('已恢复任务');}catch(error){Q(String(error));}});row.append(restore);return row;
}
function todoRenderTrash(){
  I.replaceChildren();const heading=F('div','todo-trash-heading');heading.append(F('span','','回收站'));const back=F('button','todo-subtask-link','返回');back.type='button';back.addEventListener('click',()=>{todoRemember();todoTrash=false;todoTrashRows=[];K();todoSave();});heading.append(back);I.append(heading);
  if(!todoTrashRows.length){bn('回收站为空');return;}
  if(todoTrashRows.length>=120){todoMountVirtual([{rows:todoTrashRows}],todoTrashRow);return;}
  for(const task of todoTrashRows)I.append(todoTrashRow(task));
}
function todoRenderSubtasks(){
  if(todoTrash){todoRenderTrash();return;}
  for(const row of I.querySelectorAll('.task[data-id]')){const task=todoParent(row.dataset.id);if(task)todoEnhanceTask(row,task);}
  for(const row of I.querySelectorAll('.quad__item[data-id]')){const task=todoParent(row.dataset.id);if(task)todoCounter(row,task,true);}
}
