# Quy chuẩn kiểm chứng khoa học KnowledgeVerse 2.0

Hấp dẫn không bao giờ đồng nghĩa với chính xác. Mọi câu chuyện xuất bản trên KnowledgeVerse 2.0 phải vượt qua bốn lớp kiểm chứng độc lập trước khi gắn `verificationStatus: "verified"`.

## 1. Quy chuẩn nguồn tham khảo

- Mỗi bài xuất bản phải có tối thiểu một (khuyến nghị từ hai trở lên) tài liệu tham chiếu xác thực thuộc các loại: cơ quan khoa học/tiêu chuẩn (`agency`: NASA, NIH, NIST, CDC, ESA, NOAA, UNESCO), tạp chí bình duyệt (`journal`: Nature, Science, PNAS, BMJ, JAMA, PLOS ONE), trường đại học (`university`), lưu trữ lịch sử (`archive`: British Museum, Smithsonian, Bảo tàng Lịch sử), sách chuyên khảo (`book`) hoặc chuẩn kỹ thuật (`technical_spec`: IETF, ISO, EMVCo).
- Liên kết nguồn (`url`) phải dẫn thẳng tới bài viết hoặc tài liệu cụ thể (bộ kiểm tra tự động cấm các URL trang chủ trần như `https://example.com/`).
- Không tự bịa số DOI, tên bài báo hoặc giai thoại lịch sử truyền miệng chưa được tư liệu gốc xác nhận (ví dụ tách bạch vai trò của Fleming năm 1928 với nhóm Florey, Chain và Heatley tại Oxford trong việc tinh chế Penicillin, hay tách bạch giả thuyết tuổi vành đai Sao Thổ đang còn nghiên cứu thêm).

## 2. Ranh giới nhận thức luận theo chuyên mục

- **Nếu như? (`neu-nhu`)**: Bắt buộc có khối `whatIfAssumptions` ghi rõ điều gì bị thay đổi, quy luật tự nhiên nào vẫn giữ nguyên, bậc độ lớn ước tính và giới hạn của mô hình suy diễn.
- **Những câu hỏi chưa có lời giải (`chua-co-loi-giai`)**: Phải trình bày tách bạch ba phần: điều khoa học đã đo được chắc chắn, điều còn chưa biết, và các giả thuyết đang cạnh tranh; không kết luận chắc chắn cho câu hỏi mở.
- **Bộ não kỳ lạ, Tiền bạc và cuộc sống, Y học, Sức khỏe, Giấc ngủ**: Bắt buộc có hộp `epistemicNote` nêu rõ ranh giới giữa đồng thuận khoa học, nghiên cứu tâm lý hành vi có điều kiện tái lập và phạm vi thông tin tham khảo (không thay thế tư vấn y khoa hay tài chính cá nhân).

## 3. Liên kết hình ảnh và mô phỏng đã kiểm định

Hình ảnh (`heroAssetId`, `figure`) và mô phỏng (`simulationId`) chỉ được tham chiếu từ danh mục tài sản đã kiểm duyệt bản quyền (Public Domain, CC0, CC BY, CC BY-SA hoặc sơ đồ SVG nội bộ của dự án) và tồn tại tệp thực trên ổ đĩa trong `public/`.
