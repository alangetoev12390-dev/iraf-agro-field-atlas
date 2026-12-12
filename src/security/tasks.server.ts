// Server-only task persistence. HTTP handlers are intentionally not registered yet.
import { COMPANY, canAccess } from "./policy";
import { resolvePrincipal } from "./session.server";
import { PostgresAuthStore, type SqlDatabase } from "./postgres-auth.server";
import { sameOriginPost } from "./session-lifecycle.server";
import { isUuid, isTaskStatus, parseNewTask, type TaskStatus, type TaskPriority } from "../lib/task-model";

export type TaskRow = { id:string; companyId:string; title:string; status:TaskStatus;
  priority:TaskPriority; due:string; assigneeId:string; version:number };
type Result<T> = {ok:true;data:T} | {ok:false;status:400|401|403|404|409|503};
const columns = 'id,company_id AS "companyId",title,status,priority,to_char(due,\'YYYY-MM-DD\') AS due,assignee_id AS "assigneeId",version';

// No client company or actor parameter. Restricted users only receive assigned tasks.
export async function listTasks(request:Request,db:SqlDatabase,issuer:string):Promise<Result<TaskRow[]>> {
  try {
    return await db.transaction(async (tx):Promise<Result<TaskRow[]>>=>{
      const a=await resolvePrincipal(request,new PostgresAuthStore(tx,true),issuer);
      if(!a.ok)return a;
      if(!canAccess(a.principal,"tasks.read",{companyId:COMPANY,assigneeId:a.principal.userId}))return {ok:false,status:403};
      const all=canAccess(a.principal,"tasks.manage",{companyId:COMPANY});
      const q=await tx.query<TaskRow>("SELECT "+columns+" FROM iraf_work.tasks WHERE company_id=$1"+
        (all?"":" AND assignee_id=$2")+" ORDER BY due,id LIMIT 500",all?[COMPANY]:[COMPANY,a.principal.userId]);
      return {ok:true,data:q.rows};
    });
  }catch{return {ok:false,status:503};}
}

// Caller must impose request-size and rate limits; retries after uncertain commits need
// an idempotency key in the future HTTP layer. No automatic retry.
export async function createTask(request:Request,db:SqlDatabase,issuer:string,origin:string,input:unknown):Promise<Result<TaskRow>> {
  if(!sameOriginPost(request,origin))return {ok:false,status:403};
  const v=parseNewTask(input);
  if(!v)return {ok:false,status:400};
  try{
    return await db.transaction(async(tx):Promise<Result<TaskRow>>=>{
      const a=await resolvePrincipal(request,new PostgresAuthStore(tx,true),issuer);
      if(!a.ok)return a;
      if(!canAccess(a.principal,"tasks.manage",{companyId:COMPANY}))return {ok:false,status:403};
      const m=await tx.query("SELECT user_id FROM iraf_auth.memberships WHERE company_id=$1 AND user_id=$2 AND active=true FOR UPDATE",[COMPANY,v.assigneeId]);
      if(m.rows.length!==1)return {ok:false,status:400};
      const q=await tx.query<TaskRow>("INSERT INTO iraf_work.tasks(id,company_id,title,status,priority,due,assignee_id,created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING "+columns,
        [crypto.randomUUID(),COMPANY,v.title,"Новое",v.priority,v.due,v.assigneeId,a.principal.userId]);
      if(q.rows.length!==1)throw new Error("Insert failed");
      await tx.query("INSERT INTO iraf_work.task_audit(task_id,actor_id,event,new_status) VALUES ($1,$2,'created',$3)",[q.rows[0].id,a.principal.userId,"Новое"]);
      return {ok:true,data:q.rows[0]};
    });
  }catch{return {ok:false,status:503};}
}

export async function changeTaskStatus(request:Request,db:SqlDatabase,issuer:string,origin:string,id:unknown,status:unknown,version:unknown):Promise<Result<TaskRow>> {
  if(!sameOriginPost(request,origin))return {ok:false,status:403};
  if(!isUuid(id)||!isTaskStatus(status)||typeof version!=="number"||!Number.isInteger(version)||version<1||version>=2147483647)
    return {ok:false,status:400};
  try{
    return await db.transaction(async(tx):Promise<Result<TaskRow>>=>{
      const a=await resolvePrincipal(request,new PostgresAuthStore(tx,true),issuer);
      if(!a.ok)return a;
      const q=await tx.query<TaskRow>("SELECT "+columns+" FROM iraf_work.tasks WHERE company_id=$1 AND id=$2 FOR UPDATE",[COMPANY,id]);
      const row=q.rows[0];
      // Do not disclose the existence of another employee's task.
      if(!row||!canAccess(a.principal,"tasks.status",{companyId:row.companyId,assigneeId:row.assigneeId}))
        return {ok:false,status:404};
      if(row.version!==version)return {ok:false,status:409};
      if(row.status===status)return {ok:true,data:row};
      const updated=await tx.query<TaskRow>("UPDATE iraf_work.tasks SET status=$3,version=version+1,updated_at=now() WHERE company_id=$1 AND id=$2 AND version=$4 RETURNING "+columns,[COMPANY,id,status,version]);
      if(updated.rows.length!==1)throw new Error("Concurrent update");
      await tx.query("INSERT INTO iraf_work.task_audit(task_id,actor_id,event,old_status,new_status) VALUES ($1,$2,'status_changed',$3,$4)",[id,a.principal.userId,row.status,status]);
      return {ok:true,data:updated.rows[0]};
    });
  }catch{return {ok:false,status:503};}
}
