# Đọc ngoại tuyến và nâng cấp PWA

## Phạm vi bản tải

- Bản build Vite sinh `dist/client/sw.js` từ `public/sw.js`. Mã bản build gắn với HTML, JavaScript, CSS, phông WOFF2, biểu tượng, thông tin cài đặt và mục lục 3.0 thực tế đã xuất.
- Service worker nạp các tài nguyên trên sau khi trang đầu tải xong. Lượt này không tự tải toàn kho bài, ảnh, chỉ mục tìm kiếm hay video. Khi chỉ mới cài, người đọc vẫn thấy mục lục và thông báo nếu bài chưa có trên thiết bị.
- Nút **Lưu ngoại tuyến** lưu chỉ mục, tệp nội dung và hình cục bộ cần cho bài hoặc tuyển tập. Một lần lưu chỉ thành công khi từng tệp có bản hợp lệ trong cache và lớp ứng dụng đã sẵn sàng. Dùng **Tải lại** khi trình duyệt đã thu hồi cache hoặc mạng đứt giữa chừng.
- Video YouTube và tài liệu nguồn bên ngoài vẫn cần mạng. Giọng đọc phụ thuộc trình duyệt và giọng có trên thiết bị. Tìm trong toàn bộ kho cần có chỉ mục tìm kiếm; nếu chưa tải trước thì không dùng được khi mất mạng.

## Cách ly và cập nhật

- Mỗi bản build có cache shell riêng. Bản mới không thay thế bản đang đọc cho đến khi người đọc chọn cập nhật hoặc đóng hết các tab đang dùng bản cũ. Lần tải lại từ nút cập nhật đợi lượt ghi tiến độ và service worker mới tiếp quản.
- Chỉ dọn cache shell có tên của KnowledgeVerse và giữ một thế hệ trước để các tab chưa tải lại có thể lấy chunk cũ. Không đọc hay xóa cache của ứng dụng khác. Không ghi API, thông tin tài khoản hoặc `version.json` vào cache ngoại tuyến.
- Tệp bài và ảnh là tài nguyên công khai dùng chung trong một origin. Việc bỏ gói khỏi danh sách chỉ đổi dữ liệu hồ sơ hiện tại, không xóa bản tải đang phục vụ hồ sơ khác. Ghi chú, dấu trang và tiến độ vẫn thuộc kho cục bộ của từng hồ sơ.
- Khi thử quay lại một bản ứng dụng, phục vụ bản build đầy đủ trên môi trường thử nghiệm. Không giả định chỉ thay tên cache sẽ hoàn tác IndexedDB hay D1. Không dùng hồ sơ hoặc cơ sở dữ liệu production để diễn tập.

## Cách kiểm thử

Build trong bản sao có `public/`, `src/`, `scripts/`, `content/`, `index.html` và cấu hình Vite. Dùng Vite preview nội bộ, không chạy D1 production. Chạy:

```powershell
npm run test -- tests/unit/serviceWorkerAssets.test.ts tests/unit/offlinePack.test.ts
npm run test:e2e -- tests/e2e/pwa-offline.spec.ts
```

E2E dùng một máy chủ thử trên loopback để cắt cả kết nối mạng phía máy chủ sau khi worker báo đã nạp đủ. Mở một tab mới khi không còn tab cũ để kiểm tra khởi động lạnh. Fixture nâng cấp đổi nội dung worker trên cùng origin, đợi trạng thái chờ, bấm cập nhật và kiểm tra lại ghi chú, dấu trang, gói cùng cache không thuộc dự án.
