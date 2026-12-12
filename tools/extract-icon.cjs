const fs=require('node:fs'),crypto=require('node:crypto');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const manifest=JSON.parse(fs.readFileSync('reverse/icon-extraction.json','utf8'));
const source=fs.readFileSync(manifest.source);
if(sha(source)!==manifest.sourceSha256)throw Error('Original executable identity changed');
const header=Buffer.alloc(6+16*manifest.images.length);header.writeUInt16LE(1,2);header.writeUInt16LE(manifest.images.length,4);
const payloads=[];let offset=header.length;
manifest.images.forEach((image,index)=>{
 const data=source.subarray(image.offset,image.offset+image.bytes);if(sha(data)!==image.sha256)throw Error('Icon resource hash mismatch');
 const at=6+16*index;header[at]=image.width;header[at+1]=image.height;header[at+2]=image.colorCount;header.writeUInt16LE(image.planes,at+4);header.writeUInt16LE(image.bitCount,at+6);header.writeUInt32LE(data.length,at+8);header.writeUInt32LE(offset,at+12);
 payloads.push(data);offset+=data.length;fs.writeFileSync(`artifacts/original-icon-${image.width||256}.png`,data);
});
fs.writeFileSync('reverse/original-icon.ico',Buffer.concat([header,...payloads]));
console.log('Recovered original icon sizes: '+manifest.images.map(i=>i.width||256).join(', '));
