# Báo cáo kiểm định chất lượng học liệu

Các số liệu dưới đây được tổng hợp trực tiếp từ kho dữ liệu thực tế (không gộp khái niệm và không tính bản nháp vào nội dung xuất bản).

- Tổng số bài học đã xuất bản (độc lập): 264
- Bài chuyên sâu (Deep Dive): 24
- Bài còn ở trạng thái nháp (draft): 0
- Số câu hỏi kiểm tra có căn cứ: 576
- Số bài giải thích hiểu lầm (Myth vs Fact): 300
- Số câu hỏi lớn (Big Questions): 30
- Số dòng thời gian (Time Machine): 40
- Số bản đồ chuyên đề (World Explorer): 30
- Số tuyên bố đã đối chiếu nguồn (Claim Verification): 578
- Phân loại trạng thái kiểm chứng: cross_checked: 201, source_checked: 63
- Số bản ghi được thẩm định bởi chuyên gia con người (human_reviewed): 0

## Cổng kiểm định tự động đã chạy

- Kiểm tra Zod schema cho toàn bộ 16 loại thực thể.
- Kiểm tra tính toàn vẹn khóa ngoại (sourceId, assetId, videoId, lessonId, branchId) và phát hiện vòng lặp trên đồ thị tiên quyết.
- Kiểm tra chống AI slop (cấm em-dash, en-dash, gạch nối lạm dụng, emoji, viết hoa kiểu tiếng Anh, cụm từ sáo rỗng, số liệu thiếu năm tham chiếu).
- Kiểm tra độ tương đồng ngữ nghĩa bằng 4-gram Jaccard trên toàn bộ kho bài học.
