import {mkdir, readFile, readdir, rename, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';

export const validId = id => typeof id === 'string' && /^\d{13}-[a-f0-9-]{36}$/.test(id);
const localDirectory=resolve('.orders');
const latest=names=>names.filter(validId).sort().reverse().slice(0,50);
export async function storage() {
  const repo=process.env.GITHUB_DATA_REPO;
  const token=process.env.GITHUB_DATA_TOKEN;
  if (!process.env.VERCEL && !repo && !token) {
    await mkdir(localDirectory,{recursive:true});
    const path=id=>resolve(localDirectory,id+'.json');
    return {
      put: record=>writeFile(path(record.id),JSON.stringify(record),{flag:'wx'}),
      ids: async()=>latest((await readdir(localDirectory)).filter(name=>name.endsWith('.json')).map(name=>name.slice(0,-5))),
      async updateStatus(id, status) {
        const record=await this.get(id);
        if (!record) return false;
        const temporary=path(id+'.'+randomUUID());
        await writeFile(temporary,JSON.stringify({...record,status}),{flag:'wx'});
        await rename(temporary,path(id));
        return true;
      },
      get: async id=>{
        try { return JSON.parse(await readFile(path(id),'utf8')); }
        catch (error) { if (error.code === 'ENOENT') return null; throw error; }
      }
    };
  }
  const directory=process.env.GITHUB_DATA_DIR || 'interiors/orders';
  if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo || '') ||
      !directory.split('/').every(part=>/^[\w-]+$/.test(part))) throw new Error('Invalid storage configuration');
  async function github(path, init={}) {
    const response=await fetch('https://api.github.com/repos/'+repo+path,{
      ...init,
      signal:AbortSignal.timeout(10000),
      headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'Content-Type':'application/json'}
    });
    return response;
  }
  const check=await github('');
  if (!check.ok || !(await check.json()).private) throw new Error('The storage repository must be private');
  const base='/contents/'+directory;
  return {
    async put(record) {
      const body=JSON.stringify({message:'Add studio request '+record.id,content:Buffer.from(JSON.stringify(record)).toString('base64')});
      for (let attempt=0;attempt<3;attempt++) {
        const response=await github(base+'/'+record.id+'.json',{method:'PUT',body});
        if (response.ok) return;
        if (response.status !== 409) break;
        await new Promise(resolve=>setTimeout(resolve,120*(attempt+1)));
      }
      throw new Error('Unable to save request');
    },
    async ids() {
      const response=await github(base);
      if(response.status===404) return [];
      if(!response.ok) throw new Error('Unable to list requests');
      return latest((await response.json()).filter(file=>file.type==='file' && file.name.endsWith('.json')).map(file=>file.name.slice(0,-5)));
    },
    async updateStatus(id,status) {
      const path=base+'/'+id+'.json';
      for (let attempt=0;attempt<3;attempt++) {
        const response=await github(path);
        if (response.status===404) return false;
        if (!response.ok) break;
        const file=await response.json();
        const record=JSON.parse(Buffer.from(file.content,'base64').toString('utf8'));
        const updated=await github(path,{method:'PUT',body:JSON.stringify({
          message:'Update studio request '+id,
          sha:file.sha,
          content:Buffer.from(JSON.stringify({...record,status})).toString('base64')
        })});
        if (updated.ok) return true;
        if (updated.status!==409) break;
      }
      throw new Error('Unable to update request');
    },
    async get(id) {
      const response=await github(base+'/'+id+'.json');
      if(response.status===404) return null;
      if(!response.ok) throw new Error('Unable to load request');
      return JSON.parse(Buffer.from((await response.json()).content,'base64').toString('utf8'));
    }
  };
}
