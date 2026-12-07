# Kiến trúc hệ thống KnowledgeVerse 2.0

KnowledgeVerse 2.0 duy trì mô hình ứng dụng cục bộ trước (local-first PWA) chạy trên Cloudflare Workers, Cloudflare Static Assets và Cloudflare D1 miễn phí, đồng thời nâng cấp toàn diện đường ống học liệu và trình đọc theo định hướng tạp chí tri thức.

## 1. Phân tầng mã nguồn

- `src/domain/`: Logic thuần TypeScript không phụ thuộc React, DOM hay IndexedDB:
  - `schemas/`: Bổ sung `storyV2.ts` (`CategoryV2`, `StoryV2`, `AnthologyV2`, khối nội dung `paragraph`, `subheading`, `callout`, `figure`, `deeper_note`, `simulation`, `whatIfAssumptions`, `review`) và mở rộng `user.ts` (`story`/`anthology` bookmarks, `AudioStateEntry`, `paper` theme, font/line-height preferences).
  - `audio/speechText.ts`: Làm sạch cú pháp Markdown/KaTeX và cắt câu tự nhiên (`buildSpeechChunks`) tối ưu cho Web Speech API miễn phí trên trình duyệt.
  - `recommendation/discoveryEngine.ts`: Thuật toán `pickSurpriseStory` chọn bài đa dạng chuyên mục và độ dài.
  - `search/searchEngine.ts`: Chỉ mục BM25 hỗ trợ bỏ dấu tiếng Việt, đồng nghĩa, dung sai gõ nhầm và ưu tiên xếp hạng câu chuyện 2.0.
- `src/infrastructure/`:
  - `db.ts`: IndexedDB (`knowledgeverse_local_v1`) nâng lên version 2 với bảng `audioStates` (`storyId, updatedAt`), tương thích ngược hoàn toàn với dữ liệu v1 của người dùng và xuất/nhập JSON `1.1.0`.
  - `contentClient.ts`: Tải phân mảnh `public/content/v2/index.json`, `categories/<id>.json`, `anthologies.json` và giữ toàn bộ API v1.
  - `audioEngine.ts`: Trình phát giọng đọc cục bộ `window.speechSynthesis` (tự nhận diện giọng `vi-VN`, điều chỉnh tốc độ `0.85x` đến `1.5x`, nhảy đoạn, phát nối tiếp tuyển tập, hẹn giờ tắt, Media Session API và lưu vị trí nghe).
  - `offlineManager.ts`: Tải ngoại tuyến từng câu chuyện (`downloadV2StoryOffline`) và trọn bộ tuyển tập (`downloadAnthologyOffline`).
- `src/ui/`: Giao diện editorial 3 chế độ nền (`light`, `paper`, `dark`), thanh điều hướng 4 mục (`Hôm nay`, `Khám phá`, `Tuyển tập`, `Thư viện`), trình đọc `StoryReaderPage` với thanh tiến độ, bảng `Aa`, toàn màn hình, tô sáng trực tiếp, hộp công thức thu gọn, mô phỏng trực quan và bảo toàn toàn bộ đường dẫn v1 cũ.
- `worker/`: Cloudflare Worker Hono phục vụ `/api/v1/*` không thay đổi cấu trúc bảng D1 hiện hữu (`users`, `sessions`, `user_sync_items`, `issue_reports`, `rate_limits`), hỗ trợ nhận báo cáo nội dung `story` và `anthology`.

## 2. Bảo toàn giới hạn Cloudflare Free và dữ liệu v1

- Nội dung tĩnh v2 và v1 đều được biên dịch thành JSON phân mảnh trong `public/content/` và phục vụ trực tiếp qua Static Assets không tốn lượt Worker.
- Chế độ mặc định đọc không đăng nhập không gọi bất kỳ endpoint `/api/v1/auth/` hoặc `/api/v1/sync/` nào.
- Toàn bộ đường dẫn v1 (`/lesson/:lessonId`, `/what-if/:slugOrId`, `/domain/:domainId`, `/labs/:simId`, `/myths`, `/questions`, `/timelines`, `/maps`, `/graph`, `/videos`, `/paths`, `/review`) hoạt động song song không gián đoạn.
