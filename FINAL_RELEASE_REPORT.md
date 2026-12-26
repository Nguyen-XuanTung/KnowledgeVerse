# Báo cáo phát hành KnowledgeVerse

## 1. Địa chỉ vận hành và mã nguồn

- Phiên bản production (Cloudflare Workers Free + Static Assets + D1): https://knowledgeverse.hanpath.workers.dev
- Kho mã nguồn chính thức: https://github.com/Nguyen-XuanTung/KnowledgeVerse.git (nhánh `main`)
- Trạng thái mục tiêu trần dài hạn (gồm 2.400 bài What If?): Đang triển khai theo từng đợt, báo cáo trung thực số thực tế bên dưới

## 2. Học liệu nền và chuyên mục What If? (nguồn thống kê duy nhất)

- Hệ thống phân loại tri thức nền: 24 lĩnh vực, 240 nhánh kiến thức, 72 lộ trình học, đồ thị tri thức 648 khái niệm với 1401 liên kết (DAG không vòng lặp).
- Bài học nền xuất bản: 720 bài (600 khám phá, 120 chuyên sâu Deep Dive), 0 bài nháp.
- Chuyên mục What If? | Nếu như: 2100 bài xuất bản trên 30 nhóm chủ đề (2072 bài có phép tính tái lập, 24 bài tương tác tham số, 2100 bài có ảnh, 2059 bài có SVG, 1152 bài có video, 418 bài có mô phỏng, 2100 bài có quiz, 0 nháp), 5000 câu hỏi dự phòng đã phân loại.
- Tổng bài viết toàn KnowledgeVerse: 2820 bài xuất bản; 100 bộ sưu tập biên tập.
- Câu hỏi kiểm tra hiểu biết: 1800 câu (nền) + 6301 câu (What If?) = 8101 câu; 300 Hiểu lầm và Sự thật, 30 Câu hỏi lớn.
- Khám phá trực quan và tương tác: 40 dòng thời gian, 31 bản đồ chuyên đề, 162 phòng thí nghiệm tương tác (62 nền + 100 mới cho What If?; phân loại: 154 định lượng, 8 minh họa cơ chế).
- Tài nguyên hình ảnh đã xuất bản: 1511 (1211 nền + 300 mới cho What If?, tái sử dụng 152 tài nguyên nền; 691 ảnh tư liệu, 24 sơ đồ raster, 796 SVG; kiểm định ngữ nghĩa: 1511/1511).
- Thư viện video: 753 video khả dụng (348 nền + 405 bổ sung What If?; Tiếng Việt: 25, Tiếng Anh: 728; phụ đề Việt thủ công: 191, ASR: 25, chỉ dịch tự động: 517).
- Nguồn và tuyên bố: 350 nguồn, 5691 tuyên bố đối chiếu (4201 cho What If?; 0 `human_reviewed`).
- Kho biên tập kể chuyện 2.0 & 3.0: 163 bài xuất bản (gồm 163 bài mẫu 3.0 tích hợp 1086 lượt hình ảnh minh họa và 164 lượt video), 16 tuyển tập (gồm 6 tuyển tập sách 3.0) và 1619 chủ đề trong hàng đợi biên tập.

## 3. Kết quả kiểm thử và giới hạn minh bạch

- Chi tiết kết quả kiểm thử đơn vị, tích hợp Worker và E2E được ghi trong [TEST_REPORT.md](TEST_REPORT.md).
- Chi tiết đo lường hiệu năng được ghi trong [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md).
- Đánh giá bảo mật phụ thuộc và đồng bộ được ghi trong [SECURITY_REVIEW.md](SECURITY_REVIEW.md).
- Mọi báo cáo được sinh đồng bộ từ `scripts/lib/corpusStats.ts` qua lệnh `npm run reports` để loại bỏ sai lệch số liệu giữa các tài liệu.
