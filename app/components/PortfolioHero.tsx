import type { CSSProperties } from 'react';
import { MaintainableImage } from './MaintainableImage';
import { mediaContent } from '../../content/site-content';
import { SocialSourceWelcome } from './SocialSourceWelcome';
import { ResearchMotif } from './ResearchMotif';
import { deepDiveHref } from './deepDiveHref';

type HeroView = 'public' | 'career';

/** One visual system, with a public-facing name and an invited career view. */
export function PortfolioHero({ view = 'public' }: { view?: HeroView }) {
  const career = view === 'career';
  const identity = career
    ? { cn: '沈鑫达', en: 'SHEN XINDA' }
    : { cn: '阿基米达', en: 'ARCHIMEDAS' };

  return (
    <section className="hero hero-editorial hero-portal" aria-labelledby="hero-title">
      <MaintainableImage className="hero-background" priority {...mediaContent.heroBackground} />
      <ResearchMotif />
      <div className="hero-copy">
        <h1 id="hero-title" aria-label={identity.cn}><span className="hero-name-mask" aria-hidden="true">{identity.cn.split('').map((letter, index) => <span className="hero-name-letter" style={{ '--letter-index': index } as CSSProperties} key={`${letter}-${index}`}>{letter}</span>)}</span></h1>
        <p className="hero-name-en hero-intro-copy" aria-hidden="true">{identity.en}</p>
        <p className="hero-role hero-intro-copy">统计建模 · 智能决策 · Agent 研发</p>
        <div className="hero-identity hero-intro-copy">
          <p><a href="#education">厦门大学 · 应用统计硕士</a><span className="degree-dot"> · </span><span>2028年6月毕业 · 计划参加2027年秋招</span></p>
          <p><a href="#internships">滴滴国际支付风控算法实习</a><span className="career-dot"> · </span><a href="#internships">极氪数据分析实习</a></p>
        </div>
        <SocialSourceWelcome />
      </div>
      <div className="portrait-wrap">
        <div className="portrait-aperture"><MaintainableImage className="portrait-frame" priority {...mediaContent.profile} /></div>
        <span className="portrait-register register-top" aria-hidden="true" /><span className="portrait-register register-bottom" aria-hidden="true" />
        <div className="portrait-caption"><span>XIAMEN · CHINA</span><span aria-hidden="true">✳</span></div>
      </div>
      <nav aria-label="首页项目入口" className="proof-strip">
        <div className="actions hero-project-links">
          <a className="button primary" href="#projects">查看项目 <span aria-hidden="true">↓</span></a>
          <a href="#education">教育与荣誉</a>
          <a href="#film">88 秒短片</a>
        </div>
        <div className="proof-cases">
          <a href={deepDiveHref('p04')} aria-label="FieldOps 联合治理">
            <strong>FieldOps 联合治理</strong>
            <span>负责治理子系统的设计与离线验收，推进多个 Agent 的编排与集成。</span>
          </a>
          <a href={deepDiveHref('p02')} aria-label="支付风控研究">
            <strong>支付风控研究</strong>
            <span>核查代理标签与样本来源，结合特征消融和路径回放筛选复核线索。</span>
          </a>
          <a href="#internships" aria-label="极氪数据分析实习">
            <strong>极氪 · 报表自动化</strong>
            <span>用 Python 自动生成报表，处理时间从约 3 小时缩短到约 5 分钟。</span>
          </a>
        </div>
      </nav>
    </section>
  );
}
