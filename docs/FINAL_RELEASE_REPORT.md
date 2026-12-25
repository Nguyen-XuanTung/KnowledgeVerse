# Báo cáo phát hành giai đoạn đầu KnowledgeVerse 3.0

Ngày cập nhật: `2026-12-11` (`appVersion: 3.0.0`, dừng ở mốc 20 bài viết mẫu để người dùng đánh giá trước khi mở rộng hàng loạt).

## 1. Kiểm toán kho nội dung và định hướng biên tập

- **Kiểm toán toàn bộ dữ liệu thực tế (`content/v2/audit/v3-corpus-audit.json`, `docs/CONTENT_AUDIT_REPORT.md`)**:
  - Kho v1 gồm **3.150** mục (720 bài học, 2.100 bài What If, 300 hiểu lầm, 30 bản đồ và tư liệu): **929** mục có thể giữ tham khảo (`good_keep`), **531** chủ đề hay cần viết lại (`good_topic_rewrite`), **276** mục cần đổi góc kể (`potential_reangle`), **13** mục trùng lặp, **1.343** mục quá chung chung kiểu giáo trình và **58** mục cần tăng cường nguồn kiểm chứng.
  - Kho v2 nền gồm **105** câu chuyện: trung bình 618 từ mỗi bài, chỉ 20/105 bài có ảnh đại diện, 16 ảnh minh họa nội bài và 0 video nhúng trước đợt nâng cấp 3.0; chia làm **41** bài viết lại và **64** bài đổi góc kể giàu chiều sâu hơn.
- **Quy chuẩn biên tập KnowledgeVerse 3.0**: Đã cập nhật `docs/PRODUCT_VISION.md`, `docs/EDITORIAL_GUIDELINES_VI.md`, `docs/SCIENTIFIC_FACT_CHECKING.md`, `.agents/skills/knowledgeverse-editorial/SKILL.md` và bộ kiểm định `scripts/validate-v2.ts` (bắt buộc ảnh bìa, chú thích, phương pháp kể chuyện, mật độ hình ảnh và video tối thiểu theo độ dài bài, kèm danh sách 10 câu tự kiểm định chống AI slop).

## 2. Kết quả xây dựng đợt đầu (20 bài viết mẫu và 4 tuyển tập sách)

- **Kho chủ đề tuyển chọn (`content/v2/topic-backlog.json`, `docs/TOPIC_BACKLOG_INDEX.md`)**: **1.619** ý tưởng độc lập kèm 7 trường tuyển chọn (câu hỏi trung tâm, điểm bất ngờ, kiến thức thu nhận, góc kể, nguồn tiềm năng, tiềm năng đa phương tiện, mức độ trùng lặp), gồm **1.227** chủ đề đạt điểm hấp dẫn từ 9 trở lên.
- **20 bài viết mẫu hoàn chỉnh chuẩn 3.0 (`st-040` viết lại tại chỗ và `st-106` đến `st-124`)**:
  - Tổng dung lượng prose thực tế: **26.399 từ** (phủ cả 3 định dạng: 4 bài khám phá sâu `deep_explore` trên 2.600 từ gồm Mariana, Cáp quang biển, Pompeii và Thế giới không có con người; 12 bài kể chuyện `story` từ 1.003 đến 1.234 từ; 4 bài đọc nhanh `quick_read` từ 603 đến 730 từ).
  - Hình ảnh, video và mô phỏng tích hợp thực tế trên web: **52** ảnh tư liệu giấy phép mở mới tải từ Wikimedia Commons, NASA, NOAA, USGS (`public/media/photos/v3-*`), **34** sơ đồ SVG biên soạn mới (`public/media/diagrams/v3-diag-*.svg`), kết hợp tài sản đã kiểm định sẵn tạo nên **121** lượt ảnh và sơ đồ trực quan đặt đúng mạch bài, **29** lượt video YouTube xác minh sống kèm mốc thời gian (`18` video mới đăng ký trong `content/registries/videos/v3-flagship.json` và tái sử dụng các video xác minh sẵn), và **6** mô phỏng tương tác (gồm 2 mô phỏng định lượng mới là `sim-v3-01` về áp suất và tắt sáng theo độ sâu đại dương và `sim-v3-02` về lực thủy triều theo khoảng cách Mặt Trăng `1/d^3`).
- **4 Tuyển tập sách nhỏ (`ant-11` đến `ant-14`)**: Mỗi bộ gồm 5 chương, có ảnh bìa đại diện, lời mở đầu biên tập, ước lượng thời gian đọc và câu chuyển tiếp chương (`chapterTransitions`) giúp đọc liên tục từ đầu tới cuối mà không khóa chương sau bằng bài kiểm tra.

## 3. Hạ tầng đọc, bảo toàn dữ liệu cũ và bước mở rộng tiếp theo

- **Bảo toàn 100% tương thích ngược**: Toàn bộ đường dẫn v1 (`/lesson/:id`, `/what-if/:slug`, `/domain/:id`, `/labs/:id`) và v2 (`/story/:slug`), kho IndexedDB `knowledgeverse_local_v1`, lịch sử đọc, ghi chú, Sao lưu JSON và liên kết LifeHub được giữ nguyên. Không có bất kỳ thao tác ghi đè lịch sử Git hay triển khai đè lên môi trường production nào được thực hiện.
- **Đề xuất lộ trình sau khi nghiệm thu**: Sau khi người dùng đọc và phản hồi chất lượng 20 bài viết mẫu này, ưu tiên triển khai đợt 2 theo chuỗi 40 bài viết tiếp theo (20 bài ưu tiên viết lại từ top backlog `v3-corpus-audit.json` như giác quan động vật, ký ức sai, thành phố cổ, phát minh tình cờ kết hợp 20 bài chủ đề lịch sử, khoa học đời sống và địa lý tự nhiên) trước khi nhân rộng dần lên 100 rồi 300 bài.
