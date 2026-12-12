const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 let target;for(let i=0;i<60;i++){try{const pages=await fetch('http://127.0.0.1:9338/json',{signal:AbortSignal.timeout(1000)}).then(r=>r.json());target=pages.find(t=>t.type==='page'&&t.url.startsWith('https://todo.local'));if(target)break;}catch{}await sleep(200);}
 if(!target)throw Error('Todo did not start');
 const socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((res,rej)=>{socket.onopen=res;socket.onerror=rej;});let next=0;const calls=new Map();
 socket.onmessage=({data})=>{const r=JSON.parse(data);if(r.id){const call=calls.get(r.id);calls.delete(r.id);r.error?call.reject(r.error):call.resolve(r.result);}};
 const call=(method,params)=>new Promise((resolve,reject)=>{const id=++next;calls.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
 async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
 try{
  for(let i=0;i<50;i++){if(await evaluate("typeof window.todoCaptureState==='function'"))break;await sleep(200);}
  await evaluate("document.querySelector('#settings-btn').click()");
  for(let i=0;i<20;i++){if(await evaluate("!!document.querySelector('input[aria-label=\"背景不透明度\"]')"))break;await sleep(100);}
  const range=await evaluate("(()=>{const el=document.querySelector('input[aria-label=\"背景不透明度\"]');return {min:el.min,max:el.max,step:el.step};})()");
  if(range.min!=='0'||range.max!=='100'||range.step!=='1')throw Error('Opacity range not extended');
  const edgeOptions=await evaluate("[...document.querySelectorAll('.todo-setting-select')].map(el=>({name:el.getAttribute('aria-label'),value:el.value,options:[...el.options].map(o=>o.value)}))");
  if(JSON.stringify(edgeOptions.map(o=>o.options))!==JSON.stringify([['0','50','100','200'],['0','300','500','1000','2000','3000'],['-1','0','80','120','160','180','200']]))throw Error('Edge options differ from request');
  for(const name of ['展开延迟','隐藏延迟','动画时长']){
   await evaluate(`(()=>{const el=document.querySelector('select[aria-label="${name}"]');el.value=el.options[el.options.length-1].value;el.dispatchEvent(new Event('change'));})()`);await sleep(80);
  }
  const configured=await evaluate("window.__TAURI_INTERNALS__.invoke('get_settings').then(s=>({reveal:s.edge_reveal_delay_ms,hide:s.edge_hide_delay_ms,animation:s.edge_animation_ms}))");
  if(configured.reveal!==200||configured.hide!==3000||configured.animation!==200)throw Error('Edge options were not saved');
  const samples=[];
  for(const value of [100,40,10,0]){
   await evaluate(`(()=>{const el=document.querySelector('input[aria-label="背景不透明度"]');el.value='${value}';el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));})()`);await sleep(150);
   const style=await evaluate("({css:getComputedStyle(document.documentElement).getPropertyValue('--bg-opacity'),background:getComputedStyle(document.querySelector('.window')).backgroundColor,foregroundOpacity:getComputedStyle(document.querySelector('.settings-row__title')).opacity})");
   for(const [colorName,color]of [['light','#f0f0f0'],['dark','#282828']]){
    fs.writeFileSync('artifacts/opacity-backdrop-color.txt',color);await sleep(180);
    const screenshot=path.resolve(`artifacts/opacity-${value}-${colorName}.png`);
    const result=cp.execFileSync(process.env.TODO_CHECK_POWERSHELL||'powershell.exe',['-NoProfile','-File','checks/opacity-desktop.ps1','-Mode','capture','-OutputPath',screenshot],{encoding:'utf8',windowsHide:true});
    samples.push({opacity:value,color:colorName,...style,pixel:JSON.parse(result.trim())});
   }
  }
  const distance=(a,b)=>Math.sqrt(['r','g','b'].reduce((sum,k)=>sum+(a[k]-b[k])**2,0));
  const response=value=>{const pair=samples.filter(s=>s.opacity===value);return distance(pair[0].pixel,pair[1].pixel);};
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'}]});await sleep(80);
  const dark=await evaluate("({foreground:getComputedStyle(document.querySelector('.settings-row__title')).color,surface:getComputedStyle(document.querySelector('#settings-body .group')).backgroundColor,scheme:getComputedStyle(document.documentElement).colorScheme})");
  const darkShot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('artifacts/Todo-1.0.1-dark.png',Buffer.from(darkShot.data,'base64'));
  const result={range,edgeOptions,configured,dark,samples,background_response:{opaque:response(100),forty:response(40),ten:response(10),clear:response(0)},saved:await evaluate("window.__TAURI_INTERNALS__.invoke('get_settings').then(s=>s.opacity)")};
  const darkChannels=dark.foreground.match(/\d+/g)?.map(Number)||[];
  result.passed=response(40)>response(100)+10&&response(10)>response(40)&&response(0)>=response(10)-8&&result.saved===0&&samples.every(s=>s.foregroundOpacity==='1')&&darkChannels.slice(0,3).every(c=>c>180);
  fs.writeFileSync('artifacts/opacity-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));if(!result.passed)process.exitCode=1;
 }finally{socket.close();}
}
main().catch(error=>{console.error(error);process.exit(1);});
