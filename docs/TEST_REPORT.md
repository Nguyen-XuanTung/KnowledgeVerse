# Báo cáo kiểm thử và thẩm định KnowledgeVerse 2.0

Ngày kiểm thử: `2026-12-07` trên nhánh `feat/knowledgeverse-2.0`.

## 1. Kết quả kiểm định tự động toàn bộ mã nguồn và học liệu

| Hạng mục kiểm định | Lệnh thực thi | Kết quả quan sát |
|---|---|---|
| Kiểm định học liệu v1 và v2 | `npm run content:validate` | Đạt (0 lỗi): 16 chuyên mục v2, 1.581 chủ đề backlog, 105 câu chuyện xuất bản, 10 tuyển tập, cùng toàn bộ 720 bài học v1, 2.100 What If, 300 hiểu lầm, 472 tài sản ảnh/sơ đồ và 0 cảnh báo anti-slop |
| Kiểm tra kiểu tĩnh TypeScript | `npm run typecheck` | Đạt (0 lỗi trên `src`, `worker`, `scripts`, `tests`) |
| Kiểm tra chuẩn mã ESLint | `npm run lint` | Đạt (0 lỗi, 0 cảnh báo) |
| Kiểm thử đơn vị & Worker D1 | `npm run test` (Vitest) | Đạt **7/7 tập tin, 37/37 ca kiểm thử** (`domain`, `readingState`, `security`, `simulations`, `whatIf`, `v2Engine`, `worker`) |
| Đóng gói sản xuất Vite & phân mảnh | `npm run build` | Đạt (3.69s), sinh **5.227** chỉ mục tìm kiếm (12 mảnh với `v2-1.json` đầu tiên), tổng **684** tệp trong `dist/client` (trong ngưỡng <= 5.000 của Cloudflare) |
| Kiểm thử trình duyệt E2E Desktop | `npx playwright test --project=chromium-desktop` | Đạt **20/20** ca kiểm thử (35.8s), gồm `app.spec.ts`, `personal-no-auth.spec.ts`, `pwa-upgrade.spec.ts`, `what-if.spec.ts`, `v2-experience.spec.ts`, `axe-core` WCAG 2.0 AA đạt 0 vi phạm và không tràn khung ở 320px/375px/390px/430px/1280px |
| Kiểm thử WebKit Mobile giả lập | `npx playwright test tests/e2e/v2-experience.spec.ts --project=webkit-mobile` | Đạt **2/2** ca kiểm thử (13.3s trên khung iPhone 13) |

## 2. Thẩm định biên tập độc lập và kiểm tra ảnh giao diện trực quan

- **Thẩm định biên tập & sự thật độc lập (tác nhân `research`)**: Đã rà soát toàn văn 27 câu chuyện mẫu phủ đủ 16 chuyên mục cùng kiểm tra tự động toàn bộ 105 câu chuyện. Các lỗi phát hiện và đã được chỉnh sửa hoàn tất trước khi đóng gói gồm:
  1. Sửa lỗi thoát ký tự `\t` trong công thức KaTeX của `st-017` (`$\\Lambda\\text{CDM}$`), xử lý an toàn ký hiệu `M87*` trong `RichTextRenderer.tsx` và định dạng `$r$` ở `st-100`, chuyển chỉ số `formulaLatex` ở `st-001` sang ASCII chuẩn cho KaTeX.
  2. Tách bạch lịch sử Voyager 1 và Voyager 2 ở `st-098`, phân tách rạch ròi danh hiệu thi Hương triều Lê (`Sinh đồ`, `Hương cống`) với triều Nguyễn từ 1828 (`Tú tài`, `Cử nhân`) cùng cập nhật 3 nguồn chính thức (UNESCO, Cục Di sản văn hóa, Văn Miếu) ở `st-047`.
  3. Chỉnh chi tiết thí nghiệm Loftus & Pickrell (1995) ở `st-011` (`bà cụ` thay vì `ông cụ`) và dẫn đúng mục 8.3 OpenStax, sửa đơn vị công suất ở `st-090`, chỉnh số lượng mục ở tiêu đề phụ `st-016` và `st-085`, chuẩn hóa cách gọi Goodyear ở `st-069` và xóa dấu hỏi `?` ở các tiêu đề trần thuật không phải câu hỏi.
- **Kiểm tra trực quan 9 ảnh màn hình (`docs/screenshots/v2-*.png`)**:
  - Phát hiện và khắc phục 3 vấn đề thực tế: nâng độ tương phản `--ink-muted` và chuyển viền huy hiệu chuyên mục thành chấm tròn đồng nhất đạt WCAG 2.0 AA; đồng bộ `localStorage` trước thao tác lưu IndexedDB khi đổi chế độ nền nhanh; thu gọn thanh `AudioPlayerBar` trên màn hình di động 390px thành 1 hàng nút gọn bên trên thanh điều hướng dưới mà không che khuất nút bấm.

## 3. Giới hạn đã biết và công bố trung thực

- **Chế độ Nghe trên iOS Safari / thiết bị di động thật**: API `window.speechSynthesis` chạy cục bộ hoàn toàn miễn phí và không giữ quyền phát âm thanh nền trên một số trình duyệt di động (đặc biệt là Safari trên iOS khi khóa màn hình hoặc chuyển ứng dụng). Điều này đã được công bố thẳng thắn trong `Cài đặt` (`/settings`).
- **Phạm vi thiết bị vật lý**: Kiểm thử WebKit di động được chạy trên trình giả lập `iPhone 13` của Playwright trong môi trường Windows; chưa thực hiện kiểm thử trực tiếp trên máy iPhone vật lý ở phiên bản này.
