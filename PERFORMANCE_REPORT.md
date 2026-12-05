# Báo cáo hiệu năng KnowledgeVerse

Báo cáo tổng hợp số liệu đo lường thực tế trên bản build production Vite v1.1 và môi trường Node v24.14.0 (`win32 x64`) được lưu tại [benchmark-results.json](docs/benchmarks/benchmark-results.json).

![Biểu đồ độ trễ tìm kiếm và khung hình mô phỏng](docs/benchmarks/latency-benchmark.svg)

## 1. Kích thước gói build và giới hạn Cloudflare Free

- Thư mục phân phối `dist/client`: **240 tệp** (dưới ngưỡng 20.000 tệp của Cloudflare Static Assets), tổng dung lượng **33,08 MB**, tệp đơn lớn nhất `3.190.726` byte (~3,04 MiB, dưới giới hạn 25 MiB).
- Tệp JS khởi tạo ban đầu (`index-*.js`): **26,68 KB** chưa nén (**9,33 KB gzip** trong Vite build; `9,11 KB` đo trực tiếp bởi script benchmark từ tệp nén).
- Worker bundle (`npx wrangler deploy --dry-run`): **858,86 KiB** chưa nén, tương đương **142,33 KiB gzip** (dưới rất xa giới hạn 3 MB nén của Cloudflare Workers Free).
- KaTeX (`vendor-katex-*.js`, 77,96 KB gzip) chỉ tải lười khi mở khối công thức; 17 trang định tuyến tải lười theo đường dẫn; học liệu chia theo mảnh lĩnh vực (`public/content/domains/dom-01.json` đến `dom-24.json`).

## 2. Hiệu năng công cụ cốt lõi

| Thành phần | Quy mô kiểm thử | Kết quả đo thực tế |
| --- | --- | --- |
| Search Engine (BM25 + chuẩn hóa dấu tiếng Việt) | 1.528 tài liệu | Thời gian dựng chỉ mục: 23,47 ms; Recall@5: 1,00; MRR: 1,00; p50: 53,319 ms; p95: 99,149 ms |
| Daily Discovery (MMR đa lĩnh vực) | 576 bài học | Thời gian lập phiên khám phá: 2,922 ms |
| Knowledge Graph (tìm đường BFS) | 648 khái niệm, 1.401 cạnh | Thời gian tìm đường ngắn nhất mẫu: 0,617 ms |
| 60 phòng thí nghiệm tương tác | 60 mô phỏng (gồm RK4 & Seeded PRNG) | Trung bình 0,034 ms mỗi khung hình; tối đa 0,8918 ms |

## 3. Tối ưu Cloudflare Workers Free

- Cấu hình `run_worker_first: ["/api/*"]` trong `wrangler.jsonc` đưa toàn bộ yêu cầu tải HTML, JS, CSS, `/version.json`, mảnh JSON nội dung, ảnh và SVG đi thẳng qua Cloudflare Static Assets miễn phí (không tiêu tốn hạn mức 100.000 lượt gọi Worker/ngày).
- Service Worker (`public/sw.js`) dùng cache `kv-shell-v1.1` kết hợp chiến lược network-first cho `/content/*` để tự động cập nhật học liệu v1.1 khi trực tuyến trong khi vẫn giữ bộ nhớ đệm ngoại tuyến và IndexedDB cục bộ.
