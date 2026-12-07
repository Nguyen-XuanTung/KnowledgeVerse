# Tầm nhìn sản phẩm KnowledgeVerse 2.0

Thông điệp cốt lõi: **Mỗi ngày, hiểu thêm một chút về thế giới.**

## 1. Vì sao phải cải tổ toàn diện từ bản 1.x lên 2.0

Phiên bản KnowledgeVerse 1.x đạt được nền tảng kỹ thuật ổn định (chạy không cần đăng nhập trên IndexedDB, hỗ trợ 60 mô phỏng tương tác, bảo mật Cloudflare Workers và D1). Tuy nhiên, qua kiểm toán độc lập toàn bộ 3.150 mục học liệu v1 (`docs/CONTENT_AUDIT_REPORT.md`), chất lượng nội dung và triết lý trải nghiệm còn bốn hạn chế lớn:

1. Cảm giác giống giáo trình trực tuyến: trong 720 bài học nền, chỉ có 28 bài mở bằng câu hỏi gợi tò mò, còn lại 120 bài gắn nhãn "Chuyên sâu:" và hàng trăm bài chia mục theo kiểu định nghĩa sách giáo khoa.
2. Sản xuất hàng loạt làm giảm chiều sâu: 2.100 bài What If v1 chia đều chính xác 70 bài mỗi nhóm, 1.237 tiêu đề dài hơn 90 ký tự và 942 phần trực giác mở bằng đúng cụm từ lặp "Hãy tưởng tượng".
3. Điều hướng trang chủ thiên về thời lượng học tập (3 phút, 5 phút, 15 phút) thay vì khơi dậy niềm vui đọc lúc ăn sáng hay giờ nghỉ.
4. Thiếu dòng chảy kể chuyện liên ngành và thiếu các câu chuyện gắn với lịch sử, thiên nhiên và đời sống Việt Nam.

## 2. Triết lý mới của KnowledgeVerse 2.0

KnowledgeVerse 2.0 được thiết kế như một tạp chí tri thức phổ thông kết hợp trải nghiệm sách điện tử nhẹ nhàng:

- **Tri thức là phần thưởng của sự tò mò**: Không bắt buộc học theo thứ tự, không ép hoàn thành bài tập, không chuỗi ngày gây tội lỗi nếu nghỉ đọc vài hôm.
- **Đọc như một câu chuyện, hiểu mà không thấy áp lực**: Mỗi bài mở từ một tình huống cụ thể, câu hỏi lạ hoặc quan sát thường nhật rồi mới giải thích cơ chế thật.
- **16 chuyên mục theo trải nghiệm tò mò**: Thay cho cây môn học cứng nhắc, người đọc bước vào từ `Nếu như?`, `Tại sao lại thế?`, `Thế giới vận hành thế nào?`, `Thế giới đã từng`, `Bộ não kỳ lạ`, `Nghe vô lý nhưng có thật`, `Những điều chúng ta hiểu sai`, `Những câu hỏi chưa có lời giải`, `Những phát minh tình cờ`, `Những nghịch lý kỳ lạ`, `Tiền bạc và cuộc sống`, `Tương lai của chúng ta`, `Thế giới vô hình`, `Những sinh vật kỳ lạ`, `Vũ trụ và sự tồn tại`, và `Những thứ bình thường không hề bình thường`.
- **10 Tuyển tập đọc liền mạch**: Xâu chuỗi nhiều câu chuyện đa lĩnh vực thành từng cuốn sách nhỏ có chương hồi và phát âm thanh nối tiếp.
- **Tôn trọng người dùng đọc không cần đăng nhập**: Toàn bộ ghi chú, đoạn tô sáng, vị trí nghe, dấu trang và gói ngoại tuyến lưu cục bộ trên thiết bị và xuất nhập JSON bất kỳ lúc nào.
