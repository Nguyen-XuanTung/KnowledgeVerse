# Báo cáo kiểm thử phần mềm (Test Report)

Báo cáo ghi nhận kết quả thực tế từ các bộ kiểm thử chạy trên phiên bản KnowledgeVerse v1.0.

## 1. Kiểm thử học liệu và toàn vẹn dữ liệu (`npm run content:validate`)

- **Schema & Referential Integrity (`scripts/validate-content.ts`)**: Đạt (0 lỗi) trên 24 lĩnh vực, 240 nhánh, 264 bài học (gồm 24 bài chuyên sâu), 576 câu hỏi kiểm tra, 300 bài hiểu lầm, 40 dòng thời gian, 30 bản đồ, 55 tài nguyên hình ảnh và 72 video. Đồ thị tiên quyết không có vòng lặp.
- **Anti-Slop Check (`scripts/validate-anti-slop.ts`)**: Đạt (0 lỗi) trên toàn bộ học liệu và tài liệu Markdown.
- **Uniqueness Check (`scripts/validate-uniqueness.ts`)**: Đạt (0 cặp bài học trùng lặp ngữ nghĩa vượt ngưỡng Jaccard 4-gram 0,35; 0 ảnh chụp trùng perceptual hash).

## 2. Kiểm thử đơn vị (`npm run test:unit`)

- `tests/unit/domain.test.ts`: 8/8 test đạt (chuẩn hóa tiếng Việt có/không dấu, đồng nghĩa tiếng Anh và dung sai lỗi chính tả 1 ký tự; kiểm tra vòng lặp DAG đồ thị tri thức và tìm đường; gợi ý Daily Discovery đa lĩnh vực và loại trừ chủ đề ẩn; chấm điểm quiz điền từ, SRS SM-2 và 5 bậc thành thạo; chuẩn hóa niên đại vũ trụ/TCN; hợp nhất đồng bộ LWW và schema backup).
- `tests/unit/simulations.test.ts`: 2/2 test đạt (chạy toàn bộ 60 mô phỏng không phát sinh `NaN` hay lỗi; kiểm chứng đáp án giải tích cho Định luật Ohm, Giãn nở thời gian tại `0,866c`, Phản xạ toàn phần Snell, Nghịch lý sinh nhật tại `n = 23` đạt `50,73%` và lặp lại đúng theo random seed, Lãi kép, Phương trình Fisher `MV = PY`, Hệ nhị phân 8-bit và Cổng logic XOR).

## 3. Kiểm thử tích hợp Backend Worker (`npm run test:integration`)

- `tests/integration/worker.test.ts`: 3/3 test đạt sử dụng Hono Worker app cùng mock D1 prepared statement:
  1. Chế độ khách (fail-closed) khi thiếu `AUTH_SECRET`: `/api/v1/health` và `/api/v1/auth/session` trả 200 ở chế độ cục bộ; `/api/v1/sync/items` từ chối an toàn với mã `503 CLOUD_AUTH_NOT_CONFIGURED`.
  2. Xác thực PBKDF2-SHA256, bắt buộc `X-CSRF-Token` và cô lập dữ liệu tuyệt đối giữa tài khoản Alice và Bob.
  3. Giới hạn tần suất (rate limiting) cho endpoint báo lỗi ẩn danh `/api/v1/reports` (chặn request thứ 11 bằng mã `429`).

## 4. Kiểm thử End-to-End và Trợ năng (`npm run test:e2e`)

- Chạy trên 3 cấu hình trình duyệt Playwright: `chromium-desktop`, `firefox-desktop` và `webkit-mobile`.
- Tổng số ca kiểm thử: **21/21 đạt** (7 kịch bản x 3 trình duyệt):
  - Trang chủ Daily Discovery, đổi quỹ thời gian, mở bài đọc, đổi chế độ đọc chuyên sâu, đổi cỡ chữ XL, phóng to ảnh lightbox, lưu bài, ghi chú và tải gói offline.
  - Xác minh cơ chế click-to-load `youtube-nocookie.com` (chỉ tải iframe sau khi bấm xem) và phản hồi quiz tức thì.
  - Chạy mô phỏng Nghịch lý sinh nhật (`50.73 %` -> `97.04 %`) và đặt lại mặc định.
  - Tìm kiếm tiếng Việt không dấu (`ho den`) và từ khóa tiếng Anh (`time dilation`).
  - Khám phá Knowledge Graph, Cỗ máy thời gian, Bản đồ chủ quyền Việt Nam (hiển thị Hoàng Sa và Trường Sa), Hiểu lầm và Câu hỏi lớn.
  - Kiểm tra tràn ngang tại các kích thước `320px`, `360px`, `375px`, `390px`, `430px`, `844x390` (ngang), `768px`, `1024px`, `1440px`, đổi Dark Mode và xuất/nhập khôi phục sao lưu JSON.
  - Kiểm tra trợ năng tự động `@axe-core/playwright` trên trang chủ (0 vi phạm).
- **Giới hạn đã biết**: Cấu hình `webkit-mobile` là trình duyệt WebKit mô phỏng trên Windows, không thay thế kiểm thử trên phần cứng iPhone vật lý.
