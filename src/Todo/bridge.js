(() => {
  const calls=new Map(), callbacks=new Map(), events=new Map();let next=0;
  window.__TAURI_INTERNALS__={
    transformCallback(fn,once=false){const id=++next;callbacks.set(id,{fn,once});return id;},
    invoke(command,args={}){
      if(command==='plugin:app|version')return Promise.resolve('1.3.3');
      if(command==='plugin:event|listen'){const id=++next;events.set(id,{event:args.event,handler:args.handler});return Promise.resolve(id);}
      if(command==='plugin:event|unlisten'){events.delete(args.eventId);return Promise.resolve();}
      return new Promise((resolve,reject)=>{const id=++next;calls.set(id,{resolve,reject});window.chrome.webview.postMessage({id,command,args});});
    }
  };
  window.__TAURI_EVENT_PLUGIN_INTERNALS__={unregisterListener(event,id){const listener=events.get(id);if(listener)callbacks.delete(listener.handler);events.delete(id);}};
  window.chrome.webview.addEventListener('message',({data})=>{
    if(data.event){for(const [id,entry]of events)if(entry.event===data.event){const callback=callbacks.get(entry.handler);if(callback){try{callback.fn({event:data.event,id,payload:data.payload});}catch(e){console.error(e);}if(callback.once)callbacks.delete(entry.handler);}}}
    else {const call=calls.get(data.id);if(call){calls.delete(data.id);data.error?call.reject(data.error):call.resolve(data.result);}}
  });
})();
