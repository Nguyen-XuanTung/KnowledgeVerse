# Báo cáo phát hành KnowledgeVerse

## 1. Địa chỉ vận hành và mã nguồn

- Phiên bản production (Cloudflare Workers Free + Static Assets + D1): https://knowledgeverse.hanpath.workers.dev
- Kho mã nguồn chính thức: https://github.com/Nguyen-XuanTung/KnowledgeVerse.git (nhánh `main`)
- Đạt đủ cả 5 chỉ tiêu mở rộng quy mô lớn (1.200 khám phá, 240 chuyên sâu, 2.000 hình ảnh, 600 video, 6.000 câu hỏi): Chưa đạt hết, báo cáo trung thực số thực tế bên dưới

## 2. Quy mô học liệu và tính năng đã kiểm chứng từ nguồn thống kê duy nhất

- Hệ thống phân loại tri thức: 24 lĩnh vực, 240 nhánh kiến thức, 72 lộ trình học, đồ thị tri thức 648 khái niệm với 1401 liên kết (DAG không vòng lặp).
- Bài học xuất bản: 684 bài độc lập (570 khám phá, 114 chuyên sâu Deep Dive), 0 bài nháp.
- Kiểm tra hiểu biết và phản biện: 1650 câu hỏi có căn cứ, 300 phân tích Hiểu lầm và Sự thật, 30 Câu hỏi lớn.
- Khám phá trực quan và tương tác: 40 dòng thời gian, 30 bản đồ chuyên đề, 60 phòng thí nghiệm tương tác (56 mô hình định lượng, 4 mô hình minh họa cơ chế).
- Tài nguyên hình ảnh đã xuất bản: 172 (gồm 93 ảnh tư liệu thực tế, 8 sơ đồ raster và 71 sơ đồ SVG nguyên bản; đã kiểm định ngữ nghĩa: 172/172).
- Thư viện video: 207 video khả dụng (Tiếng Việt: 20, Tiếng Anh: 187; nhúng `youtube-nocookie`: 207, liên kết ngoài: 0; phụ đề Việt thủ công: 72, tự động ASR: 18, chỉ dịch tự động: 115).
- Nguồn và tuyên bố: 156 nguồn, 1418 tuyên bố đối chiếu (0 `human_reviewed`).

## 3. Kết quả kiểm thử và giới hạn minh bạch

- Chi tiết kết quả kiểm thử đơn vị, tích hợp Worker và E2E được ghi trong [TEST_REPORT.md](TEST_REPORT.md).
- Chi tiết đo lường hiệu năng được ghi trong [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md).
- Đánh giá bảo mật phụ thuộc và đồng bộ được ghi trong [SECURITY_REVIEW.md](SECURITY_REVIEW.md).
- Mọi báo cáo được sinh đồng bộ từ `scripts/lib/corpusStats.ts` qua lệnh `npm run reports` để loại bỏ sai lệch số liệu giữa các tài liệu.
