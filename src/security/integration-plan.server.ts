// Pure dry-run policy. No fetch, credentials, provider SDK, persistence or external writes.
import { COMPANY, canAccess, type Principal } from "./policy";
export type IntegrationResource = "land-register" | "document-index" | "finance-register";
export type IntegrationRequest = {companyId:string;provider:"airtable"|"onedrive";resource:IntegrationResource;mode:"preview"};
export function planIntegration(principal:Principal|null,input:unknown){
  if(!input||typeof input!=="object"||Array.isArray(input))return null;
  const r=input as Record<string,unknown>;
  if(Object.keys(r).some(k=>!["companyId","provider","resource","mode"].includes(k))||
     r.companyId!==COMPANY||r.mode!=="preview"||!principal||principal.role!=="owner")return null;
  const permitted=(r.provider==="airtable"&&(r.resource==="land-register"||r.resource==="finance-register"||r.resource==="document-index"))||
    (r.provider==="onedrive"&&r.resource==="document-index");
  if(!permitted)return null;
  const action=r.resource==="land-register"?"land.read":r.resource==="finance-register"?"finance.read":"documents.read";
  if(!canAccess(principal,action,{companyId:COMPANY}))return null;
  return {companyId:COMPANY,provider:r.provider,resource:r.resource,mode:"preview",networkEnabled:false,writeEnabled:false} as const;
}
