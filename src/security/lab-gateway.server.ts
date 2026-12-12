// Local HTTPS lab composition only. Never mount on the existing published site.
import { createApi } from "./api.server";
import { issueSession, newSessionToken, sameOriginPost } from "./session-lifecycle.server";
import type { SqlDatabase } from "./postgres-auth.server";
const origin="https://localhost:18443",issuer="http://localhost:18080/realms/iraf-lab";
const bindingName="__Host-iraf-login";
const attrs="; Path=/; HttpOnly; Secure; SameSite=Lax";
const clear=bindingName+"="+attrs+"; Max-Age=0";
type LabOidc={
  start(binding:string):Promise<URL>;
  finish(callback:string,binding:string):Promise<{issuer:string;subject:string;mfaVerified:boolean}>;
};
function binding(request:Request):string|null{
  const matches=(request.headers.get("cookie")??"").split(";").map(s=>s.trim()).filter(s=>s.startsWith(bindingName+"="));
  if(matches.length!==1)return null;
  const v=matches[0].slice(bindingName.length+1);
  return /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(v)?v:null;
}
function response(status:number,location?:string,cookies:string[]=[]){
  const h=new Headers({"Cache-Control":"no-store, private","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Content-Type":"text/plain; charset=utf-8","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'"});
  if(location)h.set("Location",location);
  for(const c of cookies)h.append("Set-Cookie",c);
  return new Response(status===303?null:"Запрос не выполнен.",{status,headers:h});
}
export function createLabGateway(db:SqlDatabase,oidc:LabOidc){
  const api=createApi({db,issuer,origin});
  return async(request:Request):Promise<Response>=>{
    try{
      const url=new URL(request.url);
      if(url.origin!==origin)return response(403);
      if(url.pathname.startsWith("/api/"))return await api(request);
      if(url.pathname==="/auth/start"){
        if(url.search||!sameOriginPost(request,origin))return response(403);
        const token=newSessionToken(),target=await oidc.start(token);
        if(target.origin!=="http://localhost:18080"||target.pathname!=="/realms/iraf-lab/protocol/openid-connect/auth"||target.username||target.password||target.hash)return response(503);
        return response(303,target.href,[bindingName+"="+token+attrs+"; Max-Age=300"]);
      }
      if(url.pathname==="/auth/callback"){
        if(request.method!=="GET")return response(405);
        const token=binding(request);
        if(!token)return response(401,undefined,[clear]);
        try{
          const identity=await oidc.finish(url.href,token);
          // Lab does not trust untested MFA mapping. Privileged roles stay blocked.
          const issued=await issueSession(request,db,issuer,{...identity,mfaVerified:false});
          return issued.ok?response(303,origin+"/api/me",[clear,issued.cookie]):response(issued.status,undefined,[clear]);
        }catch{return response(401,undefined,[clear]);}
      }
      // No static assets, app HTML, or fallback routes served by this lab gateway yet.
      return response(404);
    }catch{return response(503);}
  };
}
