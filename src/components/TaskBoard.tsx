import { useState } from "react";
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/ui-kit";
import { cn } from "@/lib/utils";
import { statuses, TODAY, fmtDate, type Task, type Status } from "@/lib/demo-data";

const priorityTone = { Высокий: "bad", Средний: "warn", Низкий: "muted" } as const;

function TaskDetails({ task }: { task: Task }) {
  const late = task.due < TODAY && task.status !== "Выполнено";
  return <>
    <div className="min-w-0 break-words text-sm font-medium">{task.title}</div>
    <div className="mt-2 flex flex-wrap gap-1.5">
      <Pill tone={priorityTone[task.priority]}>{task.priority}</Pill>
      <Pill tone={late ? "bad" : "muted"}>{late ? "Просрочено " : "до "}{fmtDate(task.due)}</Pill>
    </div>
    <div className="mt-2 text-xs text-muted-foreground">{task.assignee}</div>
  </>;
}

function TaskCard({ task, onMove }: { task: Task; onMove: (id: number, status: Status) => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({ id: task.id });
  return (
    <article ref={setNodeRef} aria-label={task.title} className={cn("relative rounded-lg border bg-card p-3 shadow-sm", isDragging && "opacity-30")}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1"><TaskDetails task={task} /></div>
        <Button ref={setActivatorNodeRef} type="button" variant="ghost" size="icon" className="h-11 w-11 shrink-0 touch-none cursor-grab text-muted-foreground active:cursor-grabbing" {...attributes} {...listeners} aria-label={`Перенести: ${task.title}`} title="Перенести поручение">
          <GripVertical />
        </Button>
      </div>
      <select aria-label={`Статус: ${task.title}`} className="mt-3 h-11 w-full min-w-0 rounded-md border bg-background px-2 text-sm" value={task.status} onChange={(e) => {
        const status = statuses.find((s) => s === e.target.value);
        if (status) onMove(task.id, status);
      }}>
        {statuses.map((status) => <option key={status}>{status}</option>)}
      </select>
    </article>
  );
}

function TaskColumn({ status, tasks, onMove }: { status: Status; tasks: Task[]; onMove: (id: number, status: Status) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section ref={setNodeRef} aria-label={status} className={cn("min-h-36 min-w-0 rounded-lg border border-transparent bg-muted p-3 md:w-80 md:shrink-0", isOver && "border-primary bg-primary/10 ring-2 ring-ring")}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{status}</h2><span className="text-xs text-muted-foreground">{tasks.length}</span>
      </div>
      <div className="flex flex-col gap-2">
        {tasks.map((task) => <TaskCard key={task.id} task={task} onMove={onMove} />)}
        {tasks.length === 0 && <div className="py-5 text-center text-sm text-muted-foreground">Нет поручений</div>}
      </div>
    </section>
  );
}

export function TaskBoard({ tasks, onMove }: { tasks: Task[]; onMove: (id: number, status: Status) => void }) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const finishDrag = ({ active, over }: DragEndEvent) => {
    const status = statuses.find((s) => s === over?.id);
    const task = tasks.find((t) => t.id === active.id);
    if (status && task && status !== task.status) {
      onMove(task.id, status);
      setAnnouncement(`«${task.title}»: ${status}`);
    }
    setActiveTask(null);
  };
  return <>
    <DndContext sensors={sensors} collisionDetection={(args) => {
      const hits = pointerWithin(args);
      return hits.length ? hits : rectIntersection(args);
    }} onDragStart={({ active }) => setActiveTask(tasks.find((t) => t.id === active.id) ?? null)} onDragEnd={finishDrag} onDragCancel={() => setActiveTask(null)} accessibility={{ screenReaderInstructions: { draggable: "Для переноса нажмите пробел, перемещайте стрелками, подтвердите пробелом. Отмена — Escape." }, announcements: {
      onDragStart: () => "Поручение выбрано для переноса.",
      onDragOver: ({ over }) => over ? `Статус: ${over.id}` : "Вне списка статусов.",
      onDragEnd: ({ over }) => over ? `Перенос завершён. Статус: ${over.id}` : "Перенос отменён.",
      onDragCancel: () => "Перенос отменён.",
    } }}>
      <div className="grid gap-3 pb-3 md:flex md:items-start md:overflow-x-auto">
        {statuses.map((status) => <TaskColumn key={status} status={status} tasks={tasks.filter((t) => t.status === status)} onMove={onMove} />)}
      </div>
      <DragOverlay dropAnimation={null}>{activeTask && <div className="rounded-lg border border-primary bg-card p-3 shadow-lg"><TaskDetails task={activeTask} /></div>}</DragOverlay>
    </DndContext>
    <p role="status" className="sr-only">{announcement}</p>
  </>;
}