# Bản đồ KnowledgeVerse

Đọc hàng tương ứng với việc cần sửa, rồi mở test liên quan. `src/App.tsx` là danh sách route chính xác; không chép thêm danh sách route đầy đủ vào tài liệu này.

| Việc cần làm | Điểm bắt đầu | Dữ liệu và test dễ bỏ sót |
| --- | --- | --- |
| Khởi động, điều hướng, giao diện chung | `src/main.tsx`, `src/App.tsx`, `src/ui/components/{Layout,ScrollManager,PageState}.tsx`, `src/ui/styles/{tokens,global}.css`, [hướng dẫn giao diện](UI_UX_GUIDE.md) | Các route tải theo nhu cầu; `src/ui/startFirstPage.ts` tải trước trang đầu. Kiểm tra trực tiếp URL, nút Back về đúng chỗ cũ, chế độ khách và container query. |
| Hôm nay, mục lục, tuyển tập | `src/ui/pages/{Today,Explore,Category,Anthologies,AnthologyDetail}Page.tsx`, `src/ui/components/{StoryCard,CoverImage,CategoryShelf}.tsx`, `src/infrastructure/contentClient.ts` | `public/content/v2/` là dữ liệu sinh ra. Biến thể bìa sinh bằng `scripts/build-cover-variants.ts`. Xem các test discovery và v2 experience. Giữ nguyên thứ tự chương đã biên tập. |
| Trình đọc, đánh dấu, nghe | `src/ui/pages/StoryReaderPage.tsx`, `src/ui/components/reader/`, `src/ui/components/{RichTextRenderer,FigureLightbox,AudioPlayerBar,PrivacyVideoPlayer}.tsx`, `src/domain/reading/nextReading.ts`, `src/infrastructure/{readingStateStore,audioEngine}.ts` | Tiến độ và ghi chú dùng Dexie, video có thể lỗi, giọng Web Speech phụ thuộc thiết bị. `?resume=1` là yêu cầu đọc tiếp, vào bài bình thường không tự nhảy xuống. Tỉ lệ cuộn đã lưu phụ thuộc chiều cao trang; đọc mục Trang đọc trong hướng dẫn giao diện trước khi thêm khối dưới bài. |
| Tìm kiếm | `src/ui/pages/SearchPage.tsx`, `src/infrastructure/searchClient.ts`, `src/workers/`, `src/domain/search/` | Chỉ mục sinh từ nội dung. Kiểm tra tiếng Việt có/không dấu, truy vấn thay đổi nhanh, lỗi tải và thử lại. |
| Thư viện, dữ liệu cá nhân và tài khoản | `src/ui/pages/{Library,Settings}Page.tsx`, `src/infrastructure/{db,readingProfile,readingStateStore,syncClient,syncJournal}.ts`, `src/domain/sync/syncProtocol.ts` | IndexedDB chứa dữ liệu thật; không xóa cache/DB để “sửa” migration. Kiểm tra guest/A/B, backup/restore, các tab, offline và đồng bộ đồng thời. |
| Ngoại tuyến, nâng cấp ứng dụng | `public/sw.js`, `src/infrastructure/{offlineManager,pwaUpdater}.ts`, `vite.config.ts`, `public/version.json` | App shell, gói đọc và cache của ứng dụng khác có vòng đời riêng. Kiểm thử trên build thật, không chỉ Vite dev. |
| 1.x và mô phỏng | `src/ui/pages/` (Lesson, WhatIf, Labs, Graph, Maps…), `src/simulations/`, `content/` | Route, asset và mã mô phỏng có thể chỉ được gọi qua registry/ID. Không xóa chỉ vì không thấy import tĩnh. |
| API và phát hành | `worker/{index,auth,types}.ts`, `migrations/`, `wrangler.jsonc`, `.github/workflows/`, [hướng dẫn triển khai](../DEPLOYMENT_GUIDE_VI.md) | Worker Hono phục vụ API; Static Assets phục vụ nội dung tĩnh. D1 thử riêng bằng Wrangler/Miniflare, không dùng D1 production cho test. Tên binding trong Git không chứng minh môi trường live. |

## Luồng dữ liệu

- Bài, tuyển tập và registry gốc: `content/v2/`. Nội dung lưu trữ 1.x và mô phỏng dùng dữ liệu cùng registry riêng; xem [CONTENT_ARCHITECTURE.md](CONTENT_ARCHITECTURE.md).
- Viết và kiểm duyệt bài: mục 7 của [EDITORIAL_GUIDELINES_VI.md](EDITORIAL_GUIDELINES_VI.md), danh mục bài [CONTENT_CATALOG.md](CONTENT_CATALOG.md) (sinh bằng `scripts/build-story-catalog.ts`) và kho ý tưởng [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md). Quy trình thêm bài, công cụ ảnh, sơ đồ, video và trạng thái phát hành: [RELEASE_CHECKPOINT.md](RELEASE_CHECKPOINT.md).
- `scripts/build-content.ts` sinh chỉ mục, shard và version vào `public/`; Vite ghép với JS/CSS rồi ghi `dist/client/`. Không sửa shard bằng tay. Thay đổi nội dung phải kiểm tra diff các file sinh ra và giữ ID/slug.
- Dữ liệu cá nhân bắt đầu ở IndexedDB. API đồng bộ là tính năng riêng; giao diện tĩnh vẫn đọc được không cần tài khoản. Xem hồ sơ, đồng bộ và migration hiện tại trước khi thay schema.
- Danh sách việc gần nhất: [work.log](../work.log). Quy chuẩn phát triển: [AGENTS.md](../AGENTS.md).
