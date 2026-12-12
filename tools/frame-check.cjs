const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path');const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){let page;for(let i=0;i<60;i++){try{const pages=await fetch('http://127.0.0.1:9338/json',{signal:AbortSignal.timeout(1000)}).then(r=>r.json());page=pages.find(p=>p.url.startsWith('https://todo.local'));if(page)break;}catch{}await delay(200);}if(!page)throw Error('No renderer');
 const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});let seq=0;const pending=new Map();ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}};
 const call=(method,params)=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
 function probe(mode,output){const args=['-NoProfile','-File','checks/frame-probe.ps1','-Mode',mode];if(output)args.push('-OutputPath',path.resolve(output));return JSON.parse(cp.execFileSync(process.env.TODO_CHECK_POWERSHELL,args,{encoding:'utf8',windowsHide:true}).trim());}
 const checkState=s=>s.left_inset===0&&s.top_inset===0&&s.width===s.client_width&&s.height===s.client_height&&s.false_nccalc_full;
 try{
  for(let i=0;i<50;i++){if(await evaluate("typeof window.todoCaptureState==='function'"))break;await delay(200);}
  const states=[];states.push({phase:'before',...probe('focus')});
  for(let i=0;i<2;i++){
   await evaluate("document.querySelector('#settings-btn').click()");
   for(let j=0;j<20;j++){if(await evaluate("document.querySelector('#settings-page').hidden===false"))break;await delay(100);}
   states.push({phase:'settings-'+i,...probe('focus')});
   if(i===0)probe('capture','artifacts/Todo-1.0.3-settings-native.png');
   await evaluate("document.querySelector('#settings-back').click()");await delay(100);states.push({phase:'return-'+i,...probe('focus')});
  }
  probe('capture','artifacts/Todo-1.0.3-main-native.png');
  await evaluate("window.__resizeLog=[];document.addEventListener('pointerdown',e=>window.__resizeLog.push({target:e.target.className,x:e.clientX,y:e.clientY}),true);const frameInvoke=window.__TAURI_INTERNALS__.invoke;window.__TAURI_INTERNALS__.invoke=function(cmd,args,...rest){if(cmd==='resize_window')window.__resizeLog.push({cmd,args});return frameInvoke(cmd,args,...rest)}");
  const resize=process.env.TODO_FRAME_ONLY==='1'?null:probe('resize');states.push({phase:'after-check',...probe('focus')});
  const input=await evaluate("window.__resizeLog");
  const result={passed:states.every(checkState)&&(resize===null||resize.resized),states,resize,input};fs.writeFileSync('artifacts/frame-1.0.3-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));if(!result.passed)process.exitCode=1;
 }finally{ws.close();}
}main().catch(e=>{console.error(e);process.exit(1);});
