const fs=require('node:fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
  let target;for(let i=0;i<60;i++){try{const all=await fetch('http://127.0.0.1:9337/json',{signal:AbortSignal.timeout(1000)}).then(r=>r.json());target=all.find(t=>t.type==='page'&&t.url.startsWith('https://todo.local'));if(target)break;}catch{}await sleep(200);}
  if(!target)throw Error('Todo WebView did not start');
  const ws=new WebSocket(target.webSocketDebuggerUrl),pending=new Map();let seq=0;const errors=[];
  await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej;});
  ws.onmessage=({data})=>{const msg=JSON.parse(data);if(msg.id){const p=pending.get(msg.id);pending.delete(msg.id);msg.error?p.reject(msg.error):p.resolve(msg.result);}else if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description||msg.params.exceptionDetails.text);};
  function call(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
  async function evaluate(expression){const value=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(value.exceptionDetails)throw Error(JSON.stringify(value.exceptionDetails));return value.result.value;}
  await call('Runtime.enable');
  for(let i=0;i<50;i++){if(await evaluate("document.querySelectorAll('#list [data-id]').length>=50"))break;await sleep(200);}
  const checks=[];const check=(v,name)=>{if(!v)throw Error(name);checks.push(name);};
  check(await evaluate("document.title==='Todo' && document.querySelectorAll('#list [data-id]').length>=50"),'Recovered interface renders completed legacy-format tasks');
  const before=await evaluate("(()=>{const list=document.querySelector('#list');list.scrollTop=1200;list.dispatchEvent(new Event('scroll'));return list.scrollTop;})()");
  await sleep(300);
  await evaluate("window.__TAURI_INTERNALS__.invoke('hide_window')");await sleep(100);await evaluate("window.__TAURI_INTERNALS__.invoke('edge_reveal')");await sleep(150);
  const after=await evaluate("document.querySelector('#list').scrollTop");check(before>500&&Math.abs(before-after)<2,'Hide and reveal preserve the completed-task browsing position');
  await evaluate("document.querySelector('#settings-btn').click()");await sleep(150);
  const settings=await evaluate("document.querySelector('#settings-page').innerText");
  check(!settings.includes('检查更新')&&settings.includes('Todo')&&settings.includes('v1.0.0'),'Settings show Todo v1.0.0 with no update controls');
  check(settings.includes('全屏时自动避让')&&settings.includes('勿扰模式')&&settings.includes('不显示 Todo 的应用'),'Fullscreen, DND and application exclusions are accessible');
  await evaluate("document.querySelector('#settings-back').click()");await sleep(100);
  check(Math.abs(await evaluate("document.querySelector('#list').scrollTop")-before)<2,'Returning from settings preserves the browsing position');
  check(await evaluate("document.querySelectorAll('.todo-resize').length===8"),'All eight resize handles are present');
  const taskCount=await evaluate("window.__TAURI_INTERNALS__.invoke('list_tasks').then(rows=>rows.length)");
  await evaluate("window.__TAURI_INTERNALS__.invoke('create_task',{title:'必要检查临时任务',quadrant:1,dueAt:null})");
  check(await evaluate("window.__TAURI_INTERNALS__.invoke('list_tasks').then(rows=>rows.length)")===taskCount+1,'Task creation crosses the renderer/native bridge and saves');
  if(errors.length)console.log({errors});
  check(errors.length===0,'No JavaScript runtime exception during the necessary flow');
  const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('artifacts/Todo-preview.png',Buffer.from(shot.data,'base64'));
  const result={passed:true,checks,scroll_before:before,scroll_after:after,errors};fs.writeFileSync('artifacts/ui-smoke.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));ws.close();
}
main().catch(e=>{console.error(e);process.exit(1);});
