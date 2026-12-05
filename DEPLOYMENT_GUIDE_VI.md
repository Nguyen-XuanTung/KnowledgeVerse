# Hướng dẫn triển khai và vận hành KnowledgeVerse

## 1. Chạy phát triển cục bộ trên Windows

1. Cài đặt thư viện: `npm install`
2. Kiểm tra học liệu và dựng dữ liệu tĩnh: `npm run content:validate` và `npm run content:build`
3. Chạy giao diện phát triển: `npm run dev` (mặc định tại `http://127.0.0.1:5173`)
4. Chạy Worker cục bộ với D1 local (tùy chọn): `npx wrangler d1 migrations apply knowledgeverse-db --local` rồi `npm run dev:worker`

## 2. Triển khai miễn phí trên Cloudflare Workers

1. Tạo cơ sở dữ liệu D1 riêng cho KnowledgeVerse: `npx wrangler d1 create knowledgeverse-db`
2. Cập nhật `database_id` vào `wrangler.jsonc` (giữ tách biệt hoàn toàn với `ielts-pathway-db` hoặc `lifehub-db`).
3. Chạy migration idempotent: `npx wrangler d1 migrations apply knowledgeverse-db --remote`
4. Build và deploy: `npm run build` rồi `npx wrangler deploy`
5. Nếu muốn bật đồng bộ đám mây giữa điện thoại và máy tính, đặt secret phía server (không lưu vào mã nguồn): `npx wrangler secret put AUTH_SECRET` (chuỗi ngẫu nhiên tối thiểu 32 ký tự). Khi chưa đặt `AUTH_SECRET`, chế độ khách (Guest mode) dùng IndexedDB cục bộ vẫn hoạt động đầy đủ và API `/api/v1/sync/*` trả về `503` an toàn.

## 3. Tạo tài khoản đồng bộ cá nhân (tùy chọn hai thiết bị)

1. Chạy `npm run account:setup` (hoặc `npm run account:setup -- --local` cho D1 cục bộ) trên terminal. Lệnh này sẽ che mật khẩu bằng dấu `*` khi nhập, tự kiểm tra và tạo `AUTH_SECRET` nếu chưa có, từ chối ghi đè nếu tài khoản đã tồn tại, băm PBKDF2-SHA256 và ghi trực tiếp vào `knowledgeverse-db` qua file SQL tạm phân quyền `0600`.
2. Đăng nhập cùng tài khoản tại `/settings` trên máy tính và điện thoại (kể cả khi mở lại từ LifeHub tại `https://lifehub.hanpath.workers.dev`) để tự động đồng bộ dấu trang, ghi chú, bộ sưu tập, thẻ SRS và tiến độ video.

## 4. Sao lưu, nâng cấp PWA và khôi phục dữ liệu

- Mở trang **Cài đặt** (`/settings`) trong ứng dụng và chọn **Xuất file sao lưu (.json)** để lưu toàn bộ tiến độ, ghi chú, bộ sưu tập và thẻ ôn tập về thiết bị. Có thể nhập lại trên thiết bị khác bất kỳ lúc nào.
- Ứng dụng kiểm tra `/version.json` khi mở lại cửa sổ và dùng chiến lược network-first cho `/content/*`, giữ nguyên hoàn toàn IndexedDB (`KnowledgeVerseDB`) và các gói đọc offline của người dùng khi nâng cấp phiên bản.
