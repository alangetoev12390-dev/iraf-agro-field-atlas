// @vitest-environment node
import { describe, expect, it } from "vitest";
import { actions, canAccess, COMPANY, type Principal, type Role, type Action } from "../security/policy";
import { accessNotConfigured } from "../security/access-gate";

const member = (role: Role): Principal => ({ userId: "demo-user", companyId: COMPANY, role, active: true });
const own = { companyId: COMPANY, assigneeId: "demo-user" };
const other = { companyId: COMPANY, assigneeId: "other-demo-user" };

describe("deny-by-default policy", () => {
  it("denies anonymous users, inactive users and unknown roles", () => {
    for (const action of actions) {
      expect(canAccess(null, action, own)).toBe(false);
      expect(canAccess({ ...member("owner"), active: false }, action, own)).toBe(false);
      expect(canAccess({ ...member("owner"), role: "unknown" as Role }, action, own)).toBe(false);
    }
  });
  it("denies cross-company access even for owner", () => {
    for (const action of actions) {
      expect(canAccess(member("owner"), action, { ...own, companyId: "other-company" })).toBe(false);
      expect(canAccess({ ...member("owner"), companyId: "other-company" }, action, own)).toBe(false);
    }
  });
  it("allows only known actions for owner", () => {
    for (const action of actions) expect(canAccess(member("owner"), action, own)).toBe(true);
    expect(canAccess(member("owner"), "unknown" as Action, own)).toBe(false);
  });
  it("limits chief accountant and document clerk", () => {
    expect(canAccess(member("chief_accountant"), "finance.write", own)).toBe(true);
    expect(canAccess(member("chief_accountant"), "access.manage", own)).toBe(false);
    expect(canAccess(member("document_clerk"), "documents.write", own)).toBe(true);
    expect(canAccess(member("document_clerk"), "finance.read", own)).toBe(false);
    expect(canAccess(member("document_clerk"), "dashboard.read", own)).toBe(false);
  });
  it("restricts employee and clerk to assigned tasks", () => {
    for (const role of ["employee", "document_clerk"] as const) {
      for (const action of ["tasks.read", "tasks.status"] as const) {
        expect(canAccess(member(role), action, own)).toBe(true);
        expect(canAccess(member(role), action, other)).toBe(false);
        expect(canAccess(member(role), action, { companyId: COMPANY })).toBe(false);
      }
      expect(canAccess(member(role), "tasks.manage", own)).toBe(false);
    }
  });
  it("assistant manages tasks but cannot read finances or documents", () => {
    expect(canAccess(member("assistant"), "tasks.manage", other)).toBe(true);
    expect(canAccess(member("assistant"), "finance.read", own)).toBe(false);
    expect(canAccess(member("assistant"), "documents.read", own)).toBe(false);
  });
  it("fails closed before identity provider is configured", async () => {
    const response = accessNotConfigured();
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
    expect(await response.text()).toContain("Доступ закрыт");
  });
});
