'use client';

/* eslint-disable @next/next/no-img-element -- Brand SVG files use stable relative paths across GitHub Pages and local previews. */

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { MaintainableImage } from './components/MaintainableImage';
import { contactContent, mediaContent } from '../content/site-content';
import { careerContent } from '../content/career-content';
import { PublicProjects } from './components/PublicProjects';
import { AmbientMusic } from './components/AmbientMusic';
import { PortfolioHero } from './components/PortfolioHero';
import { MobileOpening } from './components/MobileOpening';
import { InternshipOverview } from './components/ZeekrJourney';
import { PortalShare } from './components/PortalShare';
import { PersonalFilm } from './components/PersonalFilm';
import { promoContent } from '../content/promo-content';

const navItems = [
  ['top', '首页'], ['projects', '项目'], ['internships', '实习'], ['education', '教育'],
  ['film', '短片'], ['exploration', '创作'], ['about', '生活'],
] as const;

export type PortalView = 'public' | 'career';
const subscribeView = (notify: () => void) => {
  window.addEventListener('popstate', notify);
  return () => window.removeEventListener('popstate', notify);
};
const getView = (): PortalView => new URLSearchParams(window.location.search).get('view') === 'career' ? 'career' : 'public';
const getServerView = (): PortalView => 'public';

export function PortfolioPage({ view = 'public' }: { view?: PortalView }) {
  const career = view === 'career';
  const [active, setActive] = useState('top');
  const [compact, setCompact] = useState(false);
  const [lifeIndex, setLifeIndex] = useState(0);
  const [lifePaused, setLifePaused] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [emailCopyError, setEmailCopyError] = useState(false);
  const [wechatOpen, setWechatOpen] = useState(false);
  const [wechatQrMissing, setWechatQrMissing] = useState(false);
  const copyFeedbackTimerRef = useRef<number | null>(null);
  const wechatTriggerRef = useRef<HTMLButtonElement>(null);
  const wechatCloseRef = useRef<HTMLButtonElement>(null);

  const swipeStart = useRef<number | null>(null);
  const nextPhoto = (step: number) => {
    setLifeIndex(index => (index + step + mediaContent.life.photos.length) % mediaContent.life.photos.length);
  };

  useEffect(() => {
    if (lifePaused) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const album = document.querySelector('.life-carousel');
    if (!album) return;
    let visible = false;
    let timer: number | undefined;
    const sync = () => {
      clearInterval(timer);
      if (visible && !document.hidden && !reduced.matches) timer = window.setInterval(() => nextPhoto(1), 5600);
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(album);
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearInterval(timer);
      observer.disconnect();
      reduced.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [lifePaused]);

  useEffect(() => {
    if (!wechatOpen) return;

    const previousOverflow = document.body.style.overflow;
    const trigger = wechatTriggerRef.current;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setWechatOpen(false);
      // This dialog has one interactive control; keep keyboard focus inside it.
      if (event.key === 'Tab') {
        event.preventDefault();
        wechatCloseRef.current?.focus();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    window.requestAnimationFrame(() => wechatCloseRef.current?.focus());

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      trigger?.focus();
    };
  }, [wechatOpen]);

  useEffect(() => () => {
    if (copyFeedbackTimerRef.current) window.clearTimeout(copyFeedbackTimerRef.current);
  }, []);

  const copyEmail = async () => {
    setEmailCopyError(false);
    try {
      await navigator.clipboard.writeText(contactContent.email);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = contactContent.email;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.select();
      const copied = document.execCommand('copy');
      textArea.remove();
      if (!copied) {
        setEmailCopyError(true);
        setEmailCopied(false);
        return;
      }
    }

    setEmailCopied(true);
    if (copyFeedbackTimerRef.current) window.clearTimeout(copyFeedbackTimerRef.current);
    copyFeedbackTimerRef.current = window.setTimeout(() => setEmailCopied(false), 1800);
  };

  useEffect(() => {
    const menu = document.querySelector<HTMLDetailsElement>('.mobile-nav');
    const nav = document.querySelector('.site-header');
    const outside = (event: Event) => {
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && menu?.open) {
        menu.open = false;
        menu.querySelector('summary')?.focus();
      }
    };
    const sections = navItems.map(([id]) => document.getElementById(id));
    let frame = 0;
    let small = false;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const next = y > (small ? 28 : 96);
      if (small !== next) { small = next; setCompact(next); }
      let visible = 'top';
      for (const node of sections) {
        if (node && node.getBoundingClientRect().top <= 145) visible = node.id;
      }
      setActive(visible);
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(update); };
    request();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    nav?.addEventListener('keydown', escape as EventListener);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      nav?.removeEventListener('keydown', escape as EventListener);
    };
  }, []);

  return (
    <main id="top" className="folio">
      <MobileOpening />
      <header className={`site-header ${compact ? 'is-compact' : ''}`}>
        <nav className="nav" aria-label="主导航">
          <a className="brand" href="#top" aria-label="返回首页">
            <svg className="seal" viewBox="0 0 38 38" fill="none" aria-hidden="true">
              <path d="M3 27 Q11 27 16 12 T26 13 Q30 26 35 27 M3 22 Q12 22 15 16 T24 18 Q30 32 35 32 M3 32 Q10 32 15 26 T24 25 Q29 29 35 22" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
              <circle cx="30" cy="8" r="3.2" fill="var(--accent)"/>
            </svg>
            <strong>{career ? '沈鑫达' : '阿基米达'}</strong>
          </a>
          <div className="nav-links">
            {navItems.map(([id, label]) => <a className={active === id ? 'active' : ''} aria-current={active === id ? 'location' : undefined} href={`#${id}`} key={id}>{label}</a>)}
          </div>
          <details className="mobile-nav"><summary>导航</summary><div>{navItems.map(([id, label]) => <a href={`#${id}`} key={id} aria-current={active === id ? 'location' : undefined} onClick={(event) => event.currentTarget.closest('details')?.removeAttribute('open')}>{label}</a>)}</div></details>
          <button className="mirror" type="button" aria-label="切换明暗主题" data-theme-toggle="" suppressHydrationWarning>
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor"/></svg>
          </button>
          <AmbientMusic />
          <a className="contact-button" href="#contact">联系我</a>
        </nav>
      </header>

      <PortfolioHero view={view} />
      <section className="chapter projects-section" id="projects" aria-labelledby="projects-title">
        <h2 id="projects-title">项目与实验</h2>
        <PublicProjects />
      </section>

      <section className="chapter portal-career" id="internships" aria-labelledby="internships-title">
        <span id="work" className="anchor-alias" />
        <h2 id="internships-title">实习经历</h2>
        <InternshipOverview />
      </section>

      <section className="chapter education-section" id="education" aria-labelledby="education-title">
        <h2 id="education-title">教育与荣誉</h2>
        <div className="education-grid"><article><span className="field-label">2028年6月毕业 · 计划参加2027年秋招</span><h3>厦门大学</h3><p>应用统计硕士 · 保研入学</p><small>统计学与数据科学系</small></article><article><span className="field-label">本科</span><h3>浙江工商大学</h3><p>统计与数据科学学院 · 经济统计学本科</p><small>GPA 3.93 / 5 · 专业前3%</small></article></div>
        {careerContent.selectedCoursework.length > 0 && <div className="coursework"><span className="field-label">已修课程</span><ul>{careerContent.selectedCoursework.map((course) => <li key={course}>{course}</li>)}</ul></div>}
        <p className="journey-credentials">本科阶段曾获挑战杯国家级特等奖（国赛前3%）、正大杯国家一等奖。</p>
      </section>

      {promoContent.published && <PersonalFilm />}

      <section className="chapter exploration-section" id="exploration" aria-labelledby="exploration-title">
        <div className="aigc-compact aigc-dual"><div><h2 id="exploration-title">AI 创作</h2></div><div className="aigc-collections"><article><div className="creation-art creation-absurd" role="img" aria-label="荒诞研究所栏目视觉，非作品截图"><span>AI / SOCIAL OBSERVATION</span><b>荒诞<br />研究所</b><i>想象，与现实对话。</i></div><h3>《{careerContent.aigc.title}》</h3><p>{careerContent.aigc.description}</p></article><article><div className="creation-art creation-probability" role="img" aria-label="概率引擎栏目视觉，非作品截图"><span>STATISTICS / EVERYDAY LIFE</span><b>概率<br />引擎</b><i>让抽象的理论，走进生活。</i></div><h3>《{careerContent.aigc.probabilityEngine.title}》</h3><p>{careerContent.aigc.probabilityEngine.description}</p></article></div>
          <div className="aigc-aggregate" aria-label="两栏目创作合计">
            <div className="aigc-stats">
              <div><strong>{careerContent.aigc.aggregate.works}</strong><span>创作内容</span></div>
              <div><strong>{careerContent.aigc.aggregate.views}</strong><span>累计播放</span></div>
              <div><strong>{careerContent.aigc.aggregate.likes}</strong><span>累计点赞</span></div>
            </div>
            <p>{careerContent.aigc.aggregate.scope} · {careerContent.aigc.aggregate.platforms} · 截至 {careerContent.aigc.aggregate.dataAsOf} · 非实时数据</p>
          </div>
          <p className="aigc-production">{careerContent.aigc.production}</p><a className="portal-social-link" href={contactContent.xiaohongshuUrl} target="_blank" rel="noreferrer">到我的小红书主页，看看内容与生活 ↗</a><p className="metric-source">栏目视觉示意，非作品截图。</p><div className="creation-paths" aria-label="继续认识我"><a href="#ai">查看 Agent 工程实践 <span aria-hidden="true">↗</span></a>{career && <a href="#projects">回看职业项目 <span aria-hidden="true">↗</span></a>}<a href="#about">认识工作之外的我 <span aria-hidden="true">↗</span></a><a href="#contact">交流与合作 <span aria-hidden="true">↗</span></a></div></div>
      </section>

      <div className="identity-overview">
        <section className="chapter about-section" id="about">
          <div className="about-visual">
            <div className="life-carousel" aria-roledescription="carousel" aria-label="生活照片">
              <div className="photo-stack"
                onTouchStart={e => { swipeStart.current = e.touches[0].clientX; }}
                onTouchCancel={() => { swipeStart.current = null; }}
                onTouchEnd={e => {
                  if (swipeStart.current === null) return;
                  const dx = e.changedTouches[0].clientX - swipeStart.current;
                  swipeStart.current = null;
                  if (Math.abs(dx) > 45) { setLifePaused(true); nextPhoto(dx < 0 ? 1 : -1); }
                }}>
                {[2, 1, 0].map(offset => {
                  const photo = mediaContent.life.photos[(lifeIndex + offset) % mediaContent.life.photos.length];
                  return <div key={photo.src} className={`snapshot depth-${offset}`} aria-hidden={offset !== 0}>
                    <MaintainableImage className={offset ? 'life-image' : 'life-image life-current'} {...photo} />
                  </div>;
                })}
              </div>
              <div className="carousel-controls"><span>{String(lifeIndex + 1).padStart(2, '0')} / {String(mediaContent.life.photos.length).padStart(2, '0')}</span><div className="carousel-buttons"><button type="button" onClick={() => setLifePaused(!lifePaused)} aria-label={lifePaused ? '恢复照片轮播' : '暂停照片轮播'}>{lifePaused ? '▶' : 'Ⅱ'}</button><button type="button" onClick={() => nextPhoto(-1)} aria-label="上一张生活照片">←</button><button type="button" onClick={() => nextPhoto(1)} aria-label="下一张生活照片">→</button></div></div>
              <div className="carousel-dots" aria-label="选择生活照片">{mediaContent.life.photos.map((photo, index) => <button type="button" className={index === lifeIndex ? 'active' : ''} onClick={() => setLifeIndex(index)} aria-label={`查看第 ${index + 1} 张生活照片`} aria-current={index === lifeIndex ? 'true' : undefined} key={photo.src} />)}</div>
            </div>
          </div>
          <div className="about-copy"><h2>生活也在场。</h2><p>厦大校园、北漂实习、跑步与马拉松。专业之外的探索，是我的另一面。</p><a className="life-contact-link" href="#contact">交流工作，也交流新的想法 ↘</a></div>
        </section>
      </div>

      <section className="contact-section" id="contact" aria-labelledby="contact-title">
        <div className="contact-intro">
          <h2 id="contact-title">联系我</h2>
          <p>欢迎交流机器学习、智能决策和 Agent 研发，也欢迎实习机会与创作合作。</p>
          <PortalShare career={career} />
        </div>

        <div className="contact-list">
          <article className="contact-row contact-primary">
            <div className="contact-row-heading"><span>01</span><p>邮箱</p></div>
            <div className="contact-row-content">
              <a className="contact-email" href={`mailto:${contactContent.email}`}>{contactContent.email}</a>
              <div className="contact-actions">
                <a className="contact-action primary-contact-action" href={`mailto:${contactContent.email}`}>发送邮件 <span aria-hidden="true">↗</span></a>
                <button className="contact-action" type="button" onClick={copyEmail}>复制邮箱</button>
                <span className={`copy-feedback ${emailCopied || emailCopyError ? 'is-visible' : ''}`} role="status" aria-live="polite">{emailCopied ? '已复制' : emailCopyError ? '复制失败，请手动选择邮箱' : ''}</span>
              </div>
            </div>
          </article>

          <article className="contact-row">
            <div className="contact-row-heading"><span>02</span><p>微信</p></div>
            <div className="contact-row-content compact-contact-content">
              <button className="contact-action" type="button" ref={wechatTriggerRef} onClick={() => { setWechatQrMissing(false); setWechatOpen(true); }}>微信联系 <span aria-hidden="true">↗</span></button>
            </div>
          </article>

          <article className="contact-row">
            <div className="contact-row-heading"><span>03</span><p>小红书</p></div>
            <div className="contact-row-content xiaohongshu-content">
              <div><strong>{contactContent.xiaohongshuName}</strong><p>小红书号：{contactContent.xiaohongshuId}</p><small>{contactContent.xiaohongshuDescription}</small></div>
              {contactContent.xiaohongshuUrl ? (
                <a className="contact-action" href={contactContent.xiaohongshuUrl} target="_blank" rel="noreferrer">查看小红书 <span aria-hidden="true">↗</span></a>
              ) : (
                <span className="social-search-note">请在小红书搜索以上账号<br />直链待本人确认</span>
              )}
            </div>
          </article>
        </div>
      </section>

      <footer><div><strong>{career ? '沈鑫达 / Shen Xinda' : '阿基米达 / Archimedas'}</strong><p>Statistical Modeling · Decision Science · AI Agents</p><p>实习进展截至 {careerContent.updatedAt} · 个人主页，非公司官方信息</p></div><a href="#top">返回顶部 ↑</a></footer>

      {wechatOpen && (
        <div className="wechat-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setWechatOpen(false); }}>
          <section className="wechat-modal" role="dialog" aria-modal="true" aria-labelledby="wechat-modal-title">
            <button className="wechat-modal-close" type="button" ref={wechatCloseRef} onClick={() => setWechatOpen(false)} aria-label="关闭微信二维码">×</button>
            <p className="wechat-modal-kicker">微信</p>
            <h2 id="wechat-modal-title">扫码添加微信</h2>
            <div className={`wechat-qr ${wechatQrMissing ? 'is-missing' : ''}`}>
              {!wechatQrMissing && <img src={`${contactContent.wechatQrImage}?v=20260912`} alt={`${career ? '沈鑫达' : '阿基米达'}的微信二维码`} onError={() => setWechatQrMissing(true)} />}
              {wechatQrMissing && <div className="wechat-qr-fallback"><span>QR</span><strong>二维码待放入</strong><p>替换图片后将自动显示</p></div>}
            </div>
            <p className="wechat-modal-note">{contactContent.wechatNote}</p>
          </section>
        </div>
      )}
    </main>
  );
}

export default function Home() {
  const view = useSyncExternalStore(subscribeView, getView, getServerView);

  return <PortfolioPage view={view} />;
}
