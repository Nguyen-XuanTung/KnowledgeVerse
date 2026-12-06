# Báo cáo phát hành KnowledgeVerse

## 1. Địa chỉ vận hành và mã nguồn

- Phiên bản production (Cloudflare Workers Free + Static Assets + D1): https://knowledgeverse.hanpath.workers.dev
- Kho mã nguồn chính thức: https://github.com/Nguyen-XuanTung/KnowledgeVerse.git (nhánh `main`)
- Trạng thái mục tiêu trần dài hạn (gồm 2.400 bài What If?): Đang triển khai theo từng đợt, báo cáo trung thực số thực tế bên dưới

## 2. Học liệu nền và chuyên mục What If? (nguồn thống kê duy nhất)

- Hệ thống phân loại tri thức nền: 24 lĩnh vực, 240 nhánh kiến thức, 72 lộ trình học, đồ thị tri thức 648 khái niệm với 1401 liên kết (DAG không vòng lặp).
- Bài học nền xuất bản: 720 bài (600 khám phá, 120 chuyên sâu Deep Dive), 0 bài nháp.
- Chuyên mục What If? | Nếu như: 1800 bài xuất bản trên 30 nhóm chủ đề (1772 bài có phép tính tái lập, 24 bài tương tác tham số, 1800 bài có ảnh, 1764 bài có SVG, 1082 bài có video, 385 bài có mô phỏng, 1800 bài có quiz, 0 nháp), 5000 câu hỏi dự phòng đã phân loại.
- Tổng bài viết toàn KnowledgeVerse: 2520 bài xuất bản; 100 bộ sưu tập biên tập.
- Câu hỏi kiểm tra hiểu biết: 1800 câu (nền) + 5401 câu (What If?) = 7201 câu; 300 Hiểu lầm và Sự thật, 30 Câu hỏi lớn.
- Khám phá trực quan và tương tác: 40 dòng thời gian, 30 bản đồ chuyên đề, 160 phòng thí nghiệm tương tác (60 nền + 100 mới cho What If?; phân loại: 152 định lượng, 8 minh họa cơ chế).
- Tài nguyên hình ảnh đã xuất bản: 442 (172 nền + 270 mới cho What If?, tái sử dụng 148 tài nguyên nền; 93 ảnh tư liệu, 8 sơ đồ raster, 341 SVG; kiểm định ngữ nghĩa: 442/442).
- Thư viện video: 552 video khả dụng (207 nền + 345 bổ sung What If?; Tiếng Việt: 25, Tiếng Anh: 527; phụ đề Việt thủ công: 162, ASR: 25, chỉ dịch tự động: 362).
- Nguồn và tuyên bố: 330 nguồn, 5091 tuyên bố đối chiếu (3601 cho What If?; 0 `human_reviewed`).

## 3. Kết quả kiểm thử và giới hạn minh bạch

- Chi tiết kết quả kiểm thử đơn vị, tích hợp Worker và E2E được ghi trong [TEST_REPORT.md](TEST_REPORT.md).
- Chi tiết đo lường hiệu năng được ghi trong [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md).
- Đánh giá bảo mật phụ thuộc và đồng bộ được ghi trong [SECURITY_REVIEW.md](SECURITY_REVIEW.md).
- Mọi báo cáo được sinh đồng bộ từ `scripts/lib/corpusStats.ts` qua lệnh `npm run reports` để loại bỏ sai lệch số liệu giữa các tài liệu.
