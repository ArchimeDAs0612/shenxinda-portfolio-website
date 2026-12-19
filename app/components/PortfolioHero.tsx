import type { CSSProperties } from 'react';
import { MaintainableImage } from './MaintainableImage';
import { mediaContent } from '../../content/site-content';
import { SocialSourceWelcome } from './SocialSourceWelcome';
import { ResearchMotif } from './ResearchMotif';
import { deepDiveHref } from './deepDiveHref';
import { StudyLinks } from './StudyLinks';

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
        <nav className="actions hero-project-links hero-intro-copy" aria-label="首页项目入口">
          <a className="button primary" href="#projects">查看项目</a>
          <a href={deepDiveHref('p04')}>FieldOps 联合治理</a>
          <a href={deepDiveHref('p02')}>支付风控研究</a>
        </nav>
        <div className="hero-secondary-links hero-intro-copy">
          <a href="#exploration">看 AI 创作与生活</a>
          <a href="#contact">联系我</a>
        </div>
      </div>
      <div className="portrait-wrap">
        <div className="portrait-aperture"><MaintainableImage className="portrait-frame" priority {...mediaContent.profile} /></div>
        <span className="portrait-register register-top" aria-hidden="true" /><span className="portrait-register register-bottom" aria-hidden="true" />
        <div className="portrait-caption"><span>XIAMEN · CHINA</span></div>
      </div>
      <StudyLinks />
    </section>
  );
}
