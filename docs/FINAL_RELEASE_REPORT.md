# Báo cáo tổng kết phát hành KnowledgeVerse 2.0

Ngày hoàn thành: `2026-12-07` (`appVersion: 2.0.0`).

## 1. Tóm tắt cải tổ sản phẩm

KnowledgeVerse 2.0 chuyển đổi hoàn toàn từ mô hình web giáo trình tra cứu (v1.x) sang tạp chí khám phá tri thức phổ thông với thông điệp **Mỗi ngày, hiểu thêm một chút về thế giới.** mà không bắt buộc đăng nhập, không chuỗi ngày gây áp lực và không bài tập ép buộc.

## 2. Số liệu kiểm toán v1 và kết quả nội dung 2.0

- **Kiểm toán toàn bộ kho v1 (3.150 mục trong `docs/CONTENT_AUDIT_REPORT.md`)**:
  - Giữ trong kho lưu trữ tra cứu v1 (`keep_archive`): **929** mục.
  - Cần biên tập nhẹ mở bài (`light_edit`): **276** mục.
  - Ưu tiên viết lại hoàn toàn sang văn phong kể chuyện (`full_rewrite`): **531** mục.
  - Cần bổ sung nguồn kiểm chứng (`needs_verification`): **58** mục.
  - Trùng lặp chủ đề (`duplicate`): **13** mục.
  - Tiêu đề nặng tính giáo trình hoặc sinh khuôn mẫu dài quá 90 ký tự (`low_appeal` và `archived_hidden`): **759** và **584** mục.
  - Toàn bộ tệp dữ liệu và đường dẫn v1 cũ đều được bảo toàn ở chế độ lưu trữ để không làm hỏng dấu trang và lịch sử đọc cũ của người dùng.
- **Kết quả xây dựng học liệu 2.0 (`content/v2/`)**:
  - Hệ chuyên mục mới: **16** chuyên mục dựa trên sự tò mò tự nhiên.
  - Kho ý tưởng đã khử trùng lặp: **1.581** chủ đề (xếp hàng mở rộng dài hạn hướng tới 1.000 bài viết).
  - Câu chuyện đã biên tập, kiểm chứng nguồn và xuất bản: **105** câu chuyện (77 `story`, 20 `quick_read`, 8 `deep_explore`; phân bố đều 6 đến 7 bài mỗi chuyên mục, gồm các câu chuyện lịch sử và thiên nhiên Việt Nam như Đô thị cổ Hội An, Văn Miếu Quốc Tử Giám, cáp quang biển, rừng ngập mặn và thành phố bọt biển).
  - Bộ sách Tuyển tập đọc liền mạch: **10** tuyển tập (`ant-01` đến `ant-10`, mỗi bộ 7 đến 15 chương).

## 3. Cải tiến trải nghiệm đọc, nghe và hạ tầng kỹ thuật

- **Trình đọc sách và tạp chí 3 nền**: Sáng Ngà (`light`), Giấy ấm (`paper`) và Tối Mực sâu (`dark`); bảng `Aa` chọn 3 phông chữ (`Newsreader`, `Lora`, `Be Vietnam Pro`), 4 cỡ chữ, 3 độ giãn dòng, 2 độ rộng cột, chế độ toàn màn hình, thanh tiến độ dính, tô sáng trực tiếp trong đoạn văn kèm ghi chú cá nhân và hộp công thức KaTeX thu gọn mặc định.
- **Chế độ Nghe bài viết miễn phí**: Tích hợp trực tiếp `window.speechSynthesis` cục bộ trên trình duyệt (`src/domain/audio/speechText.ts` và `src/infrastructure/audioEngine.ts`), tự nhận diện giọng tiếng Việt `vi-VN`, điều chỉnh tốc độ `0.85x` đến `1.5x`, tua theo đoạn câu, phát nối tiếp trọn bộ Tuyển tập, hẹn giờ tắt, Media Session và lưu vị trí nghe trong Dexie (`audioStates`, nâng DB cục bộ lên version 2).
- **Chế độ cá nhân không cần đăng nhập & gói ngoại tuyến**: Tiếp tục phát ZERO lời gọi mạng `/api/v1/auth/` hay `/api/v1/sync/` khi chưa đăng nhập, giữ nguyên liên kết quay về LifeHub và tương thích sao lưu JSON (`1.1.0` mở rộng `audioStates`), hỗ trợ lưu từng câu chuyện hoặc trọn bộ Tuyển tập vào Cache Storage (`downloadV2StoryOffline`, `downloadAnthologyOffline`).
