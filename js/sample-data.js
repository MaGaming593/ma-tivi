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
        channel: 'VTV4 & VTV1',
        title: 'Thời sự & Chuyển động 24h (Xem trực tiếp bản Quốc tế tại Mỹ)',
        startTimeIso: hoursFromNowIso(2),
        officialSourceName: 'YouTube VTV24 chính thức / VTVgo (Độc lập với Ma TiVi)',
        officialUrl: 'https://vtvgo.vn/channel/vtv1',
        usFriendlyUrl: 'https://www.youtube.com/@vtv24',
        youtubeChannelId: 'UCabsTV34JwALXKGMqHpvUiA',
        isSample: true,
        reports: {
          works: 18,
          blocked: 1,
          lastReportedAt: daysAgoIso(0)
        }
      },
      {
        id: 'sample-tv-2',
        type: 'tv',
        channel: 'HTV Tổng Hợp',
        title: 'Bản tin & Chương trình HTV (Xem trực tiếp bản mở cho Mỹ)',
        startTimeIso: hoursFromNowIso(5),
        officialSourceName: 'YouTube HTV Tin Tức chính thức / HTV.vn (Độc lập với Ma TiVi)',
        officialUrl: 'https://htv.vn/',
        usFriendlyUrl: 'https://www.youtube.com/@HTVTinTuc',
        youtubeChannelId: 'UCZYKmEA2iQOSbyKc6xj5Vfw',
        isSample: true,
        reports: {
          works: 15,
          blocked: 2,
          lastReportedAt: daysAgoIso(0)
        }
      },
      {
        id: 'sample-tv-3',
        type: 'tv',
        channel: 'VTV4 Kiều Bào',
        title: 'Kênh Đối ngoại VTV4 dành cho người Việt tại Mỹ (Mở toàn cầu)',
        startTimeIso: hoursFromNowIso(11),
        officialSourceName: 'YouTube VTV4 chính thức / VTVgo (Độc lập với Ma TiVi)',
        officialUrl: 'https://vtvgo.vn/',
        usFriendlyUrl: 'https://www.youtube.com/@VTV4go',
        youtubeChannelId: 'UCQ4JPrrur8XOuxNugXmc39g',
        isSample: true,
        reports: {
          works: 24,
          blocked: 0,
          lastReportedAt: daysAgoIso(0)
        }
      },
      {
        id: 'sample-fb-1',
        type: 'football',
        channel: 'Bóng đá Việt Nam (VFF)',
        title: 'Trực tiếp & Tổng hợp Đội tuyển Việt Nam (Kênh VFF chính thức)',
        startTimeIso: hoursFromNowIso(3),
        officialSourceName: 'YouTube VFF Channel — Liên đoàn Bóng đá VN (Độc lập với Ma TiVi)',
        officialUrl: '',
        usFriendlyUrl: 'https://www.youtube.com/c/VFFChannel',
        youtubeChannelId: 'UCndcERoL9eG-XNljgUk1Gag',
        isSample: true,
        reports: {
          works: 21,
          blocked: 0,
          lastReportedAt: daysAgoIso(0)
        }
      },
      {
        id: 'sample-fb-2',
        type: 'football',
        channel: 'Giải Quốc nội & Giao hữu [MẪU]',
        title: 'CLB Mẫu 1 vs CLB Mẫu 2 (Dữ liệu mẫu — Quản trị cập nhật)',
        startTimeIso: hoursFromNowIso(18),
        officialSourceName: 'YouTube VFF Channel chính thức (Mẫu)',
        officialUrl: '',
        usFriendlyUrl: 'https://www.youtube.com/c/VFFChannel',
        youtubeChannelId: 'UCndcERoL9eG-XNljgUk1Gag',
        isSample: true,
        reports: {
          works: 19,
          blocked: 1,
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

