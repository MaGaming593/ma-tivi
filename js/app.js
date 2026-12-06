import { TRANSLATIONS } from './i18n.js';
import { Storage } from './storage.js';

const DEMO_ADMIN_PIN = '1234';
const FONT_SIZES = ['normal', 'large', 'xlarge'];
const VN_TZ = 'Asia/Ho_Chi_Minh';

let state = {
  data: Storage.loadData(),
  userVotes: Storage.loadUserVotes(), // { [scheduleId]: 'works'|'blocked' }
  prefs: Storage.loadPrefs(),
  activeTab: 'tv',
  activeAdminSection: 'schedules',
  adminUnlocked: false,
  rssItems: [],
  rssMode: 'sample', // 'sample' | 'live' | 'error'
  selectedNewsSource: 'all',
  deferredInstallPrompt: null,
  speakingItemId: null,
  activeChannelId: null
};

/* ---------------- I18N HELPERS ---------------- */
function t(key, vars = {}) {
  const dict = TRANSLATIONS[state.prefs.lang] || TRANSLATIONS.vi;
  let str = dict[key] ?? TRANSLATIONS.vi[key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    str = str.replace(`{${k}}`, v);
  }
  return str;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeImageSrc(src = '') {
  if (!src) return false;
  if (src.startsWith('assets/channels/') && /^[a-z0-9/_.-]+$/i.test(src) && !src.includes('..')) {
    return true;
  }
  return isSafeHttpUrl(src);
}

function isSafeHttpUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/* ---------------- TIMEZONE HELPERS ---------------- */
function getEffectiveUserTimeZone() {
  if (state.prefs.timezone && state.prefs.timezone !== 'local') {
    return state.prefs.timezone;
  }
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Los_Angeles';
}

function formatDateTime(isoString, timeZone) {
  const date = new Date(isoString);
  const locale = state.prefs.lang === 'vi' ? 'vi-VN' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: state.prefs.lang === 'en'
  }).format(date);
}

function formatDateOnly(isoString, timeZone) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const locale = state.prefs.lang === 'vi' ? 'vi-VN' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
}

function getDayKey(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

function getVnDayShiftBadge(isoString, userTz) {
  const date = new Date(isoString);
  const userDay = getDayKey(date, userTz);
  const vnDay = getDayKey(date, VN_TZ);
  if (userDay === vnDay) return '';
  return vnDay > userDay
    ? `<span class="badge badge-dayshift">${escapeHtml(t('nextDayVn'))}</span>`
    : `<span class="badge badge-dayshift">${escapeHtml(t('prevDayVn'))}</span>`;
}

function updateLiveClocks() {
  const now = new Date();
  const userTz = getEffectiveUserTimeZone();
  const locale = state.prefs.lang === 'vi' ? 'vi-VN' : 'en-US';

  const localTimeStr = new Intl.DateTimeFormat(locale, {
    timeZone: userTz,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: state.prefs.lang === 'en'
  }).format(now);

  const localDateStr = new Intl.DateTimeFormat(locale, {
    timeZone: userTz,
    weekday: 'short',
    day: '2-digit',
    month: '2-digit'
  }).format(now);

  const vnTimeStr = new Intl.DateTimeFormat(locale, {
    timeZone: VN_TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: state.prefs.lang === 'en'
  }).format(now);

  const vnDateStr = new Intl.DateTimeFormat(locale, {
    timeZone: VN_TZ,
    weekday: 'short',
    day: '2-digit',
    month: '2-digit'
  }).format(now);

  const elLocalTime = document.getElementById('clock-local-time');
  const elLocalZone = document.getElementById('clock-local-zone');
  const elVnTime = document.getElementById('clock-vn-time');
  const elVnDate = document.getElementById('clock-vn-date');
  const elHdrLocal = document.getElementById('hdr-local-time');
  const elHdrVn = document.getElementById('hdr-vn-time');

  if (elLocalTime) elLocalTime.textContent = localTimeStr;
  if (elLocalZone) elLocalZone.textContent = `${localDateStr} • ${userTz}`;
  if (elVnTime) elVnTime.textContent = vnTimeStr;
  if (elVnDate) elVnDate.textContent = vnDateStr;
  if (elHdrLocal) elHdrLocal.textContent = localTimeStr;
  if (elHdrVn) elHdrVn.textContent = vnTimeStr;
}

/* ---------------- UI FEEDBACK (TOAST & MODAL) ---------------- */
let toastTimer = null;
function showToast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

function openModal(title, bodyHtml, actionsHtml = '') {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  document.getElementById('modal-actions').innerHTML =
    actionsHtml || `<button type="button" class="btn btn-primary" id="modal-ok-btn">${escapeHtml(t('close'))}</button>`;
  document.getElementById('modal-overlay').classList.remove('hidden');
  const okBtn = document.getElementById('modal-ok-btn');
  if (okBtn) okBtn.addEventListener('click', closeModal);
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

/* ---------------- IN-APP OFFICIAL YOUTUBE TV PLAYER ---------------- */
function parseYouTubeEmbedUrl(rawUrl = '') {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const vid = u.pathname.slice(1).split('/')[0];
      if (vid) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}?autoplay=1&rel=0`;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}?autoplay=1&rel=0`;
      const list = u.searchParams.get('list');
      if (list && u.pathname.includes('playlist')) {
        return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}&autoplay=1&rel=0`;
      }
      const liveMatch = u.pathname.match(/^\/(live|embed|shorts)\/([0-9A-Za-z_-]{8,16})/);
      if (liveMatch) {
        return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(liveMatch[2])}?autoplay=1&rel=0`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function canWatchInApp(item) {
  if (!item) return false;
  if (item.youtubeChannelId && /^UC[0-9A-Za-z_-]{20,28}$/.test(item.youtubeChannelId)) return true;
  return Boolean(parseYouTubeEmbedUrl(item.usFriendlyUrl) || parseYouTubeEmbedUrl(item.officialUrl));
}

async function openInAppPlayer(scheduleId) {
  const item = state.data.schedules.find((s) => s.id === scheduleId);
  if (!item) return;

  state.activeChannelId = scheduleId;
  document.querySelectorAll('.channel-pill').forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.watchInapp === scheduleId);
  });
  const tvItems = [...state.data.schedules]
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .filter((s) => s.type === 'tv');
  updateHeroDashboard(tvItems);

  stopSpeaking();
  const drawer = document.getElementById('player-drawer');
  const titleEl = document.getElementById('player-title');
  const iframe = document.getElementById('youtube-iframe');
  const extLink = document.getElementById('player-external-link');
  const epWrap = document.getElementById('player-episodes');
  const epList = document.getElementById('player-episode-list');
  if (!drawer || !titleEl || !iframe) return;

  drawer.classList.remove('hidden');
  drawer.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const fallbackExt = item.usFriendlyUrl || item.officialUrl || 'https://www.youtube.com';
  if (extLink) extLink.href = isSafeHttpUrl(fallbackExt) ? fallbackExt : 'https://www.youtube.com';

  // Case 1: Direct YouTube video/live/playlist URL
  const directEmbed = parseYouTubeEmbedUrl(item.usFriendlyUrl) || parseYouTubeEmbedUrl(item.officialUrl);
  if (directEmbed && !item.youtubeChannelId) {
    titleEl.textContent = item.channel;
    iframe.src = directEmbed;
    epWrap?.classList.add('hidden');
    return;
  }

  // Case 2: Official YouTube Channel ID (+ optional regional query) -> load 10 newest broadcasts
  if (item.youtubeChannelId) {
    titleEl.textContent = t('loadingPlayer');
    try {
      const qParam = item.youtubeQuery ? `&q=${encodeURIComponent(item.youtubeQuery)}` : '';
      const resp = await fetch(`/api/youtube?channelId=${encodeURIComponent(item.youtubeChannelId)}${qParam}`);
      if (resp.ok) {
        const payload = await resp.json();
        const videos = Array.isArray(payload.videos) ? payload.videos : [];
        if (videos.length > 0) {
          const first = videos[0];
          titleEl.textContent = `${item.channel}: ${first.title}`;
          iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(first.videoId)}?autoplay=1&rel=0`;
          if (extLink) extLink.href = first.watchUrl;

          if (epWrap && epList) {
            epWrap.classList.remove('hidden');
            epList.innerHTML = videos
              .map(
                (v, idx) => `
                  <button type="button" class="episode-btn ${idx === 0 ? 'active' : ''}" data-play-vid="${escapeHtml(v.videoId)}" data-play-title="${escapeHtml(item.channel + ': ' + v.title)}" data-play-url="${escapeHtml(v.watchUrl)}">
                    ▶ ${escapeHtml(v.title)}
                  </button>
                `
              )
              .join('');
          }
          return;
        }
      }
    } catch {
      // Fallback to uploads playlist below
    }
    const uuList = 'UU' + item.youtubeChannelId.slice(2);
    titleEl.textContent = item.channel;
    iframe.src = `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(uuList)}&autoplay=1&rel=0`;
    epWrap?.classList.add('hidden');
  }
}

function closeInAppPlayer() {
  const drawer = document.getElementById('player-drawer');
  const iframe = document.getElementById('youtube-iframe');
  if (iframe) iframe.src = 'about:blank';
  state.activeChannelId = null;
  document.querySelectorAll('.channel-pill.active').forEach((pill) => pill.classList.remove('active'));
  drawer?.classList.add('hidden');
}

/* ---------------- VIETNAMESE VOICE NEWS READER (TTS) ---------------- */
function stopSpeaking() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  state.speakingItemId = null;
  document.getElementById('btn-tts-stop')?.classList.add('hidden');
  document.querySelectorAll('.news-item.speaking').forEach((el) => el.classList.remove('speaking'));
}

function pickVoiceForLang() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  const targetPrefix = state.prefs.lang === 'vi' ? 'vi' : 'en';
  return voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(targetPrefix)) || null;
}

function speakSequence(utteranceItems) {
  if (!('speechSynthesis' in window)) {
    showToast(t('ttsUnsupported'));
    return;
  }
  stopSpeaking();
  if (!utteranceItems.length) return;

  document.getElementById('btn-tts-stop')?.classList.remove('hidden');
  const voice = pickVoiceForLang();
  let idx = 0;

  const playNext = () => {
    if (idx >= utteranceItems.length) {
      stopSpeaking();
      return;
    }
    const current = utteranceItems[idx++];
    state.speakingItemId = current.id || null;
    document.querySelectorAll('.news-item').forEach((el) => {
      const match = current.id && el.dataset.newsId === current.id;
      el.classList.toggle('speaking', Boolean(match));
      if (match) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    const u = new SpeechSynthesisUtterance(current.text);
    u.lang = state.prefs.lang === 'vi' ? 'vi-VN' : 'en-US';
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.onend = playNext;
    u.onerror = playNext;
    window.speechSynthesis.speak(u);
  };

  playNext();
}

function getFilteredNewsItems() {
  return state.selectedNewsSource === 'all'
    ? state.rssItems
    : state.rssItems.filter((i) => i.sourceName === state.selectedNewsSource);
}

function speakNewsBulletin() {
  const items = getFilteredNewsItems().slice(0, 8);
  const queue = [{ id: null, text: t('ttsBulletinIntro') }];
  items.forEach((it, i) => {
    const body = it.summary ? `${it.title}. ${it.summary}` : it.title;
    queue.push({
      id: it.id,
      text: `${i + 1}. ${it.sourceName}: ${body}`
    });
  });
  speakSequence(queue);
}

function speakSingleNews(newsId) {
  const item = state.rssItems.find((i) => i.id === newsId);
  if (!item) return;
  const body = item.summary ? `${item.title}. ${item.summary}` : item.title;
  speakSequence([{ id: item.id, text: `${item.sourceName}: ${body}` }]);
}

/* ---------------- US AVAILABILITY REPORTING ---------------- */
async function reportUsStatus(scheduleId, status) {
  const item = state.data.schedules.find((s) => s.id === scheduleId);
  if (!item) return;

  if (!item.reports) {
    item.reports = { works: 0, blocked: 0, lastReportedAt: null };
  }

  const prevVote = state.userVotes[scheduleId];

  // Clicking the already-active status or clicking Undo/Restore clears the vote
  const nextStatus = status === 'clear' || prevVote === status ? 'clear' : status;

  if (prevVote === 'works' && item.reports.works > 0) item.reports.works -= 1;
  if (prevVote === 'blocked' && item.reports.blocked > 0) item.reports.blocked -= 1;

  if (nextStatus === 'works') {
    item.reports.works += 1;
    item.reports.lastReportedAt = new Date().toISOString();
    state.userVotes[scheduleId] = 'works';
    showToast(t('toastReportSaved'));
  } else if (nextStatus === 'blocked') {
    item.reports.blocked += 1;
    item.reports.lastReportedAt = new Date().toISOString();
    state.userVotes[scheduleId] = 'blocked';
    showToast(t('toastReportSaved'));
  } else {
    delete state.userVotes[scheduleId];
    showToast(t('toastReportCleared'));
  }

  Storage.saveLocalData(state.data);
  Storage.saveUserVotes(state.userVotes);
  renderSchedules();

  const syncedReports = await Storage.pushReport(scheduleId, nextStatus, prevVote);
  if (syncedReports) {
    item.reports = syncedReports;
    Storage.saveLocalData(state.data);
    renderSchedules();
  }
}

/* ---------------- RENDER SCHEDULES (TV & FOOTBALL) ---------------- */
function renderScheduleCard(item) {
  const userTz = getEffectiveUserTimeZone();
  const works = item.reports?.works || 0;
  const blocked = item.reports?.blocked || 0;
  const lastDate = item.reports?.lastReportedAt
    ? formatDateOnly(item.reports.lastReportedAt, userTz)
    : null;
  const userVote = state.userVotes[item.id];

  const hasOfficialUrl = isSafeHttpUrl(item.officialUrl);
  const hasUsUrl = isSafeHttpUrl(item.usFriendlyUrl);
  const watchableInApp = canWatchInApp(item);
  const hasLogo = isSafeImageSrc(item.logoUrl);

  return `
    <article class="card">
      ${
        hasLogo
          ? `<div class="channel-logo-banner">
               <img src="${escapeHtml(item.logoUrl)}" alt="${escapeHtml(item.channel)}" loading="lazy">
             </div>`
          : ''
      }
      <h3 class="channel-card-name">${escapeHtml(item.channel)}</h3>

      <div class="source-actions-stack">
        ${
          watchableInApp
            ? `<button type="button" class="btn btn-watch-inapp" data-watch-inapp="${escapeHtml(item.id)}">
                 ${escapeHtml(t('watchInAppUs'))}
               </button>`
            : ''
        }
        ${
          hasUsUrl && !watchableInApp
            ? `<a href="${escapeHtml(item.usFriendlyUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-watch-inapp">
                 ${escapeHtml(t('openUsSource'))}
               </a>`
            : ''
        }
        ${
          hasOfficialUrl
            ? `<a href="${escapeHtml(item.officialUrl)}" target="_blank" rel="noopener noreferrer" class="btn ${watchableInApp || hasUsUrl ? 'btn-domestic-vn btn-compact' : 'btn-official'}">
                 ${escapeHtml(watchableInApp || hasUsUrl ? t('openVnDomesticSource') : t('openOfficialSource'))}
               </a>`
            : !watchableInApp && !hasUsUrl
              ? `<button type="button" class="btn btn-official btn-sample-official" data-id="${escapeHtml(item.id)}">
                   ${escapeHtml(t('openOfficialSource'))}
                 </button>`
              : ''
        }
      </div>

      <div class="status-box">
        <div class="status-summary">
          <div>
            <span class="badge badge-ok">${escapeHtml(t('statusWorksCount'))}: ${works}</span>
            <span class="badge badge-blocked">${escapeHtml(t('statusBlockedCount'))}: ${blocked}</span>
          </div>
          <span class="clock-zone">
            ${lastDate ? `${escapeHtml(t('lastReportedLabel'))} <strong>${escapeHtml(lastDate)}</strong>` : escapeHtml(t('noReportsYet'))}
          </span>
        </div>
        <div class="status-buttons">
          <button type="button" class="btn btn-ok ${userVote === 'works' ? 'active' : ''}" data-report="${escapeHtml(item.id)}" data-status="works">
            ${escapeHtml(t('reportWorks'))}
          </button>
          <button type="button" class="btn btn-blocked ${userVote === 'blocked' ? 'active' : ''}" data-report="${escapeHtml(item.id)}" data-status="blocked">
            ${escapeHtml(t('reportBlocked'))}
          </button>
        </div>
        ${
          userVote
            ? `<button type="button" class="btn btn-outline btn-compact" data-report="${escapeHtml(item.id)}" data-status="clear">
                 ${escapeHtml(t('clearReport'))}
               </button>`
            : ''
        }
      </div>
    </article>
  `;
}

function updateHeroDashboard(tvItems) {
  if (!Array.isArray(tvItems) || tvItems.length === 0) return;

  const activeIdx = Math.max(
    0,
    tvItems.findIndex((item) => item.id === state.activeChannelId)
  );
  const nowItem = tvItems[activeIdx] || tvItems[0];
  const nextItem = tvItems[(activeIdx + 1) % tvItems.length] || tvItems[0];

  const heroNowCard = document.getElementById('hero-now-card');
  const heroNowLogo = document.getElementById('hero-now-logo');
  const heroNowChannel = document.getElementById('hero-now-channel');
  if (heroNowCard && nowItem) {
    heroNowCard.dataset.channelId = nowItem.id;
    if (heroNowChannel) heroNowChannel.textContent = nowItem.channel;
    if (heroNowLogo && isSafeImageSrc(nowItem.logoUrl)) {
      heroNowLogo.src = nowItem.logoUrl;
      heroNowLogo.alt = nowItem.channel;
      heroNowLogo.classList.remove('hidden');
    } else if (heroNowLogo) {
      heroNowLogo.classList.add('hidden');
    }
  }

  const heroNextCard = document.getElementById('hero-next-card');
  const heroNextLogo = document.getElementById('hero-next-logo');
  const heroNextChannel = document.getElementById('hero-next-channel');
  if (heroNextCard && nextItem) {
    heroNextCard.dataset.channelId = nextItem.id;
    if (heroNextChannel) heroNextChannel.textContent = nextItem.channel;
    if (heroNextLogo && isSafeImageSrc(nextItem.logoUrl)) {
      heroNextLogo.src = nextItem.logoUrl;
      heroNextLogo.alt = nextItem.channel;
      heroNextLogo.classList.remove('hidden');
    } else if (heroNextLogo) {
      heroNextLogo.classList.add('hidden');
    }
  }
}

function renderSchedules() {
  const sorted = [...state.data.schedules].sort(
    (a, b) => (a.order ?? 999) - (b.order ?? 999)
  );
  const tvItems = sorted.filter((s) => s.type === 'tv');
  const fbItems = sorted.filter((s) => s.type === 'football');

  updateHeroDashboard(tvItems);

  const stripEl = document.getElementById('tv-channel-strip');
  if (stripEl) {
    stripEl.innerHTML = tvItems
      .map((item) => {
        const watchable = canWatchInApp(item);
        const logoHtml = isSafeImageSrc(item.logoUrl)
          ? `<img src="${escapeHtml(item.logoUrl)}" alt="" class="channel-pill-logo" loading="lazy">`
          : '';
        return watchable
          ? `<button type="button" class="channel-pill ${state.activeChannelId === item.id ? 'active' : ''}" data-watch-inapp="${escapeHtml(item.id)}">
               ${logoHtml}<span>${escapeHtml(item.channel)}</span>
             </button>`
          : `<a href="${escapeHtml(item.officialUrl || '#')}" target="_blank" rel="noopener noreferrer" class="channel-pill" style="text-decoration:none;">
               ${logoHtml}<span>${escapeHtml(item.channel)} ↗</span>
             </a>`;
      })
      .join('');
  }

  const tvList = document.getElementById('tv-list');
  const fbList = document.getElementById('football-list');
  if (tvList) tvList.innerHTML = tvItems.map(renderScheduleCard).join('');
  if (fbList) fbList.innerHTML = fbItems.map(renderScheduleCard).join('');
}

/* ---------------- RSS NEWS ---------------- */
async function loadRssNews() {
  const sources = state.data.rssSources || [];
  if (sources.length === 0) {
    state.rssMode = 'sample';
    state.rssItems = state.data.sampleNews || [];
    renderNews();
    return;
  }

  const collected = [];
  let hadSuccess = false;

  for (const src of sources) {
    try {
      const resp = await fetch(`/api/rss?url=${encodeURIComponent(src.url)}`);
      if (!resp.ok) continue;
      const payload = await resp.json();
      if (Array.isArray(payload.items)) {
        hadSuccess = true;
        for (const it of payload.items.slice(0, 12)) {
          collected.push({
            id: `${src.id}-${it.link}`,
            sourceName: src.name,
            title: it.title,
            summary: it.summary || '',
            link: it.link,
            termsUrl: src.termsUrl || '',
            pubDate: it.pubDate || '',
            isSample: false
          });
        }
      }
    } catch {
      // Continue trying other feeds
    }
  }

  if (hadSuccess && collected.length > 0) {
    collected.sort((a, b) => new Date(b.pubDate || 0) - new Date(a.pubDate || 0));
    state.rssMode = 'live';
    state.rssItems = collected;
  } else {
    state.rssMode = 'error';
    state.rssItems = state.data.sampleNews || [];
  }
  renderNews();
}

function renderNews() {
  const statusEl = document.getElementById('news-status');
  const sourcesBar = document.getElementById('news-sources-bar');
  const listEl = document.getElementById('news-list');
  if (!statusEl || !sourcesBar || !listEl) return;

  statusEl.classList.remove('hidden');
  if (state.rssMode === 'live') {
    statusEl.innerHTML = t('rssLiveInfo');
  } else if (state.rssMode === 'error') {
    statusEl.innerHTML = t('rssErrorInfo');
  } else {
    statusEl.innerHTML = t('rssFallbackInfo');
  }

  const uniqueSources = [...new Set(state.rssItems.map((i) => i.sourceName))];
  sourcesBar.innerHTML = [
    `<button type="button" class="chip ${state.selectedNewsSource === 'all' ? 'active' : ''}" data-news-source="all">${escapeHtml(t('allSources'))}</button>`,
    ...uniqueSources.map(
      (name) =>
        `<button type="button" class="chip ${state.selectedNewsSource === name ? 'active' : ''}" data-news-source="${escapeHtml(name)}">${escapeHtml(name)}</button>`
    )
  ].join('');

  const filtered =
    state.selectedNewsSource === 'all'
      ? state.rssItems
      : state.rssItems.filter((i) => i.sourceName === state.selectedNewsSource);

  const userTz = getEffectiveUserTimeZone();
  listEl.innerHTML = filtered
    .map((item) => {
      const hasLink = isSafeHttpUrl(item.link);
      const hasTerms = isSafeHttpUrl(item.termsUrl);
      const dateText = item.pubDate ? formatDateTime(item.pubDate, userTz) : '';

      return `
        <article class="news-item ${state.speakingItemId === item.id ? 'speaking' : ''}" data-news-id="${escapeHtml(item.id)}">
          <div class="news-meta">
            <span class="badge badge-channel">${escapeHtml(item.sourceName)}</span>
            ${item.isSample ? `<span class="badge badge-sample">${escapeHtml(t('sampleBadge'))}</span>` : ''}
            ${dateText ? `<span>${escapeHtml(dateText)}</span>` : ''}
          </div>
          <h3 class="news-title">
            ${
              hasLink
                ? `<a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>`
                : `<span>${escapeHtml(item.title)}</span>`
            }
          </h3>
          ${item.summary ? `<p class="news-summary">${escapeHtml(item.summary)}</p>` : ''}
          <div class="news-meta">
            <button type="button" class="btn btn-outline btn-compact" data-speak-news="${escapeHtml(item.id)}">
              ${escapeHtml(t('listenOne'))}
            </button>
            ${
              hasLink
                ? `<a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('readOriginalArticle'))}</a>`
                : ''
            }
            ${
              hasTerms
                ? `<a href="${escapeHtml(item.termsUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('termsLinkLabel'))} ↗</a>`
                : ''
            }
          </div>
        </article>
      `;
    })
    .join('');
}

/* ---------------- COMMUNITY EVENTS ---------------- */
function renderCommunity() {
  const listEl = document.getElementById('community-list');
  if (!listEl) return;

  const approved = (state.data.communityEvents || []).filter((e) => e.status === 'approved');
  if (approved.length === 0) {
    listEl.innerHTML = `<div class="panel-card"><p>${escapeHtml(t('noEventsYet'))}</p></div>`;
    return;
  }

  listEl.innerHTML = approved
    .map((ev) => {
      const hasLink = isSafeHttpUrl(ev.link);
      const displayDate = ev.dateLocal ? ev.dateLocal.replace('T', ' • ') : '';
      return `
        <article class="card">
          <div class="card-top">
            <span class="badge badge-channel">📍 ${escapeHtml(ev.location)}</span>
            ${ev.isSample ? `<span class="badge badge-sample">${escapeHtml(t('sampleBadge'))}</span>` : ''}
          </div>
          <h3 class="card-title">${escapeHtml(ev.title)}</h3>
          <div class="time-box">
            <div class="time-primary">📅 ${escapeHtml(displayDate)}</div>
            <div class="time-secondary"><strong>${escapeHtml(t('organizerLabel'))}</strong> ${escapeHtml(ev.organizer)}</div>
          </div>
          <p style="margin:0;">${escapeHtml(ev.description)}</p>
          ${
            hasLink
              ? `<a href="${escapeHtml(ev.link)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline">${escapeHtml(t('eventLinkBtn'))}</a>`
              : ''
          }
        </article>
      `;
    })
    .join('');
}

/* ---------------- ADMIN PANEL ---------------- */
function toVnDatetimeLocalValue(isoString) {
  // Convert UTC ISO to YYYY-MM-DDTHH:MM in GMT+7 (Asia/Ho_Chi_Minh has no DST)
  const d = new Date(new Date(isoString).getTime() + 7 * 3600 * 1000);
  return d.toISOString().slice(0, 16);
}

function vnDatetimeLocalToIso(localStr) {
  // Treat input YYYY-MM-DDTHH:MM as Asia/Ho_Chi_Minh (+07:00)
  return new Date(`${localStr}:00+07:00`).toISOString();
}

function renderAdmin() {
  const loginBox = document.getElementById('admin-login-box');
  const workspace = document.getElementById('admin-workspace');
  if (!loginBox || !workspace) return;

  loginBox.classList.toggle('hidden', state.adminUnlocked);
  workspace.classList.toggle('hidden', !state.adminUnlocked);
  if (!state.adminUnlocked) return;

  // Update pending badge
  const pendingEvents = (state.data.communityEvents || []).filter((e) => e.status === 'pending');
  const approvedEvents = (state.data.communityEvents || []).filter((e) => e.status === 'approved');
  const pendingBadge = document.getElementById('pending-badge');
  if (pendingBadge) pendingBadge.textContent = String(pendingEvents.length);

  // Admin sub-sections visibility
  document.querySelectorAll('.admin-subtab').forEach((btn) => {
    const active = btn.dataset.adminSection === state.activeAdminSection;
    btn.classList.toggle('active', active);
    btn.classList.toggle('btn-secondary', active);
    btn.classList.toggle('btn-outline', !active);
  });
  document.querySelectorAll('.admin-section').forEach((sec) => {
    sec.classList.toggle('hidden', sec.id !== `admin-sec-${state.activeAdminSection}`);
  });

  // 1. Admin schedule list
  const schList = document.getElementById('admin-schedule-list');
  if (schList) {
    schList.innerHTML = [...state.data.schedules]
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      .map(
        (s) => `
        <div class="admin-row">
          <div>
            <strong>${escapeHtml(s.channel)}</strong>
            <div class="clock-zone">
              ${escapeHtml(s.type.toUpperCase())} ${s.officialUrl ? `• VN: ${escapeHtml(s.officialUrl)}` : ''} ${s.usFriendlyUrl ? `• US: ${escapeHtml(s.usFriendlyUrl)}` : ''}
            </div>
          </div>
          <div class="admin-row-actions">
            <button type="button" class="btn btn-outline btn-compact" data-admin-edit-sch="${escapeHtml(s.id)}">${escapeHtml(t('editBtn'))}</button>
            <button type="button" class="btn btn-danger-outline btn-compact" data-admin-del-sch="${escapeHtml(s.id)}">${escapeHtml(t('deleteBtn'))}</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  // 2. Admin moderation lists
  const pendingEl = document.getElementById('admin-pending-list');
  if (pendingEl) {
    pendingEl.innerHTML =
      pendingEvents.length === 0
        ? `<div class="panel-card"><p style="margin:0;">${escapeHtml(t('noPendingEvents'))}</p></div>`
        : pendingEvents
            .map(
              (ev) => `
            <div class="admin-row">
              <div>
                <strong>${escapeHtml(ev.title)}</strong>
                ${ev.isSample ? `<span class="badge badge-sample">${escapeHtml(t('sampleBadge'))}</span>` : ''}
                <div class="clock-zone">📍 ${escapeHtml(ev.location)} • 📅 ${escapeHtml((ev.dateLocal || '').replace('T', ' '))} • ${escapeHtml(ev.organizer)}</div>
                <p style="margin:6px 0 0;">${escapeHtml(ev.description)}</p>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="btn btn-ok btn-compact" data-approve-ev="${escapeHtml(ev.id)}">✅ ${escapeHtml(t('approveBtn'))}</button>
                <button type="button" class="btn btn-danger-outline btn-compact" data-reject-ev="${escapeHtml(ev.id)}">✕ ${escapeHtml(t('rejectBtn'))}</button>
              </div>
            </div>
          `
            )
            .join('');
  }

  const approvedEl = document.getElementById('admin-approved-list');
  if (approvedEl) {
    approvedEl.innerHTML =
      approvedEvents.length === 0
        ? `<div class="panel-card"><p style="margin:0;">${escapeHtml(t('noEventsYet'))}</p></div>`
        : approvedEvents
            .map(
              (ev) => `
            <div class="admin-row">
              <div>
                <strong>${escapeHtml(ev.title)}</strong>
                <div class="clock-zone">📍 ${escapeHtml(ev.location)} • 📅 ${escapeHtml((ev.dateLocal || '').replace('T', ' '))}</div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="btn btn-danger-outline btn-compact" data-reject-ev="${escapeHtml(ev.id)}">${escapeHtml(t('deleteBtn'))}</button>
              </div>
            </div>
          `
            )
            .join('');
  }

  // 3. Admin RSS list
  const rssEl = document.getElementById('admin-rss-list');
  if (rssEl) {
    const sources = state.data.rssSources || [];
    rssEl.innerHTML =
      sources.length === 0
        ? `<div class="panel-card"><p style="margin:0;">${escapeHtml(t('rssFallbackInfo'))}</p></div>`
        : sources
            .map(
              (src) => `
            <div class="admin-row">
              <div>
                <strong>${escapeHtml(src.name)}</strong>
                <div class="clock-zone">${escapeHtml(src.url)}</div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="btn btn-danger-outline btn-compact" data-del-rss="${escapeHtml(src.id)}">${escapeHtml(t('deleteBtn'))}</button>
              </div>
            </div>
          `
            )
            .join('');
  }
}

/* ---------------- APPLY LANGUAGE & FONT SIZE ---------------- */
function applyLanguage() {
  document.documentElement.lang = state.prefs.lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (val.includes('<')) {
      el.innerHTML = val;
    } else {
      el.textContent = val;
    }
  });

  const langBtnLabel = document.getElementById('lang-label');
  if (langBtnLabel) langBtnLabel.textContent = state.prefs.lang === 'vi' ? 'EN' : 'VI';

  applyFontSize();
  updateLiveClocks();
  renderSchedules();
  renderNews();
  renderCommunity();
  renderAdmin();
}

function applyFontSize() {
  document.documentElement.setAttribute('data-font-size', state.prefs.fontSize);
  const labelEl = document.getElementById('font-size-label');
  if (!labelEl) return;
  const keyMap = {
    normal: 'fontSizeNormal',
    large: 'fontSizeLarge',
    xlarge: 'fontSizeXlarge'
  };
  labelEl.textContent = t(keyMap[state.prefs.fontSize] || 'fontSizeNormal');
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    const active = panel.id === `panel-${tabName}`;
    panel.classList.toggle('active', active);
    panel.hidden = !active;
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------- EVENT BINDINGS ---------------- */
function bindEvents() {
  // Sync button in header (for users in US/VN to pull latest server data)
  document.getElementById('btn-sync')?.addEventListener('click', async () => {
    const res = await Storage.fetchSharedData();
    if (res.kvEnabled) {
      if (res.data) {
        state.data = res.data;
        renderSchedules();
        renderCommunity();
        renderAdmin();
        loadRssNews();
      }
      showToast(t('toastSyncSuccess'));
    } else {
      showToast(t('toastSyncLocalOnly'));
    }
  });

  // Navigation tabs
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Font size cycle
  document.getElementById('btn-font-size')?.addEventListener('click', () => {
    const idx = FONT_SIZES.indexOf(state.prefs.fontSize);
    state.prefs.fontSize = FONT_SIZES[(idx + 1) % FONT_SIZES.length];
    Storage.savePrefs(state.prefs);
    applyFontSize();
  });

  // Language toggle
  document.getElementById('btn-lang')?.addEventListener('click', () => {
    state.prefs.lang = state.prefs.lang === 'vi' ? 'en' : 'vi';
    Storage.savePrefs(state.prefs);
    applyLanguage();
  });

  // Timezone selector
  const tzSelect = document.getElementById('tz-select');
  if (tzSelect) {
    tzSelect.value = state.prefs.timezone || 'local';
    tzSelect.addEventListener('change', () => {
      state.prefs.timezone = tzSelect.value;
      Storage.savePrefs(state.prefs);
      updateLiveClocks();
      renderSchedules();
      renderNews();
    });
  }

  // Install PWA button
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
  });

  document.getElementById('btn-install')?.addEventListener('click', async () => {
    if (state.deferredInstallPrompt) {
      state.deferredInstallPrompt.prompt();
      await state.deferredInstallPrompt.userChoice;
      state.deferredInstallPrompt = null;
    } else {
      openModal(t('installModalTitle'), t('installModalBody'));
    }
  });

  // Modal close
  document.getElementById('modal-close')?.addEventListener('click', closeModal);
  document.getElementById('modal-overlay')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') closeModal();
  });

  // Hero Dashboard Now / Next cards
  ['hero-now-card', 'hero-next-card'].forEach((cardId) => {
    const cardEl = document.getElementById(cardId);
    if (!cardEl) return;
    const activateHero = () => {
      const chId = cardEl.dataset.channelId;
      if (!chId) return;
      const item = state.data.schedules.find((s) => s.id === chId);
      if (!item) return;
      if (canWatchInApp(item)) {
        openInAppPlayer(chId);
      } else if (isSafeHttpUrl(item.officialUrl)) {
        window.open(item.officialUrl, '_blank', 'noopener,noreferrer');
      }
    };
    cardEl.addEventListener('click', activateHero);
    cardEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateHero();
      }
    });
  });

  // Delegated clicks inside main content (reports, sample links, news chips, admin actions)
  document.getElementById('main-content')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    if (btn.classList.contains('btn-sample-official')) {
      openModal(t('sampleLinkModalTitle'), t('sampleLinkModalBody'));
      return;
    }

    if (btn.dataset.watchInapp) {
      openInAppPlayer(btn.dataset.watchInapp);
      return;
    }

    if (btn.dataset.playVid) {
      const iframe = document.getElementById('youtube-iframe');
      const titleEl = document.getElementById('player-title');
      const extLink = document.getElementById('player-external-link');
      if (iframe) {
        iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(btn.dataset.playVid)}?autoplay=1&rel=0`;
      }
      if (titleEl && btn.dataset.playTitle) titleEl.textContent = btn.dataset.playTitle;
      if (extLink && isSafeHttpUrl(btn.dataset.playUrl)) extLink.href = btn.dataset.playUrl;
      document.querySelectorAll('.episode-btn').forEach((b) => b.classList.toggle('active', b === btn));
      return;
    }

    if (btn.dataset.speakNews) {
      speakSingleNews(btn.dataset.speakNews);
      return;
    }

    if (btn.dataset.report) {
      reportUsStatus(btn.dataset.report, btn.dataset.status);
      return;
    }

    if (btn.dataset.newsSource) {
      state.selectedNewsSource = btn.dataset.newsSource;
      renderNews();
      return;
    }

    if (btn.dataset.adminSection) {
      state.activeAdminSection = btn.dataset.adminSection;
      renderAdmin();
      return;
    }

    if (btn.dataset.adminEditSch) {
      const item = state.data.schedules.find((s) => s.id === btn.dataset.adminEditSch);
      if (item) {
        document.getElementById('sch-id').value = item.id;
        document.getElementById('sch-type').value = item.type;
        document.getElementById('sch-channel').value = item.channel;
        document.getElementById('sch-logo-url').value = item.logoUrl || '';
        document.getElementById('sch-source-url').value = item.officialUrl || '';
        document.getElementById('sch-us-url').value = item.usFriendlyUrl || '';
        document.getElementById('sch-yt-cid').value = item.youtubeChannelId || '';
        document.getElementById('admin-schedule-form').scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    if (btn.dataset.adminDelSch) {
      state.data.schedules = state.data.schedules.filter((s) => s.id !== btn.dataset.adminDelSch);
      Storage.saveData(state.data);
      showToast(t('toastDeleted'));
      renderSchedules();
      renderAdmin();
      return;
    }

    if (btn.dataset.approveEv) {
      const ev = state.data.communityEvents.find((x) => x.id === btn.dataset.approveEv);
      if (ev) {
        ev.status = 'approved';
        Storage.saveData(state.data);
        showToast(t('toastApproved'));
        renderCommunity();
        renderAdmin();
      }
      return;
    }

    if (btn.dataset.rejectEv) {
      state.data.communityEvents = state.data.communityEvents.filter(
        (x) => x.id !== btn.dataset.rejectEv
      );
      Storage.saveData(state.data);
      showToast(t('toastRejected'));
      renderCommunity();
      renderAdmin();
      return;
    }

    if (btn.dataset.delRss) {
      state.data.rssSources = state.data.rssSources.filter((x) => x.id !== btn.dataset.delRss);
      Storage.saveData(state.data);
      showToast(t('toastDeleted'));
      renderAdmin();
      loadRssNews();
      return;
    }
  });

  // Player & TTS top controls
  document.getElementById('btn-close-player')?.addEventListener('click', closeInAppPlayer);
  document.getElementById('btn-tts-bulletin')?.addEventListener('click', speakNewsBulletin);
  document.getElementById('btn-tts-stop')?.addEventListener('click', stopSpeaking);

  // Refresh RSS
  document.getElementById('btn-refresh-rss')?.addEventListener('click', () => {
    loadRssNews();
    showToast(t('refreshNews'));
  });

  // Community event submission form toggle
  const evForm = document.getElementById('community-event-form');
  document.getElementById('btn-toggle-event-form')?.addEventListener('click', () => {
    evForm?.classList.toggle('hidden');
  });
  document.getElementById('btn-cancel-event')?.addEventListener('click', () => {
    evForm?.classList.add('hidden');
    evForm?.reset();
  });

  evForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newEv = {
      id: `ev-${Date.now()}`,
      title: document.getElementById('ev-title').value.trim(),
      location: document.getElementById('ev-location').value.trim(),
      dateLocal: document.getElementById('ev-date').value,
      organizer: document.getElementById('ev-organizer').value.trim(),
      description: document.getElementById('ev-desc').value.trim(),
      link: document.getElementById('ev-link').value.trim(),
      status: 'pending', // ALWAYS pending moderation first!
      isSample: false,
      createdAt: new Date().toISOString()
    };
    state.data.communityEvents.unshift(newEv);
    Storage.saveLocalData(state.data);
    await Storage.submitCommunityEvent(newEv);
    evForm.reset();
    evForm.classList.add('hidden');

    const fb = document.getElementById('event-submit-feedback');
    if (fb) {
      fb.textContent = t('eventSubmittedMsg');
      fb.classList.remove('hidden');
    }
    renderAdmin();
  });

  // Admin unlock
  document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pinInput = document.getElementById('admin-pin');
    const errEl = document.getElementById('admin-pin-error');
    const pin = pinInput.value.trim();
    const res = await Storage.verifyAdminPin(pin);
    if (res.ok) {
      state.adminUnlocked = true;
      pinInput.value = '';
      errEl?.classList.add('hidden');
      const fullData = await Storage.fetchAdminData();
      if (fullData) {
        state.data = fullData;
        renderSchedules();
        renderCommunity();
      }
      renderAdmin();
      showToast(
        Storage.kvEnabled
          ? '☁️ Đã kết nối Cloudflare KV — mọi thay đổi sẽ đồng bộ cho tất cả người dùng!'
          : '💾 Đang ở chế độ cục bộ (chưa gắn Cloudflare KV)'
      );
    } else if (errEl) {
      errEl.textContent = t('pinWrongError');
      errEl.classList.remove('hidden');
    }
  });

  document.getElementById('btn-admin-push-sync')?.addEventListener('click', async () => {
    const res = await Storage.forcePushAdminData(state.data);
    if (res.ok) {
      showToast(t('toastAdminSyncOk'));
    } else {
      showToast(t('toastSyncLocalOnly'));
    }
  });

  document.getElementById('btn-admin-logout')?.addEventListener('click', () => {
    state.adminUnlocked = false;
    Storage.adminPin = '';
    renderAdmin();
  });

  // Admin schedule save
  const schForm = document.getElementById('admin-schedule-form');
  schForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const existingId = document.getElementById('sch-id').value;
    const prev = state.data.schedules.find((s) => s.id === existingId);
    const channelName = document.getElementById('sch-channel').value.trim();
    const record = {
      id: existingId || `sch-${Date.now()}`,
      order: prev?.order ?? 500,
      type: document.getElementById('sch-type').value,
      channel: channelName,
      logoUrl: document.getElementById('sch-logo-url').value.trim(),
      officialUrl: document.getElementById('sch-source-url').value.trim(),
      usFriendlyUrl: document.getElementById('sch-us-url').value.trim(),
      youtubeChannelId: document.getElementById('sch-yt-cid').value.trim(),
      youtubeQuery: prev?.youtubeQuery || '',
      reports: prev?.reports || { works: 0, blocked: 0, lastReportedAt: null }
    };

    const idx = state.data.schedules.findIndex((s) => s.id === record.id);
    if (idx >= 0) {
      state.data.schedules[idx] = record;
    } else {
      state.data.schedules.push(record);
    }

    Storage.saveData(state.data);
    schForm.reset();
    document.getElementById('sch-id').value = '';
    showToast(t('toastSaved'));
    renderSchedules();
    renderAdmin();
  });

  document.getElementById('btn-reset-schedule-form')?.addEventListener('click', () => {
    schForm?.reset();
    document.getElementById('sch-id').value = '';
  });

  // Admin RSS add
  document.getElementById('admin-rss-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const newRss = {
      id: `rss-${Date.now()}`,
      name: document.getElementById('rss-name').value.trim(),
      url: document.getElementById('rss-url').value.trim(),
      termsUrl: document.getElementById('rss-terms').value.trim()
    };
    state.data.rssSources.push(newRss);
    Storage.saveData(state.data);
    e.target.reset();
    showToast(t('toastSaved'));
    renderAdmin();
    loadRssNews();
  });

  // Admin JSON Export / Import / Reset
  document.getElementById('btn-export-json')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mativi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  document.getElementById('input-import-json')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.schedules)) throw new Error('Invalid format');
        state.data = parsed;
        Storage.saveData(state.data);
        showToast(t('toastSaved'));
        renderSchedules();
        renderCommunity();
        renderAdmin();
        loadRssNews();
      } catch {
        showToast('File JSON không hợp lệ / Invalid JSON file');
      }
    };
    reader.readAsText(file);
  });

  document.getElementById('btn-reset-demo')?.addEventListener('click', () => {
    state.data = Storage.resetToSample();
    state.userVotes = {};
    showToast(t('toastSaved'));
    renderSchedules();
    renderCommunity();
    renderAdmin();
    loadRssNews();
  });
}

/* ---------------- INIT ---------------- */
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

async function init() {
  bindEvents();
  applyLanguage();
  registerServiceWorker();

  const shared = await Storage.fetchSharedData();
  if (shared.data) {
    state.data = shared.data;
    renderSchedules();
    renderCommunity();
    renderAdmin();
  }
  loadRssNews();

  setInterval(updateLiveClocks, 1000);
}

init();

