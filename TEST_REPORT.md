# Báo cáo kiểm thử phần mềm (Test Report)

Báo cáo ghi nhận kết quả thực tế từ các bộ kiểm thử chạy trên phiên bản KnowledgeVerse v1.1 (`npm run typecheck`, `npm run lint`, `npm run content:validate`, `npm run test:unit`, `npm run test:integration`, `npm run test:e2e`, `npm audit`).

## 1. Kiểm thử học liệu và toàn vẹn dữ liệu (`npm run content:validate`)

- **Schema & Referential Integrity (`scripts/validate-content.ts`)**: Đạt (0 lỗi) trên 24 lĩnh vực, 240 nhánh, 576 bài học xuất bản (480 bài khám phá, 96 bài chuyên sâu Deep Dive), 1.200 câu hỏi kiểm tra, 300 bài hiểu lầm, 40 dòng thời gian, 30 bản đồ, 103 tài nguyên hình ảnh và 131 video. Đồ thị tiên quyết không có vòng lặp, mọi nguồn đều trỏ tới tài liệu/chương/bảng dữ liệu cụ thể, và toàn bộ bài học ở `dom-06`, `dom-07`, `dom-08`, `dom-17` đều có `cautionNotice`.
- **Anti-Slop Check (`scripts/validate-anti-slop.ts`)**: Đạt (0 lỗi) trên toàn bộ học liệu JSON và các tài liệu Markdown.
- **Uniqueness Check (`scripts/validate-uniqueness.ts`)**: Đạt (0 lỗi) trên toàn bộ 576 bài học (Jaccard 4-gram dưới ngưỡng 0,32 giữa các bài và dưới 0,45 giữa các tầng trong cùng bài) và 103 tài nguyên hình ảnh.

## 2. Kiểm tra kiểu tĩnh, Lint và Bảo mật phụ thuộc

- **TypeScript (`npm run typecheck`)**: Đạt (`tsc --noEmit`, 0 lỗi).
- **ESLint (`npm run lint`)**: Đạt (`eslint src worker scripts tests`, 0 lỗi).
- **npm audit (`npm audit --omit=dev` và `npm audit`)**: Đạt (0 lỗ hổng bảo mật trên toàn cây phụ thuộc; `zod` 4.6.7, `katex` 0.19.1, `vitest` 5.1.2).

## 3. Kiểm thử đơn vị (`npm run test:unit`)

Tổng **3/3 tệp, 15/15 ca kiểm thử đạt**:

- `tests/unit/domain.test.ts` (**8/8 đạt**): chuẩn hóa tiếng Việt có/không dấu, đồng nghĩa tiếng Anh và dung sai lỗi chính tả 1 ký tự; kiểm tra vòng lặp DAG đồ thị tri thức và tìm đường; gợi ý Daily Discovery đa lĩnh vực và loại trừ chủ đề ẩn; chấm điểm quiz điền từ, SRS SM-2 và 5 bậc thành thạo; chuẩn hóa niên đại vũ trụ/TCN; hợp nhất đồng bộ LWW và schema backup.
- `tests/unit/security.test.ts` (**4/4 đạt**): bộ phân tích JSON có giới hạn `parseBoundedJson` (chặn payload quá kích thước `413`, chặn lồng sâu quá mức `400`, lọc khóa ô nhiễm prototype `__proto__` / `constructor`, chấp nhận payload sạch).
- `tests/unit/simulations.test.ts` (**3/3 đạt**): chạy toàn bộ 60 mô phỏng trên cả 3 mức biên tham số (mặc định, tối thiểu, tối đa) không phát sinh `NaN` hay lỗi; kiểm chứng đáp án giải tích cho Định luật Ohm (`sim-15`), Giãn nở thời gian tại `0,866025c` (`sim-06`), Phản xạ toàn phần Snell (`sim-12`), Nghịch lý sinh nhật tại `n = 23` đạt `50,73%` lặp lại đúng theo random seed (`sim-36`), Lãi kép (`sim-47`), Fisher `MV = PY` (`sim-48`), Hệ nhị phân 8-bit (`sim-53`), Cổng logic XOR (`sim-52`), cùng 6 mô hình vừa nâng cấp (`sim-09` RK4/AGM phi tuyến, `sim-13` Kasten-Young 450/550/650 nm, `sim-22` Clausius-Clapeyron, `sim-33` Stommel AMOC, `sim-45` Tit-for-Tat hai chiều, `sim-58` Perceptron 1 lớp <=75% vs MLP 100% trên XOR).

## 4. Kiểm thử tích hợp Backend Worker (`npm run test:integration`)

- `tests/integration/worker.test.ts`: **3/3 đạt** sử dụng Hono Worker app và D1 mock:
  1. Chế độ khách (fail-closed) khi thiếu `AUTH_SECRET`: `/api/v1/health` và `/api/v1/auth/session` trả 200 ở chế độ cục bộ; `/api/v1/sync/items` từ chối an toàn với mã `503 CLOUD_AUTH_NOT_CONFIGURED`.
  2. Xác thực PBKDF2-SHA256, bắt buộc `X-CSRF-Token`, đồng bộ hai thiết bị (`video_state` và ghi chú), và cô lập dữ liệu tuyệt đối giữa tài khoản Alice và Bob.
  3. Giới hạn tần suất (rate limiting) cho `/api/v1/reports` (chặn request thứ 11 bằng mã `429`), bảo vệ giới hạn kích thước sync (`413`), và kiểm tra hết hạn phiên đăng nhập D1.

## 5. Kiểm thử End-to-End, PWA và Trợ năng (`npm run test:e2e`)

- Chạy trên 3 cấu hình trình duyệt Playwright: `chromium-desktop`, `firefox-desktop` và `webkit-mobile`.
- Tổng số ca kiểm thử: **33/33 đạt** (11 kịch bản x 3 trình duyệt: 7 kịch bản trong `app.spec.ts` và 4 kịch bản trong `pwa-upgrade.spec.ts`):
  - Trang chủ Daily Discovery, đọc bài, chế độ chuyên sâu, cỡ chữ XL, phóng to ảnh lightbox, bookmark, ghi chú, lưu offline.
  - Xác minh cơ chế click-to-load `youtube-nocookie.com` và phản hồi quiz tức thì.
  - Chạy mô phỏng Nghịch lý sinh nhật (`50.73 %` -> `97.04 %`) và đặt lại mặc định.
  - Tìm kiếm tiếng Việt không dấu (`ho den`), tiếng Anh (`time dilation`), khám phá Knowledge Graph, Timelines, Bản đồ chủ quyền Việt Nam (Hoàng Sa, Trường Sa), Hiểu lầm và Câu hỏi lớn.
  - Nâng cấp PWA an toàn (`/version.json` trả `appVersion: "1.1.0"`, bảo toàn hoàn toàn dấu trang và ghi chú trong IndexedDB qua chu kỳ tải lại phiên bản mới, hiển thị banner thông báo cập nhật).
  - Không tràn ngang tại mọi kích thước di động (`320px`, `375px`, `430px`) trên trang chủ, bài học có công thức KaTeX, phòng thí nghiệm tương tác và trang video; đổi Dark Mode; xuất/nhập JSON backup; kiểm tra trợ năng `@axe-core/playwright` (0 vi phạm).
- **Giới hạn đã biết**: Cấu hình `webkit-mobile` là trình duyệt WebKit mô phỏng trên Windows, không thay thế kiểm thử trên phần cứng iPhone vật lý.
