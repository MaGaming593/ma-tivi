import { createInitialSampleData, getDefaultTvChannels } from './sample-data.js';

const DATA_KEY = 'mativi_data_v1';
const REMINDERS_KEY = 'mativi_reminders_v1';
const USER_VOTES_KEY = 'mativi_user_votes_v1';
const PREFS_KEY = 'mativi_prefs_v1';

/**
 * Storage repository.
 * - Syncs shared schedules, RSS sources, US availability reports, and community events
 *   with Cloudflare KV (/api/data, /api/admin/data) when KV is bound.
 * - Falls back cleanly to localStorage when running locally or before KV is bound.
 * - Reminders, user preferences, and vote deduplication always stay private on the user's device.
 */
function enrichWithUsFallbacks(data) {
  if (!data || !Array.isArray(data.schedules)) return data;
  const defaultChannels = getDefaultTvChannels();
  const defaultMap = Object.fromEntries(defaultChannels.map((c) => [c.id, c]));

  // Force-sync built-in TV channels so fixed URLs, logos, VTV4/VTV6/VTV10, and VTV5 regional queries are always exact
  for (const item of data.schedules) {
    const def = defaultMap[item.id];
    if (def) {
      item.order = def.order;
      item.channel = def.channel;
      item.logoUrl = def.logoUrl;
      item.officialUrl = def.officialUrl;
      item.usFriendlyUrl = def.usFriendlyUrl;
      item.youtubeChannelId = def.youtubeChannelId;
      item.youtubeQuery = def.youtubeQuery || '';
    } else if (item.id === 'sample-fb-1') {
      item.order = 101;
      if (!item.usFriendlyUrl) item.usFriendlyUrl = 'https://www.youtube.com/c/VFFChannel';
      if (!item.youtubeChannelId) item.youtubeChannelId = 'UCndcERoL9eG-XNljgUk1Gag';
    }
  }

  // Ensure all 14 default TV channels exist
  const existingIds = new Set(data.schedules.map((s) => s.id));
  for (const ch of defaultChannels) {
    if (!existingIds.has(ch.id)) {
      data.schedules.push({ ...ch });
    }
  }
  return data;
}

export const Storage = {
  kvEnabled: false,
  adminPin: '',

  loadData() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (!raw) {
        const initial = createInitialSampleData();
        this.saveLocalData(initial);
        return initial;
      }
      const parsed = JSON.parse(raw);
      if (!localStorage.getItem('mativi_migrated_tuoitre_v1')) {
        parsed.rssSources = Array.isArray(parsed.rssSources) ? parsed.rssSources : [];
        if (!parsed.rssSources.some((s) => s.url === 'https://tuoitre.vn/rss/tin-moi-nhat.rss')) {
          parsed.rssSources.push({
            id: 'rss-tuoitre-home',
            name: 'Báo Tuổi Trẻ',
            url: 'https://tuoitre.vn/rss/tin-moi-nhat.rss',
            termsUrl: 'https://tuoitre.vn/rss.htm'
          });
          this.saveLocalData(parsed);
        }
        localStorage.setItem('mativi_migrated_tuoitre_v1', '1');
      }
      if (!localStorage.getItem('mativi_migrated_vnexpress_v1')) {
        parsed.rssSources = Array.isArray(parsed.rssSources) ? parsed.rssSources : [];
        if (!parsed.rssSources.some((s) => s.url === 'https://vnexpress.net/rss/tin-moi-nhat.rss')) {
          parsed.rssSources.push({
            id: 'rss-vnexpress-home',
            name: 'VnExpress',
            url: 'https://vnexpress.net/rss/tin-moi-nhat.rss',
            termsUrl: 'https://vnexpress.net/rss'
          });
          this.saveLocalData(parsed);
        }
        localStorage.setItem('mativi_migrated_vnexpress_v1', '1');
      }
      if (!localStorage.getItem('mativi_migrated_official_v2')) {
        parsed.rssSources = Array.isArray(parsed.rssSources) ? parsed.rssSources : [];
        const newFeeds = [
          {
            id: 'rss-vietnamplus-home',
            name: 'VietnamPlus',
            url: 'https://www.vietnamplus.vn/rss/home.rss',
            termsUrl: 'https://www.vietnamplus.vn/'
          },
          {
            id: 'rss-thethao247-home',
            name: 'Thể Thao 247',
            url: 'https://thethao247.vn/trang-chu.rss',
            termsUrl: 'https://thethao247.vn/'
          },
          {
            id: 'rss-kenh14-star',
            name: 'Kênh 14 — Star',
            url: 'https://kenh14.vn/star.rss',
            termsUrl: 'https://kenh14.vn/star.chn'
          }
        ];
        for (const feed of newFeeds) {
          if (!parsed.rssSources.some((s) => s.url === feed.url)) {
            parsed.rssSources.push(feed);
          }
        }
        const officialUpdates = {
          'sample-tv-1': {
            channel: 'VTV1',
            title: 'Chương trình VTV1 (Giờ chiếu mẫu — quản trị cập nhật)',
            officialSourceName: 'VTVgo — Trang chính thức (Độc lập với Ma TiVi)',
            officialUrl: 'https://vtvgo.vn/channel/vtv1'
          },
          'sample-tv-2': {
            channel: 'HTV Tổng Hợp',
            title: 'Chương trình HTV Tổng Hợp (Giờ chiếu mẫu — quản trị cập nhật)',
            officialSourceName: 'HTV — Trang chính thức (Độc lập với Ma TiVi)',
            officialUrl: 'https://htv.vn/'
          },
          'sample-tv-3': {
            channel: 'Vietnam Today',
            title: 'Chương trình Vietnam Today (Giờ chiếu mẫu — quản trị cập nhật)',
            officialSourceName: 'VTVgo — Trang chính thức (Độc lập với Ma TiVi)',
            officialUrl: 'https://vtvgo.vn/'
          }
        };
        if (Array.isArray(parsed.schedules)) {
          for (const item of parsed.schedules) {
            if (officialUpdates[item.id] && !item.officialUrl) {
              Object.assign(item, officialUpdates[item.id]);
            }
          }
        }
        this.saveLocalData(parsed);
        localStorage.setItem('mativi_migrated_official_v2', '1');
      }
      return enrichWithUsFallbacks(parsed);
    } catch {
      const initial = createInitialSampleData();
      this.saveLocalData(initial);
      return initial;
    }
  },

  saveLocalData(data) {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  },

  saveData(data) {
    this.saveLocalData(data);
    if (this.kvEnabled && this.adminPin) {
      fetch('/api/admin/data', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Pin': this.adminPin
        },
        body: JSON.stringify(data)
      }).catch(() => {});
    }
  },

  async forcePushAdminData(data) {
    this.saveLocalData(data);
    if (!this.adminPin) return { ok: false, kvEnabled: this.kvEnabled };
    try {
      const resp = await fetch('/api/admin/data', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Pin': this.adminPin
        },
        body: JSON.stringify(data)
      });
      if (!resp.ok) return { ok: false, kvEnabled: this.kvEnabled };
      const payload = await resp.json();
      this.kvEnabled = Boolean(payload.kvEnabled);
      return { ok: Boolean(payload.saved), kvEnabled: this.kvEnabled };
    } catch {
      return { ok: false, kvEnabled: false };
    }
  },

  async fetchSharedData() {
    try {
      const resp = await fetch('/api/data', { cache: 'no-store' });
      if (!resp.ok) return { kvEnabled: false, data: null };
      const payload = await resp.json();
      this.kvEnabled = Boolean(payload.kvEnabled);
      if (payload.kvEnabled && payload.data) {
        const enriched = enrichWithUsFallbacks(payload.data);
        this.saveLocalData(enriched);
        return { kvEnabled: true, data: enriched };
      }
      return { kvEnabled: this.kvEnabled, data: null };
    } catch {
      return { kvEnabled: false, data: null };
    }
  },

  async verifyAdminPin(pin) {
    try {
      const resp = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'X-Admin-Pin': pin }
      });
      if (resp.status === 401) return { ok: false, kvEnabled: true };
      if (resp.ok) {
        const payload = await resp.json();
        this.kvEnabled = Boolean(payload.kvEnabled);
        this.adminPin = pin;
        return { ok: true, kvEnabled: this.kvEnabled };
      }
    } catch {
      // Fallback for local python server
    }
    const ok = pin === '1234';
    if (ok) this.adminPin = pin;
    return { ok, kvEnabled: false };
  },

  async fetchAdminData() {
    if (!this.kvEnabled || !this.adminPin) return null;
    try {
      const resp = await fetch('/api/admin/data', {
        headers: { 'X-Admin-Pin': this.adminPin },
        cache: 'no-store'
      });
      if (!resp.ok) return null;
      const payload = await resp.json();
      if (payload.data) {
        const enriched = enrichWithUsFallbacks(payload.data);
        this.saveLocalData(enriched);
        return enriched;
      }
      // First time KV is empty: seed KV with current local data so US users see it immediately
      const local = this.loadData();
      this.saveData(local);
      return local;
    } catch {
      return null;
    }
  },

  async pushReport(scheduleId, status, prevVote) {
    if (!this.kvEnabled) return null;
    try {
      const resp = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheduleId, status, prevVote })
      });
      if (!resp.ok) return null;
      const payload = await resp.json();
      return payload.reports || null;
    } catch {
      return null;
    }
  },

  async submitCommunityEvent(ev) {
    if (!this.kvEnabled) return false;
    try {
      const resp = await fetch('/api/community/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ev)
      });
      return resp.ok;
    } catch {
      return false;
    }
  },

  resetToSample() {
    const initial = createInitialSampleData();
    this.saveData(initial);
    localStorage.removeItem(USER_VOTES_KEY);
    return initial;
  },

  loadReminders() {
    try {
      return JSON.parse(localStorage.getItem(REMINDERS_KEY) || '{}');
    } catch {
      return {};
    }
  },

  saveReminders(reminders) {
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders));
  },

  loadUserVotes() {
    try {
      return JSON.parse(localStorage.getItem(USER_VOTES_KEY) || '{}');
    } catch {
      return {};
    }
  },

  saveUserVotes(votes) {
    localStorage.setItem(USER_VOTES_KEY, JSON.stringify(votes));
  },

  loadPrefs() {
    try {
      return Object.assign(
        { lang: 'vi', fontSize: 'normal', timezone: 'local' },
        JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')
      );
    } catch {
      return { lang: 'vi', fontSize: 'normal', timezone: 'local' };
    }
  },

  savePrefs(prefs) {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }
};
