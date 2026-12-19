/** Seg2 公开案例：本人确认的职业摘要与独立公开作品，不包含公司原始资料。 */
export type Seg2FigureKind = 'fieldops-purpose' | 'fieldops-engineering' | 'risk-discovery' | 'risk-validation' | 'field-governance' | 'risk-lab';
export type Seg2Case = {
  id: string;
  number: string;
  title: string;
  status: string;
  problem: string;
  contribution: string;
  delivery: string;
  tags: readonly string[];
  figures: readonly { kind: Seg2FigureKind; title: string; contribution: string; delivery: string }[];
  links?: readonly { label: string; href: string }[];
};

// 实习进展的资料截止日。
export const seg2ContentUpdatedAt = '2026-12-15';

export const seg2Cases: readonly Seg2Case[] = [
  {
    id: 'fieldops', number: '01',
    title: 'FieldOps：特征 × 策略联合治理',
    status: '离线导出已验收 · 集成验证中',
    problem: '同一个字段在不同策略里起什么作用？我把字段含义、使用条件和规则引用整理成接手人能核查的文档。',
    contribution: '我负责 FieldOps 治理子系统的设计与离线验收，并推进多个 Agent 子模块的编排与集成。我选择对照任务，定义怎样算交付正确，再审查错误和返工原因。',
    delivery: '我在独立目录解包，复现了特征和策略治理表，并逐项核对归档。团队已在寻优预处理中试用治理语义库。整体集成与生产上线仍待验收。',
    tags: ['特征与策略治理', '用途评价', '证据与版本'],
    figures: [
      {
        kind: 'fieldops-purpose', title: '联合治理目标',
        contribution: '将“整理字段”推进为特征与策略联合治理：先明确用途，再评价质量、关系与使用证据，保留业务隔离和人工审核。',
        delivery: '核心方案已通过评审，可用性评分与首页看板已验收；宗族图谱和证据联查用于追溯依据。',
      },
      {
        kind: 'fieldops-engineering', title: '工程交付与迭代',
        contribution: '版本交接时，我把字段的作用也列入核对项。即使引用次数没变，字段也可能从辅助条件变成主要判断依据。',
        delivery: '本地复现覆盖指定版本的离线导出。语义库已有预处理试用记录，远端 RAG 消费与周期调度尚待验证。',
      },
    ],
  },
  {
    id: 'risk-pattern', number: '02',
    title: 'FP 研究与 Pattern 发现',
    status: '研究与交付已结项',
    problem: '一次支付被拒，短时间后又通过，能推断第一次是误伤吗？我从配对订单里寻找值得复核的线索。',
    contribution: '我将背景样本与补充样本合并去重，并核对代理标签的来源：用于研究的正例均来自补充样本。因此，模型可能学到的是样本来源差异，而非真实风险。',
    delivery: '我把短窗复盘、非限额建模、宽特征消融、候选回放与反证整理成 Pattern Discovery SOP，完成恢复交接。研究结项不等于误伤认证，真实跨期验证（OOT）与业务收益需另行核实。',
    tags: ['PySpark GBT', '特征消融', '完整路径回放'],
    figures: [
      {
        kind: 'risk-discovery', title: '问题定义与模型发现',
        contribution: '历史树模型实验使用 PySpark GBT；LightGBM 是尝试过的方案。另在宽特征消融中，移除一组特征后，平均精度（AP）比 AUC 下降得更明显。',
        delivery: '我据此把模型路径用于筛选值得回放的候选，不把离线分数写成已识别的误伤或策略收益。',
      },
      {
        kind: 'risk-validation', title: '候选复核与交付',
        contribution: '将完整路径回放到研究总体，核对覆盖、重叠、结构稳定性和金额聚集；结合前置细分主动寻找反例，保留和舍弃候选均说明理由。',
        delivery: '交付候选说明、回放反证与版本化交接材料。条件覆盖、实际动作和独立业务验证分别记录，不将重叠子群相加或推算收益。',
      },
    ],
  },
  {
    id: 'feature-research', number: '03',
    title: '巴西钱包与外卖字段治理',
    status: '研究与交付已结项',
    problem: '让复杂的字段成为能解释、可追溯、具有明确使用条件的风险研究输入。',
    contribution: '组织字段解析、业务语义、质量与关系研究，纠正来源和统计口径；将钱包方法迁移到外卖，分开技术账本与业务目录，完成业务隔离和知识交付审查。',
    delivery: '钱包方法沉淀、外卖全量整理与可用性分析、成果接管对账及知识库拆分已交付。研究资产和治理 SOP 是 FieldOps 的方法基础；逐字段业务准入与效果另行核验。',
    tags: ['业务语义', '使用条件', '方法迁移'],
    figures: [
      {
        kind: 'field-governance', title: '字段治理与方法迁移',
        contribution: '把解析、语义、决策时点和质量关系分层检查，按用途形成准入约束；团队补充业务与数据知识，AI 辅助统计、整理和迁移。',
        delivery: '沉淀字段合同、用途准入、分业务知识资产及治理 SOP。钱包与外卖共享方法、隔离知识；未确认的语义与时点不会因归档完成而变成已知。',
      },
    ],
  },
  {
    id: 'risk-lab', number: '04',
    title: 'Risk Decision Lab / 阿基米达风险决策实验室',
    status: '公开研究 · 持续迭代',
    problem: '在独立、可公开的实验环境中，把模型发现、候选复核与策略决策连成可复现的研究过程。',
    contribution: '组织公开实验与模块迭代，将任务定义、AI Coding、测试审查和 Checkpoint 恢复用于开发；保留实验输入、结果与版本，使研究判断可以回查。',
    delivery: '已提供公开代码、运行说明及静态演示，展示候选回放、策略模拟和字段治理工具流程。使用独立模拟数据及许可外部数据，不代表公司系统或业务效果；工具工作流不宣称自主规划的 LLM Agent。',
    tags: ['可复现实验', '策略模拟', '测试与恢复'],
    figures: [
      {
        kind: 'risk-lab', title: '公开风险决策实验室',
        contribution: '将输入版本、模型与候选、决策成本和验证记录连接起来；对标签可观测性及验证范围作明确限制。',
        delivery: '公开仓库承载实现与运行方式，演示承载实验阅读。模型结果、决策模拟与业务结论分开呈现，可通过公开代码与演示查看。',
      },
    ],
    links: [
      { label: '查看实验演示', href: 'https://archimedas0612.github.io/archimeda-risk-lab/' },
      { label: '查看公开代码', href: 'https://github.com/ArchimeDAs0612/archimeda-risk-lab' },
    ],
  },
];
