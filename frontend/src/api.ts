import { demoProcess } from "./demo";
import type { ProcessDetail, Role } from "./types";

const roleNames: Record<Role, string> = {
  admin: "演示管理员",
  engineer: "演示工程师",
  guest: "访客"
};

async function request<T>(url: string, role: Role, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Role": role,
      "X-User": roleNames[role],
      ...init?.headers
    }
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.detail || "请求失败");
  }
  return response.json();
}

export async function loadProcess(role: Role): Promise<ProcessDetail> {
  try {
    return await request<ProcessDetail>("/api/processes/1", role);
  } catch {
    return structuredClone(demoProcess);
  }
}

export const actionApi = {
  newVersion: (role: Role) => request("/api/processes/1/new-version", role, { method: "POST" }),
  submit: (role: Role) => request("/api/processes/1/submit", role, { method: "POST" }),
  approve: (role: Role) => request("/api/processes/1/approve", role, { method: "POST" }),
  reject: (role: Role) => request("/api/processes/1/reject", role, { method: "POST" })
};
