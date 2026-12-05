# Báo cáo kiểm thử phần mềm (Test Report)

Báo cáo ghi nhận kết quả thực tế từ các bộ kiểm thử chạy trên KnowledgeVerse v1.2 (`npm run typecheck`, `npm run lint`, `npm run content:validate`, `npm run test:unit`, `npm run test:integration`, `npm run test:e2e`, `npm audit`).

## 1. Kiểm thử học liệu và toàn vẹn dữ liệu (`npm run content:validate`)

- **Schema & Referential Integrity (`scripts/validate-content.ts`)**: Đạt (0 lỗi) trên 24 lĩnh vực, 240 nhánh, 720 bài học xuất bản (600 bài khám phá, 120 bài chuyên sâu Deep Dive), 1.800 câu hỏi kiểm tra có phản hồi 5 phần và giải thích cho từng phương án nhiễu, 300 bài hiểu lầm, 40 dòng thời gian, 30 bản đồ, 172 tài nguyên hình ảnh (`verified_semantic`: 93 ảnh tư liệu, 8 sơ đồ raster, 71 sơ đồ SVG tiếng Việt) và 207 video YouTube khả dụng (20 tiếng Việt, 187 tiếng Anh; phụ đề tiếng Việt xác minh trung thực: 72 thủ công, 18 tự động, 115 dịch tự động, 2 không có). Đồ thị tiên quyết không có vòng lặp, mọi nguồn đều trỏ tới tài liệu/chương/bảng dữ liệu cụ thể, và toàn bộ bài học ở `dom-06`, `dom-07`, `dom-08`, `dom-17` đều có `cautionNotice`.
- **Anti-Slop Check (`scripts/validate-anti-slop.ts`)**: Đạt (0 lỗi) trên toàn bộ học liệu JSON và các tài liệu Markdown.
- **Uniqueness Check (`scripts/validate-uniqueness.ts`)**: Đạt (0 lỗi) trên toàn bộ 720 bài học và 172 tài nguyên hình ảnh.

## 2. Kiểm tra kiểu tĩnh, Lint và Bảo mật phụ thuộc

- **TypeScript (`npm run typecheck`)**: Đạt (`tsc --noEmit`, 0 lỗi).
- **ESLint (`npm run lint`)**: Đạt (`eslint src worker scripts tests`, 0 lỗi).
- **npm audit (`npm audit --omit=dev` và `npm audit`)**: Đạt (0 lỗ hổng bảo mật trên toàn cây phụ thuộc; `zod` 4.6.7, `katex` 0.19.1, `vitest` 5.1.2).

## 3. Kiểm thử đơn vị (`npm run test:unit`)

Tổng **3/3 tệp, 16/16 ca kiểm thử đạt**:

- `tests/unit/domain.test.ts` (**9/9 đạt**): chuẩn hóa tiếng Việt có/không dấu, đồng nghĩa tiếng Anh và dung sai lỗi chính tả 1 ký tự; kiểm tra vòng lặp DAG đồ thị tri thức và tìm đường; gợi ý Daily Discovery đa lĩnh vực và loại trừ chủ đề ẩn; chấm điểm quiz điền từ, SRS SM-2 và 5 bậc thành thạo; chuẩn hóa niên đại vũ trụ/TCN; hợp nhất đồng bộ LWW, bảo toàn ghi chú chỉnh sửa đồng thời từ hai thiết bị (`[Bản ghi thiết bị khác]`) và schema backup.
- `tests/unit/security.test.ts` (**4/4 đạt**): bộ phân tích JSON có giới hạn `parseBoundedJson` (chặn payload quá kích thước `413`, chặn lồng sâu quá mức `400`, lọc khóa ô nhiễm prototype `__proto__` / `constructor`, chấp nhận payload sạch).
- `tests/unit/simulations.test.ts` (**3/3 đạt**): chạy toàn bộ 60 mô phỏng trên cả 3 mức biên tham số (mặc định, tối thiểu, tối đa) không phát sinh `NaN` hay lỗi; kiểm chứng đáp án giải tích cho Định luật Ohm (`sim-15`), Giãn nở thời gian tại `0,866025c` (`sim-06`), Phản xạ toàn phần Snell (`sim-12`), Nghịch lý sinh nhật tại `n = 23` đạt `50,73%` lặp lại đúng theo random seed (`sim-36`), Lãi kép (`sim-47`), Fisher `MV = PY` (`sim-48`), Hệ nhị phân 8-bit (`sim-53`), Cổng logic XOR (`sim-52`), cùng 6 mô hình định lượng nâng cao (`sim-09`, `sim-13`, `sim-22`, `sim-33`, `sim-45`, `sim-58`).

## 4. Kiểm thử tích hợp Backend Worker (`npm run test:integration`)

- `tests/integration/worker.test.ts`: **4/4 đạt** sử dụng Hono Worker app và D1 mock:
  1. Chế độ khách (fail-closed) khi thiếu `AUTH_SECRET`: `/api/v1/health` và `/api/v1/auth/session` trả 200 ở chế độ cục bộ; `/api/v1/sync/items` từ chối an toàn với mã `503 CLOUD_AUTH_NOT_CONFIGURED`.
  2. Xác thực PBKDF2-SHA256, bắt buộc `X-CSRF-Token`, đồng bộ hai thiết bị (`video_state` và ghi chú), và cô lập dữ liệu tuyệt đối giữa tài khoản Alice và Bob.
  3. Giới hạn tần suất (rate limiting) cho `/api/v1/reports` (chặn request thứ 11 bằng mã `429`), bảo vệ giới hạn kích thước sync (`413`), và kiểm tra hết hạn phiên đăng nhập D1.
  4. Luồng đăng ký thiết bị A, đăng nhập thiết bị B, chỉnh sửa đồng thời cùng ghi chú không mất dữ liệu, đăng xuất và từ chối `401` sau đăng xuất.

## 5. Kiểm thử End-to-End, PWA và Trợ năng (`npm run test:e2e`)

- Chạy trên 3 cấu hình trình duyệt Playwright: `chromium-desktop`, `firefox-desktop` và `webkit-mobile`.
- Tổng số ca kiểm thử: **36/36 đạt** (12 kịch bản x 3 trình duyệt: 7 kịch bản trong `app.spec.ts` và 5 kịch bản trong `pwa-upgrade.spec.ts`):
  - Trang chủ Daily Discovery, đọc bài, chế độ chuyên sâu, cỡ chữ XL, phóng to ảnh lightbox, bookmark, ghi chú, lưu offline.
  - Xác minh cơ chế click-to-load `youtube-nocookie.com` và phản hồi quiz tức thì (`role="radiogroup"`/`role="radio"`).
  - Chạy mô phỏng Nghịch lý sinh nhật (`50.73 %` sang `97.04 %`) và đặt lại mặc định.
  - Tìm kiếm tiếng Việt không dấu (`ho den`), tiếng Anh (`time dilation`), khám phá Knowledge Graph, Timelines, Bản đồ chủ quyền Việt Nam (Hoàng Sa, Trường Sa), Hiểu lầm và Câu hỏi lớn.
  - Nâng cấp PWA an toàn (`/version.json` trả `appVersion: "1.1.0"` cùng thống kê 720 bài học, bảo toàn tầng đọc `deep`, tỷ lệ cuộn `scrollRatio > 0,3`, dấu trang và ghi chú ngoại tuyến qua chu kỳ tải lại và mở lại từ LifeHub).
  - Không tràn ngang tại mọi kích thước di động (`320px`, `375px`, `430px`) trên trang chủ, bài học có công thức KaTeX, phòng thí nghiệm tương tác và trang video; đổi Dark Mode; xuất/nhập JSON backup; kiểm tra trợ năng `@axe-core/playwright` (0 vi phạm).
- **Giới hạn đã biết**: Cấu hình `webkit-mobile` là trình duyệt WebKit mô phỏng trên Windows, không thay thế kiểm thử trên phần cứng iPhone vật lý.

## 6. Kiểm thử xác minh trên Production trực tuyến (`https://knowledgeverse.hanpath.workers.dev`)

- `GET /version.json` trả 200 cùng thống kê `720` bài học, `1.800` câu hỏi, `172` tài nguyên hình ảnh và `207` video; `GET /api/v1/health` trả `ok: true` và `cloudAuthConfigured: true`.
- `GET /api/v1/sync/items` khi chưa đăng nhập trả `401`; chế độ khách trên trình duyệt hoạt động đầy đủ và không gửi yêu cầu `/api/*` thừa nhờ cờ `kv_cloud_active`.
- Kiểm chứng xác thực hai phiên, hợp nhất ghi chú chỉnh sửa đồng thời bảo toàn nội dung từ cả hai thiết bị, duy trì dữ liệu qua lần `npx wrangler deploy` trực tiếp, vô hiệu hóa `401` sau `/api/v1/auth/logout`, xóa sạch tài khoản thử nghiệm qua `DELETE /api/v1/account` và xác nhận D1 `knowledgeverse-db` có `user_count = 0`.
- Chạy `tests/e2e/pwa-upgrade.spec.ts` trực tiếp trên `https://knowledgeverse.hanpath.workers.dev` (`chromium-desktop` và `webkit-mobile`): **10/10 đạt** trong 12,9 giây với 0 lỗi tràn ngang từ `320px` đến `430px`.

