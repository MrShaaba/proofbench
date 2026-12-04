import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {evaluate,diff,fixture} from './engine.mjs';
const root=fileURLToPath(new URL('./public/',import.meta.url));
export function createServer(){return http.createServer(async(req,res)=>{
 const json=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))};
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'");
 try{
  const url=new URL(req.url,'http://localhost');
  if(req.method==='GET'&&url.pathname==='/api/example')return json(fixture(url.searchParams.get('mode')||'baseline'));
  if(req.method==='POST'&&url.pathname==='/api/evaluate'){
   const chunks=[];let bytes=0;
   for await(const chunk of req){bytes+=chunk.length;if(bytes>1000000)throw Error('Input exceeds 1 MB');chunks.push(chunk)}
   const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   return json({result:evaluate(body.current),diff:body.previous?diff(body.previous,body.current):null});
  }
  const files={'/':'index.html','/style.css':'style.css','/app.js':'app.js'};
  if(req.method!=='GET'||!Object.hasOwn(files,url.pathname))return json({error:'Not found'},404);
  const data=await readFile(root+files[url.pathname]);res.setHeader('Content-Type',url.pathname.endsWith('.css')?'text/css':url.pathname.endsWith('.js')?'text/javascript':'text/html');res.end(data);
 }catch(error){json({error:error.message},400)}
})}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||4332);createServer().listen(port,'127.0.0.1',()=>console.log('ProofBench http://localhost:'+port));
}
