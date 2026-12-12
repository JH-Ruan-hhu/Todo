const fs=require('node:fs');
const out='src/Todo/web';
fs.mkdirSync(out+'/assets',{recursive:true});
// These source files still share lexical bindings. Keep their initialization
// order explicit and leave the reference script in reverse/ untouched.
const modules = [
  'ui/runtime',
  'ui/controls',
  'ui/time-picker',
  'ui/repeat-picker',
  'ui/settings',
  'ui/task-list',
  'ui/quadrants',
  'ui/navigation',
  'ui/composer',
  'ui/task-actions',
  'ui/keyboard-and-pointer',
  'ui/view-options',
  'ui/briefing',
  'ui/startup',
  'task-cache',
  'browsing',
  'subtasks',
  'virtual-list',
  'resources',
  'batch-paste',
];
const js=modules.map(name=>fs.readFileSync('src/Todo/'+name+'.js','utf8').trimEnd()).join('\n\n')
  +'\n\nha().catch((e) => Q(String(e)));\n';
if(/check_update|auto_update|检查更新|update-status|open_update_page/.test(js))throw Error('Unexpected update code');
fs.writeFileSync(out+'/assets/app.js',js);
const html=fs.readFileSync('src/Todo/ui/index.html','utf8');
fs.copyFileSync('reverse/assets/assets/index-BoJUZJ0t.css',out+'/assets/index-BoJUZJ0t.css');
fs.mkdirSync(out+'/assets/fonts',{recursive:true});
for(const name of fs.readdirSync(out+'/assets/fonts'))if(!name.endsWith('.woff2'))fs.unlinkSync(out+'/assets/fonts/'+name);
for(const name of fs.readdirSync('src/Todo/fonts'))if(name.endsWith('.woff2'))fs.copyFileSync('src/Todo/fonts/'+name,out+'/assets/fonts/'+name);
fs.writeFileSync(out+'/index.html',html);fs.copyFileSync('src/Todo/todo.css',out+'/assets/todo.css');
console.log('Built Todo UI.');
