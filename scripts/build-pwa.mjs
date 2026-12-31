import { readFile, readdir, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
const out=path.resolve('out');
async function walk(dir){
 const result=[];
 for(const e of await readdir(dir,{withFileTypes:true})){
   const f=path.join(dir,e.name);
   if(e.isDirectory())result.push(...await walk(f));
   else if(e.isFile())result.push(f);
 }
 return result;
}
const files=(await walk(out)).filter(f=>{
 const rel=path.relative(out,f).replaceAll(path.sep,'/');
 return rel==='index.html'||rel==='manifest.webmanifest'||rel.startsWith('_next/static/')||(/^icons\/.+\.png$/i.test(rel));
}).sort();
if(!files.some(f=>f.endsWith(path.sep+'index.html'))||!files.some(f=>f.includes(path.sep+'_next'+path.sep+'static'+path.sep)))throw Error('Export Next.js incomplet.');
const assets=['/',...files.map(f=>'/'+path.relative(out,f).split(path.sep).map(encodeURIComponent).join('/'))];
const hash=createHash('sha256');
const template=await readFile('scripts/sw-template.js','utf8');hash.update(template);
for(const file of files){hash.update(path.relative(out,file));hash.update(await readFile(file));}
const version=hash.digest('hex').slice(0,16);
await writeFile(path.join(out,'sw.js'),template.replace('__DUO_CACHE__','duo-2027-v101-'+version).replace('__DUO_ASSETS__',JSON.stringify(assets)));
for(const icon of ['icon-192.png','icon-512.png','apple-touch-icon.png']){
 try{await stat(path.join(out,'icons',icon));}
 catch{console.warn('Icône DUO manquante : public/icons/'+icon+' — à copier depuis l’archive v1.0 avant publication.');}
}
console.log('PWA : '+assets.length+' ressources précachées, version '+version);
