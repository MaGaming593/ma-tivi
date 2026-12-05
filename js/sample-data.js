/**
 * Default Channel Catalog for Ma TiVi.
 * Every official URL and YouTube Channel ID / regional query has been verified live.
 */

function daysAgoIso(days) {
  return new Date(Date.now() - days * 86400 * 1000).toISOString();
}

export function getDefaultTvChannels() {
  return [
    {
      id: 'sample-tv-1',
      order: 1,
      type: 'tv',
      channel: 'VTV1',
      logoUrl: 'assets/channels/vtv1.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv1',
      usFriendlyUrl: 'https://www.youtube.com/@vtv24',
      youtubeChannelId: 'UCabsTV34JwALXKGMqHpvUiA',
      youtubeQuery: '',
      reports: { works: 18, blocked: 1, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv2',
      order: 2,
      type: 'tv',
      channel: 'VTV2',
      logoUrl: 'assets/channels/vtv2.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv2',
      usFriendlyUrl: 'https://www.youtube.com/@VTV2CLCS',
      youtubeChannelId: 'UC5OQhNWkqk8AzVt7xtRhZrg',
      youtubeQuery: '',
      reports: { works: 11, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv3',
      order: 3,
      type: 'tv',
      channel: 'VTV3',
      logoUrl: 'assets/channels/vtv3.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv3',
      usFriendlyUrl: 'https://www.youtube.com/@VTV3GIAITRI',
      youtubeChannelId: 'UCl-Wf44-szOK5QjSmQ2KCug',
      youtubeQuery: '',
      reports: { works: 16, blocked: 1, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'sample-tv-3',
      order: 4,
      type: 'tv',
      channel: 'VTV4',
      logoUrl: 'assets/channels/vtv4.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv4',
      usFriendlyUrl: 'https://www.youtube.com/@VTV4go',
      youtubeChannelId: 'UCQ4JPrrur8XOuxNugXmc39g',
      youtubeQuery: '',
      reports: { works: 26, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vietnam-today',
      order: 5,
      type: 'tv',
      channel: 'Vietnam Today',
      logoUrl: 'assets/channels/vietnam-today.png',
      officialUrl: 'https://vtvgo.vn/channel/vietnam-today',
      usFriendlyUrl: 'https://www.youtube.com/@vietnamtodayinternational',
      youtubeChannelId: 'UCCRSc5ARkjJxX6nvefsX7Cg',
      youtubeQuery: '',
      reports: { works: 14, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv5',
      order: 6,
      type: 'tv',
      channel: 'VTV5',
      logoUrl: 'assets/channels/vtv5.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv5',
      usFriendlyUrl: 'https://www.youtube.com/@vtv5official',
      youtubeChannelId: 'UCUuGq7XRdeidC6KLopt3KiA',
      youtubeQuery: '',
      reports: { works: 9, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv6',
      order: 7,
      type: 'tv',
      channel: 'VTV6',
      logoUrl: 'assets/channels/vtv6.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv6',
      usFriendlyUrl: 'https://www.youtube.com/@vtvthethao_official',
      youtubeChannelId: 'UCrI4iNMPZ2vT_G-TqRO6yrw',
      youtubeQuery: '',
      reports: { works: 12, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv7',
      order: 8,
      type: 'tv',
      channel: 'VTV7',
      logoUrl: 'assets/channels/vtv7.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv7',
      usFriendlyUrl: 'https://www.youtube.com/@VTV7tv',
      youtubeChannelId: 'UC5r0xuk4DsjsYiCq8H7AlDg',
      youtubeQuery: '',
      reports: { works: 12, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv8',
      order: 9,
      type: 'tv',
      channel: 'VTV8',
      logoUrl: 'assets/channels/vtv8.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv8',
      usFriendlyUrl: 'https://www.youtube.com/channel/UCKSzIR-Eb4gol3Zj0kAjHNw',
      youtubeChannelId: 'UCKSzIR-Eb4gol3Zj0kAjHNw',
      youtubeQuery: '',
      reports: { works: 10, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv9',
      order: 10,
      type: 'tv',
      channel: 'VTV9',
      logoUrl: 'assets/channels/vtv9.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv9',
      usFriendlyUrl: 'https://www.youtube.com/@VTV9entertainment',
      youtubeChannelId: 'UCiV5RHk7iUTwnaxDuoSIeBw',
      youtubeQuery: '',
      reports: { works: 13, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv10',
      order: 11,
      type: 'tv',
      channel: 'VTV10',
      logoUrl: 'assets/channels/vtv10.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv10',
      usFriendlyUrl: 'https://www.youtube.com/channel/UCk2LTxj-wLiAnmgjnZ_a8Iw',
      youtubeChannelId: 'UCk2LTxj-wLiAnmgjnZ_a8Iw',
      youtubeQuery: '',
      reports: { works: 11, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv5-tnb',
      order: 12,
      type: 'tv',
      channel: 'VTV5 Tây Nam Bộ',
      logoUrl: 'assets/channels/vtv5-tay-nam-bo.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv5-tay-nam-bo',
      usFriendlyUrl: 'https://www.youtube.com/@vtv5tiengdantocthieuso',
      youtubeChannelId: 'UCdnOdW0GkNaI3sW9VA5Xmyw',
      youtubeQuery: '"TIẾNG KHMER" VTV5',
      reports: { works: 9, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'ch-vtv5-tn',
      order: 13,
      type: 'tv',
      channel: 'VTV5 Tây Nguyên',
      logoUrl: 'assets/channels/vtv5-tay-nguyen.png',
      officialUrl: 'https://vtvgo.vn/channel/vtv5-tay-nguyen',
      usFriendlyUrl: 'https://www.youtube.com/@vtv5tiengdantocthieuso',
      youtubeChannelId: 'UCdnOdW0GkNaI3sW9VA5Xmyw',
      youtubeQuery: 'TIẾNG Ê ĐÊ VTV5',
      reports: { works: 9, blocked: 0, lastReportedAt: daysAgoIso(0) }
    },
    {
      id: 'sample-tv-2',
      order: 14,
      type: 'tv',
      channel: 'HTV Tổng Hợp',
      logoUrl: '',
      officialUrl: 'https://htv.vn/',
      usFriendlyUrl: 'https://www.youtube.com/@HTVTinTuc',
      youtubeChannelId: 'UCZYKmEA2iQOSbyKc6xj5Vfw',
      youtubeQuery: '',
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
        order: 101,
        type: 'football',
        channel: 'Bóng đá Việt Nam (VFF)',
        logoUrl: '',
        officialUrl: '',
        usFriendlyUrl: 'https://www.youtube.com/c/VFFChannel',
        youtubeChannelId: 'UCndcERoL9eG-XNljgUk1Gag',
        youtubeQuery: '',
        reports: { works: 21, blocked: 0, lastReportedAt: daysAgoIso(0) }
      }
    ],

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
        title: '[DỮ LIỆU MẪU] Tiêu đề tin tức Việt Nam minh họa cách hiển thị RSS',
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
      }
    ]
  };
}
