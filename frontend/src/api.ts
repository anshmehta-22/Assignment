import type { ExecuteResponse, Rule } from "./types";

const BASE = "/api";

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  listRules: () => req<Rule[]>("/rules"),
  getRule: (id: string) => req<Rule>(`/rules/${id}`),
  createRule: (rule: Partial<Rule>) =>
    req<Rule>("/rules", { method: "POST", body: JSON.stringify(rule) }),
  updateRule: (id: string, rule: Partial<Rule>) =>
    req<Rule>(`/rules/${id}`, { method: "PUT", body: JSON.stringify(rule) }),
  deleteRule: (id: string) => req<{ deleted: string }>(`/rules/${id}`, { method: "DELETE" }),
  execute: (id: string, data: Record<string, any>) =>
    req<ExecuteResponse>(`/rules/${id}/execute`, {
      method: "POST",
      body: JSON.stringify({ data }),
    }),
  executions: () => req<any[]>("/executions"),
};
