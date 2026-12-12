import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:https';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHttpsLab } from './https-server.mjs';
import { createLabPool, verifyLabPool } from './pg-driver.mjs';
let server, dir, cert, port;
before(async()=>{
 dir=mkdtempSync(join(tmpdir(),'iraf-https-'));
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost','-keyout',join(dir,'key.pem'),'-out',join(dir,'cert.pem')],{stdio:'ignore'});
 cert=readFileSync(join(dir,'cert.pem'));
 server=createHttpsLab({key:readFileSync(join(dir,'key.pem')),cert,gateway:async req=>{
   const h=new Headers({'cache-control':'no-store'});h.append('set-cookie','a=1; Secure');h.append('set-cookie','b=2; Secure');
   return new Response(req.method==='POST'?await req.text():new URL(req.url).pathname,{headers:h});
 }});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});port=server.address().port;
});
after(async()=>{if(server)await new Promise(r=>server.close(r));if(dir)rmSync(dir,{recursive:true,force:true});});
function get(path='/',method='GET',headers={},body){return new Promise((resolve,reject)=>{
 const req=request({hostname:'127.0.0.1',servername:'localhost',port,path,method,ca:cert,headers:{host:'localhost:18443',...headers},agent:false},res=>{const parts=[];res.on('data',c=>parts.push(c));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(parts).toString()}));});req.on('error',reject);req.end(body);
});}
test('real TLS: local login form and no-store',async()=>{const r=await get();assert.equal(r.status,200);assert.match(r.body,/Keycloak/);assert.match(r.headers['cache-control'],/no-store/);});
test('real TLS: rejects untrusted Host and absolute/ambiguous URLs',async()=>{assert.equal((await get('/','GET',{host:'evil.invalid'})).status,403);assert.equal((await get('//evil.invalid')).status,403);});
test('real TLS: passes request body and separate cookies',async()=>{const r=await get('/api/test','POST',{'content-type':'application/json'},'{"x":1}');assert.equal(r.status,200);assert.equal(r.body,'{"x":1}');assert.deepEqual(r.headers['set-cookie'],['a=1; Secure','b=2; Secure']);});
test('real TLS: blocks wrong method and oversized body',async()=>{assert.equal((await get('/api/test','PUT')).status,405);assert.equal((await get('/api/test','POST',{},'x'.repeat(8193))).status,413);});
test('real TLS: untrusted certificate rejected',async()=>{await assert.rejects(new Promise((resolve,reject)=>{const q=request({hostname:'127.0.0.1',servername:'localhost',port,headers:{host:'localhost:18443'},agent:false},resolve);q.on('error',reject);q.end();}));});
test('pool configuration fixed to restricted loopback account',()=>{class Pool{constructor(config){this.config=config}on(){}}assert.throws(()=>createLabPool(Pool,'short'));const p=createLabPool(Pool,'x'.repeat(24));assert.equal(p.config.host,'127.0.0.1');assert.equal(p.config.user,'iraf_lab_runtime');assert.equal(p.config.max,4);});
test('pool verification rejects elevated role or wrong database',async()=>{for(const row of [{username:'iraf_lab_runtime',db:'iraf_lab',elevated:true,ddl:false},{username:'iraf_lab_runtime',db:'wrong',elevated:false,ddl:false},{username:'iraf_lab_runtime',db:'iraf_lab',elevated:false,ddl:true}])await assert.rejects(verifyLabPool({query:async()=>({rows:[row]})}));});
test('pool verification checks both schemas',async()=>{const calls=[];await verifyLabPool({query:async q=>{calls.push(q);return {rows:[{username:'iraf_lab_runtime',db:'iraf_lab',elevated:false,ddl:false}]};}});assert.equal(calls.length,3);});
