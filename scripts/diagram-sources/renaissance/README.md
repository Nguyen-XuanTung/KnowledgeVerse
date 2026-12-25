# Mã nguồn sơ đồ Content Renaissance

Các tệp `*-svgs.mjs` ở đây sinh ra 83 sơ đồ và biểu đồ SVG trong `public/media/diagrams/`, dùng trong 26 bài: st-128 tới st-142 và 11 bài viết lại (st-002, st-016, st-017, st-032, st-034, st-045, st-047, st-061, st-064, st-085, st-095). Chạy lại một tệp sẽ ghi đè đúng những SVG nó sinh ra. Ngày 25/12/2026, mọi tệp đầu ra đều trùng từng byte với bản đã xuất bản.

Phần còn lại trong 374 sơ đồ của đợt này không có mã sinh. Với những hình đó, tệp SVG trong `public/media/diagrams/` là bản gốc: sửa trực tiếp chữ trong tệp.

## Cách dùng

Chạy từ thư mục gốc của repo, không cần cài thêm gói:

```sh
node scripts/diagram-sources/renaissance/g73-svgs.mjs
node scripts/diagram-sources/renaissance/coast-svgs.mjs scripts/diagram-sources/renaissance/data/coast-gb.json
node scripts/diagram-sources/renaissance/jev-svgs.mjs scripts/diagram-sources/renaissance/data/coal-series.json
```

Để so với bản đã xuất bản mà không ghi đè, đặt biến `KV_DIAGRAM_OUT` thành một thư mục tạm, kết thúc bằng `/`, rồi so từng tệp.

Sau khi sửa một hình:

1. Mở SVG trong trình duyệt, kiểm chữ không tràn khung và không đè lên nhau.
2. Sửa `altVi`, `captionVi` hoặc `basis` của hình đó trong `scripts/data/renaissance-diagrams.json` nếu nội dung đổi.
3. Chạy `npx tsx scripts/register-diagrams.ts scripts/data/renaissance-diagrams.json content/registries/assets/renaissance-diagrams.json`, rồi `npm run content:validate`.

## Tệp trong thư mục

- `helpers.mjs`: khung SVG, bảng màu, phông chữ và các hàm vẽ dùng chung.
- `*-svgs.mjs`: mỗi tệp vẽ các hình của một bài hoặc một nhóm bài. Cơ sở số liệu của từng hình ghi ở trường `basis` trong `scripts/data/renaissance-diagrams.json`.
- `data/coast-gb.json`: kết quả đo bờ biển đảo Anh bằng các cây thước khác nhau, tính bằng `coast-measure.mjs` từ lớp land của Natural Earth (miền công cộng) ở ba tỉ lệ 1:110, 1:50 và 1:10 triệu.
- `data/coal-series.json`: chuỗi tiêu thụ than của Anh, lấy từ bảng Historical coal data của Department for Energy Security and Net Zero (tệp `Coal_since_1853.xls`). `read_coal.py` chỉ chép một trang tính ra JSON; bước tính trung bình từng thập niên và chọn cột không lưu thành script, cách tính ghi trong trường `basis` của hình `kv-chart-uk-coal-jevons`.
- `coast-measure.mjs`: `node coast-measure.mjs <thư mục chứa ne_110m_land.geojson, ne_50m_land.geojson, ne_10m_land.geojson> <tệp ra.json>`. Các tệp Natural Earth phải tải riêng.
- `read_coal.py`: `python read_coal.py <tệp xls> <tên trang tính> <tệp ra.json>` chép cả trang tính; thay tên trang bằng `sheets` để chỉ ghi 14 dòng đầu của mọi trang. Cần gói `xlrd`.
