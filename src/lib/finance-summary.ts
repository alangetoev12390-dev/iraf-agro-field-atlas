// Demo totals: convert values expressed in million rubles to exact integer kopecks.
// This module does not infer accrual profit or cash balance from an incomplete report.
export function millionToKopecks(value: number): number {
  if (!Number.isFinite(value) || value < 0) throw new RangeError("Invalid amount");
  const n = Math.round(value * 100_000_000);
  if (!Number.isSafeInteger(n)) throw new RangeError("Amount out of range");
  return n;
}
function add(a: number, b: number): number {
  const n = a + b;
  if (!Number.isSafeInteger(n)) throw new RangeError("Total out of range");
  return n;
}
export function summarizeDemoFinance(
  months: readonly {income:number;expense:number}[],
  categories: readonly {value:number}[],
) {
  const income = months.reduce((s,m)=>add(s,millionToKopecks(m.income)),0);
  const expense = months.reduce((s,m)=>add(s,millionToKopecks(m.expense)),0);
  const categoryExpense = categories.reduce((s,m)=>add(s,millionToKopecks(m.value)),0);
  return {income,expense,net:income-expense,categoryExpense,
    discrepancy:categoryExpense-expense,cashBalance:null};
}
export const formatMillion = (kopecks:number) =>
  (kopecks/100_000_000).toLocaleString("ru-RU",{minimumFractionDigits:1,maximumFractionDigits:2})+" млн ₽";
