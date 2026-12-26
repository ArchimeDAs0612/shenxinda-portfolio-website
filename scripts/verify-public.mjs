// Public, dependency-free health check. Never collects private career context.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const url = new URL(process.argv[2] || 'https://archimedas0612.github.io/');
const get = async (target) => {
  const response = await fetch(target, { signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, `Unavailable: ${target}`);
  return response;
};
const htmlResponse = await get(url);
const html = await htmlResponse.text();
assert.match(html, /阿基米达/);
assert.match(html, /统计建模 · 智能决策 · Agent 研发/);
assert.match(html, /2026-12-15/);
assert.doesNotMatch(html, /沈鑫达/, 'Public homepage must not disclose the career-view name');
assert.match(html, /2028年6月毕业 · 计划参加2027年秋招/);
assert.doesNotMatch(html, /2027届校招|首集制作验收中|尚未作为已发布作品展示/);
assert.match(html, /研究与交付已结项/);
for (const method of ['历史树模型实验使用 PySpark GBT', 'LightGBM 是尝试过的方案', '另在宽特征消融中']) assert(html.includes(method), `Model method missing: ${method}`);
assert.doesNotMatch(html, /XGBoost\s*\/\s*LightGBM|LightGBM 的平均精度|LightGBM 移除一组特征/);
for (const capability of ['FieldOps', '治理子系统的设计与离线验收', '多个 Agent 子模块的编排与集成', '离线导出已验收 · 集成验证中', '远端 RAG 消费与周期调度尚待验证', '整体集成与生产上线仍待验收', '寻优预处理中试用治理语义库', '独立合成回放', 'Risk Decision Lab', '2026年11月更新 · 阿基米达个人作品。']) assert(html.includes(capability), `Project content missing: ${capability}`);
for (const finding of ['合并去重', '正例均来自补充样本', '样本来源差异', '平均精度（AP）比 AUC 下降得更明显', '研究结项不等于误伤认证']) assert(html.includes(finding), `Risk research evidence missing: ${finding}`);
assert.match(html, /日均3,?000\+条销售记录/);
assert.match(html, /周均20万\+条业务数据/);
assert.match(html, /2025\.02—2025\.06/);
assert.doesNotMatch(html, /3000\+销售终端|20万\+潜在购车用户/);
for (const id of ['orchestration', 'optimization', 'fieldops', 'risk-pattern', 'feature-research', 'risk-lab', 'fieldops-purpose', 'fieldops-engineering', 'risk-discovery', 'risk-validation', 'field-governance', 'risk-lab-method', 'ai', 'ai-case-0', 'ai-case-1', 'risk-phase-0', 'risk-phase-1', 'risk-phase-2']) assert(html.includes(`id="${id}"`), `Public case or legacy anchor missing: ${id}`);
for (const href of ['https://github.com/ArchimeDAs0612/archimeda-risk-lab', 'https://archimedas0612.github.io/archimeda-risk-lab/']) assert(html.includes(`href="${href}"`), `Public lab link missing: ${href}`);
assert.doesNotMatch(html, /独立 Agent 未实现部署|未实现、运行或部署该系统|不是已实现、运行或部署的独立系统/);
assert.doesNotMatch(html, /EP001—EP012|只回了三条消息|Motion 重制版已完成/);
for (const value of ['40+', '240万+', '6万+', '两栏目合计', '抖音、小红书、视频号', '2026-11-08']) assert(html.includes(value), `Creative aggregate missing: ${value}`);
assert.doesNotMatch(html, /230万|2026-10-20/);
assert.doesNotMatch(html, /已发布代表作|作品直链待补/);
for (const id of ['internships', 'projects', 'education']) assert(html.includes(`id="${id}"`), `Public homepage must retain ${id}`);
for (const asset of ['images/brands/didi.svg', 'images/brands/zeekr.svg', 'images/brands/99pay-app.webp', 'images/brands/zeekr-9x-front.webp']) assert(html.includes(asset), `Public homepage must display ${asset}`);
assert.match(html, /property="og:image"/);
assert.match(html, /rel="canonical"/);
assert.match(html, /static\.cloudflareinsights\.com\/beacon\.min\.js/);
assert.match(html, /data-cf-beacon/);
assert.equal(new URL(html.match(/rel="canonical"[^>]*href="([^"]+)"|href="([^"]+)"[^>]*rel="canonical"/)?.slice(1).find(Boolean)).href, 'https://archimedas0612.github.io/');
const careerUrl = new URL('career/', url);
const careerResponse = await get(careerUrl);
const careerHtml = await careerResponse.text();
assert.match(careerHtml, /沈鑫达/);
assert.match(careerHtml, /noindex/);
assert.match(careerHtml, /\?view=career/);
const styles = [...html.matchAll(/href="([^"<>]+\.css)"/g)].map((match) => match[1]);
assert(styles.length > 0, 'Stylesheet missing');
const site = await readFile('content/site-content.ts', 'utf8') + await readFile('content/brand-content.ts', 'utf8');
const promo = await readFile('content/promo-content.ts', 'utf8');
const moviePath = promo.match(/video:\s*'([^']+)'/)?.[1];
const posterPath = promo.match(/poster:\s*'([^']+)'/)?.[1];
const movieHash = promo.match(/sha256:\s*'([a-f0-9]{64})'/)?.[1];
const images = [...new Set([...site.matchAll(/(?:src|wechatQrImage):\s*['"]([^'"]+)['"]/g)].map((match) => match[1]))];
// A shared homepage URL is a résumé entry point; verify the standalone cases rather than only their anchors.
for (const [slug, evidence] of [['p02', ['PySpark GBT', '真实 OOT']], ['p04', ['确定性', '离线交付', '远端']]]) {
  const relative = 'work/' + slug + '/index.html';
  assert(html.includes('href="' + relative + '"'), 'Missing case entry: ' + relative);
  const detail = await (await get(new URL(relative, url))).text();
  assert(detail.includes('<details') && detail.includes('../project.css'));
  assert(!detail.includes('沈鑫达'), 'Public case leaked career identity');
  for (const item of evidence) assert(detail.includes(item), 'Case evidence missing: ' + item);
}
const assets = ['theme.js', 'work/reading.js', 'work/project.css', 'work/p04/note.css', ...styles, ...images, 'favicon.svg', 'images/brands/didi.svg', 'images/brands/zeekr.svg', posterPath, '404.html', 'from/intro.css', 'from/intro.js'];
await Promise.all(assets.map(async (asset) => {
  const response = await get(new URL(asset, url));
  if (images.includes(asset)) assert.match(response.headers.get('content-type'), /^image\//);
  if (asset.endsWith('.css')) assert.match(response.headers.get('content-type'), /text\/css/);
}));
const missing = await fetch(new URL('portal-page-not-found', url), { signal: AbortSignal.timeout(20000) });
const movie = await get(new URL(moviePath, url));
assert.equal(movie.status, 200);
assert.match(movie.headers.get('content-type'), /video\/mp4/);
assert.equal(createHash('sha256').update(Buffer.from(await movie.arrayBuffer())).digest('hex'), movieHash, 'Public video must match the approved film');
assert.match(html, /88 秒，看我的技术作品/);
assert(!html.includes('/media/archimedas-one-minute-v1.mp4'), 'Do not attach the old 60s film');
assert.equal(missing.status, 404, 'Unknown route must return an actual 404');
assert.match(await missing.text(), /返回个人主页/);
for (const [source, target] of [['xhs', '/?from=xhs'], ['douyin', '/?from=douyin']]) {
  const entry = await get(new URL(`from/${source}/`, url));
  const entryHtml = await entry.text();
  assert.match(entryHtml, new RegExp(target.replace(/[?]/g, '\\?')));
  assert.match(entryHtml, /static\.cloudflareinsights\.com\/beacon\.min\.js/);
  assert(!entryHtml.includes('#exploration'), 'Entry starts at the homepage');
}
const career = await readFile('content/career-content.ts', 'utf8');
const evidence = await readFile('content/project-evidence.ts', 'utf8');
const cases = await readFile('content/seg2-cases.ts', 'utf8');
const report = {
  checkedAt: new Date().toISOString(), publicUrl: url.href, careerUrl: careerUrl.href, passed: true,
  assetsChecked: assets.length,
  socialEntriesChecked: 2,
  // Fingerprints establish which approved public content was checked, not a new fact source.
  approvedContentHash: createHash('sha256').update(career).update(evidence).update(cases).digest('hex'),
  mediaConfigHash: createHash('sha256').update(site).digest('hex'),
};
await mkdir('outputs/refresh-20260930', { recursive: true });
await writeFile('outputs/refresh-20260930/public-health.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
