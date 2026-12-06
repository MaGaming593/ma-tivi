# Ma TiVi — Tóm tắt dự án & trạng thái hiện tại

> Tài liệu này ghi lại cấu trúc, nguyên tắc, hạ tầng triển khai và các thay đổi đã hoàn thành của ứng dụng PWA **Ma TiVi** để đọc lại nhanh trong các phiên làm việc sau.

---

## 1. Thông tin triển khai & kho mã nguồn
- **Link web/PWA đang chạy:** https://ma-tivi.besttrans52026.workers.dev
- **Kho GitHub:** https://github.com/MaGaming593/ma-tivi (nhánh `main`, tự động deploy lên Cloudflare Workers)
- **Cloudflare Worker:** tên `ma-tivi` (cấu hình tại `wrangler.jsonc`, entrypoint `worker.js`)
- **Cloudflare KV (lưu dữ liệu dùng chung):**
  - Binding: `MATIVI_KV`
  - Namespace ID: `8c3eddd78fed4e0e9a99903c5498a1c7`
  - Key dữ liệu chung: `mativi_shared_v1`
  - Trạng thái: Đã kết nối và đồng bộ (`kvEnabled: true`)
- **Bảo mật Quản trị:** Biến môi trường Secret `ADMIN_PIN` trên Cloudflare Production (nếu chưa đặt biến môi trường, mặc định chạy thử là `1234`).

---

## 2. Nguyên tắc cốt lõi của Ma TiVi
1. **Độc lập hoàn toàn:** Không dùng tên hay logo của VTV, VTVgo, HTV, FPT Play làm thương hiệu; luôn hiển thị thông báo không liên kết với các đơn vị này.
2. **Không vi phạm luồng phát:** Không phát lại luồng truyền hình, không tích hợp VPN/proxy hay giả vị trí. Người dùng bấm **"Mở nguồn chính thức"** để mở trang hoặc ứng dụng gốc.
3. **Thu thập dữ liệu tối thiểu:** Không bắt buộc đăng ký tài khoản, không theo dõi quảng cáo; cài đặt giao diện và lịch sử bình chọn cá nhân lưu cục bộ trên máy người dùng (`localStorage`).
4. **Minh bạch dữ liệu:** Mục chưa nhập giờ thật gắn rõ nhãn **DỮ LIỆU MẪU**.

---

## 3. Cấu trúc tệp chính trong dự án
- `index.html` — Giao diện chính 5 tab (`Lịch TV`, `Bóng đá`, `Tin tức`, `Cộng đồng`, `Quản trị`), thanh đồng hồ 2 múi giờ, nút `🔄 Đồng bộ`, chỉnh cỡ chữ (`Vừa / Lớn / Rất lớn`), đổi ngôn ngữ (`VI / EN`), nút `Cài lên máy`.
- `css/styles.css` — Giao diện chữ lớn, nút cao tối thiểu `48–54px`, thanh điều hướng cố định dưới cùng trên điện thoại cho người lớn tuổi.
- `js/app.js` — Logic hiển thị lịch theo múi giờ (bao gồm `Mỹ — Chicago / Texas (Central - CT)` và các múi giờ Mỹ khác + giờ Việt Nam GMT+7), nút đồng bộ, báo cáo `Xem được tại Mỹ` / `Bị chặn tại Mỹ` kèm `↩️ Gỡ báo cáo / Phục hồi`, đọc RSS, gửi & duyệt bài cộng đồng, quản trị.
- `js/storage.js` — Quản lý dữ liệu kết hợp `localStorage` và API đồng bộ Cloudflare KV (`/api/data`, `/api/report`, `/api/community/submit`, `/api/admin/verify`, `/api/admin/data`).
- `js/i18n.js` — Từ điển song ngữ Tiếng Việt / Tiếng Anh.
- `js/sample-data.js` — Dữ liệu mẫu ban đầu và danh sách kênh/nguồn RSS mặc định.
- `worker.js` & `wrangler.jsonc` — Cloudflare Worker phục vụ file tĩnh (`env.ASSETS`), proxy RSS (`/api/rss`) và API đồng bộ KV.
- `manifest.json`, `sw.js`, `assets/` — Cấu hình PWA (`sw.js` dùng chiến lược `network-first` để nhận bản cập nhật mới ngay).
- `server.py` — Máy chủ Python chạy thử cục bộ (`py server.py` tại `http://127.0.0.1:8080`).

---

## 4. Nguồn dữ liệu đã cấu hình
### Truyền hình (thanh chọn nhanh + thẻ logo gọn gàng, không còn chữ dư thừa hay ô giờ chiếu mẫu)
- **VTV1:** `vtvgo.vn/channel/vtv1` + YouTube `@vtv24` (`UCabsTV34JwALXKGMqHpvUiA`)
- **VTV2:** `vtvgo.vn/channel/vtv2` + YouTube `@VTV2CLCS` (`UC5OQhNWkqk8AzVt7xtRhZrg`)
- **VTV3:** `vtvgo.vn/channel/vtv3` + YouTube `@VTV3GIAITRI` (`UCl-Wf44-szOK5QjSmQ2KCug`)
- **VTV4:** `vtvgo.vn/channel/vtv4` + YouTube `@VTV4go` (`UCQ4JPrrur8XOuxNugXmc39g`)
- **Vietnam Today:** `vtvgo.vn/channel/vietnam-today` + YouTube `@vietnamtodayinternational` (`UCCRSc5ARkjJxX6nvefsX7Cg`)
- **VTV5:** `vtvgo.vn/channel/vtv5` + YouTube `@vtv5official` (`UCUuGq7XRdeidC6KLopt3KiA`)
- **VTV6:** `vtvgo.vn/channel/vtv6` + YouTube VTV Thể Thao (`@vtvthethao_official` / `UCrI4iNMPZ2vT_G-TqRO6yrw`)
- **VTV7:** `vtvgo.vn/channel/vtv7` + YouTube `@VTV7tv` (`UC5r0xuk4DsjsYiCq8H7AlDg`)
- **VTV8:** `vtvgo.vn/channel/vtv8` + YouTube VTV8 (`UCKSzIR-Eb4gol3Zj0kAjHNw`)
- **VTV9:** `vtvgo.vn/channel/vtv9` + YouTube `@VTV9entertainment` (`UCiV5RHk7iUTwnaxDuoSIeBw`)
- **VTV10:** `vtvgo.vn/channel/vtv10` + YouTube VTV10 (`UCk2LTxj-wLiAnmgjnZ_a8Iw`)
- **VTV5 Tây Nam Bộ:** `vtvgo.vn/channel/vtv5-tay-nam-bo` + YouTube VTV5 bản tin Tiếng Khmer (`"TIẾNG KHMER" VTV5`)
- **VTV5 Tây Nguyên:** `vtvgo.vn/channel/vtv5-tay-nguyen` + YouTube VTV5 bản tin Tiếng Ê Đê / Tây Nguyên (`TIẾNG Ê ĐÊ VTV5`)
- **HTV Tổng Hợp:** `htv.vn` + YouTube `@HTVTinTuc` (`UCZYKmEA2iQOSbyKc6xj5Vfw`)

### Tin tức RSS (chỉ lấy tiêu đề, ngày đăng và link bài gốc qua `/api/rss`)
- **Báo Tuổi Trẻ:** `https://tuoitre.vn/rss/tin-moi-nhat.rss`
- **VnExpress:** `https://vnexpress.net/rss/tin-moi-nhat.rss`
- **VietnamPlus:** `https://www.vietnamplus.vn/rss/home.rss`
- **Thể Thao 247:** `https://thethao247.vn/trang-chu.rss`
- **Kênh 14 — Star:** `https://kenh14.vn/star.rss`

---

## 5. Các thay đổi gần nhất đã hoàn thành
- **Màn hình xem trực tiếp ngay trong Ma TiVi (Phương án A):** Nhúng trình phát YouTube chính thức (`youtube-nocookie.com/embed/...`) kèm API `/api/youtube?channelId=UC...` tự động tải 10 bản tin/chương trình mới nhất từ các kênh chính thức mở toàn cầu tại Mỹ:
  - **VTV4 Kiều bào:** `@VTV4go` (`UCQ4JPrrur8XOuxNugXmc39g`)
  - **VTV24 Thời sự:** `@vtv24` (`UCabsTV34JwALXKGMqHpvUiA`)
  - **HTV Tin Tức:** `@HTVTinTuc` (`UCZYKmEA2iQOSbyKc6xj5Vfw`)
  - **Bóng đá Việt Nam (VFF Channel):** `youtube.com/c/VFFChannel` (`UCndcERoL9eG-XNljgUk1Gag`)
- **Nguồn dự phòng xem tại Mỹ (Phương án B):** Mỗi kênh/trận hỗ trợ thêm `usFriendlyUrl` và `youtubeChannelId` trong Quản trị, tự động ưu tiên nút xanh **`▶ Xem ngay trên Ma TiVi (Mỹ xem tốt)`** và cảnh báo nếu link nội địa dễ khóa IP Mỹ.
- **Đọc điểm tin bằng giọng nói & tóm tắt RSS (Phương án C):** `/api/rss` trích xuất thêm đoạn tóm tắt ngắn (`summary`) từ RSS công khai; thêm nút **`🔊 Nghe đọc điểm tin`** (đọc lần lượt 8 tin mới như đài phát thanh) và **`🔊 Nghe tin này`** trên từng tin cho người lớn tuổi.
- Gắn và kích hoạt thành công **Cloudflare KV (`MATIVI_KV`)** để quản trị viên nhập lịch/link từ Việt Nam là người dùng bên Mỹ mở web lên thấy ngay.
- Thêm nút **`🔄 Đồng bộ`**, **`☁️ Đồng bộ lên máy chủ`**, **`↩️ Gỡ báo cáo / Phục hồi`**, xóa phần nhắc lịch cũ và hiển thị rõ múi giờ **`Mỹ — Chicago / Texas (Central - CT)`**.
- **Giao diện thẻ kênh mới nhất:** Chỉ hiển thị **Logo kênh** (`assets/channels/*.png`) + **Tên kênh** (xóa các dòng mô tả thừa và khung thời gian trên thẻ); sửa chuẩn `VTV4`, `VTV6`, thêm `VTV10`, tách riêng nguồn phát của `VTV5`, `VTV5 Tây Nam Bộ`, `VTV5 Tây Nguyên`; tô khung nền **vàng nhạt** (`.btn-domestic-vn`) cho nút **`🇻🇳 Mở trang nội địa VN ↗`** để phân biệt rõ với nút xanh xem trực tiếp tại Mỹ.
- **Giao diện Broadcast Dashboard tối giản:** Header trắng kèm đồng hồ nhanh 2 múi giờ + thanh tab dạng pill (thanh cố định dưới cùng trên điện thoại), thẻ đồng hồ 2 múi giờ nằm ngang gọn gàng (`Giờ trên máy bạn` | `Giờ Việt Nam (GMT+7)` + bộ chọn múi giờ Mỹ), và thanh **`Chọn kênh yêu thích`** cuộn ngang dạng thẻ logo trắng (đã lược bỏ 2 khung `ĐANG PHÁT` / `SẮP PHÁT` để giao diện thoáng, đơn giản và dễ nhìn hơn); nâng `sw.js` lên `mativi-v13`, và cấu hình `server.py` chạy dual-stack `http://localhost:8080` (tự chuyển từ `127.0.0.1` sang `localhost` để không bị YouTube chặn nhúng cục bộ).

---

## 6. Kế hoạch mở rộng tiếp theo (khi cần)
1. Bổ sung thêm các đài địa phương miền Nam / miền Tây mở toàn cầu cho kiều bào tại Mỹ (ví dụ: THVL, Đài Hà Nội, VOV Phát thanh Đối ngoại) nếu người dùng có nhu cầu.
2. Gắn tên miền riêng (custom domain) trên Cloudflare cho dễ nhớ hơn đường dẫn `*.workers.dev`.
3. Thêm bộ lọc tìm kiếm nhanh kênh hoặc chuyên mục tin tức theo chủ đề (Thời sự, Thể thao, Đời sống, Kiều bào).

