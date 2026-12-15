import inventory from './pages.json';

export const origin = 'https://www.iulsuccessstories.com';

export interface Page {
  path: string;
  nav: string;
  storyId?: number;
  educationId?: number;
  title: string;
  description: string;
}

const storyCount = inventory.filter(page => page.storyId).length;
export const pages: Page[] = inventory.map(page => ({
  ...page,
  description: page.description.replace('{count}', String(storyCount)),
}));

export function pageAt(path: string) {
  return pages.find(page => page.path === path);
}

export function pathFor(nav: string, id?: number) {
  const page = pages.find(page => page.nav === nav && (page.storyId ?? page.educationId) === id);
  if (!page) throw new Error(`Unmapped page ${nav} ${id ?? ''}`);
  return page.path;
}

export function htmlFile(page: Page) {
  return page.path === '/' ? 'index.html' : page.path.slice(1) + '.html';
}

// Limit legacy interpretation to the root. Keep unrelated query fields, including repeated ones.
export function legacyRoute(url: URL) {
  const params = url.searchParams;
  const keys = ['nav', 'story', 'education'];
  if (url.pathname !== '/' || !keys.some(key => params.has(key))) return null;
  const story = params.get('story');
  const education = params.get('education');
  if (keys.some(key => params.getAll(key).length > 1) || (story !== null && education !== null)) {
    return { status: 404 } as const;
  }
  const nav = params.get('nav') ?? (story !== null ? 'Stories' : 'Education');
  const page = pages.find(p => p.nav === nav &&
    (p.storyId?.toString() ?? null) === story && (p.educationId?.toString() ?? null) === education);
  if (!page) return { status: 404 } as const;
  const target = new URL(url);
  target.pathname = page.path;
  keys.forEach(key => target.searchParams.delete(key));
  return { status: 308, location: target.pathname + target.search } as const;
}
