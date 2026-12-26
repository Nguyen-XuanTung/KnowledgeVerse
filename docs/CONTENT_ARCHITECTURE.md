# Kiến trúc học liệu KnowledgeVerse 2.0

## 1. Bốn tầng dữ liệu rõ ràng

1. **17 chuyên mục khám phá (`content/v2/categories.json`)**: Lưu danh mục trải nghiệm đọc tự nhiên từ `neu-nhu` đến `viet-nam-ky-thu`, kèm mô tả, màu nhấn và thứ tự hiển thị. Chuyên mục lớn có thể khai báo `themes` (danh sách nhóm, mỗi nhóm một tiêu đề và các ID bài); mỗi bài đã xuất bản của chuyên mục phải nằm ở đúng một nhóm, và trang chuyên mục hiển thị các nhóm thành kệ có ảnh bìa.
2. **Kho ý tưởng khử trùng lặp (`content/v2/topic-backlog.json`)**: Chứa hơn 1.500 chủ đề được tuyển chọn và lọc trùng lặp theo Jaccard 4-gram và chuẩn hóa không dấu, làm nguồn cấp có kiểm soát cho các đợt xuất bản kế tiếp (`docs/TOPIC_BACKLOG_INDEX.md`).
3. **Các tập truyện đã kiểm chứng (`content/v2/stories/*.json`)**: Chỉ những câu chuyện đạt `verificationStatus: "verified"`, `editorialStatus: "published"`, điểm chấm rubric từ 85/100 trở lên, nguồn non-homepage hợp lệ và vượt qua cổng anti-slop mới được biên dịch vào gói phân mảnh công khai.
4. **10 Tuyển tập đọc liền mạch (`content/v2/anthologies.json`)**: Sắp xếp các câu chuyện thành chuỗi chương hồi theo chủ đề thống nhất để đọc hoặc nghe nối tiếp.

## 2. Đường ống kiểm định và phân mảnh tĩnh

- `scripts/audit-v1-corpus.ts`: Kiểm toán 3.150 mục v1 sang `content/v2/audit/v1-content-audit.json` và `docs/CONTENT_AUDIT_REPORT.md`.
- `scripts/build-topic-backlog.ts`: Tổng hợp và khử trùng lặp hơn 1.500 chủ đề hạt giống sang `content/v2/topic-backlog.json`.
- `scripts/wire-v2-links.ts`: Tính lại số từ thực tế, gán liên kết hai chiều `relatedStoryIds`, gắn `anthologyIds`, đồng bộ trạng thái `published` trong `topic-backlog.json` và xuất `content/v2/checkpoint.json`.
- `scripts/validate-v2.ts`: Kiểm tra Zod schema, chống văn phong máy tạo, đa dạng 3 từ mở đầu (< 15%), tương đồng 4-gram (<= 0.35), ranh giới nhận thức (`whatIfAssumptions`, `epistemicNote`), URL nguồn và tệp ảnh/mô phỏng trên ổ đĩa.
- `scripts/build-content.ts`: Biên dịch `public/content/v2/index.json`, `public/content/v2/categories/<id>.json`, `public/content/v2/anthologies.json`, mảnh tìm kiếm `public/content/search/v2-1.json` (xếp ưu tiên đầu danh sách) cùng toàn bộ dữ liệu lưu trữ v1.
