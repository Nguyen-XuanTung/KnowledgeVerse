# Báo cáo kiểm thử phần mềm (Test Report)

Báo cáo ghi nhận kết quả thực tế từ các bộ kiểm thử chạy trên KnowledgeVerse v1.2 (`npm run typecheck`, `npm run lint`, `npm run content:validate`, `npm run test:unit`, `npm run test:integration`, `npm run test:e2e`, `npm audit`).

## 1. Kiểm thử học liệu và toàn vẹn dữ liệu (`npm run content:validate`)

- **Schema & Referential Integrity (`scripts/validate-content.ts`)**: Đạt (0 lỗi) trên 24 lĩnh vực, 240 nhánh, 720 bài học nền xuất bản (600 bài khám phá, 120 bài chuyên sâu Deep Dive), 30 nhóm chủ đề What If?, 180 bài What If? xuất bản (kèm 900 câu hỏi dự phòng đã phân loại và 100 bộ sưu tập biên tập), 2.341 câu hỏi kiểm tra có phản hồi 5 phần (1.800 câu nền + 541 câu What If?), 300 bài hiểu lầm, 40 dòng thời gian, 30 bản đồ, 262 tài nguyên hình ảnh (`verified_semantic`: 93 ảnh tư liệu, 8 sơ đồ raster, 161 sơ đồ SVG tiếng Việt gồm 90 SVG mới cho What If?) và 244 video YouTube khả dụng (21 tiếng Việt, 223 tiếng Anh; phụ đề tiếng Việt xác minh trung thực: 83 thủ công, 20 tự động, 140 dịch tự động, 1 không có). Đồ thị tiên quyết không có vòng lặp, mọi nguồn đều trỏ tới tài liệu/chương/bảng dữ liệu cụ thể, và toàn bộ bài nhạy cảm (`dom-06`, `dom-07`, `dom-08`, `dom-17`, `wig-19`) đều có `cautionNotice`.
- **What If? Scientific & Math Check (`scripts/validate-what-if-math.ts`)**: Đạt (0 lỗi) trên 180 bài What If? và 900 câu hỏi dự phòng (ràng buộc tham số, công thức, kịch bản thay thế Loại E, liên kết kiến thức nền).
- **Anti-Slop Check (`scripts/validate-anti-slop.ts`)**: Đạt (0 lỗi) trên toàn bộ học liệu JSON và các tài liệu Markdown.
- **Uniqueness Check (`scripts/validate-uniqueness.ts`)**: Đạt (0 lỗi) trên toàn bộ 720 bài học nền, 180 bài What If? và 262 tài nguyên hình ảnh (kiểm tra trùng lặp 4-gram Jaccard chéo bài và giữa các lớp đọc).

## 2. Kiểm tra kiểu tĩnh, Lint và Bảo mật phụ thuộc

- **TypeScript (`npm run typecheck`)**: Đạt (`tsc --noEmit`, 0 lỗi).
- **ESLint (`npm run lint`)**: Đạt (`eslint src worker scripts tests`, 0 lỗi).
- **npm audit (`npm audit --omit=dev` và `npm audit`)**: Đạt (0 lỗ hổng bảo mật trên toàn cây phụ thuộc; `zod` 4.6.7, `katex` 0.19.1, `vitest` 5.1.2).

## 3. Kiểm thử đơn vị (`npm run test:unit`)

Tổng **5/5 tệp, 24/24 ca kiểm thử đạt**:

- `tests/unit/domain.test.ts` (**9/9 đạt**): chuẩn hóa tiếng Việt có/không dấu, đồng nghĩa tiếng Anh và dung sai lỗi chính tả 1 ký tự; kiểm tra vòng lặp DAG đồ thị tri thức và tìm đường; gợi ý Daily Discovery đa lĩnh vực và loại trừ chủ đề ẩn; chấm điểm quiz điền từ, SRS SM-2 và 5 bậc thành thạo; chuẩn hóa niên đại vũ trụ/TCN; hợp nhất đồng bộ LWW, bảo toàn ghi chú chỉnh sửa đồng thời từ hai thiết bị (`[Bản ghi thiết bị khác]`) và schema backup.
- `tests/unit/security.test.ts` (**4/4 đạt**): bộ phân tích JSON có giới hạn `parseBoundedJson` (chặn payload quá kích thước `413`, chặn lồng sâu quá mức `400`, lọc khóa ô nhiễm prototype `__proto__` / `constructor`, chấp nhận payload sạch).
- `tests/unit/simulations.test.ts` (**3/3 đạt**): chạy toàn bộ 90 mô phỏng (60 phòng thí nghiệm nền + 30 mô phỏng What If?) trên cả 3 mức biên tham số (mặc định, tối thiểu, tối đa) không phát sinh `NaN` hay lỗi; kiểm chứng đáp án giải tích cho các mô hình vật lý, toán học, kinh tế, AI nền và What If? (`sim-wi-01`, `sim-wi-06`, `sim-wi-17`, `sim-wi-20`, `sim-wi-21`).
- `tests/unit/readingState.test.ts` (**5/5 đạt**): kiểm chứng suy luận loại nội dung (`what_if`, `deep_dive`, `lesson`, `myth`, `big_question`), chuyển trạng thái `unread -> in_progress -> read`, ngưỡng tự đánh dấu đã đọc (`scrollRatio >= 0.85` và `activeSeconds >= 25`), bảo toàn trạng thái bỏ đánh dấu thủ công (`statusOrigin: 'manual'`, `manualStatusAt`), đếm lượt đọc lại sau 30 phút, tính thống kê tổng quan và hợp nhất xung đột đồng bộ đa thiết bị (`mergeSyncRecords` ưu tiên thao tác thủ công mới hơn trong khi bảo toàn `activeSeconds` lớn nhất).
- `tests/unit/whatIf.test.ts` (**3/3 đạt**): kiểm chứng toàn bộ 8 bộ tính toán tương tác (`evaluateWhatIfPreset`), tìm kiếm tiếng Việt không dấu kết hợp lọc `readingStatus` trên `KnowledgeSearchIndex`, và `pickRandomContent` (lặp lại theo seed, lọc `what_if_only`/`under_5min`, loại trừ chủ đề ẩn và báo hết kho chưa đọc `poolExhausted`).

## 4. Kiểm thử tích hợp Backend Worker (`npm run test:integration`)

- `tests/integration/worker.test.ts`: **5/5 đạt** sử dụng Hono Worker app và D1 mock:
  1. Chế độ khách (fail-closed) khi thiếu `AUTH_SECRET`: `/api/v1/health` và `/api/v1/auth/session` trả 200 ở chế độ cục bộ; `/api/v1/sync/items` từ chối an toàn với mã `503 CLOUD_AUTH_NOT_CONFIGURED`.
  2. Xác thực PBKDF2-SHA256, bắt buộc `X-CSRF-Token`, đồng bộ hai thiết bị (`video_state` và ghi chú), và cô lập dữ liệu tuyệt đối giữa tài khoản Alice và Bob.
  3. Giới hạn tần suất (rate limiting) cho `/api/v1/reports` (chặn request thứ 11 bằng mã `429`), bảo vệ giới hạn kích thước sync (`413`), và kiểm tra hết hạn phiên đăng nhập D1.
  4. Luồng đăng ký thiết bị A, đăng nhập thiết bị B, chỉnh sửa đồng thời cùng ghi chú không mất dữ liệu, đăng xuất và từ chối `401` sau đăng xuất.
  5. Đồng bộ tiến độ What If? mở rộng (`contentType: 'what_if'`, `readingStatus`, `statusOrigin: 'manual'`, `manualStatusAt`, `readAgain`, `favorite`, `activeSeconds`, `contentRevision`), dấu trang `what_if`, và báo cáo `targetType: 'what_if'` trên `/api/v1/reports`.

## 5. Kiểm thử End-to-End, PWA và Trợ năng (`npm run test:e2e`)

- Chạy trên 3 cấu hình trình duyệt Playwright: `chromium-desktop`, `firefox-desktop` và `webkit-mobile`.
- Tổng số ca kiểm thử: **45/45 đạt** (15 kịch bản x 3 trình duyệt: 7 kịch bản trong `app.spec.ts`, 5 kịch bản trong `pwa-upgrade.spec.ts`, 3 kịch bản trong `what-if.spec.ts`):
  - Trang chủ 4 tab (`Hôm nay`, `Khám phá`, `Nếu như`, `Thư viện`), đọc bài nền, chế độ chuyên sâu, cỡ chữ XL, phóng to ảnh lightbox, bookmark, ghi chú, lưu offline.
  - Trung tâm `Nếu như... (What If?)`: 180 bài, 30 chủ đề, 100 bộ sưu tập biên tập, tìm kiếm không dấu (`nhay cung luc`), mở bộ sưu tập kèm bài nền liên kết, nút `Câu hỏi ngẫu nhiên`.
  - Trình đọc What If? (`wi-01-001`): giả định phân tích, thanh trượt `CalculationBlock` cập nhật tức thì, chuyển lớp `Chuyên sâu`, nền `Dịu mắt` (`sepia`), chế độ `Chỉ đọc` (`zen-mode`), phóng to sơ đồ SVG, video `youtube-nocookie.com` click-to-load, mô phỏng `sim-wi-01`, quiz 5 phần, đánh dấu đã đọc / bỏ đánh dấu / muốn đọc lại phản ánh tức thì ở Thư viện cá nhân.
  - Nâng cấp PWA an toàn (`/version.json` trả `appVersion: "1.2.0"` với `720` bài nền, `180` bài What If?, `90` mô phỏng, `100` bộ sưu tập), bảo toàn tầng đọc `deep`, tỷ lệ cuộn `scrollRatio > 0,3`, dấu trang và ghi chú ngoại tuyến qua chu kỳ tải lại và mở lại từ LifeHub.
  - Không tràn ngang tại mọi kích thước di động (`320px`, `360px`, `375px`, `390px`, `430px`) trên trang chủ, bài học công thức KaTeX, phòng thí nghiệm, `/what-if` và `/what-if/:slug`; Dark Mode; xuất/nhập JSON backup; kiểm tra trợ năng `@axe-core/playwright` (0 vi phạm).
- **Giới hạn đã biết**: Cấu hình `webkit-mobile` là trình duyệt WebKit mô phỏng trên Windows, không thay thế kiểm thử trên phần cứng iPhone vật lý.

## 6. Kiểm thử xác minh trên Production trực tuyến (`https://knowledgeverse.hanpath.workers.dev`)

- `GET /version.json` trả mã `200` với `appVersion: "1.2.0"`, `contentVersion: "cfb5d67eb2d3"`, thống kê `720` bài học nền, `180` bài What If?, `100` bộ sưu tập biên tập, `1.800` câu hỏi nền, `541` câu hỏi What If?, `262` tài nguyên hình ảnh, `244` video và `90` mô phỏng; `GET /api/v1/health` trả `ok: true` và `cloudAuthConfigured: true`.
- `GET /api/v1/sync/items` khi chưa đăng nhập trả `401`; chế độ khách trên trình duyệt hoạt động đầy đủ và không gửi yêu cầu `/api/*` thừa nhờ cờ `kv_cloud_active`.
- Kiểm chứng xác thực hai phiên (`Session A` đăng ký, `Session B` đăng nhập lại), đẩy tiến độ `wi-01-001`, dấu trang `what_if` và ghi chú, kiểm chứng hợp nhất ghi chú đồng thời kết hợp ưu tiên bỏ đánh dấu đã đọc thủ công (`manualStatusAt`), vô hiệu hóa `401` sau `POST /api/v1/auth/logout`, xóa sạch tài khoản thử nghiệm qua `DELETE /api/v1/account`, và xác nhận D1 `knowledgeverse-db` có `user_count = 0`, `session_count = 0`, `sync_count = 0`.
- Chạy `tests/e2e/what-if.spec.ts` và `tests/e2e/pwa-upgrade.spec.ts` trực tiếp trên `https://knowledgeverse.hanpath.workers.dev` (`chromium-desktop` và `webkit-mobile`): **16/16 ca đạt** trong `44,2 giây` với 0 lỗi tràn ngang từ `320px` đến `430px` và 0 vi phạm trợ năng `axe-core`.
