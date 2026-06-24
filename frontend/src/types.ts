export type Role = "admin" | "engineer" | "guest";
export type VersionStatus = "draft" | "review" | "published" | "disabled";

export interface Field {
  id: string;
  name: string;
  type: string;
  required: boolean;
  source: string;
  example: string;
  description: string;
}

export interface PageRecord {
  id: string;
  name: string;
  image: string;
  description: string;
  regions: string[];
}

export interface Rule {
  id: string;
  name: string;
  targetType: "field" | "page" | "region" | "node" | "edge";
  targetId: string;
  targetName: string;
  trigger: string;
  validation: string;
  errorMessage: string;
  outcome: string;
  priority: "高" | "中" | "低";
  owner: string;
}

export interface FlowNode {
  id: string;
  type: "start" | "end" | "approval" | "countersign" | "condition";
  label: string;
  x: number;
  y: number;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}

export interface Snapshot {
  tags: string[];
  fields: Field[];
  pages: PageRecord[];
  rules: Rule[];
  flow: { nodes: FlowNode[]; edges: FlowEdge[] };
}

export interface Version {
  id: number;
  number: number;
  status: VersionStatus;
  change_summary: string;
  snapshot: Snapshot;
  created_by: string;
  submitted_by: string | null;
  approved_by: string | null;
  created_at: string;
  submitted_at: string | null;
  approved_at: string | null;
}

export interface ProcessDetail {
  id: number;
  code: string;
  name: string;
  domain: string;
  owner: string;
  description: string;
  versions: Version[];
}
