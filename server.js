import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import handler from './api/requests.js';

const files=new Map([
  ['index.html','text/html'],['style.css','text/css'],['app.js','text/javascript'],
  ['statuses.js','text/javascript'],['design.js','text/javascript'],['room.js','text/javascript'],['mark.svg','image/svg+xml'],
  ['hero.jpg','image/jpeg'],['contact.json','application/json']
]);
const port=Number(process.env.PORT || 3000);
createServer(async (req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  if(pathname==='/api/requests') return handler(req,res);
  const file=pathname==='/' ? 'index.html' : pathname.slice(1);
  if(files.has(file) && ['GET','HEAD'].includes(req.method)){
    try {
      const body=await (file==='contact.json'
        ? readFile(new URL('./contact.local.json',import.meta.url)).catch(error=>{
            if (error.code!=='ENOENT') throw error;
            return readFile(new URL('./public/contact.json',import.meta.url));
          })
        : readFile(new URL('./public/'+file,import.meta.url)));
      res.writeHead(200,{'Content-Type':files.get(file),'X-Content-Type-Options':'nosniff'});
      return res.end(req.method==='HEAD' ? undefined : body);
    } catch {}
  }
  res.writeHead(404); res.end('Page not found');
}).listen(port,'127.0.0.1',()=>console.log('Local preview at http://127.0.0.1:'+port));
