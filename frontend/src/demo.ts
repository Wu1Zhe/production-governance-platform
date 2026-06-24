import type { ProcessDetail } from "./types";

export const demoProcess: ProcessDetail = {
  id: 1,
  code: "PROC-2026-001",
  name: "生产异常处置签核",
  domain: "生产质量",
  owner: "王敏",
  description: "统一记录生产异常处置过程中的单据字段、页面规则与签核路径。",
  versions: [
    {
      id: 103,
      number: 3,
      status: "published",
      change_summary: "补充高风险签核路径和页面校验规则",
      created_by: "陈工",
      submitted_by: "陈工",
      approved_by: "王敏",
      created_at: "2026-06-18T09:30:00",
      submitted_at: "2026-06-20T14:20:00",
      approved_at: "2026-06-21T10:08:00",
      snapshot: {
        tags: ["质量", "生产", "签核"],
        fields: [
          { id: "F001", name: "工单编号", type: "文本", required: true, source: "MES", example: "MO-2026-0624", description: "生产工单唯一编号" },
          { id: "F002", name: "产品料号", type: "文本", required: true, source: "ERP", example: "P-10086", description: "当前生产产品料号" },
          { id: "F003", name: "异常数量", type: "整数", required: true, source: "人工输入", example: "12", description: "本次异常涉及数量" },
          { id: "F004", name: "风险等级", type: "枚举", required: true, source: "规则计算", example: "高", description: "低 / 中 / 高" },
          { id: "F005", name: "处置意见", type: "多行文本", required: false, source: "人工输入", example: "隔离并复检", description: "签核过程记录的处置建议" }
        ],
        pages: [
          { id: "P001", name: "异常签核申请页", image: "", description: "记录申请页截图及区域规则", regions: ["基本信息区", "异常明细区", "附件区"] },
          { id: "P002", name: "质量复核页", image: "", description: "质量工程师复核页面", regions: ["判定区", "处置建议区"] }
        ],
        rules: [
          { id: "R-001", name: "高风险必须上传附件", targetType: "field", targetId: "F004", targetName: "风险等级", trigger: "风险等级 = 高", validation: "附件数量必须大于 0", errorMessage: "高风险异常必须上传佐证附件", outcome: "阻止提交", priority: "高", owner: "质量工程部" },
          { id: "R-002", name: "异常数量正整数校验", targetType: "field", targetId: "F003", targetName: "异常数量", trigger: "录入或修改异常数量", validation: "值必须为大于 0 的整数", errorMessage: "请输入正确的异常数量", outcome: "标红提示", priority: "中", owner: "制造工程部" },
          { id: "R-003", name: "高风险增加厂长签核", targetType: "edge", targetId: "E004", targetName: "条件分支 → 厂长签核", trigger: "风险等级 = 高", validation: "进入厂长签核路径", errorMessage: "", outcome: "记录路由条件", priority: "高", owner: "质量负责人" },
          { id: "R-004", name: "会签完成标准", targetType: "node", targetId: "N003", targetName: "工程会签", trigger: "进入会签节点", validation: "制造、质量、设备三方均确认", errorMessage: "仍有部门未完成确认", outcome: "允许进入下一节点", priority: "高", owner: "制造负责人" }
        ],
        flow: {
          nodes: [
            { id: "N001", type: "start", label: "开始", x: 70, y: 210 },
            { id: "N002", type: "approval", label: "班组长签核", x: 240, y: 210 },
            { id: "N003", type: "countersign", label: "工程会签", x: 430, y: 210 },
            { id: "N004", type: "condition", label: "风险等级？", x: 620, y: 210 },
            { id: "N005", type: "approval", label: "厂长签核", x: 800, y: 100 },
            { id: "N006", type: "approval", label: "质量确认", x: 800, y: 300 },
            { id: "N007", type: "end", label: "结束", x: 990, y: 210 }
          ],
          edges: [
            { id: "E001", source: "N001", target: "N002", label: "" },
            { id: "E002", source: "N002", target: "N003", label: "同意" },
            { id: "E003", source: "N003", target: "N004", label: "全部确认" },
            { id: "E004", source: "N004", target: "N005", label: "高风险" },
            { id: "E005", source: "N004", target: "N006", label: "低 / 中风险" },
            { id: "E006", source: "N005", target: "N007", label: "批准" },
            { id: "E007", source: "N006", target: "N007", label: "确认" }
          ]
        }
      }
    },
    {
      id: 102,
      number: 2,
      status: "disabled",
      change_summary: "增加质量确认节点",
      created_by: "李工",
      submitted_by: "李工",
      approved_by: "王敏",
      created_at: "2026-05-02T09:30:00",
      submitted_at: "2026-05-04T14:20:00",
      approved_at: "2026-05-05T10:08:00",
      snapshot: { tags: [], fields: [], pages: [], rules: [], flow: { nodes: [], edges: [] } }
    },
    {
      id: 101,
      number: 1,
      status: "disabled",
      change_summary: "初始版本",
      created_by: "李工",
      submitted_by: "李工",
      approved_by: "王敏",
      created_at: "2026-04-10T09:30:00",
      submitted_at: "2026-04-11T14:20:00",
      approved_at: "2026-04-12T10:08:00",
      snapshot: { tags: [], fields: [], pages: [], rules: [], flow: { nodes: [], edges: [] } }
    }
  ]
};
