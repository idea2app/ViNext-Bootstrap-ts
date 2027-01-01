import { articleList } from '@/lib/article';
import { oauthIssuer } from '@/services/oauth';
import { locales } from '@/translation/constant';

export function GET() {
  const origin = oauthIssuer();
  const pages = ['', '/article', '/component', '/scroll-list'];
  const articles = articleList.flatMap(({ path }) =>
    path ? [`/article/${path.split('/').map(encodeURIComponent).join('/')}`] : [],
  );
  const urls = locales.flatMap(locale =>
    [...pages, ...articles].map(path => `<url><loc>${origin}/${locale}${path}</loc></url>`),
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
}
