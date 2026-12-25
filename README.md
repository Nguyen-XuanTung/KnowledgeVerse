# KnowledgeVerse 3.0

**Mỗi ngày, hiểu thêm một chút về thế giới.**

KnowledgeVerse là tạp chí tri thức tiếng Việt. Bạn có thể đọc ngay mà không đăng nhập; lịch sử, ghi chú và mục đã lưu nằm trên trình duyệt. Hồ sơ khách và từng tài khoản dùng kho cục bộ riêng. Đăng nhập không chuyển dữ liệu giữa các kho và không tự bật đồng bộ qua Cloudflare Workers và D1.

## 1. Trải nghiệm hiện tại

- **Triết lý tạp chí khám phá, không giáo trình áp lực**: Không yêu cầu học theo thứ tự, không bắt buộc làm bài kiểm tra, không chuỗi ngày gây tội lỗi. Mở bài viết bất kỳ trong bữa sáng, lúc đi đường hoặc trước giờ ngủ.
- **17 chuyên mục theo dòng tò mò tự nhiên**: Từ *Nếu như?*, *Tại sao lại thế?*, *Thế giới vận hành thế nào?*, *Thế giới đã từng*, *Bộ não kỳ lạ*, *Nghe vô lý nhưng có thật* đến *Những nghịch lý kỳ lạ*, *Tiền bạc và cuộc sống*, *Thế giới vô hình*, *Những sinh vật kỳ lạ* *Những thứ bình thường không hề bình thường* và *Việt Nam kỳ thú*, nơi kể những chuyện có thật đáng ngạc nhiên về thiên nhiên, lịch sử và con người Việt Nam.
- **152 bài đã xuất bản và 15 tuyển tập**: Hôm nay giới thiệu bài nổi bật và chỗ đọc dở. Khám phá có mục lục 17 chuyên mục và bộ lọc theo nhu cầu. Kho lưu trữ 1.x vẫn mở ở `/lesson`, `/what-if`, `/labs`, `/maps`, `/timelines` và `/graph`.
- **Trình đọc tạp chí 3 nền và chế độ Nghe miễn phí**: Nền Sáng Ngà, Giấy ấm và Tối Mực sâu; tùy chỉnh `Aa` với 3 phông chữ (`Newsreader`, `Lora`, `Be Vietnam Pro`), 4 cỡ chữ, 3 độ giãn dòng; tô sáng đoạn văn trực tiếp; nghe bài viết và trọn bộ Tuyển tập bằng Web Speech API cục bộ miễn phí có lưu vị trí nghe.

## 2. Lệnh phát triển và kiểm định nhanh

```bash
npm ci
npm run dev                 # Giao diện cục bộ, đọc không cần đăng nhập
npm run content:validate   # Kiểm tra học liệu v1, toán học What If, anti-slop và nội dung 2.0
npm run typecheck          # Kiểm tra TypeScript toàn bộ dự án
npm run lint               # Kiểm tra ESLint (src, worker, scripts, tests)
npm run test               # Chạy kiểm thử đơn vị và Worker API (Vitest)
npm run build              # Biên dịch phân mảnh nội dung JSON và Vite bundle
npm run test:e2e           # Chạy kiểm thử trình duyệt Playwright toàn diện
```

Bản preview tĩnh không kết nối D1. Khi kiểm tra Worker, dùng cơ sở dữ liệu cục bộ riêng. Không dùng dữ liệu tài khoản thật trong bộ kiểm thử. Giấy phép phông chữ được lưu cùng tệp tại [public/fonts](public/fonts/).

## 3. Tài liệu kiến trúc và quy chuẩn biên tập

- Bản đồ dự án và nhật ký: [`docs/PROJECT_MAP.md`](docs/PROJECT_MAP.md) và [`work.log`](work.log)
- Tầm nhìn sản phẩm 3.0: [`docs/PRODUCT_VISION.md`](docs/PRODUCT_VISION.md)
- Quy chuẩn kể chuyện và chống văn phong máy tạo: [`docs/EDITORIAL_GUIDELINES_VI.md`](docs/EDITORIAL_GUIDELINES_VI.md)
- Quy chuẩn kiểm chứng khoa học: [`docs/SCIENTIFIC_FACT_CHECKING.md`](docs/SCIENTIFIC_FACT_CHECKING.md)
- Kiểm toán kho v1 và bảng mở rộng 1.000 bài: [`docs/CONTENT_AUDIT_REPORT.md`](docs/CONTENT_AUDIT_REPORT.md) và [`docs/CONTENT_TASK_BOARD.md`](docs/CONTENT_TASK_BOARD.md)
- Danh mục 152 bài kèm nhãn kiểm duyệt và kho ý tưởng tuyển chọn: [`docs/CONTENT_CATALOG.md`](docs/CONTENT_CATALOG.md), [`docs/CONTENT_BACKLOG.md`](docs/CONTENT_BACKLOG.md) và kho riêng của chuyên mục Việt Nam kỳ thú [`docs/VIET_NAM_KY_THU_BACKLOG.md`](docs/VIET_NAM_KY_THU_BACKLOG.md)
- Mốc phát hành Content Renaissance (trạng thái nội dung, cách thêm bài, bản production và cách rollback): [`docs/RELEASE_CHECKPOINT.md`](docs/RELEASE_CHECKPOINT.md)
- Thiết kế và kiến trúc kỹ thuật: [`docs/UI_UX_GUIDE.md`](docs/UI_UX_GUIDE.md) và [`ARCHITECTURE.md`](ARCHITECTURE.md)
- Báo cáo kiểm thử và phát hành: [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) và [`docs/FINAL_RELEASE_REPORT.md`](docs/FINAL_RELEASE_REPORT.md)
