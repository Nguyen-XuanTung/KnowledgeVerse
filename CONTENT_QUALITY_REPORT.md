# Báo cáo kiểm định chất lượng học liệu

Mọi số liệu dưới đây được sinh từ nguồn thống kê duy nhất `scripts/lib/corpusStats.ts` trên dữ liệu thực tế.

- Tổng số bài học đã xuất bản (độc lập): 648
- Bài khám phá độc lập: 540 / mục tiêu 1.200
- Bài chuyên sâu (Deep Dive): 108 / mục tiêu 240
- Bài còn ở trạng thái nháp (draft): 0
- Số câu hỏi kiểm tra có căn cứ: 1500 / mục tiêu 6.000
- Số bài giải thích hiểu lầm (Myth vs Fact): 300
- Số câu hỏi lớn (Big Questions): 30
- Số dòng thời gian (Time Machine): 40
- Số bản đồ chuyên đề (World Explorer): 30
- Số nguồn học thuật đã đăng ký: 138
- Số tuyên bố đã đối chiếu nguồn (Claim Verification): 1346
- Phân loại trạng thái kiểm chứng: cross_checked: 575, source_checked: 73
- Số bản ghi được thẩm định bởi chuyên gia con người (human_reviewed): 0

## Cổng kiểm định tự động đã chạy

- Kiểm tra Zod schema cho toàn bộ 16 loại thực thể.
- Kiểm tra tính toàn vẹn khóa ngoại (sourceId, assetId, videoId, lessonId, branchId) và phát hiện vòng lặp trên đồ thị tiên quyết.
- Kiểm tra phân loại tài nguyên ảnh (không cho phép ảnh raster gắn nhầm loại SVG) và nguồn không trỏ về trang chủ chung.
- Kiểm tra chống AI slop trên toàn bộ học liệu JSON và các báo cáo Markdown.
- Kiểm tra độ tương đồng ngữ nghĩa bằng 4-gram Jaccard trên toàn bộ kho bài học.
