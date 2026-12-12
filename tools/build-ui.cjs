const fs=require('node:fs'),path=require('node:path');
const out='src/Todo/web';fs.mkdirSync(out+'/assets',{recursive:true});
for(const name of fs.readdirSync('reverse/assets/assets'))if(!name.endsWith('.js')){
  const target=out+'/assets/'+name;
  if(/^HarmonyOSSansSC-.*\.woff2$/.test(name)){if(fs.existsSync(target))fs.unlinkSync(target);continue;}
  fs.copyFileSync('reverse/assets/assets/'+name,target);
}
let js=fs.readFileSync('reverse/recovered.js','utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replaceAll('Mist Todo','Todo');
function replace(pattern,replacement){if(!pattern.test(js))throw Error('Recovered UI structure changed: '+pattern);js=js.replace(pattern,replacement);}
replace(/\(f.min = `40`\)/,'(f.min = `0`)');
replace(/\(f.step = `5`\)/,'(f.step = `1`)');
replace(/\(\(e - 40\) \/ 60\) \* 100/,'e');
replace(/,\s+w = Pt\(e.autoUpdate[\s\S]*?  let ee = Nt/, ';\n  let D = Nt(`Todo`, null, `v${e.version} · 字体 MiSans`);\n  let ee = Nt');
replace(/\.\.\.Mt\(`通用`, \[[\s\S]*?\]\),/, '...Mt(`通用`, [ee]),');
replace(/function Et\(e\) \{[\s\S]*?function Ot\(\)/,'function Ot()');
replace(/var Ui = document\.querySelector\(`#update-card`\)[\s\S]*?async function pa\(/, 'function da() {}\nfunction oa(){return false;}\no(`focus-new-task`,()=>{A();Ut();Wr();});\nasync function pa(');
replace(/    t.auto_update === null && \(\(qi = !0\), Xi\(\)\),\s+fa\(\),\s+/,'');
replace(/      checkUpdate: \(\) => \{[\s\S]*?      onClose:/,'      onClose:');
replace(/\(\(Zi = !1\), z === `todo` && L\.focus\(\)\);/,'z === `todo` && L.focus();');
js=js.replace(/^.*(?:takeUpdateStatus:|setAutoUpdate:|checkUpdate:|skipUpdate:|openUpdatePage:|autoUpdate:|setAutoUpdate:).*\n/gm,'');
replace(/    K\(\),\s+await ar\(\),/,'    await todoLoadBrowsing(),\n    K(),\n    await ar(),');
replace(/    z === `todo` && L.focus\(\),/,'    z === `todo` && !V && !todoSubEditor && L.focus(),');
// Keep a tall first title readable; the existing More action remains below it.
replace(/n.length > 0 && t.scrollHeight > t.clientHeight;/,'n.length > 1 && t.scrollHeight > t.clientHeight;');
replace(/    t.scrollHeight > t.clientHeight && r.remove\(\);/,'');
replace(/    document.body.append\(c\),\n    \(re = c\),/,'    todoAddContextChild(c,t),\n    document.body.append(c),\n    (re = c),');
// Share the original completed-task component with the virtualized list.
replace(/function On\(\) \{([\s\S]*?)    for \(let t of e\) \{\n(      let \{ row: e, body: r \} = \$t\(t, `撤销完成`\);[\s\S]*?)      \(r.append\(i\), n.append\(e\)\);\n    \}\n  \}\);\n\}/,
  (_,prefix,body)=>'function todoDoneRow(t) {\n'+body+'      r.append(i); return e;\n}\nfunction On() {'+prefix+'    for (let t of e) n.append(todoDoneRow(t));\n  });\n}');
replace(/setInterval\(\(\) => \{\n  let e = ni\(\);[\s\S]*?\}, 150\);/,'');
replace(/    setInterval\(\(\) => \{\n      \(Ln\(\), z === `todo` && !V && K\(\)\);\n    \}, 6e4\)/,'    todoStartBackgroundWork()');
replace(/o\(`tasks-changed`, async \(\) => \{[\s\S]*?    !V && !ve\(\) && K\(\);\n  \}\)/,'o(`tasks-changed`, todoTasksChanged)');
replace(/ha\(\)\.catch\(/,['browsing','subtasks','virtual-list','resources'].map(name=>fs.readFileSync('src/Todo/'+name+'.js','utf8')).join('\n')+'\nha().catch(');
if(/check_update|auto_update|检查更新|update-status|open_update_page/.test(js))throw Error('Updater was not fully removed');
fs.writeFileSync(out+'/assets/app.js',js);
let html=fs.readFileSync('reverse/assets/index.html','utf8').replaceAll('Mist Todo','Todo').replace('/assets/index-Bg_shPVm.js','/assets/app.js');
html=html.replace(/\s*<!--[^>]*(?:新版本|有新版本)[\s\S]*?-->/g,'').replace(/\s*<div id="update-banner"[\s\S]*?<\/div>/,'').replace(/\s*<div id="update-card"[^>]*><\/div>/,'').replace(/\s*<section id="update-page"[\s\S]*?<\/section>/,'');
html=html.replace('</head>','<meta name="color-scheme" content="light dark"><link rel="preload" href="/assets/fonts/MiSans-Regular.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/todo.css"></head>');
fs.mkdirSync(out+'/assets/fonts',{recursive:true});
for(const name of fs.readdirSync(out+'/assets/fonts'))if(!name.endsWith('.woff2'))fs.unlinkSync(out+'/assets/fonts/'+name);
for(const name of fs.readdirSync('src/Todo/fonts'))if(name.endsWith('.woff2'))fs.copyFileSync('src/Todo/fonts/'+name,out+'/assets/fonts/'+name);
fs.writeFileSync(out+'/index.html',html);fs.copyFileSync('src/Todo/todo.css',out+'/assets/todo.css');
console.log('Built original interface with Todo changes; updater code removed.');
