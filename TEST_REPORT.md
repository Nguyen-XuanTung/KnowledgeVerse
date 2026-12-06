# Báo cáo kiểm thử phần mềm (Test Report)

Báo cáo ghi nhận kết quả thực tế từ các bộ kiểm thử chạy trên KnowledgeVerse v1.3.0 Mốc 7 (`npm run typecheck`, `npm run lint`, `npm run content:validate`, `npm run test:unit`, `npm run test:integration`, Playwright E2E).

## 1. Kiểm thử học liệu và toàn vẹn dữ liệu (`npm run content:validate`)

- **Schema & Referential Integrity (`scripts/validate-content.ts`)**: Đạt (0 lỗi) trên 24 lĩnh vực, 240 nhánh, 720 bài học nền xuất bản (600 bài khám phá, 120 bài chuyên sâu Deep Dive), 30 nhóm chủ đề What If?, 2.100 bài What If? xuất bản (kèm 5.000 câu hỏi dự phòng đã phân loại và 100 bộ sưu tập biên tập), 8.101 câu hỏi kiểm tra có phản hồi 5 phần (1.800 câu nền + 6.301 câu What If?), 300 bài hiểu lầm, 40 dòng thời gian, 30 bản đồ, 472 tài nguyên hình ảnh (`verified_semantic`: 93 ảnh tư liệu, 8 sơ đồ raster, 371 sơ đồ SVG tiếng Việt gồm 270 SVG mới cho What If? + 30 minh họa comic + sơ đồ nền) và 612 video YouTube khả dụng (25 tiếng Việt, 587 tiếng Anh; phụ đề tiếng Việt xác minh trung thực: 168 thủ công, 25 tự động, 412 dịch tự động, 7 không có, 0 chưa kiểm chứng). Đồ thị tiên quyết không có vòng lặp, mọi nguồn đều trỏ tới tài liệu/chương/bảng dữ liệu cụ thể (350 nguồn, 5.691 tuyên bố, 0 `human_reviewed`), và toàn bộ bài nhạy cảm (`dom-06`, `dom-07`, `dom-08`, `dom-17`, `wig-19` và các bài cảnh báo hóa/nhiệt/sinh học/an toàn) đều có `cautionNotice`.
- **What If? Scientific & Math Check (`scripts/validate-what-if-math.ts`)**: Đạt (0 lỗi) trên 2.100 bài What If? và 5.000 câu hỏi dự phòng (ràng buộc tham số, công thức, kịch bản thay thế Loại E, liên kết kiến thức nền, cùng kiểm toán khoa học độc lập 300 bài Mốc 5 với 12 chỉnh sửa `3 P0 / 3 P1 / 6 P2`, 300 bài Mốc 6 với 21 chỉnh sửa độ chính xác `7 P0 / 9 P1 / 5 P2`, và 300 bài Mốc 7 với 9 chỉnh sửa `P0` tính toán/đơn vị/sơ đồ, bổ sung `cautionNotice`, hoán đổi 4 video thay thế xác minh HTTP 200 kèm gỡ ghép sai video/tài sản và 8 tinh chỉnh `P2` làm tròn/LaTeX).
- **Anti-Slop Check (`scripts/validate-anti-slop.ts`)**: Đạt (0 lỗi) trên toàn bộ học liệu JSON và các tài liệu Markdown.
- **Uniqueness Check (`scripts/validate-uniqueness.ts`)**: Đạt (0 lỗi) trên toàn bộ 720 bài học nền, 2.100 bài What If? và 472 tài nguyên hình ảnh (kiểm tra trùng lặp 4-gram Jaccard chéo bài và giữa các lớp đọc).

## 2. Kiểm tra kiểu tĩnh, Lint và Bảo mật phụ thuộc

- **TypeScript (`npm run typecheck`)**: Đạt (`tsc --noEmit`, 0 lỗi).
- **ESLint (`npm run lint`)**: Đạt (`eslint src worker scripts tests`, 0 lỗi).
- **npm audit (`npm audit --omit=dev`)**: Kiểm tra phụ thuộc runtime sạch lỗ hổng ở Mốc 2.

## 3. Kiểm thử đơn vị (`npm run test:unit`)

Tổng **5/5 tệp, 27/27 ca kiểm thử đạt**:

- `tests/unit/domain.test.ts` (**9/9 đạt**): chuẩn hóa tiếng Việt có/không dấu, đồng nghĩa tiếng Anh và dung sai lỗi chính tả 1 ký tự; kiểm tra vòng lặp DAG đồ thị tri thức và tìm đường; gợi ý Daily Discovery đa lĩnh vực và loại trừ chủ đề ẩn; chấm điểm quiz điền từ, SRS SM-2 và 5 bậc thành thạo; chuẩn hóa niên đại vũ trụ/TCN; hợp nhất đồng bộ LWW, bảo toàn ghi chú chỉnh sửa đồng thời từ hai thiết bị (`[Bản ghi thiết bị khác]`) và schema backup.
- `tests/unit/security.test.ts` (**4/4 đạt**): bộ phân tích JSON có giới hạn `parseBoundedJson` (chặn payload quá kích thước `413`, chặn lồng sâu quá mức `400`, lọc khóa ô nhiễm prototype `__proto__` / `constructor`, chấp nhận payload sạch).
- `tests/unit/simulations.test.ts` (**3/3 đạt**): chạy toàn bộ 160 mô phỏng (60 phòng thí nghiệm nền + 100 mô phỏng What If?) trên cả 3 mức biên tham số (mặc định, tối thiểu, tối đa) không phát sinh `NaN` hay lỗi; kiểm chứng đáp án giải tích cho các mô hình vật lý, toán học, kinh tế, AI nền và What If? (`sim-wi-01` đến `sim-wi-70`, cùng loạt kiểm chuẩn Mốc 3 `sim-wi-76`, `sim-wi-79`, `sim-wi-80`, `sim-wi-84`, `sim-wi-88`, `sim-wi-93`, `sim-wi-94`, `sim-wi-96`, `sim-wi-99`, `sim-wi-100`).
- `tests/unit/readingState.test.ts` (**6/6 đạt**): kiểm chứng suy luận loại nội dung (`what_if`, `deep_dive`, `lesson`, `myth`, `big_question`), chuyển trạng thái `unread -> in_progress -> read`, ngưỡng tự đánh dấu đã đọc (`scrollRatio >= 0.85` và `activeSeconds >= 25`), bảo toàn trạng thái bỏ đánh dấu thủ công (`statusOrigin: 'manual'`, `manualStatusAt`), bảo vệ `scrollRatio` khi nạp lại trang ở đầu cuộn, đếm lượt đọc lại sau 30 phút, tính thống kê tổng quan và hợp nhất xung đột đồng bộ đa thiết bị.
- `tests/unit/whatIf.test.ts` (**5/5 đạt**): kiểm chứng 8 bộ tính toán tương tác (`evaluateWhatIfPreset`, `computeCrowdJumpRecoil`, `computeLorentzGamma`), tìm kiếm tiếng Việt không dấu kết hợp lọc `readingStatus` trên `KnowledgeSearchIndex`, `pickRandomContent`, và bảo toàn tiến độ khi nhập/xuất tệp sao lưu JSON cá nhân.

## 4. Kiểm thử tích hợp Backend Worker (`npm run test:integration`)

- `tests/integration/worker.test.ts`: **5/5 đạt** sử dụng Hono Worker app và D1 mock:
  1. Chế độ khách (fail-closed) khi thiếu `AUTH_SECRET`: `/api/v1/health` và `/api/v1/auth/session` trả 200 ở chế độ cục bộ; `/api/v1/sync/items` từ chối an toàn với mã `503 CLOUD_AUTH_NOT_CONFIGURED`.
  2. Xác thực PBKDF2-SHA256, bắt buộc `X-CSRF-Token`, đồng bộ hai thiết bị (`video_state` và ghi chú), và cô lập dữ liệu tuyệt đối giữa tài khoản Alice và Bob.
  3. Giới hạn tần suất (rate limiting) cho `/api/v1/reports` (chặn request thứ 11 bằng mã `429`), bảo vệ giới hạn kích thước sync (`413`), và kiểm tra hết hạn phiên đăng nhập D1.
  4. Luồng đăng ký thiết bị A, đăng nhập thiết bị B, chỉnh sửa đồng thời cùng ghi chú không mất dữ liệu, đăng xuất và từ chối `401` sau đăng xuất.
  5. Đồng bộ tiến độ What If? mở rộng (`contentType: 'what_if'`, `readingStatus`, `statusOrigin: 'manual'`, `manualStatusAt`, `readAgain`, `favorite`, `activeSeconds`, `contentRevision`), dấu trang `what_if`, và báo cáo `targetType: 'what_if'` trên `/api/v1/reports`.

## 5. Kiểm thử End-to-End, PWA và Trợ năng

- Chạy trên 3 cấu hình trình duyệt Playwright: `chromium-desktop`, `firefox-desktop` và `webkit-mobile`.
- Tổng số ca kiểm thử vừa chạy toàn bộ trên bản dựng Mốc 7 (`app.spec.ts`, `what-if.spec.ts`, `personal-no-auth.spec.ts`, `pwa-upgrade.spec.ts`): **54/54 đạt** trong `1,5 phút` (18 kịch bản x 3 trình duyệt, 0 lỗi):
  - Chế độ đọc cá nhân không cần tài khoản (`personal-no-auth.spec.ts`): vào đọc ngay không có tường đăng nhập, 0 request `/api/v1/auth/*` hoặc `/api/v1/sync/*` khi dùng cục bộ, giữ nguyên trạng thái và Zen mode sau tải lại trang, xuất/nhập JSON backup hợp nhất an toàn không mất ghi chú, không lỗi hiển thị ở `375px`.
  - Trung tâm `Nếu như... (What If?)`: 2.100 bài xuất bản trên 30 chủ đề, 100 bộ sưu tập biên tập, tìm kiếm không dấu (`nhay cung luc`), mở bộ sưu tập kèm bài nền liên kết, nút `Câu hỏi ngẫu nhiên`.
  - Trình đọc What If? (`wi-01-001`) và bài học nền (`app.spec.ts`): giả định phân tích, thanh trượt `CalculationBlock` cập nhật tức thì, chuyển lớp `Chuyên sâu`, nền `Dịu mắt` (`sepia`), chế độ `Chỉ đọc` (`zen-mode`), phóng to sơ đồ SVG, video `youtube-nocookie.com` click-to-load, mô phỏng tương tác, quiz 5 phần, gói ngoại tuyến, Đồ thị Tri thức, Dòng thời gian, Bản đồ Việt Nam chủ quyền, Hiểu lầm, Câu hỏi lớn, đánh dấu đã đọc / bỏ đánh dấu / muốn đọc lại phản ánh tức thì ở Thư viện cá nhân.
  - Nâng cấp PWA an toàn (`/version.json` trả `appVersion: "1.3.0"` với `720` bài nền, `2.100` bài What If?, `160` mô phỏng, `100` bộ sưu tập, `612` video), bảo toàn tầng đọc `deep`, tỷ lệ cuộn `scrollRatio > 0,3`, dấu trang và ghi chú ngoại tuyến qua chu kỳ tải lại và mở lại từ LifeHub.
  - Không tràn ngang tại mọi kích thước di động (`320px`, `360px`, `375px`, `390px`, `430px`) trên trang chủ, bài học công thức KaTeX, phòng thí nghiệm, `/what-if` và `/what-if/:slug`; Dark Mode; kiểm tra trợ năng `@axe-core/playwright` (0 vi phạm).
- **Giới hạn đã biết**: Cấu hình `webkit-mobile` là trình duyệt WebKit mô phỏng trên Windows, không thay thế kiểm thử trên phần cứng iPhone vật lý.

## 6. Triển khai Production trực tuyến (`https://knowledgeverse.hanpath.workers.dev`)

- Bản triển khai Mốc 7 (`appVersion: "1.3.0"`, `contentVersion: "cd66be2253bb"`, `720` bài nền + `2.100` bài What If? + `612` video + `472` tài nguyên + `160` mô phỏng) được xác minh trực tiếp qua `/version.json` và `/api/v1/health` sau khi đẩy `npx wrangler deploy`.
