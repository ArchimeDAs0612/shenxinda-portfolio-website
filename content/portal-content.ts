/** One public identity for metadata and migration. No private source material. */
export const portalContent = {
  url: 'https://archimedas0612.github.io/',
  careerUrl: 'https://archimedas0612.github.io/career/',
  // Cloudflare's site tag is intentionally public: it identifies this website to
  // the analytics beacon and is not an account credential or an API secret.
  analyticsToken: '86fa2109d1784ac79a8f4b6cbea5d608',
  socialEntryPaths: {
    xiaohongshu: '/from/xhs/',
    douyin: '/from/douyin/',
  },
  updatedAt: '2026-12-19',
  title: '阿基米达｜统计建模 · 智能决策 · Agent 研发与 AI 创作',
  description: '阿基米达的个人主页。厦门大学应用统计硕士，从支付风险研究到决策优化与多 Agent 编排，分享项目方法、可复现实验与 AI 创作。',
  careerTitle: '沈鑫达｜统计建模 · 智能决策 · Agent 研发',
  careerDescription: '沈鑫达的职业主页。厦门大学应用统计硕士，2028年6月毕业 · 计划参加2027年秋招；滴滴国际支付风控算法实习、极氪数据分析经历。聚焦统计建模、决策优化与多 Agent 编排。',
  shareImage: 'images/profile/bdf5afa6a8fc8fc136fd282f6c467fcd.jpg',
} as const;
