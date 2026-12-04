# Báo cáo hiệu năng KnowledgeVerse

Báo cáo tổng hợp số liệu đo lường thực tế trên bản build production Vite và môi trường Node v24.14.0 (`win32 x64`) được lưu tại [benchmark-results.json](docs/benchmarks/benchmark-results.json).

![Biểu đồ độ trễ tìm kiếm và khung hình mô phỏng](docs/benchmarks/latency-benchmark.svg)

## 1. Kích thước gói build và phân tách mã nguồn

- Kích thước thư mục phân phối `dist/client`: 191 tệp, tổng dung lượng 21,58 MB (bao gồm toàn bộ ảnh tư liệu khoa học, sơ đồ SVG nguyên bản và font KaTeX phục vụ ngoại tuyến).
- Tệp JS khởi tạo ban đầu (`index-*.js`): 23,03 KB chưa nén, tương đương **7,90 KB gzip** (tổng khối lượng JS tải ban đầu khoảng 139,5 KB gzip).
- KaTeX và stylesheet toán học (`vendor-katex-*.js` 77,57 KB gzip) chỉ tải lười (lazy-load) khi người đọc mở khối công thức.
- 17 trang định tuyến tải lười theo đường dẫn; dữ liệu học liệu chia thành 24 mảnh JSON theo lĩnh vực (`public/content/domains/dom-01.json` đến `dom-24.json`) để tránh nhúng toàn bộ kho tri thức vào bundle JavaScript.

## 2. Hiệu năng công cụ cốt lõi

| Thành phần | Quy mô kiểm thử | Kết quả đo thực tế |
| --- | --- | --- |
| Search Engine (BM25 + chuẩn hóa dấu tiếng Việt) | 1.109 tài liệu | Thời gian dựng chỉ mục: 24,99 ms; Recall@5: 1,00; MRR: 1,00; p50: 47,32 ms; p95: 87,79 ms |
| Daily Discovery (MMR đa lĩnh vực) | 264 bài học | Thời gian lập phiên khám phá: 2,25 ms |
| Knowledge Graph (tìm đường BFS) | 648 khái niệm, 1.401 cạnh | Thời gian tìm đường ngắn nhất mẫu: 0,784 ms |
| 60 phòng thí nghiệm tương tác | 60 mô phỏng (RK4 & Seeded PRNG) | Trung bình 0,0426 ms mỗi khung hình; tối đa 1,083 ms |

## 3. Tối ưu Cloudflare Workers Free

- Cấu hình `run_worker_first: ["/api/*"]` trong `wrangler.jsonc` giúp toàn bộ yêu cầu tải HTML, JS, CSS, mảnh JSON nội dung, ảnh và SVG đi thẳng qua Cloudflare Static Assets (không tiêu tốn hạn mức 100.000 lượt gọi Worker/ngày).
- Worker `knowledgeverse` chỉ kích hoạt với `/api/v1/*`, đạt thời gian khởi động thực tế 5 ms khi triển khai lên Cloudflare.
