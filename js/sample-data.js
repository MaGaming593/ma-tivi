/**
 * Sample & Default Channel Catalog for Ma TiVi.
 * STRICT RULE:
 * - Independent app: NO broadcaster logos used; plain text names + clear non-affiliation notice.
 * - Broadcast times on sample entries are marked `isSample: true`.
 * - Every official URL and YouTube Channel ID below has been verified live (HTTP 200).
 */

function hoursFromNowIso(hours) {
  const d = new Date(Date.now() + hours * 3600 * 1000);
  d.setMinutes(0, 0, 0);
  return d.toISOString();
}

function daysAgoIso(days) {
  return new Date(Date.now() - days * 86400 * 1000).toISOString();
}

export function getDefaultTvChannels() {
  return [
    {
      id: 'sample-tv-1',
      type: 'tv',
      channel: 'VTV1',
      title: 'Thời sự & Chuyển động 24h (Tự cập nhật bản tin mới mỗi ngày)',
      startTimeIso: hoursFromNowIso(1),
      officialSourceName: 'YouTube VTV24 chính thức / VTVgo (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vtv1',
      usFriendlyUrl: 'https://www.youtube.com/@vtv24',
      youtubeChannelId: 'UCabsTV34JwALXKGMqHpvUiA',
      isSample: true,
      reports: { works: 18, blocked: 1, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv2',
      type: 'tv',
      channel: 'VTV2',
      title: 'Khoa học, Giáo dục & Chất lượng cuộc sống',
      startTimeIso: hoursFromNowIso(2),
      officialSourceName: 'YouTube VTV2 chính thức / VTVgo (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vtv2',
      usFriendlyUrl: 'https://www.youtube.com/@VTV2CLCS',
      youtubeChannelId: 'UC5OQhNWkqk8AzVt7xtRhZrg',
      isSample: true,
      reports: { works: 11, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv3',
      type: 'tv',
      channel: 'VTV3',
      title: 'Giải trí, Văn hóa & Chương trình VTV3',
      startTimeIso: hoursFromNowIso(3),
      officialSourceName: 'YouTube VTV3 Giải Trí chính thức / VTVgo (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vtv3',
      usFriendlyUrl: 'https://www.youtube.com/@VTV3GIAITRI',
      youtubeChannelId: 'UCl-Wf44-szOK5QjSmQ2KCug',
      isSample: true,
      reports: { works: 16, blocked: 1, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'sample-tv-3',
      type: 'tv',
      channel: 'VTV4',
      title: 'Kênh Đối ngoại dành cho người Việt ở nước ngoài (Mở toàn cầu)',
      startTimeIso: hoursFromNowIso(4),
      officialSourceName: 'YouTube VTV4 chính thức / VTVgo (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vtv4',
      usFriendlyUrl: 'https://www.youtube.com/@VTV4go',
      youtubeChannelId: 'UCQ4JPrrur8XOuxNugXmc39g',
      isSample: true,
      reports: { works: 26, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vietnam-today',
      type: 'tv',
      channel: 'Vietnam Today',
      title: 'Kênh Thông tin Đối ngoại Quốc gia (Newsline & Khám phá VN)',
      startTimeIso: hoursFromNowIso(5),
      officialSourceName: 'YouTube Vietnam Today chính thức / VTVgo (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vietnam-today',
      usFriendlyUrl: 'https://www.youtube.com/@vietnamtodayinternational',
      youtubeChannelId: 'UCCRSc5ARkjJxX6nvefsX7Cg',
      isSample: true,
      reports: { works: 14, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv5',
      type: 'tv',
      channel: 'VTV5',
      title: 'Kênh Văn hóa Dân tộc & Nông thôn Việt Nam',
      startTimeIso: hoursFromNowIso(6),
      officialSourceName: 'YouTube VTV5 chính thức / VTVgo (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vtv5',
      usFriendlyUrl: 'https://www.youtube.com/@vtv5official',
      youtubeChannelId: 'UCUuGq7XRdeidC6KLopt3KiA',
      isSample: true,
      reports: { works: 9, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv6',
      type: 'tv',
      channel: 'VTV6 / Cần Thơ',
      title: 'Tổng hợp Thể thao & Miền Tây sông nước',
      startTimeIso: hoursFromNowIso(7),
      officialSourceName: 'VTVgo / YouTube VTV24 chính thức (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vtv-can-tho',
      usFriendlyUrl: 'https://www.youtube.com/@vtv24',
      youtubeChannelId: 'UCabsTV34JwALXKGMqHpvUiA',
      isSample: true,
      reports: { works: 8, blocked: 1, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv7',
      type: 'tv',
      channel: 'VTV7',
      title: 'Kênh Giáo dục Quốc gia & Tiếng Việt cho gia đình',
      startTimeIso: hoursFromNowIso(8),
      officialSourceName: 'YouTube VTV7 chính thức / VTVgo (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vtv7',
      usFriendlyUrl: 'https://www.youtube.com/@VTV7tv',
      youtubeChannelId: 'UC5r0xuk4DsjsYiCq8H7AlDg',
      isSample: true,
      reports: { works: 12, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv8',
      type: 'tv',
      channel: 'VTV8',
      title: 'Kênh Miền Trung — Tây Nguyên (Thời sự, Văn hóa & Du lịch)',
      startTimeIso: hoursFromNowIso(9),
      officialSourceName: 'YouTube VTV8 chính thức / VTVgo (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vtv8',
      usFriendlyUrl: 'https://www.youtube.com/channel/UCKSzIR-Eb4gol3Zj0kAjHNw',
      youtubeChannelId: 'UCKSzIR-Eb4gol3Zj0kAjHNw',
      isSample: true,
      reports: { works: 10, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv9',
      type: 'tv',
      channel: 'VTV9',
      title: 'Kênh Nam Bộ & TP.HCM (Tin tức phương Nam & Giải trí)',
      startTimeIso: hoursFromNowIso(10),
      officialSourceName: 'YouTube VTV9 chính thức / VTVgo (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vtv9',
      usFriendlyUrl: 'https://www.youtube.com/@VTV9entertainment',
      youtubeChannelId: 'UCiV5RHk7iUTwnaxDuoSIeBw',
      isSample: true,
      reports: { works: 13, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv5-tnb',
      type: 'tv',
      channel: 'VTV5 Tây Nam Bộ',
      title: 'Chương trình khu vực Tây Nam Bộ',
      startTimeIso: hoursFromNowIso(11),
      officialSourceName: 'YouTube VTV5 chính thức / VTVgo (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vtv5-tay-nam-bo',
      usFriendlyUrl: 'https://www.youtube.com/@vtv5official',
      youtubeChannelId: 'UCUuGq7XRdeidC6KLopt3KiA',
      isSample: true,
      reports: { works: 7, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv5-tn',
      type: 'tv',
      channel: 'VTV5 Tây Nguyên',
      title: 'Chương trình khu vực Tây Nguyên',
      startTimeIso: hoursFromNowIso(12),
      officialSourceName: 'YouTube VTV5 chính thức / VTVgo (Độc lập với Ma TiVi)',
      officialUrl: 'https://vtvgo.vn/channel/vtv5-tay-nguyen',
      usFriendlyUrl: 'https://www.youtube.com/@vtv5official',
      youtubeChannelId: 'UCUuGq7XRdeidC6KLopt3KiA',
      isSample: true,
      reports: { works: 7, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'sample-tv-2',
      type: 'tv',
      channel: 'HTV Tổng Hợp',
      title: 'Bản tin & Chương trình Đài TP.HCM (HTV)',
      startTimeIso: hoursFromNowIso(13),
      officialSourceName: 'YouTube HTV Tin Tức chính thức / HTV.vn (Độc lập với Ma TiVi)',
      officialUrl: 'https://htv.vn/',
      usFriendlyUrl: 'https://www.youtube.com/@HTVTinTuc',
      youtubeChannelId: 'UCZYKmEA2iQOSbyKc6xj5Vfw',
      isSample: true,
      reports: { works: 15, blocked: 2, lastReportedAt: daysAgoIso(0) }
    }
  ];
}

export function createInitialSampleData() {
  return {
    schedules: [
      ...getDefaultTvChannels(),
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
        reports: { works: 21, blocked: 0, lastReportedAt: daysAgoIso(0) }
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
        reports: { works: 19, blocked: 1, lastReportedAt: daysAgoIso(0) }
      }
    ],

    // Official public RSS sources configured for Ma TiVi (headlines + short RSS summary + original links)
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

    sampleNews: [
      {
        id: 'sample-news-1',
        sourceName: 'Báo Điện Tử Mẫu A',
        title: '[DỮ LIỆU MẪU] Tiêu đề tin tức Việt Nam minh họa cách hiển thị RSS (chỉ tiêu đề và link gốc)',
        summary: 'Đoạn tóm tắt mẫu minh họa phần sapo ngắn trích từ nguồn RSS công khai của báo.',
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
