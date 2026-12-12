const fs=require('node:fs'),path=require('node:path'),net=require('node:net');
const {spawn,execFileSync}=require('node:child_process');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function main(){
 const root=path.resolve('artifacts/window-switch-1.2.2'),profile=path.join(root,'package-profile');fs.mkdirSync(profile,{recursive:true});
 fs.writeFileSync(path.join(profile,'settings.json'),JSON.stringify({collapse_mode:'desktop',hide_from_alt_tab:true,hotkey:'Alt+F23',custom_setting:'retained',last_briefing_date:new Date().toLocaleDateString('sv-SE')}));
 fs.writeFileSync(path.join(profile,'tasks.json'),JSON.stringify({version:2,tasks:[{id:'retained',title:'交付核对',status:'todo',deleted:false,quadrant:1,order:1,custom:'retained'}]}));
 const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const port=s.address().port;s.close(()=>resolve(port));});});
 const child=spawn(path.resolve('delivery/Todo-v1.2.2.exe'),[],{windowsHide:true,stdio:'ignore',env:{...process.env,TODO_DATA_DIR:profile,TODO_DEBUG_PORT:String(port)}});
 let socket,passed=false;const checks=[];const check=(ok,text)=>{if(!ok)throw Error(text);checks.push(text);};
 try{
  let page;for(let i=0;i<120;i++){try{page=(await fetch(`http://127.0.0.1:${port}/json`,{signal:AbortSignal.timeout(500)}).then(r=>r.json())).find(p=>p.url.startsWith('https://todo.local'));if(page)break;}catch{}await wait(100);}
  check(page,'Final single-file executable starts and renders its embedded interface');
  socket=new WebSocket(page.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});let sequence=0;const pending=new Map();
  socket.onmessage=({data})=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}};
  const evaluate=expression=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve:r=>{if(r.exceptionDetails)reject(Error(JSON.stringify(r.exceptionDetails)));else resolve(r.result.value);},reject});socket.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}));});
  for(let i=0;i<100;i++){if(await evaluate("typeof window.todoCaptureState==='function'"))break;await wait(50);}
  check(await evaluate("window.__TAURI_INTERNALS__.invoke('plugin:app|version')")==='1.2.2','Packaged native bridge reports version 1.2.2');
  check(await evaluate("window.__TAURI_INTERNALS__.invoke('get_settings').then(s=>s.hide_from_alt_tab===true&&s.custom_setting==='retained')"),'Existing hidden-window preference and unknown settings load without reset');
  const windows=JSON.parse(execFileSync(path.resolve('checks/WindowSwitch/bin/Release/net10.0-windows10.0.19041.0/WindowSwitch.exe'),['--inventory'],{windowsHide:true,encoding:'utf8'}));
  const own=windows.filter(w=>w.pid===child.pid&&w.title==='Todo');
  check(own.length===1&&(parseInt(own[0].exstyle,16)&0x40080)===0x80,'Packaged main HWND starts with the hidden Alt+Tab style');
  check(await evaluate("document.querySelectorAll('.todo-resize').length===8&&getComputedStyle(document.querySelector('#list')).scrollbarWidth==='none'"),'Existing window resize handles and scrollbar preference remain intact');
  check(JSON.parse(fs.readFileSync(path.join(profile,'tasks.json'),'utf8')).tasks[0].custom==='retained','Task data and unknown fields remain intact');passed=true;
 }catch(error){checks.push('FAIL: '+error.stack);throw error;}
 finally{socket?.close();if(child.pid&&child.exitCode===null){try{execFileSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});}catch{}}
  fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({passed,checks},null,2));console.log(JSON.stringify({passed,checks}));}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
