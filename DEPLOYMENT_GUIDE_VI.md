# Hướng dẫn triển khai và vận hành KnowledgeVerse

## 1. Chạy phát triển cục bộ trên Windows

1. Cài đặt thư viện: `npm install`
2. Kiểm tra học liệu và dựng dữ liệu tĩnh: `npm run content:validate` và `npm run content:build`
3. Chạy giao diện phát triển: `npm run dev` (mặc định tại `http://127.0.0.1:5173`)
4. Chạy Worker cục bộ với D1 local (tùy chọn): `npx wrangler d1 migrations apply knowledgeverse-db --local` rồi `npm run dev:worker`

## 2. Triển khai miễn phí trên Cloudflare Workers

1. Tạo cơ sở dữ liệu D1 riêng cho KnowledgeVerse: `npx wrangler d1 create knowledgeverse-db`
2. Cập nhật `database_id` vào `wrangler.jsonc`.
3. Chạy migration idempotent: `npx wrangler d1 migrations apply knowledgeverse-db --remote`
4. Build và deploy: `npm run build` rồi `npx wrangler deploy`
5. Nếu muốn bật đồng bộ đám mây giữa điện thoại và máy tính, đặt secret phía server (không lưu vào mã nguồn): `npx wrangler secret put AUTH_SECRET` (chuỗi ngẫu nhiên tối thiểu 32 ký tự).

## 3. Tạo tài khoản đồng bộ cá nhân (tùy chọn)

Chạy `npx tsx scripts/setup-account.ts` trên terminal cục bộ để sinh câu lệnh SQL băm mật khẩu PBKDF2 an toàn, sau đó thực thi qua `npx wrangler d1 execute knowledgeverse-db --remote --command="..."`. Không ghi mật khẩu vào file cấu hình hay nhật ký Git.

## 4. Sao lưu và khôi phục dữ liệu

Mở trang **Cài đặt** (`/settings`) trong ứng dụng và chọn **Xuất file sao lưu (.json)** để lưu toàn bộ tiến độ, ghi chú, bộ sưu tập và thẻ ôn tập về thiết bị. Có thể nhập lại trên thiết bị khác bất kỳ lúc nào.
