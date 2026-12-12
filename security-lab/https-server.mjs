import { createServer } from "node:https";

const origin = "https://localhost:18443";
const loginHtml = '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ИРАФ-АГРО — локальный тест</title><h1>ИРАФ-АГРО</h1><p>Локальный тест. Только вымышленные сотрудники.</p><form method="post" action="/auth/start"><button>Войти через Keycloak</button></form></html>';
export function createHttpsLab({key,cert,gateway}) {
  let windowStart=Date.now(), count=0, inflight=0;
  const server=createServer({key,cert,minVersion:"TLSv1.2",maxHeaderSize:8192,requestTimeout:10000,headersTimeout:5000},async(req,res)=>{
    const fail=(status)=>{res.writeHead(status,{"Cache-Control":"no-store","Content-Type":"text/plain; charset=utf-8","Connection":"close","X-Content-Type-Options":"nosniff"});res.end("Request denied");};
    if(req.headers.host!=="localhost:18443"||!req.url?.startsWith("/")||req.url.startsWith("//")||req.url.includes("\\")||req.url.length>4096)return fail(403);
    if(!["GET","POST"].includes(req.method))return fail(405);
    if(Date.now()-windowStart>=60000){windowStart=Date.now();count=0;}
    if(++count>120||inflight>=8)return fail(429);
    inflight++;
    try {
      const url=new URL(req.url,origin);
      if(url.origin!==origin)return fail(403);
      let length=0;const chunks=[];
      for await(const chunk of req){length+=chunk.length;if(length>8192){fail(413);return;}chunks.push(chunk);}
      if(req.method==="GET"&&length)return fail(400);
      if(req.method==="GET"&&req.url==="/"){
        res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store, private","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self' http://localhost:18080"});
        return res.end(loginHtml);
      }
      const headers=new Headers();
      for(const [k,v] of Object.entries(req.headers)){
        if(v!==undefined&&!["connection","transfer-encoding","content-length","host"].includes(k))headers.set(k,Array.isArray(v)?v.join(", "):v);
      }
      const r=await gateway(new Request(url,{method:req.method,headers,...(req.method==="POST"&&length?{body:Buffer.concat(chunks)}:{})}));
      const out={};
      for(const [k,v] of r.headers)if(k!=="set-cookie")out[k]=v;
      const cookies=r.headers.getSetCookie();if(cookies.length)out["set-cookie"]=cookies;
      res.writeHead(r.status,out);res.end(Buffer.from(await r.arrayBuffer()));
    }catch{if(!res.headersSent)fail(503);else res.destroy();}
    finally{inflight--;}
  });
  server.maxConnections=32;
  server.setTimeout(15000,socket=>socket.destroy());
  return server;
}
