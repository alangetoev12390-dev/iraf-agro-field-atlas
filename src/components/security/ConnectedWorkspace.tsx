import { useRef, useState } from "react";
import { irafApi, ApiError, type Viewer, type Assignee } from "../../lib/iraf-api";
import { taskStatuses, taskPriorities, type NewTask, type TaskStatus, type TaskPriority } from "../../lib/task-model";
import type { TaskRow } from "../../security/tasks.server";
import { StaffAdminPanel } from "./StaffAdminPanel";
import type { StaffRow } from "./staff-model";

// Isolated integration preview only. Not mounted in application routes.
export function ConnectedWorkspace(){
  const [viewer,setViewer]=useState<Viewer|null>(null);
  const [tasks,setTasks]=useState<TaskRow[]>([]);
  const [assignees,setAssignees]=useState<Assignee[]>([]);
  const [staff,setStaff]=useState<StaffRow[]>([]);
  const [busy,setBusy]=useState(false);
  const operationPending=useRef(false);
  const [notice,setNotice]=useState("");
  const [draft,setDraft]=useState<NewTask>({title:"",due:"",priority:"Средний",assigneeId:""});
  function clear(){setViewer(null);setTasks([]);setAssignees([]);setStaff([]);setDraft({title:"",due:"",priority:"Средний",assigneeId:""});}
  async function reload(){
    clear();
    const me=await irafApi.me();
    const [rows,people,employees]=await Promise.all([
      irafApi.tasks(),me.canManageTasks?irafApi.assignees():Promise.resolve([]),
      me.role==="owner"?irafApi.staff():Promise.resolve([])
    ]);
    setViewer(me);setTasks(rows);setAssignees(people);setStaff(employees);
  }
  async function run(work:()=>Promise<void>){
    if(operationPending.current)return;
    operationPending.current=true;
    setBusy(true);setNotice("");
    try{await work();}catch(e){clear();setNotice(e instanceof ApiError&&e.status===409?"Данные изменились. Загрузите список заново.": "Операция не подтверждена. Проверьте вход и загрузите данные заново.");}
    finally{operationPending.current=false;setBusy(false);}
  }
  return <section className="space-y-5">
    <h1 className="text-xl font-semibold">Закрытый рабочий кабинет — тестовый интерфейс</h1>
    <div className="flex gap-2">
      <button type="button" disabled={busy} onClick={()=>void run(reload)} className="rounded-lg border px-3 py-2">Загрузить / обновить</button>
      {viewer&&<button type="button" disabled={busy} onClick={()=>void run(async()=>{await irafApi.logout();clear();})} className="rounded-lg border px-3 py-2">Выйти</button>}
    </div>
    <p role="status">{notice|| (busy?"Загрузка…":"")}</p>
    {viewer&&<>
      <h2 className="font-semibold">Поручения (до 500 записей)</h2>
      {viewer.canManageTasks&&<form className="grid gap-2" onSubmit={e=>{e.preventDefault();void run(async()=>{await irafApi.createTask(draft);await reload();});}}>
        <label>Название <input required maxLength={300} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
        <label>Срок <input required type="date" value={draft.due} onChange={e=>setDraft({...draft,due:e.target.value})}/></label>
        <label>Приоритет <select value={draft.priority} onChange={e=>setDraft({...draft,priority:e.target.value as TaskPriority})}>{taskPriorities.map(p=><option key={p}>{p}</option>)}</select></label>
        <label>Исполнитель <select required value={draft.assigneeId} onChange={e=>setDraft({...draft,assigneeId:e.target.value})}><option value="">Выберите сотрудника</option>{assignees.map(a=><option key={a.userId} value={a.userId}>{a.displayName}</option>)}</select></label>
        <button disabled={busy||!draft.assigneeId} type="submit" className="rounded-lg bg-primary p-2 text-primary-foreground">Создать поручение</button>
      </form>}
      {tasks.map(row=><article className="rounded-lg border p-3" key={row.id}>
        <p className="font-medium">{row.title}</p><p className="text-sm">{row.due} · {row.priority}</p>
        <select aria-label={"Статус: "+row.title} disabled={busy} value={row.status} onChange={e=>{const status=e.target.value as TaskStatus;void run(async()=>{await irafApi.changeTaskStatus(row.id,status,row.version);await reload();});}}>{taskStatuses.map(s=><option key={s}>{s}</option>)}</select>
      </article>)}
      {viewer.role==="owner"&&<StaffAdminPanel employees={staff} ownerId={viewer.userId}/>}
    </>}
  </section>;
}
