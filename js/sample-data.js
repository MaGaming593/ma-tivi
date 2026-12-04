/**
 * Sample data for Ma TiVi prototype.
 * STRICT RULE: Never fabricate real broadcast schedules or fake official URLs.
 * Every sample record is explicitly marked `isSample: true` and clearly labeled as SAMPLE DATA.
 */

function hoursFromNowIso(hours) {
  const d = new Date(Date.now() + hours * 3600 * 1000);
  d.setMinutes(0, 0, 0);
  return d.toISOString();
}

function daysAgoIso(days) {
  return new Date(Date.now() - days * 86400 * 1000).toISOString();
}

export function createInitialSampleData() {
  return {
    schedules: [
      {
        id: 'sample-tv-1',
        type: 'tv',
        channel: 'VTV1',
        title: 'Chương trình VTV1 (Giờ chiếu mẫu — quản trị cập nhật)',
        startTimeIso: hoursFromNowIso(2),
        officialSourceName: 'VTVgo — Trang chính thức (Độc lập với Ma TiVi)',
        officialUrl: 'https://vtvgo.vn/channel/vtv1',
        isSample: true,
        reports: {
          works: 12,
          blocked: 1,
          lastReportedAt: daysAgoIso(1)
        }
      },
      {
        id: 'sample-tv-2',
        type: 'tv',
        channel: 'HTV Tổng Hợp',
        title: 'Chương trình HTV Tổng Hợp (Giờ chiếu mẫu — quản trị cập nhật)',
        startTimeIso: hoursFromNowIso(5),
        officialSourceName: 'HTV — Trang chính thức (Độc lập với Ma TiVi)',
        officialUrl: 'https://htv.vn/',
        isSample: true,
        reports: {
          works: 4,
          blocked: 9,
          lastReportedAt: daysAgoIso(2)
        }
      },
      {
        id: 'sample-tv-3',
        type: 'tv',
        channel: 'Vietnam Today',
        title: 'Chương trình Vietnam Today (Giờ chiếu mẫu — quản trị cập nhật)',
        startTimeIso: hoursFromNowIso(11),
        officialSourceName: 'VTVgo — Trang chính thức (Độc lập với Ma TiVi)',
        officialUrl: 'https://vtvgo.vn/',
        isSample: true,
        reports: {
          works: 7,
          blocked: 0,
          lastReportedAt: daysAgoIso(0)
        }
      },
      {
        id: 'sample-fb-1',
        type: 'football',
        channel: 'Giải Vô địch Quốc gia [MẪU]',
        title: 'CLB Mẫu A vs CLB Mẫu B (Dữ liệu mẫu)',
        startTimeIso: hoursFromNowIso(3),
        officialSourceName: 'Đơn vị giữ bản quyền chính thức (Mẫu)',
        officialUrl: '',
        isSample: true,
        reports: {
          works: 2,
          blocked: 14,
          lastReportedAt: daysAgoIso(1)
        }
      },
      {
        id: 'sample-fb-2',
        type: 'football',
        channel: 'Giao hữu Đội tuyển [MẪU]',
        title: 'Đội tuyển Mẫu 1 vs Đội tuyển Mẫu 2 (Dữ liệu mẫu)',
        startTimeIso: hoursFromNowIso(18),
        officialSourceName: 'Ứng dụng phát sóng chính thức (Mẫu)',
        officialUrl: '',
        isSample: true,
        reports: {
          works: 19,
          blocked: 3,
          lastReportedAt: daysAgoIso(0)
        }
      }
    ],

    // Official public RSS sources configured for Ma TiVi (headlines + original links only)
    rssSources: [
      {
        id: 'rss-tuoitre-home',
        name: 'Báo Tuổi Trẻ',
        url: 'https://tuoitre.vn/rss/tin-moi-nhat.rss',
        termsUrl: 'https://tuoitre.vn/rss.htm'
      },
      {
        id: 'rss-vnexpress-home',
        name: 'VnExpress',
        url: 'https://vnexpress.net/rss/tin-moi-nhat.rss',
        termsUrl: 'https://vnexpress.net/rss'
      },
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
    ],

    // Clearly marked sample news items shown until admin adds live RSS sources
    sampleNews: [
      {
        id: 'sample-news-1',
        sourceName: 'Báo Điện Tử Mẫu A',
        title: '[DỮ LIỆU MẪU] Tiêu đề tin tức Việt Nam minh họa cách hiển thị RSS (chỉ tiêu đề và link gốc)',
        link: '',
        termsUrl: '',
        pubDate: daysAgoIso(0),
        isSample: true
      },
      {
        id: 'sample-news-2',
        sourceName: 'Báo Điện Tử Mẫu B',
        title: '[DỮ LIỆU MẪU] Quản trị viên có thể thêm đường dẫn RSS công khai của từng báo trong mục Quản trị',
        link: '',
        termsUrl: '',
        pubDate: daysAgoIso(0),
        isSample: true
      }
    ],

    communityEvents: [
      {
        id: 'sample-ev-1',
        title: 'Buổi Giao Lưu Văn Nghệ & Sức Khỏe Người Cao Tuổi (Dữ liệu mẫu)',
        location: 'Westminster, CA',
        dateLocal: '2026-12-20T10:00',
        organizer: 'Hội Cộng Đồng Người Việt Mẫu',
        description:
          'Sự kiện mẫu minh họa cách hiển thị hoạt động cộng đồng người Việt tại Mỹ. Quản trị viên duyệt bài trước khi đăng công khai.',
        link: '',
        status: 'approved',
        isSample: true,
        createdAt: daysAgoIso(2)
      },
      {
        id: 'sample-ev-2',
        title: 'Hội Thảo Hướng Dẫn Sử Dụng Điện Thoại Cho Người Lớn Tuổi (Dữ liệu mẫu - Chờ duyệt)',
        location: 'Houston, TX',
        dateLocal: '2026-12-27T14:00',
        organizer: 'Nhóm Tình Nguyện Cộng Đồng Mẫu',
        description:
          'Bài gửi mẫu đang nằm trong hàng đợi chờ duyệt để bạn thử tính năng Duyệt bài trong mục Quản trị.',
        link: '',
        status: 'pending',
        isSample: true,
        createdAt: daysAgoIso(0)
      }
    ]
  };
}

