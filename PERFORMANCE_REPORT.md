# Báo cáo hiệu năng KnowledgeVerse

Báo cáo tổng hợp số liệu đo lường thực tế trên bản build production Vite và môi trường Node v24.14.0 (`win32 x64`) được lưu tại [benchmark-results.json](docs/benchmarks/benchmark-results.json).

![Biểu đồ độ trễ tìm kiếm và khung hình mô phỏng](docs/benchmarks/latency-benchmark.svg)

## 1. Kích thước gói build và giới hạn Cloudflare Free

- Thư mục phân phối `dist/client`: **598 tệp** tài sản tĩnh (Wrangler đọc 610 mục gồm cấu hình ẩn, dưới rất xa ngưỡng 20.000 tệp của Cloudflare Static Assets), tổng dung lượng **95,64 MB**, tệp đơn lớn nhất `content/search-index.json` có kích thước **6.291.829 byte** (~6,00 MiB, dưới giới hạn 25 MiB; tệp ảnh lớn nhất `ast-pillars-jwst.png` là **3.190.726 byte**).
- Tệp JS khởi tạo ban đầu (`index-*.js`): **40,80 kB** theo báo cáo Vite (`13,16 kB` gzip; `12,86 KiB` gzip theo phép đo benchmark).
- Worker bundle (`npx wrangler deploy --dry-run`): **860,80 KiB** chưa nén, tương đương **142,70 KiB gzip** (dưới rất xa giới hạn 3 MB nén của Cloudflare Workers Free).
- KaTeX (`vendor-katex-*.js`, 77,96 KB gzip) chỉ tải lười khi mở khối công thức; các trang định tuyến tải lười theo đường dẫn; học liệu nền chia mảnh theo 24 lĩnh vực (`public/content/domains/dom-01.json` đến `dom-24.json`) và học liệu What If? chia mảnh theo 30 nhóm chủ đề (`public/content/what-if/groups/wig-01.json` đến `wig-30.json`).

## 2. Hiệu năng công cụ cốt lõi

| Thành phần | Quy mô kiểm thử | Kết quả đo thực tế |
| --- | --- | --- |
| Search Engine (BM25 + chuẩn hóa dấu tiếng Việt) | 4.332 tài liệu (9 mảnh `/content/search/`) | Thời gian dựng chỉ mục: 256,96 ms; Recall@5: 1,00; MRR: 1,00; p50: 9,858 ms; p95: 13,147 ms (15 truy vấn) |
| Daily Discovery (MMR đa lĩnh vực) | 720 bài học nền | Thời gian lập phiên khám phá: 5,632 ms |
| Knowledge Graph (tìm đường BFS) | 648 khái niệm, 1.401 cạnh | Thời gian tìm đường ngắn nhất mẫu: 1,161 ms |
| 160 phòng thí nghiệm tương tác | 160 mô phỏng (gồm RK4 & Seeded PRNG) | Trung bình 0,0907 ms mỗi khung hình; tối đa 4,0352 ms |

## 3. Tối ưu Cloudflare Workers Free

- Cấu hình `run_worker_first: ["/api/*"]` trong `wrangler.jsonc` đưa toàn bộ yêu cầu tải HTML, JS, CSS, `/version.json`, mảnh JSON nội dung, ảnh và SVG đi thẳng qua Cloudflare Static Assets miễn phí (không tiêu tốn hạn mức 100.000 lượt gọi Worker/ngày).
- Client đồng bộ (`syncClient.ts`) sử dụng cờ `kv_cloud_active` để người dùng chế độ khách (Guest mode) không gửi request `/api/*` không cần thiết khi trực tuyến hoặc mở lại từ LifeHub.
- Service Worker (`public/sw.js`) dùng cache `kv-shell-v1.3` kết hợp chiến lược network-first cho `/content/*` để tự động cập nhật học liệu v1.3 mới khi trực tuyến trong khi vẫn giữ nguyên bộ nhớ đệm ngoại tuyến và IndexedDB cục bộ (`kv:flush-progress` và `visibilitychange`).
