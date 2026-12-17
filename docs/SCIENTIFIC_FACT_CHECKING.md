# Quy chuẩn kiểm chứng khoa học KnowledgeVerse 3.0

Hấp dẫn không bao giờ được phép đánh đổi bằng sự thiếu chính xác. Mọi câu chuyện xuất bản trên KnowledgeVerse 3.0 phải vượt qua bốn lớp kiểm chứng trước khi gắn `verificationStatus: "verified"`.

## 1. Quy chuẩn nguồn tham khảo cụ thể

- Mỗi bài viết 3.0 phải có tối thiểu hai nguồn tham chiếu xác thực (cơ quan khoa học như NASA, ESA, NOAA, USGS, NIH, NIST, WHO; tạp chí bình duyệt như Nature, Science, PNAS, eLife, BMJ; bảo tàng và lưu trữ như Smithsonian, Bảo tàng Khảo cổ Pompeii, The Met; sách chuyên khảo uy tín hoặc chuẩn kỹ thuật IETF, ITU, ISO).
- Liên kết nguồn (`url`) phải trỏ tới trang tài liệu, bài báo hoặc hồ sơ cụ thể phục vụ cho chính luận điểm trong bài, tuyệt đối không dùng trang chủ chung chung hay bịa đặt DOI, tên bài báo hoặc trích dẫn giả.
- Mọi sự kiện lịch sử chỉ được kể dựa trên tư liệu khảo cổ, sử liệu hoặc ghi chép đương thời xác thực; không tự bịa lời thoại, suy nghĩ hay cảm xúc của nhân vật lịch sử.

## 2. Phân biệt rạch ròi mức độ chắc chắn của tri thức

Trong văn bản bài viết và trường `epistemicNote` khi cần thiết, tác giả phải nêu rõ đâu là:

- **Sự kiện đã đo đạc và xác nhận** (ví dụ áp suất ở đáy rãnh Mariana, độ lệch đồng hồ tương đối tính trên vệ tinh GPS).
- **Kết quả nghiên cứu có điều kiện mẫu** (ví dụ thử nghiệm nhận diện hình ảnh nội tâm ở nhóm người aphantasia).
- **Giả thuyết khoa học hoặc tranh luận chưa ngã ngũ** (ví dụ tranh luận về mức độ truyền dinh dưỡng qua mạng nấm rễ trong rừng tự nhiên hay cơ chế chủ quan của ý thức).
- **Ước tính bậc độ lớn và kịch bản giả định** (bắt buộc khai báo giả định thay đổi, quy luật giữ nguyên và giới hạn mô hình trong `whatIfAssumptions` đối với chuyên mục `neu-nhu`).
- **Chi tiết tái dựng hoặc ảnh minh họa**: Phải ghi chú rõ ràng trong chú thích, không đánh tráo ảnh tái dựng hay mô hình minh họa thành ảnh chụp hiện trường thật.

## 3. Kiểm chứng tài nguyên đa phương tiện ở cấp từng tệp

- **Hình ảnh**: Kiểm tra giấy phép ở cấp từng tệp trên Wikimedia Commons, NASA, NOAA, USGS, Smithsonian hoặc kho lưu trữ bảo tàng. Chỉ chấp nhận `public_domain`, `cc0`, `cc_by`, `cc_by_sa`; loại bỏ hoàn toàn tài nguyên phi thương mại (NC), cấm phái sinh (ND) hoặc không rõ bản quyền. Đối với sơ đồ SVG nội bộ, kiểm tra đúng tỷ lệ, đơn vị và mũi tên cơ chế trước khi xuất bản.
- **Video**: Chạy kiểm tra trực tiếp bằng `scripts/verify-videos.ts` để xác minh video tồn tại (oEmbed HTTP 200), tiêu đề gốc, kênh sản xuất, thời lượng thực tế, quyền nhúng (`embeddable` hay `external_only`) và trạng thái phụ đề tiếng Việt thực tế (`manual_vi`, `auto_vi`, `auto_translate_only`, `none`, `unverified`). Tuyệt đối không bịa thời lượng, phụ đề hay mốc thời gian.
- **Mô phỏng**: Mọi mô phỏng định lượng phải có phương trình vật lý hoặc toán học công khai trong mã nguồn, kiểm thử biên tham số và đơn vị đo rõ ràng; mô phỏng minh họa phải gắn nhãn phân biệt rõ.
