# Báo cáo Kiểm toán Nội dung KnowledgeVerse (Phiên bản 1.x, 2.0 và Kho ý tưởng)

Ngày kiểm toán tổng hợp: 2026-12-11 (dữ liệu sinh trực tiếp từ `scripts/audit-v3-corpus.ts` tại `content/v2/audit/v3-corpus-audit.json`).

## 1. Bảng phân loại 6 nhóm trên toàn bộ kho hiện có

Toàn bộ kho nội dung được đánh giá độc lập theo sáu nhóm phân loại nhằm giữ nguyên các đường dẫn cũ của người dùng và ưu tiên viết lại những chủ đề thực sự đáng đọc.

| Nguồn nội dung | Tổng mục | Tốt, giữ lại | Chủ đề hay, cần viết lại | Có tiềm năng, cần đổi góc kể | Trùng lặp | Nhàm chán, chung chung | Thiếu nguồn hoặc rủi ro kiến thức |
|---|---:|---:|---:|---:|---:|---:|---:|
| Kho nền và What If v1 | 3150 | 929 | 531 | 276 | 13 | 1343 | 58 |
| Kho bài viết v2 (`batch-00`..`03`) | 105 | 0 | 41 | 64 | 0 | 0 | 0 |
| Kho ý tưởng (`topic-backlog.json`) | 1581 | 1479 | 98 | 0 | 0 | 4 | 0 |

## 2. Chi tiết kiểm toán kho v1 (3.150 mục)

| Nhóm v1 | Tổng | Giữ lưu trữ | Viết lại hoàn toàn | Cần đổi góc kể (biên tập nhẹ) | Trùng lặp | Nhàm chán, kém hấp dẫn | Cần kiểm chứng thêm |
|---|---:|---:|---:|---:|---:|---:|---:|
| Bài học nền (`dom-01`..`24`) | 720 | 427 | 54 | 0 | 2 | 237 | 0 |
| Nếu như (`What If v1`) | 2100 | 379 | 332 | 276 | 7 | 1106 | 0 |
| Hiểu lầm phổ biến | 300 | 123 | 115 | 0 | 4 | 0 | 58 |
| Câu hỏi lớn | 30 | 0 | 30 | 0 | 0 | 0 | 0 |

## 3. Thực trạng kho bài viết v2 (105 bài hiện có)

Kiểm tra trực tiếp trên `content/v2/stories/*.json` cho thấy dù 105 bài v2 đã sạch dấu hiệu văn phong máy tạo và có tối thiểu 2 nguồn mỗi bài, chất lượng trải nghiệm đọc vẫn chưa đạt chuẩn tạp chí tri thức trực quan:

1. Độ dài trung bình chỉ đạt **618 từ** (trung vị 643 từ, tối đa 1.066 từ), nhiều bài kết thúc ở mức tóm tắt cơ chế thay vì kể chuyện có chiều sâu và bối cảnh con người.
2. Thiếu hụt nghiêm trọng hình ảnh minh họa: **85/105 bài** chưa có ảnh bìa (`heroAssetId`), **89/105 bài** không có bất kỳ hình ảnh chèn trong bài (`0` block `figure`, trung bình toàn kho chỉ 0,15 ảnh/bài).
3. **0/105 bài** có video giải thích hoặc video thí nghiệm nhúng kèm (`video: 0`), trong khi kho video kiểm chứng đã có sẵn 612 bản ghi khả dụng.
4. Chỉ **13/105 bài** gắn mô phỏng tương tác (`simulation`), và thẻ bài viết trên trang chủ cùng danh mục chưa hiển thị ảnh minh họa nên mặt trang còn đơn điệu.

## 4. Danh sách 25 bài v2 ưu tiên viết lại theo chuẩn 3.0

1. `st-040`: Một tin nhắn từ Việt Nam đi sang Mỹ bằng đường nào dưới lòng đại dương? (được nâng cấp mẫu ngay trong đợt đầu tiên)
2. `st-100`: Nếu rơi về phía hố đen, hiện tượng kéo sợi mì Ý xảy ra theo cơ chế nào?
3. `st-001`: Nếu Trái Đất có vành đai đá băng như Sao Thổ?
4. `st-002`: Nếu con người đột nhiên không cần ngủ nữa?
5. `st-004`: Tại sao ta không thể tự cù mình bật cười?
6. `st-005`: Điều gì thực sự xảy ra trong 2 giây sau khi bạn quẹt thẻ ngân hàng?
7. `st-007`: Người xưa không có đồng hồ báo thức thì dậy đúng giờ đi làm bằng cách nào?
8. `st-020`: Nghịch lý sinh nhật: Tại sao chỉ cần 23 người là xác suất trùng ngày sinh đã quá nửa?
9. `st-025`: Trên màn hình điện thoại bạn đang cầm lúc này có hệ sinh thái vi sinh vật nào?
10. `st-034`: Nếu Internet biến mất hoàn toàn trong một tuần?
11. `st-092`: Sao mực và bạch tuộc mù màu mà ngụy trang khớp hoàn hảo với san hô?
12. `st-016`: Ý thức thực sự là gì và làm sao tín hiệu điện tạo ra cảm giác "tôi đang sống"?
13. `st-017`: Vật chất tối chiếm tới 85% vật chất vũ trụ thực sự là thứ gì?
14. `st-019`: Đĩa petri nấm mốc bị quên bên cửa sổ và câu chuyện thật sau kháng sinh Penicillin
15. `st-028`: Ánh sáng ngôi sao bạn nhìn thấy đêm nay thực chất là bức ảnh quá khứ?
16. `st-039`: Tại sao bầu trời ban ngày có màu xanh còn hoàng hôn lại hóa đỏ cam?
17. `st-042`: Điều gì thực sự xảy ra khi bạn bấm xóa một bức ảnh trên điện thoại?
18. `st-062`: Nghịch lý Fermi: Tại sao vũ trụ rộng lớn đến thế mà vẫn im lặng?
19. `st-084`: Chỉnh sửa gen CRISPR đang chữa được bệnh di truyền nào ngoài đời thực?
20. `st-087`: Mỗi giây có hàng chục tỷ hạt neutrino Mặt Trời xuyên qua người bạn ra sao?
21. `st-093`: Làm sao chim choắt mỏ thẳng bay 11 ngày liền không nghỉ xuyên Thái Bình Dương?
22. `st-094`: Loài nấm nhầy không não bộ vẽ lại mạng lưới đường sắt tối ưu giống Tokyo thế nào?
23. `st-098`: Con tàu Voyager 1 quay đầu chụp Chấm xanh mờ của Trái Đất thế nào?
24. `st-008`: Đô thị cổ Hội An thế kỷ 16 đến 18 vận hành như trạm trung chuyển quốc tế ra sao?
25. `st-011`: Tại sao con người có thể nhớ rành rọt những chuyện chưa từng xảy ra?

## 5. Nguyên tắc bảo toàn dữ liệu

- Không xóa các tập tin nội dung gốc trong `content/domains/`, `content/what-if/`, `content/myths/`, `content/big-questions/` hay các bài v2 cũ.
- Toàn bộ đường dẫn `/lesson/:id`, `/what-if/:slug`, `/story/:slug`, `/domain/:id`, `/labs/:id` vẫn giữ nguyên để bảo toàn bookmark, ghi chú và tiến độ đọc trong IndexedDB của người dùng.
- Các chủ đề yếu hoặc mang nhãn giáo trình trong kho ý tưởng (`top-11-037`, `top-11-050`, `top-11-080`, `top-15-050`) được biên tập lại góc hỏi tò mò trong quy trình chuẩn hóa kho ý tưởng 3.0.
