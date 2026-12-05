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
### Truyền hình (link chính thức, giờ chiếu mẫu do quản trị cập nhật)
- **VTV1:** `https://vtvgo.vn/channel/vtv1`
- **HTV Tổng Hợp:** `https://htv.vn/`
- **Vietnam Today:** `https://vtvgo.vn/`

### Tin tức RSS (chỉ lấy tiêu đề, ngày đăng và link bài gốc qua `/api/rss`)
- **Báo Tuổi Trẻ:** `https://tuoitre.vn/rss/tin-moi-nhat.rss`
- **VnExpress:** `https://vnexpress.net/rss/tin-moi-nhat.rss`
- **VietnamPlus:** `https://www.vietnamplus.vn/rss/home.rss`
- **Thể Thao 247:** `https://thethao247.vn/trang-chu.rss`
- **Kênh 14 — Star:** `https://kenh14.vn/star.rss`

---

## 5. Các thay đổi gần nhất đã hoàn thành
- Gắn và kích hoạt thành công **Cloudflare KV (`MATIVI_KV`)** để quản trị viên nhập lịch/link từ Việt Nam là người dùng bên Mỹ mở web lên thấy ngay (không cần gửi file JSON).
- Thêm nút **`🔄 Đồng bộ`** trên thanh đầu trang và nút **`☁️ Đồng bộ lên máy chủ`** trong trang Quản trị.
- Thêm nút **`↩️ Gỡ báo cáo / Phục hồi`** (và cho phép bấm lại nút đang chọn) để sửa khi lỡ bấm nhầm `Bị chặn tại Mỹ` hoặc `Xem được tại Mỹ`, đồng bộ trực tiếp lên KV.
- Đã **xóa bỏ** toàn bộ chức năng nhắc trước (15/30 phút) và lưu lịch `.ics` để giao diện gọn hơn.
- Hiển thị rõ múi giờ **`Mỹ — Chicago / Texas (Central - CT)`** trong danh sách múi giờ.
