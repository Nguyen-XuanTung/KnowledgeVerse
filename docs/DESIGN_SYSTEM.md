# Hệ thống thiết kế KnowledgeVerse 2.0

Thiết kế của KnowledgeVerse 2.0 lấy cảm hứng từ tinh thần đọc yên tĩnh của sách giấy và tạp chí khoa học biên tập kỹ, ưu tiên dễ đọc trên màn hình nhỏ lẫn máy tính.

## 1. Ba bảng màu đọc trọn vẹn

1. **Sáng Ngà (Light Ivory, mặc định)**: Nền chính `#FAF9F6`, bề mặt phụ `#F2F1EC`, thẻ nâng `#FFFFFF`, chữ chính `#161B26`, màu nhấn xanh lam trầm `#0F4C5C`. Tương phản chữ và nút đạt chuẩn truy cập WCAG AA (> 7:1).
2. **Giấy ấm (Paper / Sepia)**: Nền `#F6EFE0`, bề mặt `#ECE2CB`, thẻ nâng `#FCF8EE`, chữ nâu mực `#2B2118`, màu nhấn nâu đất ấm `#8C4A22`, giảm chói mắt xanh khi đọc lâu.
3. **Tối Mực sâu (Dark Deep Ink)**: Nền `#0D1119`, bề mặt `#151C28`, thẻ nâng `#1C2536`, chữ sáng dịu `#ECEFF5`, màu nhấn `#60A5FA`, tránh nền đen kịt gây bóng ma chữ.

## 2. Kiểu chữ và nhịp đọc

- **Tiêu đề và đoạn trích dẫn ngắn**: `Newsreader` (serif biên tập tạp chí).
- **Nội dung câu chuyện**: Người đọc tùy chọn qua bảng `Aa` ngay trên thanh đọc giữa `Newsreader`, `Lora` (serif sách cổ điển) và `Be Vietnam Pro` (sans mạch lạc), 4 cỡ chữ (`sm`, `md`, `lg`, `xl`), 3 độ giãn dòng (`1.55`, `1.78`, `2.0`) và 2 độ rộng cột (`65ch`, `76ch`).
- **Tô sáng và ghi chú trực tiếp**: Đoạn bôi đen được lưu vào IndexedDB và tô nền mềm `.kv-highlight` ngay trong đoạn văn.

## 3. Kiến trúc điều hướng 4 điểm chạm

Thanh điều hướng cố định giữ gọn đúng 4 mục chính (`Hôm nay`, `Khám phá`, `Tuyển tập`, `Thư viện`), kết hợp các biểu tượng phụ tìm kiếm, đổi nhanh 3 chế độ nền, cài đặt và liên kết quay về LifeHub trên đầu trang. Khi kích hoạt nghe bài viết, thanh `AudioPlayerBar` neo phía trên thanh điều hướng di động để không che mất nút chuyển trang.
