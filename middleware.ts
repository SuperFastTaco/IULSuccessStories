import { next } from '@vercel/functions';
import { legacyRoute } from './src/routes';

export const config = { matcher: '/' };

export default function middleware(request: Request) {
  const route = legacyRoute(new URL(request.url));
  if (!route) return next();
  if (route.status === 404) return new Response('Page not found', { status: 404 });
  return new Response(null, { status: 308, headers: { Location: route.location } });
}
