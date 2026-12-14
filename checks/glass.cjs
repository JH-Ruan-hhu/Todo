// Exercise the compiled styles in Chromium without requiring a live desktop.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const browser = process.env.TODO_TEST_BROWSER || [
  process.env.ProgramFiles + '/Google/Chrome/Application/chrome.exe',
  process.env['ProgramFiles(x86)'] + '/Microsoft/Edge/Application/msedge.exe',
].find(p => fs.existsSync(p));
if (!browser) throw Error('Set TODO_TEST_BROWSER to a Chromium executable');
fs.mkdirSync('artifacts', {recursive:true});
const temp = fs.mkdtempSync(path.resolve('artifacts/glass-check-'));
try {
  const links = ['index-BoJUZJ0t.css', 'todo.css'].map(name =>
    '<link rel="stylesheet" href="' + pathToFileURL(path.resolve('src/Todo/web/assets',name)) + '">').join('');
  const file = path.join(temp, 'test.html');
  fs.writeFileSync(file, links + `
    <div class="window"><div class="group"><span class="task__title">Todo</span></div></div>
    <script>
    const root = document.documentElement;
    const dark = matchMedia('(prefers-color-scheme: dark)').matches;
    const panel = document.querySelector('.window');
    const card = document.querySelector('.group');
    function alpha(el) {
      const c = getComputedStyle(el).backgroundColor;
      return c.startsWith('rgba(') ? parseFloat(c.split(',')[3]) : 1;
    }
    function check(ok, label) { if (!ok) { root.dataset.failed = [label,root.dataset.grain,root.style.getPropertyValue('--bg-opacity'),alpha(panel),alpha(card)].join('/'); throw Error(label); } }
    root.dataset.mode = 'acrylic';
    for (const grain of ['off','fine','standard','coarse']) {
      root.dataset.grain = grain;
      let prev = -1, prevCard = -1;
      for (const level of [0, .5, 1]) {
        root.style.setProperty('--bg-opacity', level);
        const tint = alpha(panel), surface = alpha(card);
        const noise = getComputedStyle(panel, '::before');
        check(tint > prev && surface > prevCard, 'slider');
        check(level || (!tint && !surface), 'zero');
        check(tint <= .25 && surface <= .14, 'tint');
        check(getComputedStyle(card).backgroundImage.split(',').every(layer => layer.trim() === 'none'),'card noise');
        check(grain === 'off' ? noise.content === 'none' :
          noise.backgroundImage !== 'none' && Math.abs(Number(noise.opacity)-.55*level)<.001, 'grain');
        for(const el of [panel,card,card.firstChild]) check(getComputedStyle(el).opacity==='1','text');
        prev = tint; prevCard = surface;
      }
    }
    root.dataset.mode = 'solid';
    root.style.setProperty('--bg-opacity', 0);
    check(alpha(panel) >= .74, 'solid');
    root.dataset.passed = dark ? 'dark' : 'light';
    </script>`);
  for (const scheme of ['light','dark']) {
    const html = execFileSync(browser, [
      '--headless=new','--no-first-run','--disable-gpu','--disable-background-networking',
      '--user-data-dir='+path.join(temp,scheme),
      ...(scheme === 'dark' ? ['--force-dark-mode'] : []),
      '--dump-dom',pathToFileURL(file).href
    ],{windowsHide:true,encoding:'utf8',timeout:30000,stdio:['ignore','pipe','pipe']});
    if (!html.trim()) throw Error('No DOM returned by '+browser);
    if (!html.includes('data-passed="'+scheme+'"')) throw Error('Glass test failed: '+scheme+' '+html.slice(0,650));
    console.log('PASS glass '+scheme);
  }
} finally {
  fs.rmSync(temp, {recursive:true,force:true,maxRetries:5});
}
