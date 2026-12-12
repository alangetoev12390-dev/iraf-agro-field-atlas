import { describe, expect, it } from "vitest";
import { canEditStaff, filterStaff, type StaffRow, type StaffEdit } from "../components/security/staff-model";

const owner: StaffRow = { userId: "demo-owner", displayName: "Тест Владелец", role: "owner", active: true };
const employee: StaffRow = { userId: "demo-worker", displayName: "Тест Работник", role: "employee", active: true };
const inactive: StaffRow = { userId: "demo-inactive", displayName: "Тест Помощник", role: "assistant", active: false };
const rows = [owner, employee, inactive];
describe("staff panel model (synthetic data)", () => {
  it("searches case-insensitively and trims input", () => expect(filterStaff(rows, " РАБОТНИК ", "all")).toEqual([employee]));
  it("searches localized roles", () => expect(filterStaff(rows, "помощник", "all")).toEqual([inactive]));
  it("filters by active or inactive status", () => {
    expect(filterStaff(rows, "", "active")).toEqual([owner, employee]);
    expect(filterStaff(rows, "", "inactive")).toEqual([inactive]);
  });
  it("protects owners", () => expect(canEditStaff(owner, "other", {kind:"active",active:false})).toBe(false));
  it("blocks self edits and missing owner", () => {
    expect(canEditStaff(employee, "DEMO-WORKER", {kind:"active",active:false})).toBe(false);
    expect(canEditStaff(employee, "", {kind:"active",active:false})).toBe(false);
  });
  it("rejects escalation and unknown role", () => {
    for (const role of ["owner", "bogus", "toString"]) {
      expect(canEditStaff(employee, owner.userId, {kind:"role",role} as StaffEdit)).toBe(false);
    }
  });
  it("allows a change, not a no-op", () => {
    expect(canEditStaff(employee, owner.userId, {kind:"role",role:"assistant"})).toBe(true);
    expect(canEditStaff(employee, owner.userId, {kind:"role",role:"employee"})).toBe(false);
    expect(canEditStaff(employee, owner.userId, {kind:"active",active:false})).toBe(true);
  });
});
