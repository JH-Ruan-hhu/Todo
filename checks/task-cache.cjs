// Run after node tools/build-ui.cjs. Exercise the generated bridge, not a copy.
const fs = require('node:fs');
const src = fs.readFileSync('src/Todo/web/assets/app.js','utf8');
const cache = fs.readFileSync('src/Todo/task-cache.js','utf8').replace(/\r\n/g,'\n');
const invoke = src.match(/async function t\(e, t = \{\}, n\) \{[\s\S]*?\n\}/)[0];
const wrapper = src.match(/async function T\(e, n\) [^\n]+/)[0];
const getApi = new Function('window', 'let C=[], hi=new Map();\n'+cache+'\n'+invoke+'\n'+wrapper+
  '\nreturn {t,T,find:todoFind,active:todoActive,upcoming:()=>C,suggestions:()=>hi}');
function check(value,name) { if (!value) throw Error(name); }
async function run() {
  const calls=[];
  const queue=[];
  const api = getApi({__TAURI_INTERNALS__:{invoke:async (command,args)=>{
    calls.push(command);
    if (command==='list_tasks') check(args.includeView,'request a combined view');
    if (['scan_due','list_upcoming'].includes(command)) throw Error('Unexpected second scan');
    if (!queue.length) throw Error('Unexpected refetch '+command);
    return queue.shift();
  }}});
  const initial=Array.from({length:4000},(_,i)=>({id:'t'+i,title:'old',status:i<25?'todo':'done'}));
  queue.push({taskRows:initial,upcoming:[{id:'future'}],suggestions:[{id:'t4',parsed:{label:'明天'}}]});
  const rows=await api.T('list_tasks');
  check(rows.length===4000 && api.upcoming()[0].id==='future','bootstrap');
  check(api.active.size===25 && api.suggestions().get('t4').label==='明天' && calls.length===1,'one snapshot includes time suggestions');
  const unaffected=rows[9],previous=rows[4];
  for (const command of ['rename_task','complete_task','set_subtask_done','set_subtasks_expanded']) {
    calls.length=0;
    queue.push({taskDelta:{id:'t4',title:command,status:command==='complete_task'?'done':'todo'},visible:true});
    const result=await (command.includes('subtask')?api.t:api.T)(command,{id:'t4'});
    check(result===rows && result[4].title===command && result[9]===unaffected && previous.title==='old','merge '+command);
    check(api.active.size===(command==='complete_task'?24:25) && !api.suggestions().has('t4'),'active and suggestions '+command);
    check(calls.length===1 && calls[0]===command,'duplicate request '+command);
  }
  queue.push({taskDelta:{id:'t4'},visible:false},{taskDelta:{id:'t5',title:'next'},visible:true});
  await api.T('delete_task');
  await api.T('rename_task');
  check(rows.length===3999 && api.find('t5').title==='next' && !api.find('t4') &&
    rows.every(row=>api.find(row.id)===row),'all indexes after deletion');
  queue.push({taskDelta:{id:'t4'},visible:true});
  await api.t('restore_task');
  check(rows.length===4000 && rows[3999].id==='t4','restore');
  queue.push([{id:'trash'}]);
  await api.t('list_deleted_tasks');
  check(rows.length===4000,'trash isolation');
  queue.push({taskDelta:{id:'future',repeat:{series:'s'},title:'updated'},visible:false,upcoming:true});
  await api.T('set_repeat_task');
  check(api.upcoming()[0].title==='updated' && rows.length===4000,'future edit stays out of active list');
  queue.push({taskRows:[{id:'one'}],upcoming:[],suggestions:[]});
  await api.T('reorder_task');
  check(rows.length===1 && rows[0].id==='one','bulk update');
  calls.length=0;
  queue.push({moved:1,before:[],view:{taskRows:[{id:'one',status:'todo'}],upcoming:[],suggestions:[]}});
  const sorted=await api.T('reorder_by_date');
  check(sorted.tasks===rows && calls.length===1 && api.active.size===1,'sort has no list re-fetch');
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
