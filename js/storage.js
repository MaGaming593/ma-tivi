import { createInitialSampleData } from './sample-data.js';

const DATA_KEY = 'mativi_data_v1';
const REMINDERS_KEY = 'mativi_reminders_v1';
const USER_VOTES_KEY = 'mativi_user_votes_v1';
const PREFS_KEY = 'mativi_prefs_v1';

/**
 * Storage repository.
 * Prototype uses browser localStorage so zero personal data leaves the user's device.
 * Structured cleanly so schedules/reports/events can be switched to Cloudflare D1 or Supabase API later.
 */
export const Storage = {
  loadData() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (!raw) {
        const initial = createInitialSampleData();
        this.saveData(initial);
        return initial;
      }
      const parsed = JSON.parse(raw);
      // Seed verified Tuoi Tre RSS once if user previously had no RSS sources configured
      if (!localStorage.getItem('mativi_migrated_tuoitre_v1')) {
        parsed.rssSources = Array.isArray(parsed.rssSources) ? parsed.rssSources : [];
        if (!parsed.rssSources.some((s) => s.url === 'https://tuoitre.vn/rss/tin-moi-nhat.rss')) {
          parsed.rssSources.push({
            id: 'rss-tuoitre-home',
            name: 'Báo Tuổi Trẻ',
            url: 'https://tuoitre.vn/rss/tin-moi-nhat.rss',
            termsUrl: 'https://tuoitre.vn/rss.htm'
          });
          this.saveData(parsed);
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
          this.saveData(parsed);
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
        this.saveData(parsed);
        localStorage.setItem('mativi_migrated_official_v2', '1');
      }
      return parsed;
    } catch {
      const initial = createInitialSampleData();
      this.saveData(initial);
      return initial;
    }
  },

  saveData(data) {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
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

