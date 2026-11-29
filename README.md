# cccd-pwned — Kiểm tra lộ CCCD & Multi-Search Engine (bản web tĩnh)

Lấy cảm hứng từ công cụ OSINT **Ketxu's Tools** của @Kỹ sư Méo — bản web tĩnh viết lại từ đầu, không liên kết chính thức.

## Tiếng Việt

### Công cụ này làm gì?
Trang web tĩnh (HTML + JS thuần, không framework, không build, không server) giúp **kiểm tra thông tin cá nhân của chính bạn** (CCCD, số điện thoại, họ tên, email, từ khóa) có bị lộ công khai trên Internet hay không:

- **TAB 1 — Quét Tự Động**: gọi các API tìm kiếm (Google qua Serper.dev, Yandex qua SerpApi, GitHub Code, Ahmia Dark Web…) và các công cụ tìm kiếm HTML (Bing, Brave, DuckDuckGo, Mojeek, Yahoo — qua CORS proxy) rồi gom kết quả vào một bảng, tự động **đánh giá mức độ rủi ro 1–4**, dedupe URL, lọc kết quả rác, lưu lịch sử quét vào `localStorage`.
- **TAB 2 — Sinh Link Thủ Công**: sinh link truy vấn cho **40 search engine toàn cầu** (Google, Bing, Yandex, Baidu, Naver, Ahmia, Shodan, Intelligence X, Grayhat Warfare…) theo đúng cú pháp dork bạn chọn, để bạn tự nhấp mở. Không cần API key.

### Cách dùng
1. Mở `index.html` (có thể deploy lên GitHub Pages, hoặc chạy `python3 -m http.server` rồi vào `http://localhost:8000`).
2. Nhập thông tin cần kiểm tra ở phần **Thông tin tra cứu**. Tích **"Tìm chính xác"** để bọc giá trị trong dấu ngoặc kép.
3. **Số CCCD** hiển thị dạng che `031******154`; nhấp vào ô để thấy/sửa số thật, rời ô là tự che lại.
4. **Số điện thoại** tự sinh biến thể `0xxxxxxxxx`, `+84xxxxxxxxx`, `84xxxxxxxxx`.
5. Tích **"Đa ngôn ngữ (Dịch theo Engine)"** + nhập Gemini Key để dịch từ khóa sang ngôn ngữ từng engine (Gemini 2.5 Flash; trống key thì dùng Google Translate free; thất bại thì giữ từ gốc).
6. TAB 1: nhập API key, chọn engine + phạm vi dork, bấm **"Bắt đầu quét Tự Động"**. Bấm **"Dừng"** để hủy giữa chừng (AbortController).
7. TAB 2: chọn engine, bấm **"Sinh danh sách URL"**, nhấp đôi vào link để mở, hoặc bấm **"Truy cập các link đã chọn"** (giới hạn pop-up của trình duyệt: cần cho phép pop-up). Chuột phải vào dòng để chọn/bỏ chọn.
8. Nhấp vào một dòng kết quả TAB 1 để xem chi tiết với từ khóa được **bôi đỏ**, CCCD được che.

### API Keys (TAB 1)
- **Serper.dev** (Google): đăng ký tại https://serper.dev — cần để quét Google.
- **SerpApi** (Yandex): https://serpapi.com — cần để quét Yandex.
- **GitHub Personal Access Token**: https://github.com/settings/tokens (cần quyền `repo`/read cho code search).
- **Gemini Key** (tùy chọn, dùng chung 2 tab): https://aistudio.google.com/apikey — chỉ cần khi dùng "Đa ngôn ngữ".
- Key được lưu trong `localStorage` của **chỉ trình duyệt bạn**, "mã hóa" bằng Base64. **Lưu ý:** trình duyệt không có DPAPI như Windows nên đây chỉ là che mắt thường, không phải mã hóa an toàn — đừng dùng máy công cộng.
- Nút **"Lưu toàn bộ Key (Mã hóa)"** / **"Xóa Key đã lưu"**.

### CORS Proxy là gì? Vì sao cần?
Trình duyệt chặn `fetch()` tới trang HTML của Google/Bing/DDG/Yahoo/Mojeek vì các trang đó không gửi header `CORS` (`Access-Control-Allow-Origin`). Các API thật (Serper, GitHub, Gemini…) thì cho phép CORS nên chạy trực tiếp. Với các engine HTML, bạn phải nhập một **CORS Proxy URL** công khai (ví dụ `https://corsproxy.io/?url=` hoặc `https://api.allorigins.win/raw?url=`) — proxy sẽ trung chuyển request giúp bạn. Nếu chưa nhập proxy, các engine đó sẽ bị **bỏ qua** với log `bỏ qua: cần CORS proxy` (không bao giờ bịa kết quả).

### Giới hạn nền tảng (so với bản Windows gốc)

| Tính năng bản Windows | Bản web tĩnh | Lý do |
|---|---|---|
| Lưu key bằng DPAPI (mã hóa hệ thống) | Base64 obfuscate trong localStorage | Trình duyệt không có DPAPI |
| Bing/DDG/Yahoo/Brave/Mojeek fetch trực tiếp | Cần CORS proxy do người dùng cung cấp, hoặc bị bỏ qua | Chính sách CORS của trình duyệt |
| Mở cửa sổ **Ẩn danh** (Incognito) | **Đã bỏ** | JS không thể mở cửa sổ incognito |
| Đọc thông tin RAM hệ thống | Chỉ hiện nếu `navigator.deviceMemory` có (Chrome/Edge); ẩn trên trình khác | Sandbox của trình duyệt |
| Mở hàng loạt tab không giới hạn | Trình duyệt có thể chặn pop-up; >15 tab sẽ hỏi xác nhận | Pop-up blocker |
| Gemini 2.5 Flash / Google Translate | OK — cả hai đều cho CORS (Google Translate có thể bị rate-limit) | — |

### Bảo mật — Card Guard
Trước khi sinh bất kỳ truy vấn nào, tool quét các chuỗi 13–19 chữ số (cho phép space/dấu gạch) và **chặn bằng hộp thoại** nếu phát hiện số thẻ thanh toán hợp lệ theo chuẩn Luhn (Visa/Mastercard/JCB) — tránh việc bạn vô tình tự làm lộ số thẻ qua log của bên thứ ba.

### Kiểm tra lộ CCCD & Multi-Search Engine — English

Inspired by the **Ketxu's Tools** OSINT utility by @Kỹ sư Méo — a from-scratch static web rebuild, no official affiliation.

A **static** single-page site (plain HTML + vanilla JS, no framework/build/CDN) that checks whether your own personal data (Vietnamese national ID "CCCD", phone, name, email, any keyword) is publicly exposed online.

- **Tab 1 — Auto Scan**: calls search APIs (Google via Serper.dev, Yandex via SerpApi, GitHub Code, Ahmia dark-web) and HTML search engines (Bing/Brave/DDG/Mojeek/Yahoo — only through a user-supplied CORS proxy), dedupes URLs, filters junk, grades risk 1–4 with colors, keeps a scan history in `localStorage`.
- **Tab 2 — Manual Link Generation**: builds query URLs for **40 global search engines** with your chosen dork scopes (filetype:, site:google-drive, pastebin, telegram…). No API keys. Double-click a URL to open; right-click a row to select it; batch-open with per-engine delay.

**Usage:** open `index.html` (or GitHub Pages / `python3 -m http.server`). Enter your data; "Tìm chính xác" wraps values in quotes; CCCD input is masked (`031******154`) and unmasks only while focused. Enter API keys for Serper/SerpApi/GitHub (stored in *your* browser's localStorage, Base64-obfuscated — the browser has no DPAPI, so this is not strong encryption). HTML engines require a **CORS Proxy URL** (e.g. `https://corsproxy.io/?url=`) because those sites block direct browser `fetch()`; without a proxy they are skipped honestly ("bỏ qua: cần CORS proxy"), never faked.

**Platform limitations vs. the original Windows tool:** DPAPI key encryption → Base64; direct HTML-engine scraping → needs CORS proxy; incognito window opening → omitted (JS cannot); system RAM display → only via `navigator.deviceMemory` if available; mass tab opening → subject to the browser pop-up blocker (confirm above 15 tabs).

**Card Guard:** before generating any query, 13–19-digit Luhn-valid sequences are detected and blocked with a dialog, so you never leak your own payment card number into third-party search logs.
