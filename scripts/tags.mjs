import {readFile,writeFile,rename,rm,lstat} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import path from 'node:path';

export function tagWriter(root){
 let queue=Promise.resolve();
 async function save({history,video,tag}){
  const catalog=JSON.parse(await readFile(path.join(root,'data/manifest.json'),'utf8'));
  if(!catalog.histories.some(h=>h.name===history)||!catalog.videos.some(v=>v.name===video)||
     !['good','problematic','unlabeled'].includes(tag)||path.basename(history)!==history||history.startsWith('.'))throw Error('Invalid selection');
  const base=path.join(root,'data/results'),dir=path.join(base,history);
  if(!(await lstat(base)).isDirectory()||!(await lstat(dir)).isDirectory())throw Error('Invalid history');
  const file=path.join(dir,'tag.json'),tmp=path.join(dir,'.tags-'+randomUUID());
  let tags={};
  try{
   if(!(await lstat(file)).isFile())throw Error('Invalid tag file');
   tags=JSON.parse(await readFile(file,'utf8'));
  }catch(e){if(e.code!=='ENOENT')throw e;}
  if(!tags||typeof tags!=='object'||Array.isArray(tags))throw Error('Invalid tag file');
  tags[video]=tag;
  try{await writeFile(tmp,JSON.stringify(tags,null,4)+'\n',{flag:'wx'});await rename(tmp,file);}
  finally{await rm(tmp,{force:true});}
  return tags;
 }
 return input=>{const task=queue.then(()=>save(input));queue=task.catch(()=>{});return task;};
}
