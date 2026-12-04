import { TRANSLATIONS } from './i18n.js';
import { Storage } from './storage.js';

const DEMO_ADMIN_PIN = '1234';
const FONT_SIZES = ['normal', 'large', 'xlarge'];
const VN_TZ = 'Asia/Ho_Chi_Minh';

let state = {
  data: Storage.loadData(),
  reminders: Storage.loadReminders(), // { [scheduleId]: { minutesBefore: 15|30, fired: false } }
  userVotes: Storage.loadUserVotes(), // { [scheduleId]: 'works'|'blocked' }
  prefs: Storage.loadPrefs(),
  activeTab: 'tv',
  activeAdminSection: 'schedules',
  adminUnlocked: false,
  rssItems: [],
  rssMode: 'sample', // 'sample' | 'live' | 'error'
  selectedNewsSource: 'all',
  deferredInstallPrompt: null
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

  if (elLocalTime) elLocalTime.textContent = localTimeStr;
  if (elLocalZone) elLocalZone.textContent = `${localDateStr} • ${userTz}`;
  if (elVnTime) elVnTime.textContent = vnTimeStr;
  if (elVnDate) elVnDate.textContent = vnDateStr;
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

/* ---------------- ICS CALENDAR EXPORT (FOR RELIABLE PHONE REMINDERS) ---------------- */
function downloadIcsFile(item, minutesBefore = 15) {
  const start = new Date(item.startTimeIso);
  const end = new Date(start.getTime() + 90 * 60 * 1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const safeTitle = (item.title || 'Ma TiVi').replace(/[\r\n,;]/g, ' ');
  const desc = `${item.channel} — ${item.officialSourceName}${item.officialUrl ? ' (' + item.officialUrl + ')' : ''}`.replace(/[\r\n]/g, ' ');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ma TiVi//PWA//VI',
    'BEGIN:VEVENT',
    `UID:${item.id}@mativi.local`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${safeTitle}`,
    `DESCRIPTION:${desc}`,
    'BEGIN:VALARM',
    `TRIGGER:-PT${minutesBefore}M`,
    'ACTION:DISPLAY',
    `DESCRIPTION:${safeTitle}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mativi-${item.id}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ---------------- REMINDER ENGINE ---------------- */
async function toggleReminder(scheduleId, minutesBefore) {
  const existing = state.reminders[scheduleId];
  if (existing && existing.minutesBefore === minutesBefore) {
    delete state.reminders[scheduleId];
    Storage.saveReminders(state.reminders);
    showToast(t('toastReminderRemoved'));
  } else {
    if ('Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Fallback to in-app banner if blocked
      }
    }
    state.reminders[scheduleId] = { minutesBefore, fired: false };
    Storage.saveReminders(state.reminders);
    showToast(t('toastReminderSet', { mins: minutesBefore }));
  }
  renderSchedules();
}

function checkDueReminders() {
  const nowMs = Date.now();
  let changed = false;

  for (const [id, rem] of Object.entries(state.reminders)) {
    if (rem.fired) continue;
    const item = state.data.schedules.find((s) => s.id === id);
    if (!item) continue;

    const startMs = new Date(item.startTimeIso).getTime();
    const triggerMs = startMs - rem.minutesBefore * 60 * 1000;

    // Trigger if within reminder window and not more than 15 minutes past start
    if (nowMs >= triggerMs && nowMs <= startMs + 15 * 60 * 1000) {
      rem.fired = true;
      changed = true;
      fireReminderAlert(item, rem.minutesBefore);
    }
  }

  if (changed) Storage.saveReminders(state.reminders);
}

function fireReminderAlert(item, minutesBefore) {
  const userTz = getEffectiveUserTimeZone();
  const timeText = formatDateTime(item.startTimeIso, userTz);
  const message = `${t('reminderAlertPrefix')} ${item.title} (${timeText} — ${minutesBefore}m)`;

  const banner = document.getElementById('reminder-banner');
  const textEl = document.getElementById('reminder-banner-text');
  if (banner && textEl) {
    textEl.textContent = message;
    banner.classList.remove('hidden');
  }

  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification('Ma TiVi', {
        body: message,
        icon: 'assets/icon-192.png'
      });
    } catch {
      // Ignore on browsers requiring SW-only notifications
    }
  }
}

/* ---------------- US AVAILABILITY REPORTING ---------------- */
async function reportUsStatus(scheduleId, status) {
  const item = state.data.schedules.find((s) => s.id === scheduleId);
  if (!item) return;

  if (!item.reports) {
    item.reports = { works: 0, blocked: 0, lastReportedAt: null };
  }

  const prevVote = state.userVotes[scheduleId];
  if (prevVote === status) {
    showToast(t('toastReportSaved'));
    return;
  }

  if (prevVote === 'works' && item.reports.works > 0) item.reports.works -= 1;
  if (prevVote === 'blocked' && item.reports.blocked > 0) item.reports.blocked -= 1;

  if (status === 'works') item.reports.works += 1;
  if (status === 'blocked') item.reports.blocked += 1;
  item.reports.lastReportedAt = new Date().toISOString();

  state.userVotes[scheduleId] = status;
  Storage.saveLocalData(state.data);
  Storage.saveUserVotes(state.userVotes);

  showToast(t('toastReportSaved'));
  renderSchedules();

  const syncedReports = await Storage.pushReport(scheduleId, status, prevVote);
  if (syncedReports) {
    item.reports = syncedReports;
    Storage.saveLocalData(state.data);
    renderSchedules();
  }
}

/* ---------------- RENDER SCHEDULES (TV & FOOTBALL) ---------------- */
function renderScheduleCard(item) {
  const userTz = getEffectiveUserTimeZone();
  const localStr = formatDateTime(item.startTimeIso, userTz);
  const vnStr = formatDateTime(item.startTimeIso, VN_TZ);
  const dayShift = getVnDayShiftBadge(item.startTimeIso, userTz);

  const rem = state.reminders[item.id];
  const isRem15 = rem?.minutesBefore === 15;
  const isRem30 = rem?.minutesBefore === 30;

  const works = item.reports?.works || 0;
  const blocked = item.reports?.blocked || 0;
  const lastDate = item.reports?.lastReportedAt
    ? formatDateOnly(item.reports.lastReportedAt, userTz)
    : null;
  const userVote = state.userVotes[item.id];

  const hasOfficialUrl = isSafeHttpUrl(item.officialUrl);

  return `
    <article class="card">
      <div class="card-top">
        <span class="badge badge-channel">${escapeHtml(item.channel)}</span>
        ${item.isSample ? `<span class="badge badge-sample">${escapeHtml(t('sampleBadge'))}</span>` : ''}
      </div>

      <h3 class="card-title">${escapeHtml(item.title)}</h3>

      <div class="time-box">
        <div class="time-primary">🕒 ${escapeHtml(t('localTimePrefix'))} ${escapeHtml(localStr)}</div>
        <div class="time-secondary">🇻🇳 ${escapeHtml(t('vnTimePrefix'))} ${escapeHtml(vnStr)} ${dayShift}</div>
      </div>

      <div>
        ${
          hasOfficialUrl
            ? `<a href="${escapeHtml(item.officialUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-official">
                 ${escapeHtml(t('openOfficialSource'))}
               </a>`
            : `<button type="button" class="btn btn-official btn-sample-official" data-id="${escapeHtml(item.id)}">
                 ${escapeHtml(t('openOfficialSource'))}
               </button>`
        }
        <div class="clock-zone" style="margin-top:6px;">${escapeHtml(item.officialSourceName)}</div>
      </div>

      <div class="reminder-row">
        <button type="button" class="btn btn-outline ${isRem15 ? 'btn-reminder-active' : ''}" data-remind="${escapeHtml(item.id)}" data-mins="15">
          ${escapeHtml(isRem15 ? t('reminded15') : t('remind15'))}
        </button>
        <button type="button" class="btn btn-outline ${isRem30 ? 'btn-reminder-active' : ''}" data-remind="${escapeHtml(item.id)}" data-mins="30">
          ${escapeHtml(isRem30 ? t('reminded30') : t('remind30'))}
        </button>
        <button type="button" class="btn btn-outline" data-ics="${escapeHtml(item.id)}">
          ${escapeHtml(t('addCalendar'))}
        </button>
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
      </div>
    </article>
  `;
}

function renderSchedules() {
  const sorted = [...state.data.schedules].sort(
    (a, b) => new Date(a.startTimeIso) - new Date(b.startTimeIso)
  );
  const tvItems = sorted.filter((s) => s.type === 'tv');
  const fbItems = sorted.filter((s) => s.type === 'football');

  const tvList = document.getElementById('tv-list');
  const fbList = document.getElementById('football-list');
  if (tvList) tvList.innerHTML = tvItems.map(renderScheduleCard).join('');
  if (fbList) fbList.innerHTML = fbItems.map(renderScheduleCard).join('');

  const activeCount = Object.keys(state.reminders).length;
  const countEl = document.getElementById('tv-reminders-count');
  if (countEl) {
    countEl.innerHTML = `<span class="badge badge-warn">⏰ ${escapeHtml(t('activeRemindersLabel'))} ${activeCount}</span>`;
  }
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
        <article class="news-item">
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
          <div class="news-meta">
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
    schList.innerHTML = state.data.schedules
      .map(
        (s) => `
        <div class="admin-row">
          <div>
            <strong>${escapeHtml(s.title)}</strong>
            ${s.isSample ? `<span class="badge badge-sample">${escapeHtml(t('sampleBadge'))}</span>` : ''}
            <div class="clock-zone">
              ${escapeHtml(s.type.toUpperCase())} • ${escapeHtml(s.channel)} • VN: ${escapeHtml(formatDateTime(s.startTimeIso, VN_TZ))}
            </div>
            <div class="clock-zone">${escapeHtml(s.officialSourceName)} ${s.officialUrl ? `(${escapeHtml(s.officialUrl)})` : ''}</div>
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

  // Dismiss active reminder banner
  document.getElementById('btn-dismiss-reminder')?.addEventListener('click', () => {
    document.getElementById('reminder-banner')?.classList.add('hidden');
  });

  // Delegated clicks inside main content (reminders, reports, sample links, news chips, admin actions)
  document.getElementById('main-content')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    if (btn.classList.contains('btn-sample-official')) {
      openModal(t('sampleLinkModalTitle'), t('sampleLinkModalBody'));
      return;
    }

    if (btn.dataset.remind) {
      toggleReminder(btn.dataset.remind, Number(btn.dataset.mins));
      return;
    }

    if (btn.dataset.ics) {
      const item = state.data.schedules.find((s) => s.id === btn.dataset.ics);
      if (item) {
        const mins = state.reminders[item.id]?.minutesBefore || 15;
        downloadIcsFile(item, mins);
      }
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
        document.getElementById('sch-title').value = item.title;
        document.getElementById('sch-time-vn').value = toVnDatetimeLocalValue(item.startTimeIso);
        document.getElementById('sch-source-name').value = item.officialSourceName;
        document.getElementById('sch-source-url').value = item.officialUrl || '';
        document.getElementById('sch-is-sample').checked = Boolean(item.isSample);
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
    const record = {
      id: existingId || `sch-${Date.now()}`,
      type: document.getElementById('sch-type').value,
      channel: document.getElementById('sch-channel').value.trim(),
      title: document.getElementById('sch-title').value.trim(),
      startTimeIso: vnDatetimeLocalToIso(document.getElementById('sch-time-vn').value),
      officialSourceName: document.getElementById('sch-source-name').value.trim(),
      officialUrl: document.getElementById('sch-source-url').value.trim(),
      isSample: document.getElementById('sch-is-sample').checked,
      reports: { works: 0, blocked: 0, lastReportedAt: null }
    };

    const idx = state.data.schedules.findIndex((s) => s.id === record.id);
    if (idx >= 0) {
      record.reports = state.data.schedules[idx].reports || record.reports;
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
  setInterval(checkDueReminders, 15000);
  checkDueReminders();
}

init();

