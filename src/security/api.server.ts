// Unpublished API dispatcher. Mount only in isolated HTTPS lab; existing server.ts stays closed.
import { touchSession, revokeSession, sameOriginPost } from "./session-lifecycle.server";
import { listEmployees, PostgresAuthStore, type SqlDatabase } from "./postgres-auth.server";
import { listTasks, createTask, changeTaskStatus } from "./tasks.server";
import { resolvePrincipal } from "./session.server";
import { canAccess, COMPANY } from "./policy";
type Config = { db: SqlDatabase; issuer: string; origin: string };
const headers = {"Cache-Control":"no-store, private","Content-Type":"application/json; charset=utf-8",
  "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY",
  "Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'"};
function json(status:number, body:unknown, cookie?:string) {
  const h = new Headers(headers);
  if(cookie) h.set("Set-Cookie",cookie);
  return new Response(JSON.stringify(body),{status,headers:h});
}
function failure(status:number){return json(status,{ok:false,status});}
function result<T>(r:{ok:true;data:T}|{ok:false;status:number},status=200){
  return r.ok?json(status,r):failure(r.status);
}
async function body(request:Request):Promise<Record<string,unknown>|null>{
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json"||!request.body)return null;
  const reader=request.body.getReader(),chunks:Uint8Array[]=[];let length=0;
  try{
    for(;;){const part=await reader.read();if(part.done)break;length+=part.value.length;
      if(length>8192){await reader.cancel();return null;}chunks.push(part.value);}
    const all=new Uint8Array(length);let offset=0;for(const chunk of chunks){all.set(chunk,offset);offset+=chunk.length;}
    const parsed:unknown=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(all));
    return parsed!==null&&typeof parsed==="object"&&!Array.isArray(parsed)?parsed as Record<string,unknown>:null;
  }catch{return null;}finally{reader.releaseLock();}
}
export function createApi(config:Config){
  // Do not derive trusted origin/issuer from incoming headers.
  const origin=new URL(config.origin);
  if(origin.protocol!=="https:"||origin.origin!==config.origin||!config.issuer)throw new Error("Invalid API configuration");
  const {db,issuer}=config;
  return async(request:Request):Promise<Response>=>{
    try{
      const url=new URL(request.url);
      if(url.origin!==config.origin)return failure(403);
      if(request.headers.get("sec-fetch-site")==="cross-site")return failure(403);
      const routes:Record<string,string>={"/api/me":"GET","/api/logout":"POST","/api/tasks":"GET","/api/tasks/create":"POST","/api/tasks/status":"POST","/api/staff":"GET","/api/staff/change":"POST","/api/assignees":"GET"};
      if(!Object.hasOwn(routes,url.pathname)||url.search)return failure(404);
      if(request.method!==routes[url.pathname])return failure(405);
      if(request.method==="POST"&&!sameOriginPost(request,config.origin))return failure(403);
      if(url.pathname==="/api/logout"){
        const r=await revokeSession(request,db,config.origin);
        return r.ok?json(200,{ok:true,data:null},r.cookie):failure(r.status);
      }
      const auth=await touchSession(request,db,issuer);
      if(!auth.ok)return failure(auth.status);
      const p=auth.principal;
      switch(url.pathname){
        case "/api/me":return json(200,{ok:true,data:{userId:p.userId,role:p.role,companyId:p.companyId,canManageTasks:canAccess(p,"tasks.manage",{companyId:COMPANY})}});
        case "/api/tasks":return result(await listTasks(request,db,issuer));
        case "/api/staff":return result(await listEmployees(request,db,issuer));
        // Fresh MFA evidence is not implemented. Never enable this write by trusting client claims.
        case "/api/staff/change":return failure(403);
        case "/api/assignees":return await db.transaction(async(tx)=>{
          const current=await resolvePrincipal(request,new PostgresAuthStore(tx,true),issuer);
          if(!current.ok)return failure(current.status);
          if(!canAccess(current.principal,"tasks.manage",{companyId:COMPANY}))return failure(403);
          const {rows}=await tx.query<{userId:string;displayName:string}>('SELECT user_id AS "userId",display_name AS "displayName" FROM iraf_auth.memberships WHERE company_id=$1 AND active=true ORDER BY display_name,user_id LIMIT 500',[COMPANY]);
          return json(200,{ok:true,data:rows});
        });
        case "/api/tasks/create":{const v=await body(request);return v?result(await createTask(request,db,issuer,config.origin,v),201):failure(400);}
        case "/api/tasks/status":{const v=await body(request);if(!v||Object.keys(v).some(k=>!["id","status","version"].includes(k)))return failure(400);
          return result(await changeTaskStatus(request,db,issuer,config.origin,v.id,v.status,v.version));}
        default:return failure(404);
      }
    }catch{return failure(503);}
  };
}
