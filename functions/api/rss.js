/**
 * Cloudflare Pages Function: /api/rss?url=<encoded_rss_url>
 * Fetches public newspaper RSS feeds and returns ONLY headline, original link, and pubDate.
 */

function extractTag(block, tag) {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(regex);
  if (!match) return '';
  return match[1]
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .trim();
}

export async function onRequestGet(context) {
  const reqUrl = new URL(context.request.url);
  const target = (reqUrl.searchParams.get('url') || '').trim();

  let parsedTarget;
  try {
    parsedTarget = new URL(target);
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid URL' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (parsedTarget.protocol !== 'http:' && parsedTarget.protocol !== 'https:') {
    return new Response(JSON.stringify({ error: 'Disallowed protocol' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const upstream = await fetch(parsedTarget.toString(), {
      headers: { 'User-Agent': 'MaTiVi-RSS-Reader/1.0 (+headlines-only)' },
      cf: { cacheTtl: 300, cacheEverything: true }
    });
    if (!upstream.ok) {
      return new Response(JSON.stringify({ error: 'Upstream error' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const xml = await upstream.text();
    const items = [];
    const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];

    for (const block of itemMatches.slice(0, 20)) {
      const title = extractTag(block, 'title');
      const link = extractTag(block, 'link');
      const pubDate = extractTag(block, 'pubDate');
      const desc = extractTag(block, 'description');
      const summary = desc.length > 260 ? desc.slice(0, 260).replace(/\s+\S*$/, '') + '…' : desc;
      if (title && link) {
        items.push({ title, summary, link, pubDate });
      }
    }

    return new Response(JSON.stringify({ items }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=300'
      }
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Failed to fetch RSS' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

