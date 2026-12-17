# Báo cáo kiểm thử và thẩm định KnowledgeVerse 3.0

Ngày kiểm thử: `2026-12-11` trên nhánh `main` (`appVersion: 3.0.0`, điểm dừng nghiệm thu đợt 20 bài viết mẫu 3.0).

## 1. Kết quả kiểm định tự động toàn bộ mã nguồn và học liệu

| Hạng mục kiểm định | Lệnh thực thi | Kết quả quan sát |
|---|---|---|
| Kiểm định học liệu v1, v2 và 3.0 | `npm run content:validate` | Đạt (0 lỗi): 24 lĩnh vực, 240 nhánh, 720 bài học v1, 2.100 What If, 5.000 câu hỏi dự phòng What If, 300 hiểu lầm, 558 tài nguyên ảnh/sơ đồ, 630 video khả dụng, 16 chuyên mục v2, 1.619 chủ đề backlog, 124 câu chuyện xuất bản (gồm 20 bài mẫu 3.0), 14 tuyển tập, 0 cảnh báo anti-slop và 0 lỗi trùng lặp |
| Kiểm tra kiểu tĩnh TypeScript | `npm run typecheck` | Đạt (0 lỗi trên `src`, `worker`, `scripts`, `tests`) |
| Kiểm tra chuẩn mã ESLint | `npm run lint` | Đạt (0 lỗi, 0 cảnh báo) |
| Kiểm thử đơn vị & Worker D1 | `npm run test` (Vitest) | Đạt **7/7 tập tin, 38/38 ca kiểm thử** (`domain`, `readingState`, `security`, `simulations`, `whatIf`, `v2Engine`, `worker`) |
| Đóng gói sản xuất Vite & phân mảnh | `npm run build` | Đạt (3.31s), tạo **5.356** tài liệu tìm kiếm (12 mảnh với `v2-1.json` đầu tiên), tổng **770** tệp trong `dist/client` (133,22 MiB, tệp lớn nhất `search-index.json` 8.149,9 KiB, nằm trong giới hạn Cloudflare Free <= 20.000 tệp và <= 25 MiB/tệp) |
| Kiểm thử trình duyệt E2E toàn diện | `npm run test:e2e` | Đạt **60/60** ca kiểm thử (1,8 phút) trên cả 3 động cơ `chromium-desktop`, `firefox-desktop` và `webkit-mobile`, gồm tải toàn bộ ảnh minh họa, nhúng video click-to-load, mô phỏng SVG tương tác, tìm kiếm không dấu, chế độ tối và kiểm tra không tràn khung 320px/375px/390px/430px |

## 2. Xác minh trực quan qua 7 ảnh màn hình thực tế

Đã chạy máy chủ xem trước `vite preview` của bản build thực tế và chụp 7 ảnh màn hình vào `docs/screenshots/`:

- `docs/screenshots/v3-today-desktop.png` (1280x800): trang chủ Khám phá hàng ngày hiển thị bài mẫu 3.0 Mariana với thống kê thời gian đọc, số hình ảnh, video và ảnh địa hình NOAA GEBCO.
- `docs/screenshots/v3-today-mobile.png` (390x844): bố cục di động sạch sẽ với thanh điều hướng đáy, không tràn ngang (`scrollWidth <= clientWidth`).
- `docs/screenshots/v3-story-mariana-desktop.png` (1280x800): trình đọc bài mẫu Mariana đầy đủ ảnh địa hình NOAA, thanh điều khiển đọc nổi và liên kết chương trong tuyển tập.
- `docs/screenshots/v3-story-pompeii-desktop.png` (1280x800): bài chuyên sâu Pompeii hiển thị ảnh quảng trường Forum với núi lửa Vesuvius phía sau.
- `docs/screenshots/v3-story-darkmode-desktop.png` (1280x800): chế độ nền tối Mực sâu giữ độ tương phản chữ cao và giữ khung sáng rõ cho sơ đồ SVG độ sâu đáy đại dương.
- `docs/screenshots/v3-story-mobile.png` (390x844): trình đọc bài viết trên di động với thanh công cụ gọn gàng, không tràn khung.
- `docs/screenshots/v3-anthology-desktop.png` (1280x800): trang Tuyển tập `Từ đáy đại dương đến rìa vũ trụ` với bìa ảnh Hubble, lời mở đầu như sách và mục lục 5 chương.

## 3. Giới hạn đã biết và công bố trung thực

- **Phạm vi nội dung mẫu 3.0**: Theo kế hoạch dừng ở Giai đoạn 3, mới có 20 bài viết mẫu (`st-040` và `st-106` đến `st-124`) và 4 tuyển tập sách (`ant-11` đến `ant-14`) đạt đầy đủ chuẩn KnowledgeVerse 3.0. Kho 104 bài v2.0 còn lại và 3.150 mục v1 được bảo toàn nhưng phần lớn giữ nguyên cấu trúc cũ và cần biên tập lại theo từng đợt tiếp theo.
- **Kích thước `search-index.json` nguyên khối**: Dù tìm kiếm mặc định đã tải trước mảnh nhỏ `v2-1.json`, tệp `dist/client/content/search-index.json` đạt 8.149,9 KiB (~7,96 MiB), cần theo dõi khi mở rộng vượt 500 bài để tách bỏ tệp nguyên khối khỏi phần tải mặc định.
- **Lọc lỗi hủy tải phông CDN ngoài trên Firefox trong E2E**: Khi `tests/e2e/v2-experience.spec.ts` chuyển trang nhanh trong bài kiểm thử tự động trên Firefox, phông chữ nghiêng từ `fonts.gstatic.com` đôi khi bị trình duyệt hủy giữa chừng (`NS_BINDING_ABORTED`). Phông chữ cục bộ hoặc bộ nhớ đệm trên người dùng thật không ảnh hưởng tới luồng đọc, nhưng bài kiểm thử đã lọc riêng thông báo hủy từ `fonts.gstatic.com` sau khi sửa triệt để lỗi reject trong `public/sw.js`.
- **Chế độ Nghe trên di động và kiểm thử phần cứng thật**: Kiểm thử trình duyệt di động chạy qua `webkit-mobile` giả lập `iPhone 13` của Playwright trên Windows; `window.speechSynthesis` phụ thuộc bộ tổng hợp giọng nói cục bộ của hệ điều hành và không đảm bảo chạy nền khi khóa màn hình iOS Safari.
