/**
 * Cloudflare Worker entrypoint for Ma TiVi (*.workers.dev)
 * - /api/rss?url=...             : Public RSS proxy (headline, short RSS summary, original link, pubDate)
 * - /api/youtube?channelId=UC... : Official YouTube public Atom feed (latest broadcasts for in-app embed)
 * - /api/data                    : Public read of shared schedules, RSS sources, approved community events
 * - /api/report                  : Public anonymous US availability report ("works" / "blocked" / "clear")
 * - /api/community/submit        : Public community event submission (always forced to "pending")
 * - /api/admin/verify            : Verify Admin PIN (uses env.ADMIN_PIN or default "1234")
 * - /api/admin/data              : Admin read (GET) & write (PUT) of full shared dataset in Cloudflare KV
 * - Everything else              : Static PWA assets via env.ASSETS
 */

const KV_KEY = 'mativi_shared_v1';

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

function getExpectedAdminPin(env) {
  return (env && env.ADMIN_PIN && String(env.ADMIN_PIN).trim()) || '1234';
}

function isAuthorizedAdmin(request, env) {
  const provided = (request.headers.get('X-Admin-Pin') || '').trim();
  return provided.length > 0 && provided === getExpectedAdminPin(env);
}

/* ---------------- XML / RSS HELPERS ---------------- */
function decodeXmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)));
}

function extractTag(block, tag) {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(regex);
  if (!match) return '';
  const decoded = decodeXmlEntities(match[1]);
  return decoded
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateSummary(text = '', maxLen = 260) {
  if (!text) return '';
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).replace(/\s+\S*$/, '') + '…';
}

async function handleRssRequest(request) {
  const reqUrl = new URL(request.url);
  const target = (reqUrl.searchParams.get('url') || '').trim();

  let parsedTarget;
  try {
    parsedTarget = new URL(target);
  } catch {
    return jsonResponse({ error: 'Invalid URL' }, 400);
  }

  if (parsedTarget.protocol !== 'http:' && parsedTarget.protocol !== 'https:') {
    return jsonResponse({ error: 'Disallowed protocol' }, 400);
  }

  const host = parsedTarget.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host.endsWith('.local') ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    return jsonResponse({ error: 'Disallowed host' }, 400);
  }

  try {
    const upstream = await fetch(parsedTarget.toString(), {
      headers: {
        'User-Agent': 'MaTiVi-RSS-Reader/1.0 (+headlines-only)',
        Accept: 'application/rss+xml, application/xml, text/xml, */*'
      },
      cf: { cacheTtl: 300, cacheEverything: true }
    });

    if (!upstream.ok) {
      return jsonResponse({ error: `Upstream HTTP ${upstream.status}` }, 502);
    }

    const xml = await upstream.text();
    const items = [];
    const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];

    for (const block of itemMatches.slice(0, 20)) {
      const title = extractTag(block, 'title');
      const link = extractTag(block, 'link');
      const pubDate = extractTag(block, 'pubDate');
      const summary = truncateSummary(extractTag(block, 'description'));
      if (title && link) {
        items.push({ title, summary, link, pubDate });
      }
    }

    return jsonResponse({ items }, 200, { 'Cache-Control': 'public, max-age=300' });
  } catch {
    return jsonResponse({ error: 'Failed to fetch RSS' }, 502);
  }
}

/* ---------------- OFFICIAL YOUTUBE PUBLIC ATOM FEED & REGIONAL QUERY ---------------- */
async function handleYouTubeFeed(request) {
  const reqUrl = new URL(request.url);
  const channelId = (reqUrl.searchParams.get('channelId') || '').trim();
  const query = (reqUrl.searchParams.get('q') || '').trim();

  if (!/^UC[0-9A-Za-z_-]{20,28}$/.test(channelId)) {
    return jsonResponse({ error: 'Invalid YouTube channelId' }, 400);
  }

  // Optional regional program filter (e.g., VTV5 Tây Nam Bộ vs VTV5 Tây Nguyên)
  if (query && query.length <= 100) {
    try {
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      const sResp = await fetch(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8'
        },
        cf: { cacheTtl: 600, cacheEverything: true }
      });
      if (sResp.ok) {
        const html = await sResp.text();
        const re = /"videoRenderer":\{"videoId":"([0-9A-Za-z_-]{11})".*?"title":\{"runs":\[\{"text":"([^"]+)"\}\]/g;
        const videos = [];
        const seen = new Set();
        let m;
        while ((m = re.exec(html)) !== null && videos.length < 10) {
          const vid = m[1];
          const title = decodeXmlEntities(m[2]);
          if (!seen.has(vid)) {
            seen.add(vid);
            videos.push({
              videoId: vid,
              title,
              published: '',
              watchUrl: `https://www.youtube.com/watch?v=${vid}`
            });
          }
        }
        if (videos.length > 0) {
          return jsonResponse({ channelId, videos }, 200, { 'Cache-Control': 'public, max-age=600' });
        }
      }
    } catch {
      // Fall back to channel Atom feed below
    }
  }

  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  try {
    const upstream = await fetch(feedUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MaTiVi/1.0)' },
      cf: { cacheTtl: 300, cacheEverything: true }
    });
    if (!upstream.ok) {
      return jsonResponse({ error: `YouTube feed HTTP ${upstream.status}` }, 502);
    }
    const xml = await upstream.text();
    const entries = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
    const videos = [];

    for (const entry of entries.slice(0, 10)) {
      const videoId = extractTag(entry, 'yt:videoId');
      const title = extractTag(entry, 'title');
      const published = extractTag(entry, 'published');
      if (videoId && title) {
        videos.push({
          videoId,
          title,
          published,
          watchUrl: `https://www.youtube.com/watch?v=${videoId}`
        });
      }
    }
    return jsonResponse({ channelId, videos }, 200, { 'Cache-Control': 'public, max-age=300' });
  } catch {
    return jsonResponse({ error: 'Failed to fetch YouTube feed' }, 502);
  }
}

/* ---------------- SHARED KV DATA API ---------------- */
async function readKvData(env) {
  if (!env || !env.MATIVI_KV) return { kvEnabled: false, data: null };
  const raw = await env.MATIVI_KV.get(KV_KEY, 'json');
  return { kvEnabled: true, data: raw || null };
}

async function handlePublicGetData(env) {
  const { kvEnabled, data } = await readKvData(env);
  if (!kvEnabled) {
    return jsonResponse({ kvEnabled: false, data: null }, 200);
  }
  if (!data) {
    return jsonResponse({ kvEnabled: true, empty: true, data: null }, 200);
  }
  const publicData = {
    ...data,
    communityEvents: (data.communityEvents || []).filter((e) => e.status === 'approved')
  };
  return jsonResponse({ kvEnabled: true, empty: false, data: publicData }, 200);
}

async function handlePublicReport(request, env) {
  const { kvEnabled, data } = await readKvData(env);
  if (!kvEnabled || !data) {
    return jsonResponse({ kvEnabled, saved: false }, 200);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, 400);
  }
  const { scheduleId, status, prevVote } = body || {};
  if (!scheduleId || (status !== 'works' && status !== 'blocked' && status !== 'clear')) {
    return jsonResponse({ error: 'Invalid report payload' }, 400);
  }

  const item = (data.schedules || []).find((s) => s.id === scheduleId);
  if (!item) {
    return jsonResponse({ error: 'Schedule not found' }, 404);
  }
  if (!item.reports) item.reports = { works: 0, blocked: 0, lastReportedAt: null };
  if (prevVote === 'works' && item.reports.works > 0) item.reports.works -= 1;
  if (prevVote === 'blocked' && item.reports.blocked > 0) item.reports.blocked -= 1;
  if (status === 'works') {
    item.reports.works += 1;
    item.reports.lastReportedAt = new Date().toISOString();
  } else if (status === 'blocked') {
    item.reports.blocked += 1;
    item.reports.lastReportedAt = new Date().toISOString();
  }

  await env.MATIVI_KV.put(KV_KEY, JSON.stringify(data));
  return jsonResponse({ kvEnabled: true, saved: true, reports: item.reports }, 200);
}

async function handleCommunitySubmit(request, env) {
  const { kvEnabled, data } = await readKvData(env);
  if (!kvEnabled) {
    return jsonResponse({ kvEnabled: false, saved: false }, 200);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, 400);
  }

  const ev = {
    id: `ev-${Date.now()}`,
    title: String(body.title || '').trim().slice(0, 180),
    location: String(body.location || '').trim().slice(0, 120),
    dateLocal: String(body.dateLocal || '').trim().slice(0, 40),
    organizer: String(body.organizer || '').trim().slice(0, 120),
    description: String(body.description || '').trim().slice(0, 800),
    link: String(body.link || '').trim().slice(0, 300),
    status: 'pending',
    isSample: false,
    createdAt: new Date().toISOString()
  };

  if (!ev.title || !ev.location || !ev.dateLocal || !ev.organizer || !ev.description) {
    return jsonResponse({ error: 'Missing required fields' }, 400);
  }

  const current = data || { schedules: [], rssSources: [], sampleNews: [], communityEvents: [] };
  current.communityEvents = Array.isArray(current.communityEvents) ? current.communityEvents : [];
  current.communityEvents.unshift(ev);
  await env.MATIVI_KV.put(KV_KEY, JSON.stringify(current));
  return jsonResponse({ kvEnabled: true, saved: true, event: ev }, 201);
}

async function handleAdminData(request, env) {
  if (!isAuthorizedAdmin(request, env)) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }
  const { kvEnabled, data } = await readKvData(env);
  if (request.method === 'GET') {
    return jsonResponse({ kvEnabled, empty: !data, data }, 200);
  }
  if (request.method === 'PUT') {
    if (!kvEnabled) {
      return jsonResponse({ kvEnabled: false, saved: false }, 200);
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON' }, 400);
    }
    if (!body || !Array.isArray(body.schedules)) {
      return jsonResponse({ error: 'Invalid data format' }, 400);
    }
    await env.MATIVI_KV.put(KV_KEY, JSON.stringify(body));
    return jsonResponse({ kvEnabled: true, saved: true }, 200);
  }
  return jsonResponse({ error: 'Method not allowed' }, 405);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/rss' && request.method === 'GET') {
      return handleRssRequest(request);
    }
    if (url.pathname === '/api/youtube' && request.method === 'GET') {
      return handleYouTubeFeed(request);
    }
    if (url.pathname === '/api/data' && request.method === 'GET') {
      return handlePublicGetData(env);
    }
    if (url.pathname === '/api/report' && request.method === 'POST') {
      return handlePublicReport(request, env);
    }
    if (url.pathname === '/api/community/submit' && request.method === 'POST') {
      return handleCommunitySubmit(request, env);
    }
    if (url.pathname === '/api/admin/verify' && request.method === 'POST') {
      const ok = isAuthorizedAdmin(request, env);
      return jsonResponse({ ok, kvEnabled: Boolean(env && env.MATIVI_KV) }, ok ? 200 : 401);
    }
    if (url.pathname === '/api/admin/data') {
      return handleAdminData(request, env);
    }

    return env.ASSETS.fetch(request);
  }
};
