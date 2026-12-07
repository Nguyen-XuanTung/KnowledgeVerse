# Quy chuẩn biên tập KnowledgeVerse 2.0

Tài liệu này quy định giọng văn, cấu trúc kể chuyện và kỷ luật chống văn phong máy tạo cho toàn bộ câu chuyện 2.0.

## 1. Giọng văn và cấu trúc ba định dạng

Mỗi câu chuyện phải trả lời tự nhiên hai câu hỏi: vì sao chuyện này đáng đọc lúc rảnh, và bản chất thật sự đằng sau nó là gì.

- **Đọc nhanh (`quick_read`, khoảng 220 đến 350 từ, ~2 phút)**: Một mở bài gợi tò mò, một diễn giải cốt lõi sắc nét, một điểm nhấn thực tế, tối đa 1 tiêu đề phụ.
- **Câu chuyện (`story`, khoảng 480 đến 780 từ, ~3 đến 5 phút)**: Dựng cảnh hoặc tình huống quen thuộc trước, dẫn người đọc qua cơ chế thật kèm số liệu cụ thể, và kết mở bằng hệ quả ít ngờ tới, tối đa 4 tiêu đề phụ.
- **Khám phá sâu (`deep_explore`, khoảng 780 đến 1.150 từ, ~6 đến 8 phút)**: Dùng cho câu hỏi lớn hoặc chủ đề nhiều tầng chứng cứ như ý thức, vật chất tối, nguồn gốc sự sống, CRISPR, AI hay sự cố hạ tầng Internet.

## 2. Nguyên tắc kể chuyện

1. Mở đầu trực tiếp bằng cảnh thực tế, câu hỏi kỳ lạ hoặc nghịch lý thường nhật; tuyệt đối tránh mào đầu công thức.
2. Đặt ví dụ đời thường trước công thức hoặc thuật ngữ; mọi công thức phức tạp đều thu gọn trong hộp `deeper_note` để không làm đứt mạch đọc.
3. Đa dạng hóa 3 từ đầu tiên giữa các câu chuyện (không cụm mở đầu nào được lặp quá 15% trong kho xuất bản).
4. Mọi chi tiết hài hước phải bật ra tự nhiên từ sự thật hoặc tương phản tỷ lệ, không đùa gượng.

## 3. Danh sách cấm (Anti-Slop Gate)

Công cụ `scripts/validate-v2.ts` tự động chặn xuất bản nếu phát hiện:

- Dấu gạch ngang dài (`\u2014`) và gạch nối trung bình (`\u2013`).
- Gạch ngang nối câu có khoảng trắng hai bên ngoài cú pháp danh sách Markdown hoặc phép trừ toán học.
- Biểu tượng cảm xúc trang trí (emoji) trong văn bản bài viết, tiêu đề hoặc tài liệu Markdown.
- Toàn bộ danh sách mẫu câu sáo rỗng đặc trưng của văn bản máy tạo được cấu hình trong `BANNED_CLICHES` (`scripts/validate-v2.ts`).
- Tỷ lệ trùng lặp 4-gram Jaccard lớn hơn `0.35` giữa hai câu chuyện bất kỳ.

## 4. Thang điểm thẩm định xuất bản (100 điểm, ngưỡng >= 85)

1. Chính xác khoa học và kiểm chứng nguồn: 25 điểm
2. Dễ hiểu cho người không có nền chuyên môn: 20 điểm
3. Sức hấp dẫn của chủ đề và cách đặt câu hỏi: 15 điểm
4. Nghệ thuật kể chuyện, nhịp văn và chi tiết bất ngờ: 15 điểm
5. Tiếng Việt tự nhiên, sạch văn phong dịch thô hoặc máy viết: 10 điểm
6. Góc nhìn khác biệt và lý do tồn tại rõ ràng: 10 điểm
7. Trình bày đoạn văn, hình ảnh, công thức và mô phỏng hợp lý: 5 điểm
