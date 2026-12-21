# Hướng dẫn giao diện KnowledgeVerse

Đọc trước khi sửa giao diện. Giá trị chính xác nằm trong `src/ui/styles/tokens.css`; tài liệu này nói vì sao và dùng thế nào.

## Ý tưởng

KnowledgeVerse là một thư viện, không phải bảng điều khiển. **Mỗi chuyên mục là một cuốn sách bọc vải có màu riêng.** Màu ấy theo người đọc từ gáy sách ở trang chủ, qua trang chuyên mục, đến bìa bài và bài kế tiếp. Phần thân bài thì yên tĩnh: chữ, hình, khoảng trống.

Khi phân vân, hỏi: thay đổi này có làm người ta muốn đọc tiếp không? Nếu chỉ làm trang trông bận rộn hơn thì bỏ.

- Không gradient tím xanh, kính mờ, bóng phát sáng, nhãn trang trí, emoji làm tiêu đề, số liệu bịa.
- Không đóng hộp mọi thứ. Danh sách dùng đường kẻ mảnh; chỉ có một khối nổi bật trên mỗi màn hình.
- Chỉ nói khi có điều để nói: bài chưa đọc không gắn nhãn, mục không có dữ liệu thì không hiện.

## Màu

| Nền đọc | Nền | Chữ | Nhấn |
| --- | --- | --- | --- |
| Sáng Ngà (mặc định) | `#F9F7F1` | `#1C211D` | `#1F5140` |
| Giấy ấm | `#F3EAD7` | `#2B2118` | `#7A3F1D` |
| Tối Mực sâu | `#131614` | `#E8E5DA` | `#9CCBB0` |

- Màu chuyên mục: đặt `data-tone="<id chuyên mục>"` ở phần tử bao, rồi dùng `--cloth` cho mảng lớn hoặc `--tone` cho chữ nhỏ. Lớp `.cloth` kèm `data-cloth` tự đổi chữ, liên kết và nút bên trong sang màu ngà.
- Thêm chuyên mục thì thêm một màu vải trong `tokens.css`; `tests/unit/design-tokens.test.ts` sẽ báo nếu thiếu hoặc trùng.
- Cặp chữ/nền phải đạt 4,5:1, viền ô nhập 3:1. Không viết mã màu trong component, trừ hình vẽ khoa học có nền giấy riêng (mô phỏng, bản đồ). Nhãn trên hình vẽ dùng `inkOn(fill)`.

## Chữ

- `Newsreader`: tiêu đề và thân bài. `Be Vietnam Pro`: nút, nhãn, chú thích, trang công cụ. `Lora`: lựa chọn thêm của người đọc. Phông tự lưu trữ, đủ dấu tiếng Việt.
- Cỡ chữ dùng `--text-display`, `title`, `section`, `item`, `body`, `small`, `caption`. Không chữ nào nhỏ hơn 13px.
- Tiêu đề viết hoa như câu thường. Không viết hoa toàn bộ, không giãn chữ.
- Độ dài dòng do `--reader-measure` quyết định: khoảng 73 ký tự ở 768px trở lên, tính theo phông và cỡ chữ người đọc chọn. Đừng đặt `max-width` riêng cho đoạn văn trong bài.

## Bố cục và đáp ứng

- Khung trang tối đa 1200px, lề `--gutter`. Dải màu tràn viền dùng `.full-bleed`; lớp này bù đúng `--page-inset` của `.app-main`.
- Component phản ứng theo **bề rộng khung chứa** (`@container app`), không theo màn hình. Mốc chính: 40em, 48em, 62em, và 76em khi mục lục có chỗ đứng cạnh bài.
- Trang phải đứng yên theo chiều ngang từ 320 đến 1920px. Bảng, công thức, mã dài cuộn trong vùng của chính nó.
- Vùng chạm tối thiểu 40px, nút chính 44px. Góc bo 2 đến 6px. Chỉ bìa sách và lớp nổi có bóng.

## Trang đọc

Nằm ở `src/ui/pages/StoryReaderPage.tsx` và `src/ui/components/reader/`.

- Bìa màu chuyên mục, rồi thân bài. Màn hình rộng: mục lục bên trái, công cụ bên phải. Điện thoại: một thanh công cụ mỏng; thanh điều hướng ẩn khi cuộn xuống và trở lại khi cuộn lên.
- Hình giữ nguyên tỉ lệ, không cắt, có chú thích, nguồn và nút phóng to. Khối ý chính, ghi chú sâu, công thức, mô phỏng, video mỗi loại có dáng riêng, không lồng hộp trong hộp.
- Cuối bài hữu hạn: một bài kế tiếp rõ ràng, hai lựa chọn khác, đường về chuyên mục hoặc tuyển tập. Quy tắc chọn ở `src/domain/reading/nextReading.ts`. Không cuộn vô tận, không chuỗi ngày, không điểm thưởng.
- **Vị trí đọc là `scrollY / (scrollHeight − innerHeight)`** và đã lưu trong máy người dùng. Bài tự tính là đã đọc khi qua 0,85. Thêm nội dung dài dưới thân bài sẽ làm lệch cả hai; hãy đo lại.

- Trình đọc kho 1.x (`LessonReaderPage`, `WhatIfReaderPage`) mở bằng câu hỏi, rồi tới mức đọc và một hàng công cụ (`.archive-tools`). Trên điện thoại, nút có `data-icon` chỉ hiện biểu tượng nhưng giữ tên cho trình đọc màn hình.

## Dùng lại trước khi viết mới

| Cần | Dùng |
| --- | --- |
| Một bài trong danh sách | `StoryCard` |
| Ảnh bìa có biến thể nhỏ | `CoverImage` (biến thể sinh bằng `scripts/build-cover-variants.ts`) |
| Đang tải, lỗi, thử lại | `PageLoading`, `PageError`, `PagePending`, `ArticleMissing`, `useIndex` |
| Kệ sách chuyên mục | `CategoryShelf`, nhóm hiển thị ở `categoryGroups.ts` |
| Danh sách kho 1.x | `src/ui/pages/archive.module.css` |
| Tô từ khóa tìm được | `Highlight` |
| Tên thẻ trình duyệt | `usePageTitle` |

Trang chưa tải xong không được nói "0 bài" hay "không có kết quả".

## Truy cập và chuyển động

- Mỗi trang một `h1`, không nhảy cấp tiêu đề. Tên truy cập phải chứa đúng chữ nhìn thấy trên nút.
- Mọi việc làm được bằng bàn phím: `/` mở tìm kiếm, `↓` `↑` đi qua kết quả, `Esc` về ô nhập hoặc thoát chế độ toàn màn hình. Hộp thoại giữ tiêu điểm và trả lại đúng chỗ.
- Chuyển động dưới 250ms, chỉ để báo điều gì vừa đổi. `prefers-reduced-motion` tắt hết.

## Kiểm tra trước khi giao

1. `npm run typecheck`, `lint`, `test`, `build`, rồi `test:e2e` trên cả ba trình duyệt. `tests/e2e/reading-experience.spec.ts` giữ độ dài dòng, mục lục, bàn phím, axe hai nền và tràn ngang ở 8 bề rộng.
2. Mở ảnh chụp thật ở 390, 768 và 1440px, cả nền sáng lẫn tối, rồi nhìn bằng mắt. Test không thấy được trang xấu.
3. Nhiều test bám vào tên nút và vài lớp CSS (`.reader-prose`, `.story-card`, `.editorial-row`, `figure > div > img`). Đổi tên thì sửa giao diện cho khớp hành vi, đừng nới test.

Ảnh trước/sau của lần thiết kế lại nằm ở [docs/screenshots/ui-redesign](screenshots/ui-redesign/).
