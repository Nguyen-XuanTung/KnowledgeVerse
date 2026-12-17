# Vận hành và phát hành KnowledgeVerse

## Môi trường thử

- Dùng cùng lockfile và Node 24: `npm ci`. Giao diện đọc cục bộ: `npm run dev`.
- `npm run build` tạo `dist/client`. `npm run preview` chỉ phục vụ tệp tĩnh, không xác minh API.
- Với Worker và D1 thử, dùng ID/binding cục bộ hoặc cấu hình Miniflare riêng, migration trong `migrations/`, dữ liệu giả và lưu trữ dùng một lần. Không để biến hoặc flag trỏ sang remote. Không dùng D1 production để thử tài khoản, ghi hoặc xóa dữ liệu.
- Chạy đủ content validation, typecheck, lint, Vitest, build và Playwright trên ba engine. Kiểm tra thêm khách/A/B, hai trình duyệt đồng bộ, thao tác trong lúc đồng bộ, mất mạng, migration/restore và nâng cấp service worker.

## Trước khi phát hành

1. So SHA với `origin/main` và xác minh CI chạy đúng SHA. Không force-push. Workflow GitHub chỉ kiểm thử, không chạy migration hay deploy khi push. Kiểm tra xem có tích hợp Cloudflare bên ngoài GitHub Actions tự deploy khi push hay không trước khi push vào nhánh liên kết. Với lịch sử local chưa công bố, rà cả blob đi kèm từng commit, không chỉ cây cuối. Commit `010d7b0` từng chứa ảnh không dùng được cho phát hành. Khi đủ điều kiện, giữ lịch sử đó ở local và tạo nhánh phát hành sạch từ remote đã xác minh, không đưa blob cũ lên GitHub và không force-push.
2. Xác minh tài khoản Cloudflare, hostname đang phục vụ, Worker/phiên bản hiện tại, Static Assets, D1 binding và database ID bằng quyền đã cấp. Không suy từ README hoặc tên database. Không in secret hoặc dùng DB khác tên gần giống. Kiểm tra giới hạn và chi phí; không tạo mới tài nguyên production để “thử”.
3. Diễn tập trước với D1 thử: ghi dữ liệu cũ, chạy migration, so sánh hàng và hành vi, chạy bản mới và phương án quay lui. Xác nhận bản quay lui không ghi vào giao thức/schema không tương thích. Nếu không có rollback an toàn sau khi bản mới đã ghi dữ liệu, không phát hành.
4. Rà luồng khôi phục trình duyệt cũ trước khi mở giao thức đồng bộ mới. Không tự gán kho IndexedDB không rõ chủ. Người sở hữu có thể xuất JSON từ bản cũ trên chính trình duyệt khi còn truy cập được, rồi chủ động hợp nhất trong hồ sơ đúng. Giữ DB cũ nguyên vẹn; chưa có quy trình chứng minh dữ liệu cũ không bị mất truy cập thì chưa phát hành.
5. Xác nhận [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) hoặc cơ chế sao lưu được hỗ trợ trên đúng DB, lấy mốc trước khi thay đổi, xác minh thời hạn giữ mốc và lưu mốc, phiên bản Worker trước đó cùng SHA ở nơi người vận hành có quyền truy cập. Không ghi mốc hay dữ liệu sao lưu vào Git. Không khôi phục thử trên production.
6. Chỉ phát hành khi không còn lỗi mất/lẫn dữ liệu, đủ quyền trên đúng tài nguyên, và đã được phép cho đợt này. Nếu thiếu thông tin hoặc quyền truy cập/backup, dừng và báo rõ. Không dùng `npm run account:setup` để kiểm tra quyền production.

## Phát hành và kiểm tra

- Build chính xác SHA đã kiểm thử. Áp dụng migration đã diễn tập với đúng tên, ID và môi trường được xác nhận, rồi triển khai Worker và Static Assets theo luồng hiện hành. Không bật bí mật hoặc thay binding trong đợt phát hành chỉ để chạy qua.
- Ghi nhận deployment ID/version, kiểm tra HTTPS, trang chính, URL bài viết trực tiếp, phông/ảnh, console, service worker và API health. Dùng dữ liệu thử, không sửa/xóa nội dung cá nhân thật. Kiểm tra ở cả điện thoại và desktop.
- Khi sự cố xảy ra, ngăn ghi trước nếu có nguy cơ mất dữ liệu. Ưu tiên rollback [phiên bản Worker](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) **tương thích** hoặc bản vá tiến về trước, rồi chạy smoke test. Rollback Worker không rollback D1. Khôi phục D1 theo mốc có thể ghi đè mọi giao dịch mới; không làm tự động, không khôi phục nếu chưa bảo toàn dữ liệu mới và chưa có phê duyệt cụ thể.
