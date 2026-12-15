import React from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
import App, { EDUCATION_CONTENT, STORIES } from '../src/App';
import { htmlFile, origin, pages, type Page } from '../src/routes';

function PageHead({ page }: { page: Page }) {
  const canonical = origin + page.path;
  const image = origin + '/iul-success-stories.jpeg';
  return (
    <>
      <title>{page.title}</title>
      <meta name="description" content={page.description} />
      <link rel="canonical" href={canonical} />
      <meta property="og:site_name" content="IUL Success Stories" />
      <meta property="og:type" content={page.educationId ? 'article' : 'website'} />
      <meta property="og:title" content={page.title} />
      <meta property="og:description" content={page.description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={image} />
      <meta property="og:image:alt" content="IUL Success Stories" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={page.title} />
      <meta name="twitter:description" content={page.description} />
      <meta name="twitter:image" content={image} />
    </>
  );
}

for (const key of ['path', 'title', 'description'] as const) {
  assert.equal(new Set(pages.map(p => p[key])).size, pages.length, 'Duplicate ' + key);
}
assert.deepEqual(pages.filter(p => p.storyId).map(p => p.storyId), STORIES.map(s => s.id));
assert.deepEqual(pages.filter(p => p.educationId).map(p => p.educationId), EDUCATION_CONTENT.map(a => a.id));

const template = await readFile('dist/index.html', 'utf8');
const placeholder = '<div id="root"></div>';
assert(template.includes(placeholder) && template.includes('<title>IUL Success Stories</title>'));

for (const page of pages) {
  const head = renderToStaticMarkup(<PageHead page={page} />);
  const body = renderToString(<App page={page} />);
  assert.equal(body.match(/<h1\b/g)?.length, 1, 'Expected a primary heading on ' + page.path);
  // Use callbacks so dollar signs in policy amounts never become replacement patterns.
  const html = template.replace('<title>IUL Success Stories</title>', () => head)
    .replace(placeholder, () => `<div id="root">${body}</div>`);
  const file = join('dist', htmlFile(page));
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

const locations = pages.map(page => `  <url><loc>${origin}${page.path}</loc></url>`);
await writeFile('dist/sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...locations, '</urlset>', '',
].join('\n'));
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`Rendered ${pages.length} public pages, sitemap and robots.txt`);
