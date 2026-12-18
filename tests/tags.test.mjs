import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {tagWriter} from '../scripts/tags.mjs';

test('local tags are scoped to known histories and videos and preserve simultaneous edits',async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'trajectory-tags-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const dir=path.join(root,'data/results/sample');
 await mkdir(dir,{recursive:true});
 await writeFile(path.join(root,'data/manifest.json'),JSON.stringify({histories:[{name:'sample'}],videos:[{name:'a.mov'},{name:'b.mov'}]}));
 const write=tagWriter(root),input={history:'sample',video:'a.mov',tag:'good'};
 await Promise.all([write(input),write({...input,video:'b.mov',tag:'problematic'})]);
 const saved=async()=>JSON.parse(await readFile(path.join(dir,'tag.json'),'utf8'));
 assert.deepEqual(await saved(),{'a.mov':'good','b.mov':'problematic'});
 for(const invalid of [{history:'../other'},{video:'unknown'},{tag:'invalid'}])await assert.rejects(write({...input,...invalid}));
 await write({...input,tag:'unlabeled'});
 assert.deepEqual(await saved(),{'a.mov':'unlabeled','b.mov':'problematic'});
});
