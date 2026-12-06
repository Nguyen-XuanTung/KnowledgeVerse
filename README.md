# KnowledgeVerse | Vũ trụ tri thức

Nền tảng khám phá tri thức phổ thông bằng tiếng Việt: kết hợp bài giải thích trực giác theo tầng độ sâu, công thức toán học KaTeX, hình ảnh tư liệu kiểm chứng bản quyền, video tôn trọng quyền riêng tư và 60 phòng thí nghiệm khoa học tương tác.

- **Trang web production (Cloudflare Workers Free)**: https://knowledgeverse.hanpath.workers.dev
- **Kho mã nguồn**: https://github.com/Nguyen-XuanTung/KnowledgeVerse.git

## Giao diện thực tế

| Khám phá hằng ngày (Desktop) | Giao diện di động (390px) | Chế độ nền tối (Dark Mode) |
| --- | --- | --- |
| ![Trang chủ Desktop](docs/screenshots/01-desktop-homepage.png) | ![Trang chủ Di động](docs/screenshots/02-mobile-homepage.png) | ![Trang chủ nền tối](docs/screenshots/03-dark-mode.png) |

| Trình đọc bài học theo nhu cầu | Bản đồ chủ quyền Việt Nam | Phòng thí nghiệm xác suất |
| --- | --- | --- |
| ![Bài đọc tri thức](docs/screenshots/06-article-reader.png) | ![Bản đồ Việt Nam](docs/screenshots/15-world-explorer.png) | ![Mô phỏng Nghịch lý sinh nhật](docs/screenshots/18-math-sim.png) |

## Quy mô tri thức trong phiên bản hiện tại

<!-- STATS:START -->
| Thành phần | Số lượng đã kiểm chứng | Ghi chú phạm vi |
| --- | --- | --- |
| Lĩnh vực tri thức | 24 | Bao phủ Vũ trụ, Vật lý, Hóa học, Toán học, Sinh học, Y học, Não bộ, Tâm lý, Lịch sử, Địa lý, Kinh tế, AI |
| Nhánh kiến thức & Lộ trình | 240 nhánh, 72 lộ trình | Phân bổ đều 10 nhánh và 3 lộ trình cho mỗi lĩnh vực |
| Bài học nền xuất bản | 720 bài (600 khám phá + 120 chuyên sâu) | Vượt kiểm tra trùng lặp Jaccard 4-gram và chống AI slop |
| Chuyên mục What If? / Nếu như | 2100 bài xuất bản trên 30 nhóm chủ đề | Kèm 5000 câu hỏi dự phòng đã phân loại và 100 bộ sưu tập |
| Đồ thị tri thức | 648 khái niệm, 1401 liên kết | Đảm bảo cấu trúc DAG không vòng lặp |
| Câu hỏi kiểm tra hiểu biết | 8101 câu (1800 nền + 6301 What If?) | Giải thích phản hồi 5 phần và phân tích phương án nhiễu |
| Hiểu lầm vs Sự thật & Câu hỏi lớn | 300 hiểu lầm, 30 câu hỏi lớn | Phân tách rõ kiến thức xác lập, giả thuyết và vấn đề còn tranh luận |
| Dòng thời gian & Bản đồ chuyên đề | 40 dòng thời gian, 30 bản đồ | Thể hiện rõ Quần đảo Hoàng Sa, Quần đảo Trường Sa và Biển Đông |
| Phòng thí nghiệm tương tác | 160 mô phỏng (60 nền + 100 What If?) | 152 mô hình định lượng và 8 mô hình minh họa cơ chế |
| Hình ảnh & Video | 472 ảnh/sơ đồ (300 mới What If?), 612 video | 93 ảnh tư liệu, 8 sơ đồ raster, 371 SVG |
<!-- STATS:END -->

## Kiến trúc kỹ thuật

- **Lõi nghiệp vụ thuần TypeScript (`src/domain`)**: Tìm kiếm BM25 không dấu tiếng Việt, tìm đường đồ thị tri thức BFS, gợi ý đa lĩnh vực theo quỹ thời gian, ôn tập ngắt quãng SM-2 và hợp nhất đồng bộ LWW.
- **60 bộ mô phỏng (`src/simulations`)**: 6 nhóm động cơ độc lập (`astronomyPhysics`, `chemBio`, `earthEnv`, `mathProb`, `econFinance`, `techAi`) chạy hoàn toàn ở phía trình duyệt với độ trễ trung bình 0,0426 ms mỗi khung hình.
- **Lưu trữ cục bộ trước (`src/infrastructure`)**: IndexedDB qua Dexie cho phép đọc ngoại tuyến, ghi chú, lưu bộ sưu tập và xuất/nhập sao lưu JSON dưới 5 MB mà không bắt buộc đăng nhập.
- **Tối ưu Cloudflare Free (`worker/`)**: `wrangler.jsonc` dùng `run_worker_first: ["/api/*"]` để phục vụ giao diện, ảnh và 24 mảnh nội dung JSON qua Cloudflare Static Assets miễn phí. API Hono + D1 chỉ xử lý xác thực PBKDF2-SHA256, CSRF và đồng bộ khi `AUTH_SECRET` được thiết lập.

![Hiệu năng tìm kiếm và mô phỏng](docs/benchmarks/latency-benchmark.svg)

## Lệnh phát triển và kiểm thử

```bash
npm install
npm run content:validate   # Kiểm tra Zod schema, DAG, chống AI slop và trùng lặp
npm run test:unit          # Chạy unit test lõi nghiệp vụ và mô phỏng
npm run test:integration   # Chạy test Worker API và cô lập dữ liệu D1
npm run build              # Dựng dữ liệu tĩnh phân mảnh và gói Vite production
npm run test:e2e           # Chạy 21 kịch bản Playwright và kiểm tra trợ năng axe-core
npm run benchmark          # Đo hiệu năng tìm kiếm, đồ thị và 60 mô phỏng
npx wrangler deploy        # Triển khai lên Cloudflare Workers Free
```

## Tài liệu kỹ thuật và kiểm định đi kèm

- Kiến trúc hệ thống: [ARCHITECTURE.md](ARCHITECTURE.md)
- Bản đồ chương trình học: [CURRICULUM_MAP.md](CURRICULUM_MAP.md)
- Kiểm định chất lượng học liệu: [CONTENT_QUALITY_REPORT.md](CONTENT_QUALITY_REPORT.md)
- Nguồn học thuật và bản quyền: [SOURCE_AND_LICENSE_REPORT.md](SOURCE_AND_LICENSE_REPORT.md), [CONTENT_LICENSES.md](CONTENT_LICENSES.md), [IMAGE_CREDITS.md](IMAGE_CREDITS.md), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
- Phủ sóng hình ảnh và video: [MEDIA_COVERAGE_REPORT.md](MEDIA_COVERAGE_REPORT.md)
- Kiểm thử 60 mô phỏng: [SIMULATION_VALIDATION_REPORT.md](SIMULATION_VALIDATION_REPORT.md)
- Báo cáo kiểm thử phần mềm: [TEST_REPORT.md](TEST_REPORT.md)
- Báo cáo hiệu năng: [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md)
- Đánh giá bảo mật và riêng tư: [SECURITY_REVIEW.md](SECURITY_REVIEW.md)
- Hướng dẫn triển khai tiếng Việt: [DEPLOYMENT_GUIDE_VI.md](DEPLOYMENT_GUIDE_VI.md)
- Tổng kết phát hành v1.0: [FINAL_RELEASE_REPORT.md](FINAL_RELEASE_REPORT.md)

## Tuyên bố trách nhiệm và phạm vi v1.0

- Nội dung thuộc các lĩnh vực Y học (`dom-06`), Não bộ và Giấc ngủ (`dom-07`), Tâm lý học (`dom-08`) chỉ nhằm mục đích giáo dục phổ thông, không thay thế chẩn đoán hoặc chỉ định y khoa cá nhân.
- Nội dung Tài chính cá nhân (`dom-17`) chỉ trình bày nguyên lý tài chính, không phải lời khuyên đầu tư.
- Phiên bản v1.0 tập trung vào 264 bài học biên soạn chọn lọc (thay vì tạo hàng loạt theo mẫu), 55 tài nguyên hình ảnh và 72 video đã xác minh; dữ liệu hiện đánh dấu `human_reviewed: 0` và phụ đề video ở trạng thái `unverified`.
