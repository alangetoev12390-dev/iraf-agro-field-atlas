// Все данные полностью вымышленные (ДЕМО-ДАННЫЕ).
export type Field = { id: string; name: string; area: number; type: string; lease: string; crop: string };
export const fields: Field[] = [
  { id: "ИА-ДЕМО-01", name: "Поле «Северное»", area: 412.5, type: "Пашня", lease: "Собственность", crop: "Кукуруза" },
  { id: "ИА-ДЕМО-02", name: "Поле «У балки»", area: 238.0, type: "Пашня", lease: "Аренда", crop: "Кукуруза" },
  { id: "ИА-ДЕМО-03", name: "Участок «Речной»", area: 96.3, type: "Сенокос", lease: "Аренда", crop: "—" },
  { id: "ИА-ДЕМО-04", name: "Поле «Дальнее»", area: 520.8, type: "Пашня", lease: "Аренда (продление)", crop: "Подсолнечник" },
  { id: "ИА-ДЕМО-05", name: "Участок «Склон»", area: 74.1, type: "Пастбище", lease: "Собственность", crop: "—" },
  { id: "ИА-ДЕМО-06", name: "Поле «Центральное»", area: 355.4, type: "Пашня", lease: "Собственность", crop: "Кукуруза" },
  { id: "ИА-ДЕМО-07", name: "Поле «Тополя»", area: 189.9, type: "Пашня", lease: "Аренда", crop: "Озимая пшеница" },
  { id: "ИА-ДЕМО-08", name: "Участок «Луговой»", area: 61.0, type: "Сенокос", lease: "Аренда (продление)", crop: "—" },
];

export const statuses = ["Новое", "В работе", "Ожидает", "На проверке", "Выполнено"] as const;
export type Status = (typeof statuses)[number];
export type Priority = "Высокий" | "Средний" | "Низкий";
export type Task = { id: number; title: string; status: Status; priority: Priority; due: string; assignee: string };
export const initialTasks: Task[] = [
  { id: 1, title: "Согласовать график уборки кукурузы", status: "В работе", priority: "Высокий", due: "2026-10-30", assignee: "Сотрудник 1" },
  { id: 2, title: "Проверить демо-договор аренды ИА-ДЕМО-04", status: "Новое", priority: "Высокий", due: "2026-10-27", assignee: "Сотрудник 2" },
  { id: 3, title: "Подготовить отчёт по влажности зерна", status: "На проверке", priority: "Средний", due: "2026-11-02", assignee: "Сотрудник 3" },
  { id: 4, title: "Заказ запчастей для сушилки", status: "Ожидает", priority: "Средний", due: "2026-10-25", assignee: "Сотрудник 1" },
  { id: 5, title: "Сверка остатков на складе", status: "Выполнено", priority: "Низкий", due: "2026-10-20", assignee: "Сотрудник 4" },
  { id: 6, title: "План отгрузки на ноябрь", status: "Новое", priority: "Средний", due: "2026-11-05", assignee: "Сотрудник 2" },
  { id: 7, title: "Акт списания ГСМ (демо)", status: "В работе", priority: "Низкий", due: "2026-11-08", assignee: "Сотрудник 3" },
];

export type Doc = { id: string; title: string; type: string; date: string; control: string; status: string };
export const documents: Doc[] = [
  { id: "Д-001", title: "Договор аренды (образец) ИА-ДЕМО-02", type: "Договор", date: "2026-03-12", control: "2026-12-31", status: "Действует" },
  { id: "Д-002", title: "Договор поставки семян (демо)", type: "Договор", date: "2026-02-03", control: "2026-11-01", status: "На контроле" },
  { id: "Д-003", title: "Акт выполненных работ — уборка", type: "Акт", date: "2026-10-15", control: "2026-10-31", status: "На подписании" },
  { id: "Д-004", title: "Письмо контрагенту «Агро-Пример»", type: "Письмо", date: "2026-10-20", control: "2026-10-28", status: "Просрочено" },
  { id: "Д-005", title: "Шаблон заявки на отгрузку", type: "Шаблон", date: "2026-01-10", control: "—", status: "Шаблон" },
  { id: "Д-006", title: "Акт сверки с элеватором (демо)", type: "Акт", date: "2026-10-01", control: "2026-11-10", status: "На контроле" },
  { id: "Д-007", title: "Шаблон договора услуг сушки", type: "Шаблон", date: "2026-01-15", control: "—", status: "Шаблон" },
  { id: "Д-008", title: "Письмо о продлении аренды ИА-ДЕМО-08", type: "Письмо", date: "2026-10-22", control: "2026-11-15", status: "Отправлено" },
];

export const harvest = [
  { day: "20.10", harvest: 420, shipped: 180, moisture: 22.1 },
  { day: "21.10", harvest: 510, shipped: 240, moisture: 21.4 },
  { day: "22.10", harvest: 380, shipped: 300, moisture: 20.8 },
  { day: "23.10", harvest: 600, shipped: 260, moisture: 19.9 },
  { day: "24.10", harvest: 550, shipped: 320, moisture: 19.2 },
  { day: "25.10", harvest: 470, shipped: 410, moisture: 18.6 },
  { day: "26.10", harvest: 530, shipped: 350, moisture: 18.1 },
];

export const finance = [
  { month: "Май", income: 8.2, expense: 11.4 },
  { month: "Июн", income: 6.1, expense: 9.8 },
  { month: "Июл", income: 9.5, expense: 8.7 },
  { month: "Авг", income: 14.3, expense: 10.2 },
  { month: "Сен", income: 18.9, expense: 12.6 },
  { month: "Окт", income: 22.4, expense: 13.1 },
];
export const expenseItems = [
  { name: "ГСМ", value: 18.4 },
  { name: "Семена и СЗР", value: 22.1 },
  { name: "Оплата труда", value: 15.6 },
  { name: "Аренда земли", value: 9.3 },
  { name: "Сушка и хранение", value: 6.8 },
];
export const operations = [
  { date: "2026-10-26", desc: "Поступление за отгрузку зерна (демо)", item: "Реализация", amount: 3_450_000 },
  { date: "2026-10-25", desc: "Оплата ГСМ — Поставщик А", item: "ГСМ", amount: -612_000 },
  { date: "2026-10-24", desc: "Арендная плата (условная)", item: "Аренда земли", amount: -280_000 },
  { date: "2026-10-23", desc: "Услуги сушки — Подрядчик Б", item: "Сушка и хранение", amount: -195_500 },
  { date: "2026-10-22", desc: "Поступление за отгрузку зерна (демо)", item: "Реализация", amount: 2_870_000 },
  { date: "2026-10-20", desc: "Выплата заработной платы (демо)", item: "Оплата труда", amount: -1_240_000 },
];

export const rub = (n: number) => n.toLocaleString("ru-RU") + " ₽";
export const fmtDate = (d: string) => (d.includes("-") ? d.split("-").reverse().join(".") : d);
export const TODAY = "2026-10-29";
