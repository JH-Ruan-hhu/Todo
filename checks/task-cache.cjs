// Run after node tools/build-ui.cjs. Exercise the generated bridge, not a copy.
const fs = require('node:fs');
const src = fs.readFileSync('src/Todo/web/assets/app.js','utf8');
const cache = fs.readFileSync('src/Todo/task-cache.js','utf8').replace(/\r\n/g,'\n');
const invoke = src.match(/async function t\(e, t = \{\}, n\) \{[\s\S]*?\n\}/)[0];
const wrapper = src.match(/async function T\(e, n\) \{ return t\(e, n\); \}/)[0];
const getApi = new Function('window', 'let C=[];\n'+cache+'\n'+invoke+'\n'+wrapper+'\nreturn {t,T,upcoming:()=>C}');
function check(value,name) { if (!value) throw Error(name); }
async function run() {
  const calls=[];
  const queue=[];
  const api = getApi({__TAURI_INTERNALS__:{invoke:async command=>{
    calls.push(command);
    if (command==='list_upcoming') return [{id:'future'}];
    if (!queue.length) throw Error('Unexpected refetch '+command);
    return queue.shift();
  }}});
  const initial=Array.from({length:4000},(_,i)=>({id:'t'+i,title:'old'}));
  queue.push(initial);
  const rows=await api.T('list_tasks');
  check(rows.length===4000 && api.upcoming()[0].id==='future','bootstrap');
  const unaffected=rows[9],previous=rows[4];
  for (const command of ['rename_task','complete_task','set_subtask_done','set_subtasks_expanded']) {
    calls.length=0;
    queue.push({taskDelta:{id:'t4',title:command},visible:true});
    const result=await (command.includes('subtask')?api.t:api.T)(command,{id:'t4'});
    check(result===rows && result[4].title===command && result[9]===unaffected && previous.title==='old','merge '+command);
    check(calls.length===1 && calls[0]===command,'duplicate request '+command);
  }
  queue.push({taskDelta:{id:'t4'},visible:false},{taskDelta:{id:'t5',title:'next'},visible:true});
  await api.T('delete_task');
  await api.T('rename_task');
  check(rows.length===3999 && rows[4].title==='next','index after deletion');
  queue.push({taskDelta:{id:'t4'},visible:true});
  await api.t('restore_task');
  check(rows.length===4000 && rows[3999].id==='t4','restore');
  queue.push([{id:'trash'}]);
  await api.t('list_deleted_tasks');
  check(rows.length===4000,'trash isolation');
  queue.push([{id:'one'}]);
  await api.T('reorder_task');
  check(rows.length===1 && rows[0].id==='one','bulk update');
  queue.push({taskDelta:{id:'two'},visible:true},{taskDelta:{id:'three'},visible:true});
  await Promise.all([api.T('create_task'),api.T('create_task')]);
  check(rows.length===3 && rows[2].id==='three','concurrent creates');
  const parse = new Function(src.slice(src.indexOf('function todoPasteLines'),src.indexOf("L.addEventListener('paste'"))+';return todoPasteLines')();
  check(parse("1.论文摘要\r\n- [ ] 明天交报告\n• 修改图11").join('|')==='论文摘要|明天交报告|修改图11','paste normalization');
  calls.length=0;
  queue.push({addedTasks:[{id:'four'},{id:'five'}]});
  await api.t('create_batch');
  check(rows.length===5 && calls.length===1,'batch without refetch');
  console.log('PASS: delta cache, request counts, snapshot, trash isolation and rapid edits');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
