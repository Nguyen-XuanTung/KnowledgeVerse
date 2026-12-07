# KnowledgeVerse 2.0

**Mỗi ngày, hiểu thêm một chút về thế giới.**

KnowledgeVerse 2.0 là nền tảng tạp chí khám phá tri thức phổ thông mã nguồn mở dành cho người đọc tò mò, chạy mặc định không cần đăng nhập (local-first PWA) trên IndexedDB, Cloudflare Workers và Cloudflare Static Assets.

## 1. Điểm mới trong phiên bản 2.0

- **Triết lý tạp chí khám phá, không giáo trình áp lực**: Không yêu cầu học theo thứ tự, không bắt buộc làm bài kiểm tra, không chuỗi ngày gây tội lỗi. Mở bài viết bất kỳ trong bữa sáng, lúc đi đường hoặc trước giờ ngủ.
- **16 chuyên mục theo dòng tò mò tự nhiên**: Từ *Nếu như?*, *Tại sao lại thế?*, *Thế giới vận hành thế nào?*, *Thế giới đã từng*, *Bộ não kỳ lạ*, *Nghe vô lý nhưng có thật* đến *Những nghịch lý kỳ lạ*, *Tiền bạc và cuộc sống*, *Thế giới vô hình*, *Những sinh vật kỳ lạ* và *Những thứ bình thường không hề bình thường*.
- **105 câu chuyện được viết và kiểm chứng độc lập + 10 Tuyển tập đọc liền mạch**: Kết nối cùng kho dự trữ 1.581 chủ đề đã khử trùng lặp và giữ nguyên vẹn kho lưu trữ 1.x (`/lesson`, `/what-if`, `/labs`, `/maps`, `/timelines`, `/graph`).
- **Trình đọc tạp chí 3 nền và chế độ Nghe miễn phí**: Nền Sáng Ngà, Giấy ấm và Tối Mực sâu; tùy chỉnh `Aa` với 3 phông chữ (`Newsreader`, `Lora`, `Be Vietnam Pro`), 4 cỡ chữ, 3 độ giãn dòng; tô sáng đoạn văn trực tiếp; nghe bài viết và trọn bộ Tuyển tập bằng Web Speech API cục bộ miễn phí có lưu vị trí nghe.

## 2. Lệnh phát triển và kiểm định nhanh

```bash
npm install
npm run content:validate   # Kiểm tra học liệu v1, toán học What If, anti-slop và nội dung 2.0
npm run typecheck          # Kiểm tra TypeScript toàn bộ dự án
npm run lint               # Kiểm tra ESLint (src, worker, scripts, tests)
npm run test               # Chạy kiểm thử đơn vị và Worker API (Vitest)
npm run build              # Biên dịch phân mảnh nội dung JSON và Vite bundle
npm run test:e2e           # Chạy kiểm thử trình duyệt Playwright toàn diện
```

## 3. Tài liệu kiến trúc và quy chuẩn biên tập

- Tầm nhìn sản phẩm 2.0: [`docs/PRODUCT_VISION.md`](docs/PRODUCT_VISION.md)
- Quy chuẩn kể chuyện và chống văn phong máy tạo: [`docs/EDITORIAL_GUIDELINES_VI.md`](docs/EDITORIAL_GUIDELINES_VI.md)
- Quy chuẩn kiểm chứng khoa học: [`docs/SCIENTIFIC_FACT_CHECKING.md`](docs/SCIENTIFIC_FACT_CHECKING.md)
- Kiểm toán kho v1 và bảng mở rộng 1.000 bài: [`docs/CONTENT_AUDIT_REPORT.md`](docs/CONTENT_AUDIT_REPORT.md) và [`docs/CONTENT_TASK_BOARD.md`](docs/CONTENT_TASK_BOARD.md)
- Thiết kế và kiến trúc kỹ thuật: [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) và [`ARCHITECTURE.md`](ARCHITECTURE.md)
- Báo cáo kiểm thử và phát hành: [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) và [`docs/FINAL_RELEASE_REPORT.md`](docs/FINAL_RELEASE_REPORT.md)
