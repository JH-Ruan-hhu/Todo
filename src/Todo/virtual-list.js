// Variable-height windows reuse the original rows. Only completed/trash lists
// above the threshold use this path; ordinary task interaction stays unchanged.
let todoVirtual=null,todoVirtualFrame=0,todoVirtualPaused=false;
const todoHeightCache=new Map();
class TodoHeights{
  constructor(values){this.values=Float64Array.from(values);this.tree=new Float64Array(values.length+1);for(let i=0;i<values.length;i++)this.add(i,values[i]);}
  add(index,delta){for(let i=index+1;i<this.tree.length;i+=i&-i)this.tree[i]+=delta;}
  set(index,value){const delta=value-this.values[index];if(Math.abs(delta)<.25)return 0;this.values[index]=value;this.add(index,delta);return delta;}
  prefix(end){let sum=0;for(let i=end;i>0;i-=i&-i)sum+=this.tree[i];return sum;}
  index(offset){let index=0,sum=0;for(let bit=2**Math.floor(Math.log2(Math.max(1,this.values.length)));bit;bit>>=1){const next=index+bit;if(next<this.tree.length&&sum+this.tree[next]<=offset){index=next;sum+=this.tree[next];}}return Math.min(index,this.values.length);}
}
function todoStopVirtual(){
  cancelAnimationFrame(todoVirtualFrame);todoVirtualFrame=0;
  if(todoVirtual){todoVirtual.observer.disconnect();for(const group of todoVirtual.groups)group.nodes.clear();todoVirtual=null;}
  I.classList.remove('todo-virtual-view');
}
function todoQueueVirtual(){if(todoVirtual&&!todoVirtualFrame&&!todoVirtualPaused)todoVirtualFrame=requestAnimationFrame(()=>{todoVirtualFrame=0;todoUpdateVirtual();});}
function todoPauseVirtual(paused){todoVirtualPaused=paused;if(paused){cancelAnimationFrame(todoVirtualFrame);todoVirtualFrame=0;}else todoQueueVirtual();}
function todoMountVirtual(definitions,factory){
  todoStopVirtual();I.classList.add('todo-virtual-view');
  const state={groups:[],factory,meta:new WeakMap(),observer:null,width:I.clientWidth,atBottom:false};todoVirtual=state;
  state.observer=new ResizeObserver(entries=>{
    if(todoVirtual!==state)return;
    const top=I.getBoundingClientRect().top;let correction=0,changed=false;
    // Read all geometry before changing spacers or scroll position.
    const anchors=new Map(state.groups.map(g=>[g,g.heights.index(Math.max(0,top-g.element.getBoundingClientRect().top-1))]));
    for(const entry of entries){const meta=state.meta.get(entry.target);if(!meta)continue;const {group,index}=meta;
      const height=entry.borderBoxSize?.[0]?.blockSize??entry.target.getBoundingClientRect().height;
      const delta=group.heights.set(index,height);if(!delta)continue;changed=true;
      const key=group.width+':'+group.rows[index].id;todoHeightCache.delete(key);todoHeightCache.set(key,height);if(todoHeightCache.size>512)todoHeightCache.delete(todoHeightCache.keys().next().value);
      if(index<anchors.get(group))correction+=delta;
    }
    if(changed){for(const group of state.groups)todoVirtualSpacers(group);if(state.atBottom)I.scrollTop=I.scrollHeight;else if(correction)I.scrollTop+=correction;todoQueueVirtual();}
  });
  for(const definition of definitions){
    if(definition.title)I.append(vn(definition.title));
    const element=yn();element.classList.add('todo-virtual-group');element.setAttribute('role','list');
    const top=F('div','todo-virtual-spacer'),bottom=F('div','todo-virtual-spacer');top.setAttribute('aria-hidden','true');bottom.setAttribute('aria-hidden','true');
    const previous=F('button','todo-visually-hidden todo-virtual-sentinel','前面的任务'),next=F('button','todo-visually-hidden todo-virtual-sentinel','后面的任务');previous.type=next.type='button';
    element.append(previous,top,bottom,next);I.append(element);
    const width=Math.round(element.clientWidth),estimate=todoTrash?46:56;
    const group={element,top,bottom,previous,next,rows:definition.rows,width,nodes:new Map(),start:0,end:0,heights:new TodoHeights(definition.rows.map(row=>todoHeightCache.get(width+':'+row.id)??estimate))};
    previous.addEventListener('focus',()=>todoVirtualStep(group,Math.max(0,group.start-1)));
    next.addEventListener('focus',()=>todoVirtualStep(group,Math.min(group.rows.length-1,group.end)));
    state.groups.push(group);todoVirtualSpacers(group);
  }
  todoUpdateVirtual();
}
function todoVirtualSpacers(group){
  const before=group.heights.prefix(group.start),after=group.heights.prefix(group.rows.length)-group.heights.prefix(group.end);
  group.top.style.height=before+'px';group.bottom.style.height=Math.max(0,after)+'px';
  group.top.hidden=before<.1;group.bottom.hidden=after<.1;group.previous.disabled=group.start===0;group.next.disabled=group.end===group.rows.length;
}
function todoUpdateVirtual(){
  const state=todoVirtual;if(!state||todoVirtualPaused||todoSubEditor||todoSubDrag)return;
  if(state.width!==I.clientWidth){K();return;}
  const viewport=I.getBoundingClientRect();
  const ranges=state.groups.map(group=>{
    const rect=group.element.getBoundingClientRect(),total=group.heights.prefix(group.rows.length);
    const top=viewport.top-rect.top-1,bottom=viewport.bottom-rect.top-1;
    let start,end;
    if(bottom<0){start=end=0;}else if(top>total){start=end=group.rows.length;}else{
      start=group.heights.index(Math.max(0,top-500));end=Math.min(group.rows.length,group.heights.index(bottom+500)+1);
      end=Math.min(end,start+120);
    }
    return {group,start,end};
  });
  for(const {group,start,end} of ranges){
    if(group.start===start&&group.end===end&&group.nodes.size===end-start)continue;
    for(const [index,row]of group.nodes)if(index<start||index>=end){state.observer.unobserve(row);row.remove();group.nodes.delete(index);}
    group.start=start;group.end=end;let cursor=group.top.nextElementSibling;
    for(let index=start;index<end;index++){
      let row=group.nodes.get(index);if(!row){const task=todoTrash?group.rows[index]:todoFind(group.rows[index].id)??group.rows[index];row=state.factory(task);row.setAttribute('role','listitem');row.setAttribute('aria-posinset',String(index+1));row.setAttribute('aria-setsize',String(group.rows.length));
        row.classList.toggle('todo-virtual-first',index===0);row.classList.toggle('todo-virtual-last',index===group.rows.length-1);
        if(!todoTrash)todoEnhanceTask(row,task);row.classList.toggle('is-selected',row.dataset.id===B);
        group.nodes.set(index,row);state.meta.set(row,{group,index});state.observer.observe(row);
      }
      if(row!==cursor)todoMoveNode(group.element,row,cursor??group.bottom);cursor=row.nextElementSibling;
    }
    todoVirtualSpacers(group);
  }
}
function todoEnsureVirtualTask(id){
  if(!todoVirtual||I.querySelector('[data-id="'+CSS.escape(id)+'"]'))return;
  for(const group of todoVirtual.groups){const index=group.rows.findIndex(row=>row.id===id);if(index<0)continue;
    const top=group.element.getBoundingClientRect().top-I.getBoundingClientRect().top+I.scrollTop+1;
    I.scrollTop=top+group.heights.prefix(index);todoUpdateVirtual();return;
  }
}
function todoVirtualStep(group,index){
  const task=group.rows[index];if(!task)return;todoEnsureVirtualTask(task.id);
  const row=I.querySelector('[data-id="'+CSS.escape(task.id)+'"]');const target=row?.querySelector('.todo-add-child,.todo-subtask-link')??row;
  if(target){if(!target.hasAttribute('tabindex')&&target===row)target.tabIndex=-1;target.focus({preventScroll:true});row.scrollIntoView({block:'nearest'});}
}
const todoSmallDone=On;
On=function(){
  const rows=Qt();if(rows.length<120){todoSmallDone();return;}
  I.replaceChildren();const groups=[[],[],[]];for(const row of rows)groups[Math.min(2,Math.max(0,f(row.completed_at)))].push(row);
  todoMountVirtual(groups.map((rows,index)=>({rows,title:['今天','昨天','更早'][index]})).filter(group=>group.rows.length),todoDoneRow);
};
const todoBeforeSelection=qn;
qn=function(){if(B)todoEnsureVirtualTask(B);todoBeforeSelection();};
I.addEventListener('scroll',()=>{if(todoVirtual)todoVirtual.atBottom=I.scrollTop+I.clientHeight>=I.scrollHeight-2;todoQueueVirtual();},{passive:true});
new ResizeObserver(()=>todoQueueVirtual()).observe(I);
