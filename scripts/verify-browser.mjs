// Headless portal regression: no foreground browser or audible system output.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT_MODULE || 'playwright');
const siteUrl = process.argv[2] || 'http://127.0.0.1:3100/';
const filmSource = await readFile('content/promo-content.ts', 'utf8');
const filmPublished = /published:\s*true/.test(filmSource);
const filmDuration = Number(filmSource.match(/durationSeconds:\s*(\d+)/)?.[1]);
const filmPath = filmSource.match(/video:\s*'([^']+)'/)?.[1];
const filmPoster = filmSource.match(/poster:\s*'([^']+)'/)?.[1];
const output = 'outputs/refresh-20260930';
await mkdir(output, { recursive: true });
const media = await readFile('content/site-content.ts', 'utf8') + await readFile('content/brand-content.ts', 'utf8');
const assets = [...new Set([...media.matchAll(/(?:src|wechatQrImage):\s*['"]([^'"]+)['"]/g)].map((m) => m[1]))];
assets.push('images/brands/didi.svg', 'images/brands/zeekr.svg', filmPoster.replace(/^\//, ''));
// Inspect analytics markup without counting regression tests as visitor traffic.
const launch = {
  headless: true,
  ...(process.env.PORTFOLIO_CHROMIUM ? { executablePath: process.env.PORTFOLIO_CHROMIUM } : {}),
  args: ['--host-resolver-rules=MAP static.cloudflareinsights.com ~NOTFOUND', '--mute-audio', '--autoplay-policy=document-user-activation-required'] };
const browser = await chromium.launch(launch);
const results = [];

async function checkTheme(page, screenshot) {
  const button = page.getByRole('button', { name: '切换明暗主题' });
  const surface = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await surface();
  assert.equal(await button.getAttribute('aria-pressed'), 'false');
  for (const theme of ['dark', 'light']) {
    await button.click();
    await page.waitForFunction(mode => document.documentElement.dataset.theme === mode, theme);
    assert.equal(await button.getAttribute('aria-pressed'), String(theme === 'dark'));
    assert.equal(await page.evaluate(() => localStorage.getItem('portfolio-color')), theme);
    await page.waitForFunction(({initial, mode}) => (getComputedStyle(document.body).backgroundColor === initial) === (mode === 'light'), {initial: light, mode: theme}, {timeout:2000});
    if (theme === 'dark') {
      assert.notEqual(await surface(), light, 'Theme changes the page surface');
      if (await page.locator('.folio').count()) {
        await page.waitForFunction(() => {
          const footer = getComputedStyle(document.querySelector('footer'));
          return footer.backgroundColor !== 'rgb(255, 255, 255)';
        }, null, {timeout:2000});
      }
      if (screenshot) await page.screenshot({ path: screenshot });
    } else assert.equal(await surface(), light);
  }
}

async function openRoles(page) {
  for (const company of ['didi', 'zeekr']) {
    const notes = page.locator(`.internship-${company} .role-notes`);
    const summary = notes.locator('summary');
    const bullets = notes.locator('.internship-bullets > li:visible');
    assert.equal(await bullets.count(), 0);
    await summary.click();
    assert.equal(await bullets.count(), 4);
    await summary.click();
    assert.equal(await bullets.count(), 0);
    await summary.click();
    assert.equal(await bullets.count(), 4);
  }
}

// A nested target must show its own case, while the directory hides all cases.
// Legacy anchor aliases can be empty, so measure their enclosing article.
async function checkTarget(page, id) {
  await page.waitForFunction(target => {
    const node = document.getElementById(target);
    return location.hash === '#' + target && node &&
      (node.closest('.seg2-case') ?? node).getBoundingClientRect().width > 0;
  }, id);
  const owner = await page.locator('#' + id).evaluate(node => node.closest('.seg2-case')?.id);
  const visible = await page.locator('.seg2-case:visible').evaluateAll(nodes => nodes.map(n => n.id));
  assert.deepEqual(visible, owner ? [owner] : [], id + ' shows only its associated case');
  assert(await page.locator('#projects').isVisible());
}

async function reveal(page, id) {
  await page.evaluate(target => { location.hash = target; }, id);
  await checkTarget(page, id);
}

try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 820, height: 1180 }, { width: 390, height: 844 }, { width: 320, height: 740 }]) {
    const context = await browser.newContext({ viewport, isMobile: viewport.width < 640, hasTouch: viewport.width < 900, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await context.newPage();
    const filmRequests = [];
    page.on('request', request => { if (new URL(request.url()).pathname === filmPath) filmRequests.push(request.url()); });
    await page.addInitScript(() => {
      window.__audioContexts = [];
      const Native = window.AudioContext;
      window.AudioContext = class extends Native {
        constructor(...args) {
          super({ ...args[0], sinkId: { type: 'none' } }); window.__audioContexts.push(this);
          const createGain = this.createGain.bind(this);
          this.createGain = () => {
            const gain = createGain(), connect = gain.connect.bind(gain);
            gain.connect = (destination, ...ports) => {
              if (destination === this.destination) { const analyser = this.createAnalyser(); analyser.fftSize = 2048; window.__musicAnalyser = analyser; connect(analyser); analyser.connect(destination); return destination; }
              return connect(destination, ...ports);
            }; return gain;
          };
        }
      };
    });
    const errors = []; page.on('pageerror', (error) => errors.push(error.message));
    assert.equal((await page.goto(siteUrl, { waitUntil: 'load' })).status(), 200);
    const analytics = page.locator('script[src="https://static.cloudflareinsights.com/beacon.min.js"]');
    await analytics.waitFor({ state: 'attached' });
    assert.equal(await analytics.getAttribute('data-cf-beacon'), '{"token":"86fa2109d1784ac79a8f4b6cbea5d608"}');
    if (viewport.width === 1440) await Promise.all(assets.map(async (asset) => { const r = await context.request.get(new URL(asset, siteUrl).href); assert.equal(r.status(), 200, asset); assert.match(r.headers()['content-type'], /^image\//, asset); }));
    await page.waitForFunction(() => [...document.querySelectorAll('.hero img')].every((image) => image.complete && image.naturalWidth > 0));
    assert.equal(await page.getByRole('heading', { name: '阿基米达', exact: true }).count(), 1);
    assert.equal(await page.getByText('沈鑫达', { exact: true }).count(), 0, 'Public view does not visibly disclose the career name');
    assert.equal(await page.locator('.hero-role').innerText(), '统计建模 · 智能决策 · Agent 研发');
    const portrait = await page.locator('.portrait-aperture').boundingBox();
    assert(portrait && portrait.y > 0 && portrait.y + portrait.height <= viewport.height, 'Portrait is visible on arrival');
    const settings = page.locator('.nav .music-options');
    await settings.click();
    const panel = await page.locator('#music-settings').boundingBox();
    assert(panel && panel.x >= 0 && panel.x + panel.width <= viewport.width, 'Volume panel fits the viewport');
    await page.keyboard.press('Tab');
    assert(await page.locator('#music-volume').evaluate(el => document.activeElement === el));
    await page.keyboard.press('Escape');
    assert.equal(await settings.getAttribute('aria-expanded'), 'false');
    const projectEntry = page.getByRole('navigation', { name: '首页项目入口' });
    for (const [name, href] of [['查看项目', '#projects'], ['FieldOps 联合治理', 'work/p04/index.html'], ['支付风控研究', 'work/p02/index.html']]) {
      const link = projectEntry.getByRole('link', { name, exact: true });
      assert.equal(await link.getAttribute('href'), href);
      const box = await link.boundingBox();
      assert(box && box.height >= 44 && box.y >= 0 && box.y + box.height <= viewport.height && box.x >= 0 && box.x + box.width <= viewport.width, name);
    }
    assert(await page.evaluate(() => document.querySelector('#projects').contains(document.querySelector('#ai'))), 'Agent practice is part of the project cases');
    assert(await page.evaluate(() => document.querySelector('#ai').compareDocumentPosition(document.querySelector('#exploration')) & Node.DOCUMENT_POSITION_FOLLOWING), 'Agent practice precedes AIGC');
    assert.equal(await page.locator('.nav-links a[href="#exploration"]').count(), 1);
    assert.equal(await page.locator('.mobile-nav a[href="#exploration"]').count(), 1);
    assert.equal(await page.locator('.nav-links a[href="#internships"]').count(), 1);
    assert.equal(await page.locator('.creation-paths a').count(), 3);
    assert.equal(await page.locator('.social-source-welcome').count(), 0, 'Normal visits do not get a source greeting');
    assert(await page.evaluate(() => document.querySelector('.hero h1').getBoundingClientRect().bottom <= document.querySelector('.hero-role').getBoundingClientRect().top), 'Hero name and introduction must not overlap');
    assert.match(await page.locator('.hero').innerText(), /2028年6月毕业 · 计划参加2027年秋招/);
    assert.doesNotMatch(await page.locator('meta[name="description"]').getAttribute('content'), /沈鑫达|滴滴国际支付风控/);
    assert.equal(await page.locator('.portrait-aperture').evaluate((n) => getComputedStyle(n).animationName), 'none');
    assert.equal(await page.evaluate(() => window.__audioContexts.length), 0, 'Music waits for visitor consent');
    if (viewport.width < 640) assert(await page.locator('.hero .actions').evaluate((n) => n.getBoundingClientRect().bottom <= innerHeight - 30), 'Mobile first-screen CTAs');
    assert.equal(await page.locator('.proof-cases > a:visible').count(), 3);
    await checkTheme(page, `${output}/${viewport.width}-public-dark.png`);
    assert.equal(await page.locator('.portrait-frame img').evaluate((n) => getComputedStyle(n).objectPosition), '50% 100%');
    // Public identity is an alias, not a gate that removes approved career content.
    for (const id of ['internships', 'projects', 'education']) assert.equal(await page.locator(`#${id}`).isVisible(), true, `Public ${id} must remain visible`);
    await openRoles(page);
    for (const company of ['didi', 'zeekr']) {
      assert.equal(await page.locator(`.internship-${company} .internship-bullets > li`).count(), 4);
      await page.locator(`.internship-${company}`).scrollIntoViewIfNeeded();
      await page.waitForFunction((name) => [...document.querySelectorAll(`.internship-${name} img`)].every(img => img.complete && img.naturalWidth > 0), company);
      assert.equal(await page.locator(`.internship-${company} .company-logo`).isVisible(), true);
      assert.equal(await page.locator(`.internship-${company} .brand-reference-image img`).isVisible(), true);
    }
    assert.match(await page.locator('#education').innerText(), /厦门大学.*浙江工商大学/s);
    assert.equal(await page.locator('.portal-project').count(), 4);
    await page.locator('#internships').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${output}/${viewport.width}-public-internships.png` });
    await page.locator('.life-current').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => { const image = document.querySelector('.life-current img'); return image?.complete && image.naturalWidth > 0; });
    await page.locator('#education').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${output}/${viewport.width}-public-education.png` });
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${output}/${viewport.width}-public-hero.png` });
    for (const anchor of await page.locator('a[href^="#"]').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')))) assert.equal(await page.locator(`[id="${anchor.slice(1)}"]`).count(), 1, anchor);
    if (filmPublished) {
    assert(await page.evaluate(() => document.querySelector('.hero').compareDocumentPosition(document.querySelector('#film')) & Node.DOCUMENT_POSITION_FOLLOWING));
    assert.deepEqual(await page.locator('#projects, #internships, #education, #film, #exploration').evaluateAll(nodes => nodes.map(n => n.id)), ['projects', 'internships', 'education', 'film', 'exploration']);
    assert(await page.evaluate(() => document.querySelector('#film').compareDocumentPosition(document.querySelector('#exploration')) & Node.DOCUMENT_POSITION_FOLLOWING));
    assert.equal(await page.locator('#film video').evaluate(v => v.paused && !v.autoplay && v.preload === 'none'), true, 'Film waits for explicit play');
    assert.equal(await page.locator('#film video').getAttribute('src'), null, 'Video URL stays detached before consent');
    assert.equal(filmRequests.length, 0, 'No video download before a visitor clicks');
    await page.locator('#film').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${output}/${viewport.width}-film-cover.png` });
    await page.getByRole('button', { name: '播放阿基米达88秒技术作品', exact: true }).click();
    await page.waitForFunction(() => { const v = document.querySelector('#film video'); return v.readyState >= 2 && v.currentTime > .15 && !v.paused; });
    assert(Math.abs(await page.locator('#film video').evaluate(v => v.duration) - filmDuration) < .2);
    assert.equal(new URL(await page.locator('#film video').getAttribute('src'), siteUrl).pathname, filmPath);
    assert.equal(await page.locator('#film video').getAttribute('playsinline'), '');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Film overflow ${viewport.width}`);
    await page.screenshot({ path: `${output}/${viewport.width}-film-playing.png` });
    await page.getByRole('button', { name: '收起短片' }).click();
    assert.equal(await page.locator('#film video').evaluate(v => v.paused), true);
    } else {
      assert.equal(await page.locator('#film').count(), 0, 'Unapproved film must not appear on the website');
    }
    const careerEntry = ['127.0.0.1', 'localhost'].includes(new URL(siteUrl).hostname) ? '?view=career' : 'career/';
    await page.goto(new URL(careerEntry, siteUrl).href, { waitUntil: 'load' });
    await page.waitForURL(/\?view=career$/);
    await page.waitForFunction(() => [...document.querySelectorAll('.hero img')].every((image) => image.complete && image.naturalWidth > 0));
    assert.equal(await page.getByRole('heading', { name: '沈鑫达', exact: true }).count(), 1);
    assert.match(await page.locator('.hero').innerText(), /2028年6月毕业 · 计划参加2027年秋招/);
    assert.match(await page.locator('#education').innerText(), /2028年6月毕业 · 计划参加2027年秋招/s);
    assert.doesNotMatch(await page.locator('main').innerText(), /2027届校招|2027届应届/);
    assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /阿基米达/);
    assert.equal(await page.locator('.proof-cases > a:visible').count(), 3);
    await openRoles(page);
    for (const company of ['didi', 'zeekr']) assert.equal(await page.locator(`.internship-${company} .internship-bullets > li`).count(), 4);
    assert.match(await page.locator('.internship-didi').innerText(), /FieldOps.*FP.*钱包与外卖字段治理/s);
    const zeekrText = await page.locator('.internship-zeekr').innerText();
    assert.match(zeekrText, /日均3,?000\+条销售记录/);
    assert.match(zeekrText, /周均20万\+条业务数据/);
    assert.match(zeekrText, /2025\.02—2025\.06/);
    for (const metric of ['20+', '约3小时 → 约5分钟']) assert(zeekrText.includes(metric));
    assert.doesNotMatch(zeekrText, /3000\+销售终端|20万\+潜在购车用户/);
    assert.equal(await page.locator('.portal-project').count(), 4);
    assert.deepEqual(await page.locator('#projects .seg2-case').evaluateAll(nodes => nodes.map(n => n.id)), ['fieldops', 'risk-pattern', 'feature-research', 'risk-lab']);
    assert.equal(await page.locator('.seg2-case:visible').count(), 0);
    for (const id of ['fieldops', 'risk-pattern', 'feature-research', 'risk-lab']) {
      assert.equal(await page.locator(`a.portal-project[href="#${id}"]`).count(), 1, `${id} has a project entry`);
      await page.locator(`a.portal-project[href="#${id}"]`).click();
      await checkTarget(page, id);
      assert(await page.locator(`#${id} > .seg2-case-heading .seg2-case-summary`).isVisible());
      assert.equal(await page.locator(`#${id} details:not(.study-pair details)`).count(), 0, 'Only experiments have secondary disclosures');
      assert.equal(new URL(page.url()).hash, `#${id}`, `${id} project entry navigates`);
      await page.waitForFunction(targetId => { const top = document.getElementById(targetId).getBoundingClientRect().top; return top >= 0 && top < innerHeight / 2; }, id);
      if (['risk-pattern', 'feature-research'].includes(id)) assert.match(await page.locator(`#${id}`).innerText(), /研究与交付已结项/);
      await page.locator(`#${id} .case-tools a[href="#case-directory"]`).click();
      await checkTarget(page, 'case-directory');
    }
    await reveal(page, 'risk-pattern');
    const riskText = await page.locator('#risk-pattern').innerText();
    for (const concept of [/历史树模型实验使用 PySpark GBT/, /LightGBM 是尝试过的方案/, /另在宽特征消融中/, /完整路径|完整条件/, /反证/, /候选/]) assert.match(riskText, concept);
    await reveal(page, 'feature-research');
    const fieldText = await page.locator('#feature-research').innerText();
    for (const concept of [/钱包.*外卖/s, /SOP/, /业务隔离|分业务|两业务/]) assert.match(fieldText, concept);
    assert.doesNotMatch(await page.locator('#projects').textContent(), /LGBM未完成|只有GBT|钱包字段尚未做|钱包尚未开展|钱包待开展/);
    assert.equal(await page.locator('#research-details').evaluate(n => n.tagName), 'SECTION', 'Research is permanent content, not collapsible');
    assert.equal(await page.locator('#research-details > summary').count(), 0);
    for (const id of ['ai', 'risk-phase-0', 'risk-phase-1', 'risk-phase-2', 'ai-case-0', 'ai-case-1']) {
      assert.equal(await page.locator(`#${id}`).count(), 1, `Legacy ${id} anchor remains unique`);
      await reveal(page, id);
      assert(await page.locator(`#${id}`).evaluate(n => {
        const target = n.closest('.seg2-case, .studies-anchor');
        return target && target.getBoundingClientRect().width > 0 && !target.closest('details:not([open])');
      }), `Legacy ${id} lands in a visible case`);
    }
    for (const [anchor, before, after, initial, changed] of [
      ['orchestration', '只转述需求', '限定归档版本', '逐项比对通过', '新输入重算'],
      ['optimization', '调整前', '收紧策略甲', '乙仍命中 C', '都命中 C'],
    ]) {
      const study = page.locator('#' + anchor);
      await page.locator('.study-links a[href="#' + anchor + '"]').click();
      await checkTarget(page, anchor);
      assert(await study.isVisible());
      assert.equal(new URL(page.url()).hash, '#' + anchor);
      assert.match(await study.getByRole('status').innerText(), new RegExp(initial));
      const toggle = study.getByRole('button', {name:before});
      await toggle.click();
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
      assert.match(await study.getByRole('status').innerText(), new RegExp(changed));
      if(anchor === 'optimization') assert.equal(await study.locator('tbody tr').last().getByLabel('命中',{exact:true}).count(), 5);
      await study.getByRole('button',{name:after}).click();
      assert.match(await study.getByRole('status').innerText(), new RegExp(initial));
      await study.locator('summary').click();
      assert(await study.locator('details[open] p').first().isVisible());
      await study.locator('summary').click();
    }
    await reveal(page, 'fieldops');
    const fieldOpsText = await page.locator('#fieldops').innerText();
    for (const capability of [/治理子系统的设计与离线验收/, /已评审|通过评审/, /集成验证中/, /编排与集成/, /评价/, /规则.*解析|解析.*规则/s, /知识/, /人工审核|人工审查/, /RAG/, /周期调度/, /整体集成与生产上线仍待验收/]) assert.match(fieldOpsText, capability);
    assert.match(fieldOpsText, /生产.*(?:未|待)|不.*(?:上线|生产)|不代表.*(?:上线|生产)/s);
    await reveal(page, 'risk-lab');
    const labText = await page.locator('#risk-lab').innerText();
    assert.match(labText, /Risk Decision Lab/);
    assert.match(labText, /独立|个人公开/);
    for (const href of ['https://github.com/ArchimeDAs0612/archimeda-risk-lab', 'https://archimedas0612.github.io/archimeda-risk-lab/']) assert.equal(await page.locator(`#risk-lab a[href="${href}"]`).count(), 1);
    assert.match(await page.locator('#film').innerText(), /2026年11月更新 · 阿基米达个人作品/);
    assert.doesNotMatch(await page.locator('#projects').textContent(), /独立 Agent 未实现部署|未实现、运行或部署该系统|不是已实现、运行或部署的独立系统|不宣称系统已经实现、运行或部署/);
    for (const anchor of await page.locator('a[href^="#"]').evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href')))) assert.equal(await page.locator(`[id="${anchor.slice(1)}"]`).count(), 1, anchor);
    assert(!/PDF|简历下载|RESUME/.test(await page.locator('main').innerText()));
    assert.match(await page.title(), /阿基米达.*统计.*AI 创作/);
    assert.equal(new URL(await page.locator('link[rel="canonical"]').getAttribute('href')).href, 'https://archimedas0612.github.io/');
    assert.equal(await page.locator('meta[property="og:image"]').count(), 1);
    assert.equal(await page.locator('#exploration .portal-social-link').count(), 1);
    assert.equal(await page.locator('#exploration .portal-social-link').getAttribute('href'), 'https://www.xiaohongshu.com/user/profile/5c5054a7000000001000b66e');
    assert.equal(await page.locator('a[href*="douyin.com/user/self"]').count(), 0);
    const creativeTotals = page.locator('#exploration .aigc-aggregate');
    assert.match(await creativeTotals.innerText(), /40\+.*240万\+.*6万\+.*两栏目合计.*抖音、小红书、视频号.*2026-11-08/s);
    assert.equal(await page.locator('.aigc-collections article .aigc-stats').count(), 0, 'Aggregate metrics must not be attributed to one collection');
    assert.doesNotMatch(await page.locator('#exploration').innerText(), /230万|2026-10-20/);
    assert.doesNotMatch(await page.locator('#exploration').innerText(), /首集制作验收中|尚未作为已发布作品/);
    assert.equal(await page.locator('.aigc-collections article').last().locator('ul li').count(), 0);
    assert.doesNotMatch(await page.locator('#exploration').innerText(), /代表作|作品直链待补/);
    assert.doesNotMatch(await page.locator('.aigc-collections article').last().innerText(), /EP\d|已核对抖音|已有多集发布|只回了三条消息|制作状态|待审|重制版/);
    assert.equal(await page.locator('.aigc-collections article').last().locator('h3').innerText(), '《阿基米达的概率引擎》');
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(251, 249, 244)');
    await reveal(page, 'top');
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${output}/${viewport.width}-hero.png` });
    if (!await page.locator('.nav-links a[href="#exploration"]').isVisible()) await page.locator('.mobile-nav summary').click();
    await page.locator('.nav a[href="#exploration"]:visible').click();
    assert.equal(await page.locator('.mobile-nav').evaluate(n => n.open), false);
    assert.equal(new URL(page.url()).hash, '#exploration');
    await page.waitForFunction(() => { const top = document.querySelector('#exploration').getBoundingClientRect().top; return top >= 0 && top < innerHeight / 2; });
    await page.getByRole('button', { name: '复制职业页链接' }).click();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'https://archimedas0612.github.io/career/');
    assert.equal(await page.locator('.portal-share [role="status"]').innerText(), '主页链接已复制');
    await page.evaluate(() => { Object.defineProperty(navigator.clipboard, 'writeText', { configurable: true, value: () => Promise.reject(new Error('Clipboard disabled')) }); });
    await page.getByRole('button', { name: '复制职业页链接' }).click();
    await page.waitForFunction(() => document.querySelector('.portal-share [role="status"]').textContent === '请长按下方网址复制');
    assert.equal(await page.locator('.portal-share > a').getAttribute('href'), 'https://archimedas0612.github.io/career/');
    await page.evaluate(() => { delete navigator.clipboard.writeText; });
    for (const id of ['internships', 'education', 'about', 'projects', 'orchestration', 'optimization', 'fieldops', 'fieldops-engineering', 'risk-pattern', 'feature-research', 'risk-lab', 'exploration', 'contact']) {
      await reveal(page, id);
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${id} overflow ${viewport.width}`);
      await page.screenshot({ path: `${output}/${viewport.width}-${id}.png` });
    }
    assert.equal(await page.locator('#projects .seg2-case .research-svg[role="img"]').count(), 6);
    const figureIds = ['fieldops-purpose', 'fieldops-engineering', 'risk-discovery', 'risk-validation', 'field-governance', 'risk-lab-method'];
    for (const id of figureIds) {
      await reveal(page, id);
      assert(await page.locator(`#${id} .research-figure`).isVisible(), `${id} main diagram is directly visible`);
      assert.equal(await page.locator(`#${id} svg title`).count(), 1);
      assert.equal(await page.locator(`#${id} svg desc`).count(), 1);
      assert(await page.locator(`#${id} svg title`).textContent());
      assert(await page.locator(`#${id} svg desc`).textContent());
      if (viewport.width < 900) {
        const pan = page.locator(`#${id} .research-pan`);
        await pan.evaluate(n => { n.scrollLeft = n.scrollWidth; });
        assert(await pan.evaluate(n => n.scrollLeft > 0), `${id} is horizontally readable on a narrow screen`);
      }
    }
    assert.deepEqual(await page.locator('#projects .research-number').allTextContents(), ['01', '02', '03', '04', '05', '06']);
    assert.match(await page.locator('#risk-discovery .research-svg').textContent(), /实际后端：PySpark GBT/);
    assert.match(await page.locator('#risk-discovery .research-svg').textContent(), /LightGBM：方案尝试/);
    for (const [id, concepts] of Object.entries({
      'risk-discovery': [/背景订单/, /补充样本/, /合并去重/, /来源偏差/, /AP 降幅大于 AUC/],
      'fieldops-engineering': [/特征治理文档/, /策略治理文档/, /离线批量导出 · 已验收/, /独立解包复现/, /寻优预处理 · 已试用/, /集成与上线 · 待验收/],
    })) {
      const labels = (await page.locator(`#${id} .research-svg text`).allTextContents()).join(' ');
      for (const concept of concepts) assert.match(labels, concept, `${id}: missing visible evidence label ${concept}`);
    }
    assert.match(await page.locator('#risk-validation .research-svg').textContent(), /反证/);
    assert.match(await page.locator('#field-governance .research-svg').textContent(), /钱包.*外卖/s);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await reveal(page, 'about');
    assert.equal(await page.locator('.photo-stack .snapshot').count(), 3);
    const current = page.locator('.photo-stack [aria-hidden="false"] .life-current img');
    const firstPhoto = await current.getAttribute('src');
    await page.getByRole('button', { name: '下一张生活照片' }).click();
    assert.match(await page.locator('.carousel-controls').innerText(), /02/);
    assert.notEqual(await current.getAttribute('src'), firstPhoto);
    await page.waitForFunction(() => [...document.querySelectorAll('.photo-stack img')].every(img => img.complete && img.naturalWidth > 0));
    await page.getByRole('button', { name: '复制邮箱', exact: true }).click(); await page.getByRole('status').filter({ hasText: '已复制' }).waitFor(); assert.equal(await page.evaluate(() => navigator.clipboard.readText()), '19357506009@163.com');
    assert.equal(await page.getByRole('link', { name: /发送邮件/ }).getAttribute('href'), 'mailto:19357506009@163.com');
    await page.getByRole('button', { name: /微信联系/ }).click(); await page.waitForFunction(() => document.querySelector('.wechat-qr img')?.naturalWidth > 0);
    assert(await page.getByRole('dialog').evaluate((n) => { const r = n.getBoundingClientRect(); return r.width <= innerWidth && r.height <= innerHeight; }));
    await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), '关闭微信二维码'); await page.keyboard.press('Escape'); assert.equal(await page.getByRole('dialog').count(), 0);
    await page.getByRole('button', { name: '开启音乐', exact: true }).click(); await page.getByRole('button', { name: '暂停音乐', exact: true }).waitFor(); await page.waitForTimeout(1600);
    const signal = await page.evaluate(() => { const s = new Float32Array(window.__musicAnalyser.fftSize); window.__musicAnalyser.getFloatTimeDomainData(s); return { state: window.__audioContexts.at(-1).state, peak: Math.max(...s.map(Math.abs)), rms: Math.sqrt(s.reduce((a, v) => a + v * v, 0) / s.length) }; });
    assert.equal(signal.state, 'running'); assert(signal.rms > .00001 && signal.peak < .5, JSON.stringify(signal));
    if (viewport.width === 1440 && filmPublished) {
      await page.getByRole('button', { name: '播放阿基米达88秒技术作品', exact: true }).click();
      await page.waitForFunction(() => window.__audioContexts.at(-1).state === 'suspended');
      await page.waitForFunction(() => !document.querySelector('#film video').paused);
      await page.getByRole('button', { name: '开启音乐', exact: true }).click();
      await page.waitForFunction(() => document.querySelector('#film video').paused);
      await page.getByRole('button', { name: '收起短片' }).click();
    }
    await page.getByRole('button', { name: '音乐设置', exact: true }).click(); await page.locator('#music-volume').fill('0'); await page.waitForTimeout(700);
    assert(await page.evaluate(() => { const s = new Float32Array(window.__musicAnalyser.fftSize); window.__musicAnalyser.getFloatTimeDomainData(s); return Math.max(...s.map(Math.abs)) < .001; }));
    await page.locator('#music-volume').fill('25'); await page.getByRole('button', { name: '收起音乐设置' }).click(); await page.getByRole('button', { name: '暂停音乐', exact: true }).click(); await page.waitForFunction(() => window.__audioContexts.at(-1).state === 'suspended');
    await page.getByRole('button', { name: '开启音乐', exact: true }).click(); await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForFunction(() => window.__audioContexts.at(-1).state === 'suspended');
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); assert.equal(await page.getByRole('button', { name: '开启音乐', exact: true }).getAttribute('aria-pressed'), 'false'); assert.equal(await page.evaluate(() => window.__audioContexts.length), 1);
    const images = await page.locator('img').evaluateAll((nodes) => nodes.map((n) => ({ src: n.getAttribute('src'), loaded: n.complete && n.naturalWidth > 0 }))); assert(images.every((i) => i.loaded), JSON.stringify(images));
    if (viewport.width < 900) { await page.locator('.mobile-nav summary').click(); await page.locator('.mobile-nav a[href="#projects"]').click(); assert.equal(new URL(page.url()).hash, '#projects'); assert.equal(await page.locator('.mobile-nav').evaluate((n) => n.open), false); }
    for (const [source, expected] of [['xhs', '从小红书来的朋友'], ['douyin', '从抖音来的朋友']]) {
      // The static /from/* files are checked in source and after publication.
      // Vinext's app server intentionally does not expose public files as routes,
      // so this browser regression exercises their final destination directly.
      const publicHost = !['127.0.0.1', 'localhost'].includes(new URL(siteUrl).hostname);
      await page.goto(new URL(publicHost ? `from/${source}/` : `?from=${source}`, siteUrl).href, { waitUntil: 'domcontentloaded' });
      await page.waitForURL(new RegExp(`\\?from=${source}$`));
      await page.locator('.social-source-welcome').waitFor();
      assert.match(await page.locator('.social-source-welcome').innerText(), new RegExp(expected));
      assert.equal(new URL(page.url()).hash, '');
      assert(await page.evaluate(() => scrollY < 10), 'Social arrivals start at the homepage top');
      assert(await page.locator('.hero .actions').isVisible());
    }
    await projectEntry.getByRole('link', { name: '查看项目', exact: true }).click();
    await checkTarget(page, 'projects');
    assert.equal(new URL(page.url()).hash, '#projects');
    await page.waitForFunction(() => {
      const top = document.querySelector('#projects').getBoundingClientRect().top;
      return top >= 0 && top < innerHeight / 2;
    });
    const projectNotes = page.getByRole('navigation', { name: '项目深读' });
    for (const [slug, question] of [['p04', '字段能用在哪条策略里？'], ['p02', '被拒后又通过，算误伤吗？']]) {
      const link = projectNotes.locator(`a[href="work/${slug}/index.html"]`);
      assert.equal(await link.count(), 1);
      assert(await link.isVisible());
      await projectEntry.locator(`a[href="work/${slug}/index.html"]`).click();
      await page.getByRole('heading', { level: 1, name: question, exact: true }).waitFor();
      assert.equal(new URL(page.url()).pathname, `/work/${slug}/index.html`);
      // An accessible heading can appear before the CSS request finishes on a cold visit.
      // Use the fully styled page as the baseline for width and both palette checks.
      await page.waitForLoadState('load');
      assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()), '#f9f7f0');
      const target = slug === 'p04' ? '#case-directory' : '#projects';
      assert.equal(await page.locator('nav a').first().getAttribute('href'), '../../' + target);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await checkTheme(page, `${output}/${viewport.width}-${slug}-dark.png`);
      const closed = page.locator('main details:not([open])').first();
      const label = await closed.locator('summary').innerText();
      await closed.locator('summary').click();
      assert.equal(await page.locator('details[open] summary').filter({ hasText: label }).count(), 1);
      await page.goBack({ waitUntil: 'domcontentloaded' });
    }
    assert.deepEqual(errors, []); results.push({ viewport, images: images.length, audioSignal: signal, passed: true }); await context.close();
  }
  const motion = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await motion.newPage(); await p.goto(new URL('?view=career', siteUrl).href, { waitUntil: 'load' }); await p.waitForTimeout(1600); assert.equal(await p.locator('.hero-identity').evaluate((n) => getComputedStyle(n).opacity), '1'); assert(await p.locator('.hero').getByRole('link', { name: '查看项目', exact: true }).isVisible()); await p.goto(`${new URL('?view=career', siteUrl).href}#contact`, { waitUntil: 'load' }); assert.equal(await p.locator('.portrait-aperture').evaluate((n) => getComputedStyle(n).animationName), 'none'); await motion.close();
  const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const n = await noJs.newPage(); await n.goto(siteUrl, { waitUntil: 'load' });
  assert.equal(await n.getByRole('heading', { name: '阿基米达', exact: true }).count(), 1);
  for (const id of ['internships', 'projects', 'education', 'fieldops', 'risk-pattern', 'feature-research', 'risk-lab']) assert.equal(await n.locator(`#${id}`).isVisible(), true, `No-JS ${id} remains readable`);
  for (const id of ['ai', 'risk-phase-0', 'risk-phase-1', 'risk-phase-2', 'ai-case-0', 'ai-case-1']) assert.equal(await n.locator(`#${id}`).count(), 1, `No-JS legacy anchor ${id} retained`);
  assert.equal(await n.locator('#projects .seg2-case .research-figure').count(), 6);
  for (const f of await n.locator('#projects .seg2-case .research-figure').all()) assert(await f.isVisible(), 'No-JS main diagrams remain visible');
  assert.equal(await n.locator('#contact').evaluate(node => getComputedStyle(node).opacity), '1');
  await noJs.close();
  const phone = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await phone.addInitScript(() => {
    window.__mobileOpeningCount = 0;
    const show = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function (...args) {
      if (this.classList.contains('mobile-opening')) window.__mobileOpeningCount++;
      return show.apply(this, args);
    };
  });
  const arrival = await phone.newPage();
  await arrival.goto(siteUrl,{waitUntil:'commit'});
  await arrival.locator('.mobile-opening[open]').waitFor();
  assert.equal(await arrival.locator('.mobile-opening button').evaluate(n => n === document.activeElement),true);
  await arrival.locator('.mobile-opening button').click();
  await arrival.locator('.mobile-opening[open]').waitFor({state:'hidden'});
  assert.equal(await arrival.evaluate(() => scrollY),0);
  await arrival.reload({waitUntil:'load'});
  await arrival.locator('.nav .music-options').click();
  await arrival.locator('#music-settings').waitFor({ state:'visible' });
  await arrival.keyboard.press('Escape');
  assert.equal(await arrival.evaluate(() => window.__mobileOpeningCount),0,'Opening plays only once per tab');
  await phone.clearCookies();
  await arrival.evaluate(() => sessionStorage.removeItem('portfolio-opening-shown'));
  await arrival.reload({waitUntil:'commit'});
  await arrival.locator('.mobile-opening[open]').waitFor();
  await arrival.locator('.mobile-opening[open]').waitFor({state:'hidden'});
  assert.equal(await arrival.evaluate(() => scrollY),0,'Automatic opening leaves the homepage at the top');
  if (!['127.0.0.1','localhost'].includes(new URL(siteUrl).hostname)) {
    for (const source of ['xhs','douyin']) {
      await arrival.evaluate(() => sessionStorage.removeItem('portfolio-opening-shown'));
      await arrival.goto(new URL(`from/${source}/`,siteUrl).href,{waitUntil:'commit'});
      await arrival.waitForURL(new RegExp(`\\?from=${source}$`),{waitUntil:'load'});
      await arrival.locator('.proof-cases > a').first().waitFor({state:'visible'});
      assert.equal(await arrival.evaluate(() => window.__mobileOpeningCount),0,'Social entry does not play a second mobile opening');
    }
  }
  await phone.close();
} finally { await browser.close(); }
const permissive = await chromium.launch({ ...launch, args: [...launch.args.slice(0,-1), '--autoplay-policy=no-user-gesture-required'] });
try { const p = await permissive.newPage(); await p.addInitScript(() => { window.__created = 0; const N = window.AudioContext; window.AudioContext = class extends N { constructor(...a) { super(...a); window.__created++; } }; }); await p.goto(siteUrl, { waitUntil: 'load' }); await p.waitForTimeout(500); assert.equal(await p.evaluate(() => window.__created), 0, 'Default off even when autoplay allowed'); } finally { await permissive.close(); }
const report = { passed: true, url: siteUrl, results, checks: '4 viewports; public/career views; restored public internships/projects/education and brand imagery; mobile CTAs; mobile opening/skip/session replay; four case entries and six directly visible diagrams/panning; legacy deep links; navigation; images; clipboard; QR/focus; audio signal/volume/background pause; reduced motion and public no-JS reading', filmChecks: filmPublished ? 'Consent/playback/duration/collapse and BGM mutual exclusion passed' : 'Film absence passed; playback and mutual exclusion skipped because the film is unpublished', externalPlatforms: 'Physical devices, platform login and in-app browsers not verified' };
await writeFile(`${output}/browser-result.json`, JSON.stringify(report, null, 2)); console.log(JSON.stringify(report));
