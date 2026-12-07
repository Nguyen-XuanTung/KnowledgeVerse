# Báo cáo Kiểm toán Nội dung KnowledgeVerse v1 (Giai đoạn A)

Ngày kiểm toán: 2026-12-07

## 1. Tổng quan kiểm toán

Tổng số học liệu v1 đã kiểm toán độc lập: **3150** mục (gồm 720 bài học nền, 2100 bài Nếu như, 300 hiểu lầm và 30 câu hỏi lớn). Toàn bộ dữ liệu gốc v1 được bảo toàn nguyên vẹn trong kho lưu trữ để không làm hỏng các liên kết và lịch sử đọc cũ của người dùng.

| Phân loại kiểm toán | Số lượng | Tỷ lệ | Ý nghĩa xử lý trong bản 2.0 |
|---|---:|---:|---|
| Giữ trong kho lưu trữ (keep_archive) | 929 | 29.5% | Bảo toàn tại đường dẫn cũ và tab Kho lưu trữ |
| Biên tập nhẹ (light_edit) | 276 | 8.8% | Có ý hay nhưng mở đầu còn theo khuôn, cần gọt lại nếu đưa sang 2.0 |
| Viết lại hoàn toàn (full_rewrite) | 531 | 16.9% | Chủ đề hấp dẫn, ưu tiên viết lại hoàn toàn theo văn phong kể chuyện 2.0 |
| Cần kiểm chứng thêm (needs_verification) | 58 | 1.8% | Chưa đủ điều kiện hiển thị, giữ ở trạng thái nháp kiểm chứng |
| Trùng lặp (duplicate) | 13 | 0.4% | Trùng câu hỏi hoặc cơ chế giải thích với mục khác |
| Không đủ hấp dẫn (low_appeal) | 759 | 24.1% | Tiêu đề nặng tính giáo trình hoặc sinh hàng loạt theo khuôn mẫu |
| Lưu trữ ẩn khỏi trang khám phá (archived_hidden) | 584 | 18.5% | Không hiện mặc định ở bản 2.0 nhưng vẫn truy cập được qua liên kết cũ |

## 2. Chi tiết theo nhóm nội dung v1

| Nhóm v1 | Tổng | Giữ lưu trữ | Biên tập nhẹ | Viết lại | Cần kiểm chứng | Trùng lặp | Kém hấp dẫn | Lưu trữ ẩn |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Bài học nền (dom-01..24) | 720 | 427 | 0 | 54 | 0 | 2 | 237 | 0 |
| Nếu như (What If v1) | 2100 | 379 | 276 | 332 | 0 | 7 | 522 | 584 |
| Hiểu lầm phổ biến | 300 | 123 | 0 | 115 | 58 | 4 | 0 | 0 |
| Câu hỏi lớn | 30 | 0 | 0 | 30 | 0 | 0 | 0 | 0 |

## 3. Các vấn đề cốt lõi phát hiện ở phiên bản 1.x

1. Cấu trúc bài học nền mang nặng tính giáo trình: trong 720 bài học nền, chỉ có 28 bài đặt tiêu đề gợi tò mò, còn lại 120 bài gắn nhãn "Chuyên sâu:" và hàng trăm bài trình bày như mục lục sách giáo khoa.
2. Sản xuất hàng loạt làm giảm chiều sâu kể chuyện: 2.100 bài What If được chia đều chính xác 70 bài mỗi nhóm trên 30 nhóm; 1.237 bài có tiêu đề dài quá 90 ký tự và 942 bài mở phần trực giác bằng đúng cụm từ "Hãy tưởng tượng".
3. Trải nghiệm trang chủ cũ thiên về bộ lọc thời gian học tập thay vì khơi gợi hứng thú đọc như một tạp chí tri thức.
4. Không có quy chuẩn phân loại 16 chuyên mục khám phá tự nhiên và thiếu định dạng câu chuyện ngắn gắn liền với ngữ cảnh đời sống Việt Nam.

## 4. Nguyên tắc bảo toàn dữ liệu khi lên KnowledgeVerse 2.0

- Không xóa các tập tin nội dung gốc trong thư mục `content/domains/`, `content/what-if/`, `content/myths/`, `content/big-questions/`.
- Toàn bộ đường dẫn `/lesson/:id`, `/what-if/:slug`, `/domain/:id`, `/labs/:id` vẫn hoạt động bình thường để bảo toàn bookmark, ghi chú và lịch sử đọc của người dùng cũ.
- Kho bài viết 2.0 được lưu độc lập tại `content/v2/` với chuẩn kiểm duyệt và viết tay từng bài đạt ngưỡng tối thiểu 85/100 điểm.
