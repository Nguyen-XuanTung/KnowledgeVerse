# Phông chữ

Be Vietnam Pro, Lora và Newsreader được phục vụ từ cùng origin, không tải font từ Google khi chạy ứng dụng. Các tập ký tự tiếng Việt, Latin và Latin mở rộng được giữ nguyên. Xem giấy phép SIL Open Font License 1.1 và thông báo bản quyền trong thư mục này. Không preload cả bảng font; trình duyệt chọn tập ký tự và kiểu chữ cần cho nội dung đang hiển thị.

Ba file `newsreader-normal-*.woff2` được tạo từ bộ WOFF2 gốc của Google Fonts bằng FontTools 4.62.1. Giữ nguyên trục cỡ quang học (`opsz` 6–72), danh sách ký tự và quy tắc thay dấu; chỉ giới hạn `wght` từ 200–800 còn 400–600, đúng khoảng đã dùng trong CSS. Lệnh kỹ thuật tương đương là `fontTools.varLib.instancer.instantiateVariableFont(font, {'wght': (400, 600)})`. Không sửa phông Lora có tên dành riêng, hoặc các file Be Vietnam Pro và Newsreader nghiêng.

Nguồn:

- [Be Vietnam Pro](https://github.com/google/fonts/tree/main/ofl/bevietnampro)
- [Lora](https://github.com/google/fonts/tree/main/ofl/lora)
- [Newsreader](https://github.com/google/fonts/tree/main/ofl/newsreader)
