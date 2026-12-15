import assert from 'node:assert/strict';
import { load } from 'cheerio';
import middleware from '../middleware';
import { EDUCATION_CONTENT, STORIES } from '../src/App';
import { accumulationPoints } from '../src/components/PolicyReport';
import { origin, pageAt, pages, pathFor } from '../src/routes';

const base = process.argv[2] ?? 'http://127.0.0.1:3181';
const request = (path: string) => fetch(base + path, { redirect: 'manual' });
const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
const crawl = [];
const policies = [];
const links = [];
const media = new Set<string>(['/calculator/index-series.json', '/iul-success-stories.jpeg']);
const queue = new Set(['/']);

// Only discover documents through anchors. No page scripts are executed.
for (const path of queue) {
  const page = pageAt(path);
  assert(page, 'Unmapped internal link ' + path);
  const response = await request(path);
  assert.equal(response.status, 200, path);
  const $ = load(await response.text());
  const canonical = origin + path;
  const title = $('title').text();
  const h1 = normalize($('h1').text());
  const description = $('meta[name=description]').attr('content');
  for (const selector of ['title', 'meta[name=description]', 'link[rel=canonical]', 'h1']) {
    assert.equal($(selector).length, 1, path + ' ' + selector);
  }
  assert(h1 && title && description);
  assert.equal(title, page.title);
  assert.equal(description, page.description);
  assert.equal($('link[rel=canonical]').attr('href'), canonical);
  assert.equal($('meta[property="og:url"]').attr('content'), canonical);
  for (const [field, expected] of Object.entries({ title, description, image: origin + '/iul-success-stories.jpeg' })) {
    for (const selector of [`meta[property="og:${field}"]`, `meta[name="twitter:${field}"]`]) {
      assert.equal($(selector).attr('content'), expected);
    }
  }
  $('a[href]').each((_, node) => {
    const href = $(node).attr('href')!;
    const url = new URL(href, canonical);
    if (url.origin !== origin) return;
    assert(!url.search, href);
    if (url.hash && url.pathname === path) {
      assert($('[id]').toArray().some(el => el.attribs.id === decodeURIComponent(url.hash.slice(1))), href);
      return;
    }
    links.push({ from: path, to: url.pathname, label: normalize($(node).attr('aria-label') || $(node).text()) });
    queue.add(url.pathname);
  });
  $('img, audio, source, script[src], link[rel=stylesheet]').each((_, node) => {
    const url = new URL($(node).attr('src') || $(node).attr('href')!, canonical);
    if (url.origin === origin) media.add(url.pathname);
  });
  if (path === '/' || path === pathFor('Stories')) {
    const ids = path === '/' ? STORIES.slice(0, 9) : STORIES;
    assert.deepEqual($('main a[href^="/stories/"]').map((_, el) => $(el).attr('href')).get(),
      ids.map(s => pathFor('Stories', s.id)));
  }
  if (path === pathFor('Education')) {
    assert.deepEqual($('main a[href^="/education/"]').map((_, el) => $(el).attr('href')).get(),
      EDUCATION_CONTENT.map(a => pathFor('Education', a.id)));
  }
  const article = $('article > #article-intro').parent();
  if (page.educationId) {
    const item = EDUCATION_CONTENT.find(a => a.id === page.educationId)!;
    assert.equal(h1, item.title);
    assert(normalize(article.text()).length > 1000, path);
    if (item.audioUrl) assert.equal($('audio').attr('src'), item.audioUrl);
    if (item.videoUrl) assert.equal(article.find('iframe').attr('src'), item.videoUrl);
  }
  if (page.storyId) {
    const story = STORIES.find(s => s.id === page.storyId)!;
    const details = story.details!;
    const summary = $('#summary dd').map((_, el) => $(el).text()).get();
    assert.deepEqual(summary, [details.totalPremium, details.accumulationValue, details.deathBenefit,
      details.indexRate, details.interestCredited, details.costOfInsurance]);
    assert.equal($('#comparison table').length, 2);
    const ledgers = [story.actualLedger!, story.illustratedLedger!];
    const totals = [story.actualTotals!, story.illustratedTotals!];
    ledgers.forEach((rows, i) => {
      const table = $('#comparison table').eq(i);
      assert.equal(table.find('tbody tr').length, rows.length);
      rows.forEach((row, j) => {
        assert.deepEqual(table.find('tbody tr').eq(j).children().map((_, el) => $(el).text()).get(),
          [String(row.year), row.premium, row.rate, row.accum, row.deathBenefit], path);
      });
      assert.deepEqual(table.find('tfoot strong').map((_, el) => $(el).text()).get(),
        ['$' + totals[i].premium, totals[i].rate]);
    });
    assert.equal(ledgers[0].length, ledgers[1].length);
    const chart = accumulationPoints(story);
    assert.deepEqual(chart, ledgers[0].map((row, i) => ({
      year: row.year, actual: Number(row.accum.replaceAll(',', '')),
      illustrated: Number(ledgers[1][i].accum.replaceAll(',', '')),
    })));
    assert.equal(normalize($('#conclusion p').toArray().map(el => $(el).text()).join(' ')), normalize(story.finalAnalysis!));
    if (story.deathClaim) {
      assert.equal($('#comparison figure img').attr('src'), story.deathClaim.stampSrc);
      assert($('#summary').text().includes(story.deathClaim.amount));
    }
    policies.push({ path, summary, rowsPerLedger: ledgers[0].length, chart, totals, analysis: 'match' });
  }
  crawl.push({ path, status: response.status, title, description, canonical, h1, articleCharacters: normalize(article.text()).length });
}

const sitemap = await request('/sitemap.xml');
assert.equal(sitemap.status, 200);
const xml = load(await sitemap.text(), { xmlMode: true });
assert.deepEqual(xml('urlset > url > loc').map((_, el) => xml(el).text()).get(), pages.map(p => origin + p.path));
assert.deepEqual([...queue].sort(), pages.map(p => p.path).sort());
const robots = await request('/robots.txt');
assert.equal(robots.status, 200);
assert((await robots.text()).includes('Sitemap: ' + origin + '/sitemap.xml'));
for (const path of media) {
  const asset = await fetch(base + path, { method: 'HEAD', redirect: 'manual' });
  assert.equal(asset.status, 200, path);
  assert(!asset.headers.get('content-type')?.includes('text/html'), path);
}

const redirects = [];
async function check(input: string, status: number, location: string | null = null) {
  const res = await request(input);
  const dest = res.headers.get('location');
  assert.equal(res.status, status, input);
  assert.equal(dest, location, input);
  await res.body?.cancel();
  if (dest) {
    const final = await request(dest);
    assert.equal(final.status, 200, dest);
    assert.equal(load(await final.text())('link[rel=canonical]').attr('href'), origin + dest.split('?')[0]);
  }
  const url = new URL(input, origin);
  let edge = 'static';
  if (url.pathname === '/') {
    const result = middleware(new Request(url));
    assert.equal(result.status, status, input);
    assert.equal(result.headers.get('location'), location);
    if (status === 200) assert.equal(result.headers.get('x-middleware-next'), '1');
    edge = status === 200 ? 'pass through' : String(result.status);
  }
  redirects.push({ input, status, destination: dest ?? (status === 200 ? input : ''), edge });
}

for (const page of pages) {
  if (page.path === '/') {
    await check('/', 200);
    continue;
  }
  const query = new URLSearchParams({ nav: page.nav });
  if (page.storyId) query.set('story', String(page.storyId));
  if (page.educationId) query.set('education', String(page.educationId));
  await check('/?' + query, 308, page.path);
  if (page.storyId) await check('/?story=' + page.storyId, 308, page.path);
}
const originalForms = redirects.length;
const campaign = 'utm_source=mail&utm_campaign=One+Two&gclid=A%2BB&fbclid=xyz&tag=a&tag=b';
await check('/?' + campaign, 200);
await check('/?nav=Home&' + campaign, 308, '/?' + campaign);
await check('/?nav=How%20it%20Works&' + campaign, 308, '/how-it-works?' + campaign);
await check('/?nav=How%20it+Works', 308, '/how-it-works');
for (const page of pages) {
  if (!page.storyId && !page.educationId) continue;
  const id = page.storyId ? 'story=' + page.storyId : 'education=' + page.educationId;
  await check('/?' + id + '&' + campaign + '&nav=' + page.nav, 308, page.path + '?' + campaign);
}
for (const path of ['/?story=0', '/?nav=Stories&story=9999', '/?story=16x', '/?education=2',
  '/?nav=Education&education=9999', '/?nav=unknown', '/?story=1&story=2', '/?story=1&education=8',
  '/stories/9999', '/stories/16x', '/education/2', '/education/no-such-article', '/missing',
  '/api/no-such-endpoint', '/assets/missing.js', '/server.cjs', '/server.cjs.map']) await check(path, 404);

console.log(JSON.stringify({
  crawl: crawl.map(row => ({ ...row, inbound: [...new Set(links.filter(l => l.to === row.path && l.from !== row.path).map(l => l.from))] })),
  links, originalForms, redirects, policies, media: [...media], sitemap: 'match', robots: 'match',
}, null, 2));
