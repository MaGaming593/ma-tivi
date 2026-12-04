# Ma TiVi (PWA)

Ứng dụng web cài được lên điện thoại (PWA) giúp người Việt định cư tại Mỹ theo dõi lịch truyền hình, lịch bóng đá, tin tức Việt Nam qua RSS và sự kiện cộng đồng.

## Nguyên tắc hoạt động
- **Độc lập hoàn toàn**: Không sử dụng tên hay logo của VTV, VTVgo, HTV, FPT Play làm thương hiệu; không liên kết với các đơn vị này.
- **Tôn trọng bản quyền**: Không phát lại luồng truyền hình, không dùng link lậu, không tích hợp VPN/proxy hay giả vị trí. Người dùng bấm **"Mở nguồn chính thức"** để xem trên trang/ứng dụng chính thức.
- **Thu thập dữ liệu tối thiểu**: Không bắt buộc đăng ký tài khoản, không gắn mã theo dõi quảng cáo. Lịch nhắc và cài đặt cỡ chữ/ngôn ngữ lưu ngay trên máy người dùng.
- **Minh bạch dữ liệu**: Không tự bịa lịch hay đường dẫn. Toàn bộ dữ liệu chạy thử được gắn nhãn **DỮ LIỆU MẪU**.

## Chạy thử trên máy tính (Windows / macOS / Linux)
Không cần cài Node.js hay thư viện ngoài — chỉ cần Python 3:

```powershell
py server.py
```

Sau đó mở trình duyệt tại: `http://127.0.0.1:8080`
- Mã PIN vào mục **Quản trị** (bản chạy thử): `1234`

## Đưa lên mạng miễn phí (Cloudflare Pages)
1. Đưa thư mục dự án lên GitHub.
2. Đăng nhập [Cloudflare Pages](https://pages.cloudflare.com/) → **Create a project** → **Connect to Git**.
3. Chọn kho mã nguồn, để trống **Build command** và đặt **Build output directory** là `/`.
4. Bấm **Deploy** — Cloudflare tự động cấp HTTPS (bắt buộc cho PWA) và tự kích hoạt hàm `functions/api/rss.js` tại `/api/rss`.
5. Khi vận hành thực tế cho nhiều người dùng cùng lúc:
   - Nối `js/storage.js` sang **Cloudflare D1** hoặc **Supabase (Free Tier)** để lịch phát sóng, báo cáo "Xem được / Bị chặn" và bài cộng đồng đồng bộ giữa tất cả người dùng.
   - Bảo vệ đường dẫn quản trị bằng **Cloudflare Access** hoặc đăng nhập Supabase Auth thay cho mã PIN demo.

