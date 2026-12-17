# Tầm nhìn sản phẩm KnowledgeVerse 3.0

Thông điệp cốt lõi: **Mỗi ngày, hiểu thêm một chút về thế giới.**

## 1. Vì sao KnowledgeVerse bước lên phiên bản 3.0

Phiên bản 1.x tạo dựng được nền tảng kỹ thuật chạy cục bộ trên IndexedDB và Cloudflare Workers Free; phiên bản 2.0 mở ra cấu trúc 16 chuyên mục tò mò, trình đọc 3 nền, chế độ nghe miễn phí và 105 bài viết bước đầu thoát khỏi khuôn giáo trình.

Tuy nhiên, quá trình kiểm toán độc lập toàn kho ở giai đoạn 3.0 (`docs/CONTENT_AUDIT_REPORT.md`) chỉ ra rào cản lớn nhất không nằm ở thiếu tính năng hay thiếu số lượng bài viết, mà ở trải nghiệm đọc chưa đủ cuốn hút:

1. Phần lớn các bài 2.0 vẫn dừng ở độ dài 500 đến 700 từ, nặng tính giải thích tóm tắt hơn là kể một câu chuyện có bối cảnh, nhân vật khoa học và cú lật nhận thức.
2. Kho bài viết 2.0 thiếu hụt trầm trọng tính trực quan: 85/105 bài thiếu ảnh bìa, 89/105 bài không có hình minh họa bên trong, và chưa bài nào tích hợp video giải thích ngay trong mạch đọc.
3. Giao diện trang chủ và danh mục bài viết vẫn chủ yếu là những ô chữ, chưa tạo được cảm giác cầm trên tay một tạp chí khoa học minh họa chất lượng cao.

## 2. Triết lý trải nghiệm của KnowledgeVerse 3.0

KnowledgeVerse 3.0 hướng tới trở thành một thư viện tri thức mà người dùng tự nguyện mở ra đọc lúc ăn sáng, giờ nghỉ trưa hay trước khi ngủ như một lựa chọn thay thế cho việc lướt mạng xã hội:

- **Đọc vì tò mò, không phải vì nghĩa vụ học tập**: Không chuỗi ngày ép buộc, không bài kiểm tra khóa chương, không biến giao diện thành bảng theo dõi chỉ tiêu.
- **Chủ đề có lý do tồn tại rõ ràng**: Mọi bài viết phải bắt đầu từ một câu hỏi bất ngờ, mâu thuẫn trực giác, lát cắt lịch sử có thật hoặc cơ chế ẩn sau đồ vật bình thường.
- **Trực quan ngay trong từng đoạn văn**: Ảnh tư liệu thật, ảnh kính hiển vi, bản đồ, mặt cắt giải phẫu, sơ đồ vector tự biên soạn, video kiểm chứng và mô phỏng tương tác xuất hiện đúng chỗ cần giải thích.
- **Tuyển tập như những cuốn sách nhỏ**: Mỗi tuyển tập có ảnh bìa, lời mở đầu biên tập, thứ tự chương có chủ đích và đoạn chuyển mạch tự nhiên từ chương này sang chương kế tiếp.
- **Mở rộng theo chất lượng được xác nhận**: Hoàn thiện và kiểm chứng kỹ đợt 20 bài mẫu xuất sắc cùng 4 tuyển tập kiểu sách trước khi mở rộng theo từng đợt lên 100, 300, 500 và hơn 1.000 bài.
