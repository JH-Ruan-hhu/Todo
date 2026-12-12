const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib'), crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(fs.readFileSync('reverse/extraction.json','utf8').replace(/^\uFEFF/,''));
const binary=fs.readFileSync('delivery/mist-todo-v0.4.1-beta.exe');
if(sha(binary)!==manifest.sourceSha256)throw Error('Original executable identity mismatch');
for(const a of manifest.assets){
  const content=zlib.brotliDecompressSync(binary.subarray(a.offset,a.offset+a.compressedBytes));
  if(content.length!==a.bytes||sha(content)!==a.sha256)throw Error('Invalid extracted asset: '+a.name);
  const target=path.join('reverse/assets',a.name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,content);
}
console.log('Verified and freshly extracted all '+manifest.assets.length+' original resources.');
