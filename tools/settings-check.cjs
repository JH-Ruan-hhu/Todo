const fs=require('node:fs');const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function main(){
 let page;for(let i=0;i<60;i++){try{const pages=await fetch('http://127.0.0.1:9338/json',{signal:AbortSignal.timeout(1000)}).then(r=>r.json());page=pages.find(p=>p.url.startsWith('https://todo.local'));if(page)break;}catch{}await delay(200);}if(!page)throw Error('No isolated renderer');
 const socket=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});let sequence=0;const pending=new Map();
 socket.onmessage=({data})=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}};
 const call=(method,params)=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
 async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
 try{
  for(let i=0;i<50;i++){if(await evaluate("typeof window.todoCaptureState==='function'"))break;await delay(200);}
  await evaluate("document.querySelector('#settings-btn').click()");
  for(let i=0;i<40;i++){if(await evaluate("document.querySelectorAll('.todo-setting-select').length===3"))break;await delay(100);}
  const defaults=await evaluate("[...document.querySelectorAll('.todo-setting-select')].map(e=>e.value)");
  if(JSON.stringify(defaults)!==JSON.stringify(['0','500','120']))throw Error('Incorrect defaults');
  await evaluate("Promise.all([window.__TAURI_INTERNALS__.invoke('set_setting',{key:'edge_reveal_delay_ms',value:200}),window.__TAURI_INTERNALS__.invoke('set_setting',{key:'edge_hide_delay_ms',value:3000}),window.__TAURI_INTERNALS__.invoke('set_setting',{key:'edge_animation_ms',value:200})])");
  let invalidRejected=false;try{await evaluate("window.__TAURI_INTERNALS__.invoke('set_setting',{key:'edge_reveal_delay_ms',value:17})");}catch{invalidRejected=true;}
  if(!invalidRejected)throw Error('Invalid option accepted');
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'}]});
  const colors=await evaluate("({text:getComputedStyle(document.querySelector('.settings-row__title')).color,window:getComputedStyle(document.querySelector('.window')).backgroundColor})");
  const originalDark=colors.text==='rgb(245, 245, 247)';if(!originalDark)throw Error('Original dark text palette not restored');
  await evaluate("document.querySelector('#settings-body').scrollTop=document.querySelector('#settings-body').scrollHeight");
  const image=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('artifacts/Todo-1.0.1-edge-settings.png',Buffer.from(image.data,'base64'));
  const result={passed:true,defaults,invalidRejected,originalDark,colors,settings:await evaluate("window.__TAURI_INTERNALS__.invoke('get_settings').then(s=>({reveal:s.edge_reveal_delay_ms,hide:s.edge_hide_delay_ms,animation:s.edge_animation_ms}))")};
  fs.writeFileSync('artifacts/settings-1.0.1-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }finally{socket.close();}
}main().catch(e=>{console.error(e);process.exit(1);});
