# Báo cáo phát hành KnowledgeVerse v1.0

## 1. Địa chỉ vận hành và mã nguồn

- Phiên bản production (Cloudflare Workers Free + Static Assets + D1): https://knowledgeverse.hanpath.workers.dev
- Kho mã nguồn chính thức: https://github.com/Nguyen-XuanTung/KnowledgeVerse.git (nhánh `main`, thẻ phát hành `v1.0.0`)

## 2. Quy mô học liệu và tính năng đã kiểm chứng trong v1.0

- **Hệ thống phân loại tri thức**: 24 lĩnh vực, 240 nhánh kiến thức, 72 lộ trình học có cấu trúc, đồ thị tri thức 648 khái niệm với 1.401 liên kết (DAG không vòng lặp).
- **Bài học độc lập**: 264 bài học đã xuất bản (bao phủ 240 nhánh và 24 bài chuyên sâu Deep Dive), 0 bài nháp, vượt qua kiểm tra Jaccard 4-gram và quy chuẩn chống AI slop (0 lỗi).
- **Kiểm tra hiểu biết và phản biện**: 576 câu hỏi trắc nghiệm và điền khuyết gắn căn cứ, 300 phân tích Hiểu lầm và Sự thật, 30 Câu hỏi lớn.
- **Khám phá trực quan và tương tác**: 40 dòng thời gian, 30 bản đồ chuyên đề (hiển thị đầy đủ đất liền hình chữ S, Quần đảo Hoàng Sa, Quần đảo Trường Sa và Biển Đông), 60 phòng thí nghiệm khoa học tương tác (41 mô hình định lượng, 19 mô hình minh họa cơ chế).
- **Tư liệu và nguồn học thuật**: 32 nguồn học thuật chính thức, 578 tuyên bố đã đối chiếu nguồn, 55 tài nguyên hình ảnh duy nhất (31 ảnh tư liệu mở đã kiểm định kích thước/hash, 24 sơ đồ vector SVG nguyên bản) và 72 video đã xác minh tồn tại qua oEmbed trên kênh `youtube-nocookie.com`.

## 3. Kết quả kiểm thử trước khi phát hành

- `npm run typecheck` và `npm run lint`: 0 lỗi.
- `npm run content:validate`: 0 lỗi toàn vẹn dữ liệu, 0 lỗi chống AI slop, 0 cặp bài trùng lặp.
- `npm run test:unit`: 2 tệp, 10/10 ca kiểm thử đạt.
- `npm run test:integration`: 1 tệp, 3/3 ca kiểm thử Worker D1 đạt.
- `npm run test:e2e`: 21/21 ca kiểm thử Playwright đạt trên Chromium Desktop, Firefox Desktop và WebKit Mobile (gồm kiểm tra trợ năng `axe-core` 0 vi phạm).
- Kiểm thử production trực tiếp trên `https://knowledgeverse.hanpath.workers.dev`: `/` và `/lesson/les-02-01` (tải trực tiếp và tải lại trang) trả HTTP 200 kèm header CSP, `/labs/sim-36` và `/maps?id=map-17` hiển thị đúng, `/api/v1/health` trả 200, `/api/v1/sync/items` đóng an toàn `503 CLOUD_AUTH_NOT_CONFIGURED`, 0 lỗi console và 0 request `localhost`.

## 4. Phạm vi phát hành v1.0 và giới hạn minh bạch

- Kho học liệu v1.0 phát hành 264 bài học biên soạn độc lập, 576 câu hỏi, 55 tài nguyên hình ảnh và 72 video thay vì sinh nội dung lặp mẫu với số lượng lớn; kiến trúc phân mảnh theo lĩnh vực cho phép mở rộng lên hàng nghìn bài học mà không tăng kích thước bundle khởi tạo.
- Chưa có chuyên gia con người ký duyệt ngoài quy trình tự động; tất cả bản ghi giữ trung thực số lượng `human_reviewed: 0`.
- Trạng thái phụ đề của 72 video được đánh dấu `unverified` do chưa truy vấn từng luồng phụ đề YouTube bằng API riêng.
- Kiểm thử di động WebKit thực hiện qua giả lập `webkit-mobile` trên Windows, chưa đo trực tiếp trên phần cứng iPhone vật lý.
- Tính năng đồng bộ đám mây khóa an toàn (HTTP 503) cho tới khi người vận hành cấu hình biến bí mật `AUTH_SECRET` qua Wrangler secret.
