// Same-origin client for future authenticated screens; never expose database credentials.
import type { TaskRow } from "../security/tasks.server";
import type { NewTask,TaskStatus } from "./task-model";
import type { StaffRow } from "../components/security/staff-model";
import type { Role } from "../security/policy";
export type Viewer={userId:string;role:Role;companyId:string;canManageTasks:boolean};
export type Assignee={userId:string;displayName:string};
export class ApiError extends Error{
  constructor(public readonly status:number){super("API request failed: "+status);}
}
async function call<T>(path:string,payload?:unknown,post=false):Promise<T>{
  const response=await fetch(path,{method:post?"POST":"GET",credentials:"same-origin",cache:"no-store",
    redirect:"error",headers:post?{"Content-Type":"application/json","Accept":"application/json"}:{"Accept":"application/json"},
    ...(post?{body:JSON.stringify(payload??{})}:{})});
  if(!response.ok)throw new ApiError(response.status);
  if(!response.headers.get("content-type")?.startsWith("application/json"))throw new ApiError(502);
  const data=await response.json();
  if(data?.ok!==true||!Object.hasOwn(data,"data"))throw new ApiError(502);
  return data.data as T;
}
export const irafApi={
  me:()=>call<Viewer>("/api/me"),
  tasks:()=>call<TaskRow[]>("/api/tasks"),
  assignees:()=>call<Assignee[]>("/api/assignees"),
  staff:()=>call<StaffRow[]>("/api/staff"),
  createTask:(task:NewTask)=>call<TaskRow>("/api/tasks/create",task,true),
  changeTaskStatus:(id:string,status:TaskStatus,version:number)=>call<TaskRow>("/api/tasks/status",{id,status,version},true),
  logout:()=>call<null>("/api/logout",{},true)
};
