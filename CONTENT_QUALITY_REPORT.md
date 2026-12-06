# Báo cáo kiểm định chất lượng học liệu

Mọi số liệu dưới đây được sinh từ nguồn thống kê duy nhất `scripts/lib/corpusStats.ts` trên dữ liệu thực tế.

- Tổng số bài học nền đã xuất bản (độc lập): 720
- Bài khám phá độc lập (nền): 600
- Bài chuyên sâu (Deep Dive nền): 120
- Bài What If? | Nếu như đã xuất bản: 1200 / mục tiêu dài hạn 2.400 (30 nhóm chủ đề, 0 bản nháp)
- Chỉ số hoàn thiện What If?: 1172 bài có khối phép tính tái lập, 23 bài tương tác tham số, 1200 bài có ảnh, 1190 bài có sơ đồ nguyên bản, 813 bài có video, 316 bài có mô phỏng, 1200 bài có quiz
- Kho câu hỏi What If? dự phòng đã phân loại: 5000
- Bộ sưu tập biên tập tuyển chọn: 100
- Tổng bài viết xuất bản toàn KnowledgeVerse: 1920
- Số câu hỏi kiểm tra: 1800 (nền) + 3601 (What If?) = 5401
- Số bài giải thích hiểu lầm (Myth vs Fact): 300
- Số câu hỏi lớn (Big Questions): 30
- Số dòng thời gian (Time Machine): 40
- Số bản đồ chuyên đề (World Explorer): 30
- Số nguồn học thuật đã đăng ký: 290
- Số tuyên bố đã đối chiếu nguồn (Claim Verification): 3891
- Phân loại trạng thái kiểm chứng: cross_checked: 1847, source_checked: 73
- Số bản ghi được thẩm định bởi chuyên gia con người (human_reviewed): 0

## Cổng kiểm định tự động đã chạy

- Kiểm tra Zod schema cho toàn bộ 16 loại thực thể.
- Kiểm tra tính toàn vẹn khóa ngoại (sourceId, assetId, videoId, lessonId, branchId) và phát hiện vòng lặp trên đồ thị tiên quyết.
- Kiểm tra phân loại tài nguyên ảnh (không cho phép ảnh raster gắn nhầm loại SVG) và nguồn không trỏ về trang chủ chung.
- Kiểm tra chống AI slop trên toàn bộ học liệu JSON và các báo cáo Markdown.
- Kiểm tra độ tương đồng ngữ nghĩa bằng 4-gram Jaccard trên toàn bộ kho bài học.
