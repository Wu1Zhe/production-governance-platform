import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  ArrowLeft,
  Bell,
  BookOpen,
  Boxes,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Database,
  FileImage,
  FileText,
  GitBranch,
  History,
  LayoutDashboard,
  ListChecks,
  Menu,
  MoreHorizontal,
  Network,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  X
} from "lucide-react";
import { actionApi, loadProcess } from "./api";
import { demoProcess } from "./demo";
import type { FlowEdge, FlowNode, ProcessDetail, Role, Rule, Snapshot, Version, VersionStatus } from "./types";

type Tab = "overview" | "fields" | "pages" | "rules" | "flow" | "versions";
type SelectedGraph = { kind: "node"; item: FlowNode } | { kind: "edge"; item: FlowEdge } | null;

const tabs: { id: Tab; label: string; icon: typeof FileText }[] = [
  { id: "overview", label: "流程概览", icon: LayoutDashboard },
  { id: "fields", label: "单据字段", icon: Database },
  { id: "pages", label: "单据页面", icon: FileImage },
  { id: "rules", label: "规则资产", icon: ListChecks },
  { id: "flow", label: "签核流程图", icon: GitBranch },
  { id: "versions", label: "版本记录", icon: History }
];

const statusMap: Record<VersionStatus, { label: string; className: string }> = {
  draft: { label: "草稿", className: "status-draft" },
  review: { label: "评审中", className: "status-review" },
  published: { label: "已发布", className: "status-published" },
  disabled: { label: "已停用", className: "status-disabled" }
};

const roleMap: Record<Role, { label: string; name: string }> = {
  admin: { label: "管理员", name: "王敏" },
  engineer: { label: "工程师", name: "陈工" },
  guest: { label: "游客", name: "访客" }
};

function StatusBadge({ status }: { status: VersionStatus }) {
  const item = statusMap[status];
  return <span className={`status ${item.className}`}><i />{item.label}</span>;
}

function App() {
  const [process, setProcess] = useState<ProcessDetail>(demoProcess);
  const [role, setRole] = useState<Role>("admin");
  const [tab, setTab] = useState<Tab>("overview");
  const [versionIndex, setVersionIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [ruleQuery, setRuleQuery] = useState("");
  const [selectedGraph, setSelectedGraph] = useState<SelectedGraph>(null);

  useEffect(() => {
    setLoading(true);
    loadProcess(role).then(setProcess).finally(() => setLoading(false));
  }, [role]);

  const version = process.versions[versionIndex] || process.versions[0];
  const snapshot = version?.snapshot;
  const editable = role !== "guest" && version?.status === "draft";

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  async function runAction(action: "newVersion" | "submit" | "approve" | "reject") {
    try {
      await actionApi[action](role);
      const fresh = await loadProcess(role);
      setProcess(fresh);
      setVersionIndex(0);
      notify(action === "approve" ? "版本发布成功，旧版本已自动停用" : "操作已完成");
    } catch (error) {
      // The static demo remains fully interactive when the API is not running.
      const message = error instanceof Error ? error.message : "操作失败";
      if (message === "Failed to fetch") {
        simulateAction(action);
      } else {
        notify(message);
      }
    }
  }

  function simulateAction(action: "newVersion" | "submit" | "approve" | "reject") {
    setProcess(current => {
      const copy = structuredClone(current);
      if (action === "newVersion") {
        const latest = copy.versions[0];
        copy.versions.unshift({
          ...structuredClone(latest),
          id: Date.now(),
          number: latest.number + 1,
          status: "draft",
          change_summary: "",
          created_by: roleMap[role].name,
          approved_by: null,
          submitted_by: null,
          created_at: new Date().toISOString(),
          submitted_at: null,
          approved_at: null
        });
      } else if (action === "submit" && copy.versions[0].status === "draft") {
        copy.versions[0].status = "review";
        copy.versions[0].submitted_by = roleMap[role].name;
      } else if (action === "approve" && role === "admin" && copy.versions[0].status === "review") {
        copy.versions.forEach((item, index) => {
          if (index > 0 && item.status === "published") item.status = "disabled";
        });
        copy.versions[0].status = "published";
        copy.versions[0].approved_by = roleMap[role].name;
      } else if (action === "reject" && role === "admin" && copy.versions[0].status === "review") {
        copy.versions[0].status = "draft";
      }
      return copy;
    });
    setVersionIndex(0);
    notify(action === "approve" ? "演示：版本已发布，旧版本已停用" : "演示操作已完成");
  }

  return (
    <div className={`app-shell ${sidebarOpen ? "" : "sidebar-collapsed"}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Network size={22} /></div>
          <div><strong>FlowLedger</strong><span>生产业务治理</span></div>
        </div>
        <nav className="main-nav">
          <NavItem icon={LayoutDashboard} label="工作台" />
          <NavItem icon={Boxes} label="业务流程库" active />
          <NavItem icon={ListChecks} label="规则资产中心" badge="24" />
          <NavItem icon={Archive} label="版本评审" badge="3" />
          <div className="nav-section">组织与系统</div>
          <NavItem icon={Users} label="成员与权限" />
          <NavItem icon={BookOpen} label="业务字典" />
          <NavItem icon={Settings} label="系统设置" />
        </nav>
        <div className="sidebar-card">
          <Sparkles size={18} />
          <strong>资产完整度 86%</strong>
          <p>还有 3 条规则缺少负责人</p>
          <div className="progress"><span style={{ width: "86%" }} /></div>
        </div>
        <div className="sidebar-footer">
          <div className="avatar">王</div>
          <div><strong>{roleMap[role].name}</strong><span>{roleMap[role].label}</span></div>
          <MoreHorizontal size={18} />
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="icon-button" onClick={() => setSidebarOpen(v => !v)}><Menu size={20} /></button>
          <div className="global-search"><Search size={18} /><input placeholder="搜索流程、字段、规则编号…" /></div>
          <div className="top-actions">
            <button className="icon-button"><CircleHelp size={19} /></button>
            <button className="icon-button notification"><Bell size={19} /><i /></button>
            <div className="role-switch">
              <ShieldCheck size={17} />
              <select value={role} onChange={e => setRole(e.target.value as Role)}>
                <option value="admin">管理员视角</option>
                <option value="engineer">工程师视角</option>
                <option value="guest">游客视角</option>
              </select>
              <ChevronDown size={14} />
            </div>
          </div>
        </header>

        <section className="content">
          <div className="breadcrumb"><span>业务流程库</span><b>/</b><span>{process.domain}</span><b>/</b><strong>{process.name}</strong></div>

          <div className="page-heading">
            <div>
              <button className="back-link"><ArrowLeft size={16} /> 返回流程库</button>
              <div className="title-line">
                <h1>{process.name}</h1>
                {version && <StatusBadge status={version.status} />}
              </div>
              <p><code>{process.code}</code><span>负责人：{process.owner}</span><span>最近更新：2026-06-21</span></p>
            </div>
            <div className="heading-actions">
              {role !== "guest" && !process.versions.some(v => v.status === "draft" || v.status === "review") && (
                <button className="button secondary" onClick={() => runAction("newVersion")}><Plus size={17} /> 创建新版本</button>
              )}
              {version?.status === "draft" && role !== "guest" && (
                <button className="button primary" onClick={() => runAction("submit")}><Check size={17} /> 提交评审</button>
              )}
              {version?.status === "review" && role === "admin" && (
                <>
                  <button className="button secondary" onClick={() => runAction("reject")}><X size={17} /> 退回修改</button>
                  <button className="button primary" onClick={() => runAction("approve")}><Check size={17} /> 批准发布</button>
                </>
              )}
            </div>
          </div>

          <div className="version-strip">
            <div className="version-selector">
              <span>当前查看</span>
              <select value={versionIndex} onChange={e => setVersionIndex(Number(e.target.value))}>
                {process.versions.map((item, index) => <option key={item.id} value={index}>V{item.number} · {statusMap[item.status].label}</option>)}
              </select>
            </div>
            <div className="strip-divider" />
            <Clock3 size={16} />
            <span>{version?.change_summary || "尚未填写版本变更说明"}</span>
            {version?.status !== "draft" && <em>此版本为只读快照</em>}
          </div>

          <div className="tabbar">
            {tabs.map(item => {
              const Icon = item.icon;
              const count = item.id === "fields" ? snapshot?.fields.length : item.id === "pages" ? snapshot?.pages.length : item.id === "rules" ? snapshot?.rules.length : null;
              return (
                <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}>
                  <Icon size={17} />{item.label}{count !== null && <span>{count}</span>}
                </button>
              );
            })}
          </div>

          {loading ? <Loading /> : snapshot && (
            <div className="tab-content">
              {tab === "overview" && <Overview process={process} version={version} snapshot={snapshot} onOpen={setTab} />}
              {tab === "fields" && <Fields snapshot={snapshot} editable={editable} notify={notify} />}
              {tab === "pages" && <Pages snapshot={snapshot} editable={editable} notify={notify} />}
              {tab === "rules" && <Rules rules={snapshot.rules} query={ruleQuery} setQuery={setRuleQuery} editable={editable} />}
              {tab === "flow" && <Flow snapshot={snapshot} selected={selectedGraph} setSelected={setSelectedGraph} editable={editable} />}
              {tab === "versions" && <Versions versions={process.versions} selected={versionIndex} onSelect={setVersionIndex} />}
            </div>
          )}
        </section>
      </main>

      {createOpen && <div onClick={() => setCreateOpen(false)} />}
      {toast && <div className="toast"><Check size={17} />{toast}</div>}
    </div>
  );
}

function NavItem({ icon: Icon, label, active, badge }: { icon: typeof FileText; label: string; active?: boolean; badge?: string }) {
  return <button className={`nav-item ${active ? "active" : ""}`}><Icon size={19} /><span>{label}</span>{badge && <b>{badge}</b>}</button>;
}

function Loading() {
  return <div className="loading-card"><div className="spinner" /><p>正在载入流程资产…</p></div>;
}

function Overview({ process, version, snapshot, onOpen }: { process: ProcessDetail; version: Version; snapshot: Snapshot; onOpen: (tab: Tab) => void }) {
  const coverage = Math.round((snapshot.rules.filter(rule => rule.owner).length / Math.max(snapshot.rules.length, 1)) * 100);
  return (
    <div className="overview-grid">
      <div className="overview-main">
        <div className="metric-grid">
          <Metric icon={Database} value={snapshot.fields.length} label="单据字段" note="均已填写数据来源" tone="teal" onClick={() => onOpen("fields")} />
          <Metric icon={FileImage} value={snapshot.pages.length} label="页面截图" note={`${snapshot.pages.reduce((sum, p) => sum + p.regions.length, 0)} 个标注区域`} tone="blue" onClick={() => onOpen("pages")} />
          <Metric icon={ListChecks} value={snapshot.rules.length} label="结构化规则" note={`${coverage}% 已指定负责人`} tone="amber" onClick={() => onOpen("rules")} />
          <Metric icon={GitBranch} value={snapshot.flow.nodes.length} label="流程节点" note={`${snapshot.flow.edges.length} 条流程连线`} tone="purple" onClick={() => onOpen("flow")} />
        </div>
        <section className="panel">
          <div className="panel-header"><div><h2>流程资产地图</h2><p>快速查看这份业务档案的组成与关联</p></div><button className="text-button" onClick={() => onOpen("flow")}>打开流程图 <span>→</span></button></div>
          <div className="asset-map">
            <AssetNode icon={FileImage} label="单据页面" count={snapshot.pages.length} />
            <div className="asset-connector"><span>区域关联</span></div>
            <AssetNode icon={Database} label="单据字段" count={snapshot.fields.length} />
            <div className="asset-connector"><span>规则约束</span></div>
            <AssetNode icon={ListChecks} label="规则资产" count={snapshot.rules.length} featured />
            <div className="asset-connector"><span>节点 / 连线</span></div>
            <AssetNode icon={GitBranch} label="签核流程" count={snapshot.flow.nodes.length} />
          </div>
          <div className="coverage-row">
            <div><span>字段规则覆盖</span><strong>80%</strong><div className="progress"><i style={{ width: "80%" }} /></div></div>
            <div><span>页面区域标注</span><strong>100%</strong><div className="progress"><i style={{ width: "100%" }} /></div></div>
            <div><span>流程规则覆盖</span><strong>72%</strong><div className="progress"><i style={{ width: "72%" }} /></div></div>
          </div>
        </section>
        <section className="panel">
          <div className="panel-header"><div><h2>最近规则</h2><p>当前版本中优先级较高的业务约束</p></div><button className="text-button" onClick={() => onOpen("rules")}>查看全部</button></div>
          <div className="compact-rules">
            {snapshot.rules.slice(0, 3).map(rule => <RuleRow key={rule.id} rule={rule} />)}
          </div>
        </section>
      </div>
      <aside className="overview-side">
        <section className="panel info-panel">
          <h2>档案信息</h2>
          <dl>
            <div><dt>业务域</dt><dd>{process.domain}</dd></div>
            <div><dt>流程负责人</dt><dd><span className="mini-avatar">王</span>{process.owner}</dd></div>
            <div><dt>当前版本</dt><dd>V{version.number}</dd></div>
            <div><dt>版本状态</dt><dd><StatusBadge status={version.status} /></dd></div>
          </dl>
          <div className="tag-list">{snapshot.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
        </section>
        <section className="panel timeline-panel">
          <h2>版本时间线</h2>
          <div className="timeline">
            <TimelineItem title={`V${version.number} 已发布`} user={version.approved_by || process.owner} date="06-21 10:08" active />
            <TimelineItem title="负责人批准发布" user="王敏" date="06-21 10:07" />
            <TimelineItem title="提交版本评审" user={version.submitted_by || "陈工"} date="06-20 14:20" />
            <TimelineItem title="更新流程规则" user={version.created_by} date="06-19 16:42" />
          </div>
        </section>
      </aside>
    </div>
  );
}

function Metric({ icon: Icon, value, label, note, tone, onClick }: { icon: typeof Database; value: number; label: string; note: string; tone: string; onClick: () => void }) {
  return <button className="metric-card" onClick={onClick}><div className={`metric-icon ${tone}`}><Icon size={20} /></div><div><strong>{value}</strong><span>{label}</span><p>{note}</p></div><b>→</b></button>;
}

function AssetNode({ icon: Icon, label, count, featured }: { icon: typeof Database; label: string; count: number; featured?: boolean }) {
  return <div className={`asset-node ${featured ? "featured" : ""}`}><div><Icon size={20} /></div><strong>{label}</strong><span>{count} 项资产</span></div>;
}

function TimelineItem({ title, user, date, active }: { title: string; user: string; date: string; active?: boolean }) {
  return <div className={`timeline-item ${active ? "active" : ""}`}><i /><div><strong>{title}</strong><span>{user} · {date}</span></div></div>;
}

function Fields({ snapshot, editable, notify }: { snapshot: Snapshot; editable: boolean; notify: (m: string) => void }) {
  const [query, setQuery] = useState("");
  const rows = snapshot.fields.filter(field => `${field.id}${field.name}${field.source}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <section className="panel table-panel">
      <div className="panel-header">
        <div><h2>单据字段字典</h2><p>记录字段含义、数据类型、来源及业务示例</p></div>
        {editable && <button className="button primary" onClick={() => notify("字段编辑面板将在此打开")}><Plus size={17} />新增字段</button>}
      </div>
      <div className="table-toolbar"><div className="local-search"><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索字段编号、名称或来源" /></div><button className="button subtle">字段类型 <ChevronDown size={15} /></button></div>
      <div className="data-table">
        <div className="table-row table-head"><span>字段编号</span><span>字段名称</span><span>类型</span><span>必填</span><span>数据来源</span><span>示例值</span><span>说明</span><span /></div>
        {rows.map(field => (
          <div className="table-row" key={field.id}>
            <code>{field.id}</code><strong>{field.name}</strong><span>{field.type}</span><span>{field.required ? <b className="required">必填</b> : "选填"}</span><span className="source-tag">{field.source}</span><span>{field.example}</span><span className="muted">{field.description}</span><button className="row-action"><MoreHorizontal size={17} /></button>
          </div>
        ))}
      </div>
    </section>
  );
}

function Pages({ snapshot, editable, notify }: { snapshot: Snapshot; editable: boolean; notify: (m: string) => void }) {
  const [preview, setPreview] = useState<string>("");
  function upload(file?: File) {
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    notify("截图已载入预览；保存草稿后将纳入版本快照");
  }
  return (
    <div className="pages-layout">
      <section className="panel">
        <div className="panel-header"><div><h2>单据页面档案</h2><p>上传真实页面截图，并按页面区域挂接业务规则</p></div>{editable && <label className="button primary upload-button"><Upload size={17} />上传截图<input type="file" accept="image/*" onChange={e => upload(e.target.files?.[0])} /></label>}</div>
        <div className="page-gallery">
          {snapshot.pages.map((page, index) => (
            <article className="page-card" key={page.id}>
              <div className="page-preview">
                {index === 0 && preview ? <img src={preview} alt={page.name} /> : <MockForm variant={index} />}
                <span className="page-code">{page.id}</span>
              </div>
              <div className="page-card-body"><div><strong>{page.name}</strong><p>{page.description}</p></div><button><MoreHorizontal size={17} /></button></div>
              <div className="region-tags">{page.regions.map(region => <span key={region}>{region}</span>)}</div>
            </article>
          ))}
          {editable && <label className="page-add"><Upload size={24} /><strong>新增页面截图</strong><span>PNG、JPG，最大 10 MB</span><input type="file" accept="image/*" onChange={e => upload(e.target.files?.[0])} /></label>}
        </div>
      </section>
      <aside className="panel rule-guide">
        <h2>页面规则记录方式</h2>
        <p>页面截图作为视觉基准，规则结构化保存并关联到页面或具体区域。</p>
        <ol><li><span>1</span>上传页面截图</li><li><span>2</span>创建页面区域</li><li><span>3</span>关联字段与规则</li></ol>
        <div className="guide-note"><ShieldCheck size={18} /><span>截图会随流程版本一起冻结，发布后不可替换。</span></div>
      </aside>
    </div>
  );
}

function MockForm({ variant }: { variant: number }) {
  return <div className="mock-form"><div className="mock-top"><i /><i /><span /></div><div className="mock-title" /><div className="mock-grid">{Array.from({ length: variant ? 6 : 8 }).map((_, i) => <div key={i}><span /><b /></div>)}</div><div className="mock-box" /><div className="mock-buttons"><i /><i /></div></div>;
}

function Rules({ rules, query, setQuery, editable }: { rules: Rule[]; query: string; setQuery: (v: string) => void; editable: boolean }) {
  const [priority, setPriority] = useState("全部");
  const filtered = rules.filter(rule => (priority === "全部" || rule.priority === priority) && `${rule.id}${rule.name}${rule.owner}${rule.targetName}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <section className="panel table-panel">
      <div className="panel-header"><div><h2>结构化规则资产</h2><p>统一检索字段、页面区域、节点和连线上的业务约束</p></div>{editable && <button className="button primary"><Plus size={17} />新增规则</button>}</div>
      <div className="rule-summary">
        <div><b>{rules.length}</b><span>规则总数</span></div><div><b>{rules.filter(r => r.priority === "高").length}</b><span>高优先级</span></div><div><b>{new Set(rules.map(r => r.targetType)).size}</b><span>关联对象类型</span></div><div><b>{Math.round(rules.filter(r => r.owner).length / Math.max(rules.length, 1) * 100)}%</b><span>负责人完整度</span></div>
      </div>
      <div className="table-toolbar"><div className="local-search"><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索规则编号、名称、对象或负责人" /></div><div className="filter-pills">{["全部", "高", "中", "低"].map(p => <button key={p} className={priority === p ? "active" : ""} onClick={() => setPriority(p)}>{p === "全部" ? "全部优先级" : `${p}优先级`}</button>)}</div></div>
      <div className="rule-list">
        {filtered.map(rule => <RuleRow key={rule.id} rule={rule} detailed />)}
      </div>
    </section>
  );
}

function RuleRow({ rule, detailed }: { rule: Rule; detailed?: boolean }) {
  const targetLabels = { field: "字段", page: "页面", region: "页面区域", node: "流程节点", edge: "流程连线" };
  return (
    <article className="rule-row">
      <div className={`priority-dot priority-${rule.priority}`} />
      <div className="rule-main">
        <div className="rule-title"><code>{rule.id}</code><strong>{rule.name}</strong><span className={`priority-label p-${rule.priority}`}>{rule.priority}</span></div>
        <div className="rule-meta"><span><Boxes size={14} />{targetLabels[rule.targetType]}：{rule.targetName}</span><span><Users size={14} />{rule.owner}</span></div>
        {detailed && <div className="rule-detail"><div><span>触发条件</span><p>{rule.trigger}</p></div><div><span>校验逻辑</span><p>{rule.validation}</p></div><div><span>处理结果</span><p>{rule.outcome}</p></div></div>}
      </div>
      <button className="row-action"><MoreHorizontal size={18} /></button>
    </article>
  );
}

function Flow({ snapshot, selected, setSelected, editable }: { snapshot: Snapshot; selected: SelectedGraph; setSelected: (v: SelectedGraph) => void; editable: boolean }) {
  const nodeMap = useMemo(() => Object.fromEntries(snapshot.flow.nodes.map(n => [n.id, n])), [snapshot.flow.nodes]);
  const linkedRules = selected ? snapshot.rules.filter(r => r.targetType === selected.kind && r.targetId === selected.item.id) : [];
  return (
    <div className="flow-layout">
      <section className="panel flow-panel">
        <div className="flow-toolbar">
          <div><h2>签核流程图</h2><p>选择节点或连线，查看其结构化规则</p></div>
          <div className="flow-tools"><button>−</button><span>100%</span><button>＋</button>{editable && <button className="button primary"><Plus size={16} />添加节点</button>}</div>
        </div>
        <div className="flow-canvas">
          <div className="dot-grid" />
          <svg viewBox="0 0 1100 430" preserveAspectRatio="xMidYMid meet">
            <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" /></marker></defs>
            {snapshot.flow.edges.map(edge => {
              const source = nodeMap[edge.source], target = nodeMap[edge.target];
              const path = curvedPath(source, target);
              const midX = (source.x + target.x) / 2, midY = (source.y + target.y) / 2;
              const active = selected?.kind === "edge" && selected.item.id === edge.id;
              const hasRule = snapshot.rules.some(rule => rule.targetType === "edge" && rule.targetId === edge.id);
              return <g key={edge.id} className={`flow-edge ${active ? "selected" : ""}`} onClick={() => setSelected({ kind: "edge", item: edge })}><path d={path} /><path className="edge-hit" d={path} />{edge.label && <g transform={`translate(${midX},${midY - 7})`}><rect x="-39" y="-12" width="78" height="24" rx="12" /><text textAnchor="middle" dominantBaseline="central">{edge.label}</text>{hasRule && <circle cx="35" cy="-9" r="5" />}</g>}</g>;
            })}
            {snapshot.flow.nodes.map(node => <FlowNodeShape key={node.id} node={node} active={selected?.kind === "node" && selected.item.id === node.id} hasRule={snapshot.rules.some(rule => rule.targetType === "node" && rule.targetId === node.id)} onClick={() => setSelected({ kind: "node", item: node })} />)}
          </svg>
          <div className="flow-legend"><span><i className="legend-rule" />含规则</span><span><i className="legend-selected" />当前选择</span></div>
        </div>
      </section>
      <aside className="panel inspector">
        {!selected ? <div className="empty-inspector"><GitBranch size={34} /><h3>选择流程元素</h3><p>点击任意节点或连线，查看它的属性和关联规则。</p></div> : <>
          <div className="inspector-head"><div className={`node-mini ${selected.kind === "edge" ? "edge" : selected.item.type}`}><GitBranch size={17} /></div><div><span>{selected.kind === "node" ? "流程节点" : "流程连线"}</span><h3>{selected.item.label || selected.item.id}</h3></div><button onClick={() => setSelected(null)}><X size={17} /></button></div>
          <dl className="inspector-data"><div><dt>元素编号</dt><dd><code>{selected.item.id}</code></dd></div><div><dt>元素类型</dt><dd>{selected.kind === "node" ? nodeTypeLabel(selected.item.type) : "有向连线"}</dd></div></dl>
          <div className="inspector-section"><div className="section-title"><strong>关联规则</strong><span>{linkedRules.length}</span></div>{linkedRules.length ? linkedRules.map(rule => <div className="mini-rule" key={rule.id}><div><code>{rule.id}</code><span className={`priority-label p-${rule.priority}`}>{rule.priority}</span></div><strong>{rule.name}</strong><p>{rule.trigger}</p><small>处理：{rule.outcome}</small></div>) : <div className="no-rule">此元素尚未关联规则</div>}{editable && <button className="button secondary full"><Plus size={16} />关联规则</button>}</div>
        </>}
      </aside>
    </div>
  );
}

function curvedPath(source: FlowNode, target: FlowNode) {
  const sx = source.x + (source.type === "condition" ? 44 : 58), sy = source.y;
  const tx = target.x - (target.type === "start" || target.type === "end" ? 27 : target.type === "condition" ? 44 : 58), ty = target.y;
  const delta = Math.max(50, Math.abs(tx - sx) * 0.45);
  return `M ${sx} ${sy} C ${sx + delta} ${sy}, ${tx - delta} ${ty}, ${tx} ${ty}`;
}

function FlowNodeShape({ node, active, hasRule, onClick }: { node: FlowNode; active: boolean; hasRule: boolean; onClick: () => void }) {
  if (node.type === "start" || node.type === "end") return <g className={`flow-node ${node.type} ${active ? "selected" : ""}`} onClick={onClick} transform={`translate(${node.x},${node.y})`}><circle r="28" /><text textAnchor="middle" dominantBaseline="central">{node.label}</text>{hasRule && <circle className="rule-mark" cx="22" cy="-22" r="7" />}</g>;
  if (node.type === "condition") return <g className={`flow-node condition ${active ? "selected" : ""}`} onClick={onClick} transform={`translate(${node.x},${node.y})`}><rect x="-43" y="-43" width="86" height="86" rx="8" transform="rotate(45)" /><text textAnchor="middle" dominantBaseline="central">{node.label}</text>{hasRule && <circle className="rule-mark" cx="44" cy="-42" r="7" />}</g>;
  return <g className={`flow-node ${node.type} ${active ? "selected" : ""}`} onClick={onClick} transform={`translate(${node.x},${node.y})`}><rect x="-58" y="-32" width="116" height="64" rx="12" /><text textAnchor="middle" dominantBaseline="central">{node.label}</text><text className="node-type-text" textAnchor="middle" y="20">{nodeTypeLabel(node.type)}</text>{hasRule && <circle className="rule-mark" cx="53" cy="-28" r="7" />}</g>;
}

function nodeTypeLabel(type: FlowNode["type"]) {
  return ({ start: "开始", end: "结束", approval: "签核节点", countersign: "会签节点", condition: "条件分支" } as const)[type];
}

function Versions({ versions, selected, onSelect }: { versions: Version[]; selected: number; onSelect: (i: number) => void }) {
  return (
    <section className="panel versions-panel">
      <div className="panel-header"><div><h2>版本记录</h2><p>每个版本都是字段、页面、规则和流程图的完整只读快照</p></div></div>
      <div className="version-list">
        {versions.map((version, index) => (
          <article className={`version-card ${selected === index ? "selected" : ""}`} key={version.id} onClick={() => onSelect(index)}>
            <div className="version-number">V{version.number}</div>
            <div className="version-info"><div><StatusBadge status={version.status} /><span>{version.approved_at ? new Date(version.approved_at).toLocaleDateString("zh-CN") : "尚未发布"}</span></div><strong>{version.change_summary || "尚未填写变更说明"}</strong><p>创建：{version.created_by}{version.approved_by && ` · 审批：${version.approved_by}`}</p></div>
            <div className="version-stats"><span>{version.snapshot.fields.length}<small>字段</small></span><span>{version.snapshot.rules.length}<small>规则</small></span><span>{version.snapshot.flow.nodes.length}<small>节点</small></span></div>
            <button className="button subtle">查看快照</button>
          </article>
        ))}
      </div>
    </section>
  );
}

export default App;
