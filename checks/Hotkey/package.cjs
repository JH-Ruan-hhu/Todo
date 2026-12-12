const fs=require('node:fs'),path=require('node:path'),net=require('node:net');
const {spawn,execFileSync}=require('node:child_process');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function main(){
  const root=path.resolve('artifacts/hotkey-1.2.1'),profile=path.join(root,'package-profile');fs.mkdirSync(profile,{recursive:true});
  fs.writeFileSync(path.join(profile,'settings.json'),JSON.stringify({collapse_mode:'desktop',hotkey:'Alt+F23',hide_from_alt_tab:false,last_briefing_date:new Date().toLocaleDateString('sv-SE')}));
  fs.writeFileSync(path.join(profile,'tasks.json'),JSON.stringify({version:2,tasks:[{id:'retained',title:'交付检查',status:'todo',deleted:false,quadrant:1,order:1,custom:'keep'}]}));
  const port=await new Promise(resolve=>{const server=net.createServer();server.listen(0,'127.0.0.1',()=>{const port=server.address().port;server.close(()=>resolve(port));});});
  const child=spawn(path.resolve('delivery/Todo-v1.2.1.exe'),[],{windowsHide:true,stdio:'ignore',env:{...process.env,TODO_DATA_DIR:profile,TODO_DEBUG_PORT:String(port)}});
  let socket;const checks=[];let passed=false;
  const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  try{
    let page;for(let i=0;i<100;i++){try{page=(await fetch(`http://127.0.0.1:${port}/json`,{signal:AbortSignal.timeout(500)}).then(r=>r.json())).find(p=>p.url.startsWith('https://todo.local'));if(page)break;}catch{}await sleep(100);}
    check(page,'Final single-file executable starts with its embedded interface');
    socket=new WebSocket(page.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
    let sequence=0;const pending=new Map();socket.onmessage=({data})=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}};
    const call=(method,params)=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
    const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
    for(let i=0;i<100;i++){if(await evaluate("typeof window.todoCaptureState==='function'"))break;await sleep(50);}
    check(await evaluate("window.__TAURI_INTERNALS__.invoke('plugin:app|version')")==='1.2.1','Packaged native bridge reports v1.2.1');
    await evaluate("document.querySelector('#settings-btn').click()");
    const selector='[role=switch][aria-label="在 Alt + Tab 中隐藏"]';
    for(let i=0;i<60;i++){if(await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`))break;await sleep(50);}
    check(await evaluate(`document.querySelector(${JSON.stringify(selector)})?.getAttribute('aria-checked')==='false'`),'Final settings page renders the disabled-by-default Alt+Tab switch');
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
    for(let i=0;i<60;i++){if(await evaluate("window.__TAURI_INTERNALS__.invoke('get_settings').then(s=>s.hide_from_alt_tab===true)"))break;await sleep(50);}
    check(JSON.parse(fs.readFileSync(path.join(profile,'settings.json'),'utf8')).hide_from_alt_tab===true,'Packaged settings switch crosses the native bridge and persists');
    check(await evaluate("document.querySelectorAll('.todo-resize').length===8 && getComputedStyle(document.querySelector('#list')).scrollbarWidth==='none'"),'Resize handles and hidden scrollbars remain present in the package');
    check(JSON.parse(fs.readFileSync(path.join(profile,'tasks.json'),'utf8')).tasks[0].custom==='keep','Existing task fields survive the packaged settings change');
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'})`);await sleep(100);
    const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(root,'settings-1.2.1.png'),Buffer.from(shot.data,'base64'));passed=true;
  }catch(error){checks.push('FAIL: '+error.stack);throw error;}
  finally{socket?.close();if(child.pid&&child.exitCode===null){try{execFileSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});}catch{}}
    fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({passed,checks},null,2));console.log(JSON.stringify({passed,checks}));}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
