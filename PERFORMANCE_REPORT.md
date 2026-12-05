# Báo cáo hiệu năng KnowledgeVerse

Báo cáo tổng hợp số liệu đo lường thực tế trên bản build production Vite và môi trường Node v24.14.0 (`win32 x64`) được lưu tại [benchmark-results.json](docs/benchmarks/benchmark-results.json).

![Biểu đồ độ trễ tìm kiếm và khung hình mô phỏng](docs/benchmarks/latency-benchmark.svg)

## 1. Kích thước gói build và giới hạn Cloudflare Free

- Thư mục phân phối `dist/client`: **310 tệp** tài sản tĩnh (Wrangler đọc 318 mục cả cấu hình ẩn, dưới rất xa ngưỡng 20.000 tệp của Cloudflare Static Assets), tổng dung lượng **46,67 MB**, tệp đơn lớn nhất `ast-pillars-jwst.png` có kích thước **3.190.726 byte** (~3,04 MiB, dưới giới hạn 25 MiB).
- Tệp JS khởi tạo ban đầu (`index-*.js`): **28,42 kB** theo báo cáo Vite (`9,79 kB` gzip; `27,75 KiB` chưa nén và `9,56 KiB` gzip đo nhị phân trực tiếp).
- Worker bundle (`npx wrangler deploy --dry-run`): **858,86 KiB** chưa nén, tương đương **142,33 KiB gzip** (dưới rất xa giới hạn 3 MB nén của Cloudflare Workers Free).
- KaTeX (`vendor-katex-*.js`, 77,96 KB gzip) chỉ tải lười khi mở khối công thức; 17 trang định tuyến tải lười theo đường dẫn; học liệu chia theo mảnh lĩnh vực (`public/content/domains/dom-01.json` đến `dom-24.json`).

## 2. Hiệu năng công cụ cốt lõi

| Thành phần | Quy mô kiểm thử | Kết quả đo thực tế |
| --- | --- | --- |
| Search Engine (BM25 + chuẩn hóa dấu tiếng Việt) | 1.817 tài liệu | Thời gian dựng chỉ mục: 36,94 ms; Recall@5: 1,00; MRR: 1,00; p50: 75,022 ms; p95: 116,254 ms |
| Daily Discovery (MMR đa lĩnh vực) | 720 bài học | Thời gian lập phiên khám phá: 3,498 ms |
| Knowledge Graph (tìm đường BFS) | 648 khái niệm, 1.401 cạnh | Thời gian tìm đường ngắn nhất mẫu: 0,655 ms |
| 60 phòng thí nghiệm tương tác | 60 mô phỏng (gồm RK4 & Seeded PRNG) | Trung bình 0,0315 ms mỗi khung hình; tối đa 0,7921 ms |

## 3. Tối ưu Cloudflare Workers Free

- Cấu hình `run_worker_first: ["/api/*"]` trong `wrangler.jsonc` đưa toàn bộ yêu cầu tải HTML, JS, CSS, `/version.json`, mảnh JSON nội dung, ảnh và SVG đi thẳng qua Cloudflare Static Assets miễn phí (không tiêu tốn hạn mức 100.000 lượt gọi Worker/ngày).
- Client đồng bộ (`syncClient.ts`) sử dụng cờ `kv_cloud_active` để người dùng chế độ khách (Guest mode) không gửi request `/api/*` không cần thiết khi trực tuyến hoặc mở lại từ LifeHub.
- Service Worker (`public/sw.js`) dùng cache `kv-shell-v1.1` kết hợp chiến lược network-first cho `/content/*` để tự động cập nhật học liệu mới khi trực tuyến trong khi vẫn giữ nguyên bộ nhớ đệm ngoại tuyến và IndexedDB cục bộ (`kv:flush-progress` và `visibilitychange`).
