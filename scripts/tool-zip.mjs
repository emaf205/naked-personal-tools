import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';

const table = Array.from({length:256},(_,i) => {
  for (let b=0;b<8;b++) i=i&1 ? (i>>>1)^0xedb88320 : i>>>1;
  return i>>>0;
});
function crc32(buf){
  let crc=0xffffffff;
  for(const byte of buf)crc=(crc>>>8)^table[(crc^byte)&255];
  return (crc^0xffffffff)>>>0;
}
async function entries(dir,path=''){
  const files=await readdir(dir,{withFileTypes:true});
  const result=[];
  for(const file of files.sort((a,b)=>a.name.localeCompare(b.name))){
    if(file.name.startsWith('.') || file.name.endsWith('.zip')) continue;
    const rel=path+file.name, full=join(dir,file.name);
    if(file.isDirectory()) result.push(...await entries(full,rel+'/'));
    else if(file.isFile()) result.push([rel,await readFile(full)]);
  }
  return result;
}
export async function makeToolZip(dir, out, {folder='simple-pdf-sign', extras=[]}={}){
  if(!/^[a-z0-9-]+$/.test(folder))throw new Error('Invalid ZIP folder');
  const files=await entries(dir);
  const known=new Set(files.map(([rel])=>rel));
  for(const [rel,content] of extras){
    if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(rel) || known.has(rel))throw new Error('Invalid or duplicate ZIP entry: '+rel);
    files.push([rel,content]);
    known.add(rel);
  }
  const local=[], central=[];
  let offset=0, centralSize=0;
  for(const [rel,content] of files){
    const name=Buffer.from(folder+'/'+rel);
    const payload=deflateRawSync(content);
    const crc=crc32(content);
    const h=Buffer.alloc(30), d=Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(8,8);h.writeUInt16LE(33,12);
    h.writeUInt32LE(crc,14);h.writeUInt32LE(payload.length,18);h.writeUInt32LE(content.length,22);h.writeUInt16LE(name.length,26);
    d.writeUInt32LE(0x02014b50,0);d.writeUInt16LE(20,4);d.writeUInt16LE(20,6);d.writeUInt16LE(0x800,8);d.writeUInt16LE(8,10);d.writeUInt16LE(33,14);
    d.writeUInt32LE(crc,16);d.writeUInt32LE(payload.length,20);d.writeUInt32LE(content.length,24);d.writeUInt16LE(name.length,28);d.writeUInt32LE(offset,42);
    local.push(h,name,payload);central.push(d,name);
    offset+=h.length+name.length+payload.length;centralSize+=d.length+name.length;
  }
  const end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);
  end.writeUInt32LE(centralSize,12);end.writeUInt32LE(offset,16);
  await writeFile(out,Buffer.concat([...local,...central,end]));
}
