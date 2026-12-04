import {randomUUID, createHash, timingSafeEqual} from 'node:crypto';
import {choices} from '../public/design.js';
import {statuses} from '../public/statuses.js';
import {storage, validId} from '../lib/storage.js';

const MAX_BODY=760_000;
const digest=value=>createHash('sha256').update(value).digest();
const field=(value,max)=>typeof value==='string' ? value.trim().slice(0,max) : '';
function validate(input) {
  if (!input || !['contact','design'].includes(input.type)) return null;
  const {type}=input;
  const name=field(input.name,100), email=field(input.email,200), notes=field(input.notes,2000);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (type==='contact' && !notes)) return null;
  const record={type,name,email,notes};
  if (type==='contact') return record;
  record.design={};
  for (const [key,option] of Object.entries(choices)) {
    const value=input.design?.[key];
    const valid=option.values ? option.values.includes(value) : option.color ?
      typeof value==='string' && /^#[a-f\d]{6}$/i.test(value) :
      typeof value==='number' && value>=option.min && value<=option.max;
    if (!valid) return null;
    record.design[key]=value;
  }
  if (input.attachment) {
    if (typeof input.attachment!=='string' || input.attachment.length>740_000 ||
        !/^data:image\/jpeg;base64,\/9j\/[A-Za-z\d+/]+={0,2}$/.test(input.attachment)) return null;
    record.attachment=input.attachment;
  }
  return record;
}
async function readBody(req) {
  if (Number(req.headers['content-length'])>MAX_BODY) return null;
  if (req.body !== undefined) {
    const raw=typeof req.body==='string' ? req.body : JSON.stringify(req.body);
    return Buffer.byteLength(raw)<=MAX_BODY ? JSON.parse(raw) : null;
  }
  const chunks=[];
  let size=0;
  for await (const chunk of req) {
    size+=chunk.length;
    if(size<=MAX_BODY) chunks.push(chunk);
  }
  return size<=MAX_BODY ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : null;
}
export default async function handler(req,res) {
  const send=(status,data)=>{
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(JSON.stringify(data));
  };
  try {
    if (req.method==='POST') {
      if (!req.headers['content-type']?.startsWith('application/json')) return send(415,{error:'Send the request as JSON.'});
      let input;
      try { input=await readBody(req); }
      catch { return send(400,{error:'The request could not be read.'}); }
      if (!input) return send(413,{error:'The request exceeds the attachment limit.'});
      const record=validate(input);
      if (!record) return send(400,{error:'Check your contact details, design and attachment.'});
      const now=Date.now();
      record.id=String(now)+'-'+randomUUID();
      record.created=new Date(now).toISOString();
      await (await storage()).put(record);
      return send(201,{id:record.id});
    }
    if (req.method==='GET' || req.method==='PATCH') {
      const key=process.env.ADMIN_KEY;
      if (!key) return send(503,{error:'Set ADMIN_KEY to enable the dashboard.'});
      if (!timingSafeEqual(digest(req.headers.authorization || ''),digest('Bearer '+key))) return send(401,{error:'Invalid admin key.'});
      const db=await storage();
      const id=new URL(req.url,'http://localhost').searchParams.get('id');
      if (req.method==='PATCH') {
        let input;
        try { input=await readBody(req); }
        catch { return send(400,{error:'The update could not be read.'}); }
        if (!validId(id) || !statuses.includes(input?.status)) return send(400,{error:'Choose a valid request and status.'});
        return await db.updateStatus(id,input.status)
          ? send(200,{status:input.status})
          : send(404,{error:'Request unavailable.'});
      }
      if (id!==null) {
        const record=validId(id) ? await db.get(id) : null;
        return record?.attachment ? send(200,{attachment:record.attachment}) : send(404,{error:'Reference unavailable.'});
      }
      const ids=await db.ids(), records=[];
      for(let offset=0;offset<ids.length;offset+=8) {
        for(const record of await Promise.all(ids.slice(offset,offset+8).map(id=>db.get(id)))) {
          if(record) {
            const {attachment,...summary}=record;
            records.push({...summary,status:summary.status || statuses[0],hasAttachment:Boolean(attachment)});
          }
        }
      }
      return send(200,{records});
    }
    res.setHeader('Allow','GET, POST, PATCH');
    return send(405,{error:'Method unavailable.'});
  } catch {
    return send(503,{error:'Request storage is temporarily unavailable.'});
  }
}
