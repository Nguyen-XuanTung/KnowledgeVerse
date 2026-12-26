# Mốc phát hành Content Renaissance

Trạng thái của kho nội dung ngày 26/12/2026, sau đợt Content Renaissance, đợt Việt Nam kỳ thú, đợt Final Expedition và đợt One Last Chapter. Đọc tệp này trước khi làm tiếp, khỏi phải quét lại cả repo. Thông tin bản đang chạy trên production nằm ở mục cuối.

## Đợt One Last Chapter (đã phát hành 26/12/2026)

Nhánh `feature/knowledgeverse-one-last-chapter`, tách từ origin/main e9b72b7, merge vào main qua PR #7 thành 28f06e7. Sửa nhãn bản đồ qua PR #8 thành 58330af.

- Bài mới, cả hai dạng câu chuyện có video đã kiểm: st-165 "Mảnh đất đã chọn xong cho nhà Quốc hội" (khai quật 18 Hoàng Diệu và quyết định giữ di tích) và st-166 "Người kiến trúc sư ngủ trong tháp Chăm" (Kazimierz Kwiatkowski ở Mỹ Sơn). Cả hai nằm ở nhóm `lich-su-khao-co`. Chuyên mục Việt Nam kỳ thú có 21 bài, toàn kho 163 bài.
- 22 ảnh Commons mới (13 CC BY-SA, 5 CC0, 4 phạm vi công cộng, không có ảnh AI). Một video mới của Thông tấn xã Việt Nam (`_UZeKOPzzF0`); st-165 dùng lại hai video đã có trong `v12-videos.json`.
- Tìm kiếm: chỉ mục bài có thêm trường `exact` (tiêu đề, dek, chủ đề, thẻ, giữ dấu). Cụm tên khớp nguyên dấu được cộng điểm cao nhất; truy vấn không dấu vẫn khớp nhưng điểm thấp hơn; truy vấn có dấu không còn ăn theo chữ khác dấu. "Phong Nha" không còn đưa bài kim tự tháp ("phòng nhà vua") lên đầu. Kiểm hồi quy ở `tests/unit/search-exact-names.test.ts`.
- Bản đồ: map-31 "Việt Nam kỳ thú trên bản đồ" trong `content/maps/thematic-maps.json`, mỗi ghim có `storySlug` mở thẳng bài. Chuyên mục có thể khai báo `mapId` để trang chuyên mục hiện liên kết "Xem trên bản đồ". `validate-v2.ts` bắt `storySlug` và `mapId` phải trỏ tới bài và bản đồ có thật. Ghim sao la chỉ đánh dấu cả vùng rừng; không có ghim cho các hồ rùa.
- Kệ chuyên mục trên trang Hôm nay: chiều cao gáy sách tỉ lệ với số bài. Khi Việt Nam kỳ thú lên 21 bài, các gáy 7 tới 11 bài quá thấp, tên và số bài tràn khỏi gáy (axe báo thiếu tương phản). Giờ mỗi gáy có chiều cao nền đủ cho tên dài nhất rồi mới cộng theo số bài, nên gáy cao hơn vẫn là chuyên mục nhiều bài hơn (`tests/e2e/category-shelf.spec.ts`).
- Bản đồ có hơn 12 ghim chỉ ghi tên ghim đang chọn; hàng nút dưới bản đồ vẫn gọi tên mọi nơi (`tests/e2e/map-labels.spec.ts`). map-31 mở ở mức phóng 6,2, tâm [108.5, 15.5].
- Bài học: `scripts/register-videos.ts` kiểm lại mọi hạt giống trong tệp. Khi YouTube không trả trang xem, nó ghi đè thời lượng thành null và phụ đề thành "unverified" lên các bản ghi đang đúng. Chỉ thêm bản ghi mới, rồi so `git diff` của tệp đăng ký trước khi commit.
## Đợt Final Expedition (đã phát hành 26/12/2026)

Nhánh `feature/knowledgeverse-final-expedition`, tách từ origin/main 91aa449, merge vào main qua PR #5 thành 51c16c2.

- Bài mới, đều là bài đọc nhanh vì kho video đã kiểm chưa có video phù hợp: st-153 tranh Đông Hồ và giấy điệp, st-154 quan họ và lệ kết chạ, st-156 khuôn đúc trống đồng ở Luy Lâu, st-157 nước mắm, st-158 cà phê phin và robusta, st-159 Hòn Tro năm 1923, Lý Sơn và hang Krông Nô, st-160 voọc chà vá chân nâu Sơn Trà, st-163 nguồn gốc thanh điệu, st-164 cầu Long Biên qua ảnh xưa. Chuyên mục Việt Nam kỳ thú có 19 bài.
- 57 ảnh Commons mới (30 CC BY-SA, 16 phạm vi công cộng, 8 CC0, 3 CC BY) và 6 sơ đồ mới, mã sinh ở `scripts/diagram-sources/vietnam/st-*.mjs`. Tuyển tập ant-16 "Việt Nam dưới góc nhìn khoa học" (9 chương).
- st-146 đổi tên thành "Đi tìm những con rùa Hồ Gươm cuối cùng", slug giữ nguyên. Thông cáo WCS tháng 1/2025 ghi con rùa ở hồ Xuân Khanh chưa rõ giới tính, nên bài và sơ đồ không còn nói hai cá thể còn lại đều là con đực.
- Đề xuất đọc tiếp: bài đọc nhanh nối tiếp bằng bài cùng chuyên mục, xếp theo chủ đề trùng, trước khi sang chuyên mục khác (`src/domain/reading/nextReading.ts`). Thứ tự chương tuyển tập giữ nguyên.
- Chuyên mục có thể khai báo `themes` trong `content/v2/categories.json`; `validate-v2.ts` bắt mỗi bài đã xuất bản nằm ở đúng một nhóm. Việt Nam kỳ thú có sáu nhóm, hiển thị thành các kệ có ảnh bìa. Thêm bài mới vào chuyên mục này thì phải thêm ID vào một nhóm.
- Tìm kiếm: thêm nhóm tên gọi khác (Hồ Gươm và Hoàn Kiếm, Kinh Bắc với Bắc Ninh và Bắc Giang, sao la và saola, nước mắm, cà phê, Champa) trong `src/domain/search/searchEngine.ts`.
- Bài học: chạy song song chín tác tử nghiên cứu làm cạn hạn mức sử dụng giữa chừng; nên chạy ít tác tử hơn và hoàn thiện từng bài. `fetch-commons-media.ts` có thể treo khi chạy lại cả tệp thông số; chỉ tải các thông số mới vào một tệp hồ sơ tạm rồi gộp.

## Đợt Việt Nam kỳ thú (đã phát hành 25/12/2026)

Nhánh `feature/knowledgeverse-viet-nam-ky-thu`, tách từ origin/main 0120d08, merge vào main qua PR #3 thành f47ad33. Chuyên mục thứ 17 `viet-nam-ky-thu` (màu vải #5C1A12, kệ "Đất nước mình" trên trang Khám phá). Số chuyên mục giờ lấy từ `CATEGORY_IDS_V2` trong `src/domain/schemas/storyV2.ts`, không còn ghi cứng 16.

- Bài: `content/v2/stories/batch-10-viet-nam-ky-thu.json`, bắt đầu từ st-143. Nhóm 1 (st-143 tới st-147): Sơn Đoòng, Hạ Long, sao la, rùa Hồ Gươm, gió Lào.
- Nhóm 2 (st-148 tới st-150, đều là bài đọc nhanh): Gành Đá Đĩa, Yersin ở Nha Trang, bãi cọc Bạch Đằng ở Cao Quỳ.
- Nhóm 3 (st-151, st-152, bài đọc nhanh): thành Cổ Loa có trước nhà Hán, đường sắt răng cưa Tháp Chàm đi Đà Lạt và hai đầu máy nay chạy ở đèo Furka. Cả hai được thêm vào ant-15 (12 bài).
- Tuyển tập ant-15 "Đất nước mình, nhìn kỹ hơn" gồm các bài mới và hai bài cũ st-136 (bờ biển dài bao nhiêu) và st-132 (Sài Gòn nghe tiếng nổ Krakatoa). ID bài cũ không đổi; hai bài này chỉ được thêm ant-15 vào `anthologyIds`.
- Vitest trong Git Bash có thể báo cả 21 tệp "failed to find the current suite" do khác chữ hoa ổ đĩa trong đường dẫn. Chạy `npm run test` từ PowerShell thì qua 87/87.
- Ảnh: thông số ở `scripts/data/vietnam-media.json`, hồ sơ ở `content/registries/assets/vietnam-photos.json`. Luôn chạy `npx tsx scripts/fetch-commons-media.ts scripts/data/vietnam-media.json content/registries/assets/vietnam-photos.json` với cả tệp thông số.
- Sơ đồ: mã sinh ở `scripts/diagram-sources/vietnam/`, chú thích và cơ sở số liệu ở `scripts/data/vietnam-diagrams.json`, đăng ký bằng `scripts/register-diagrams.ts`.
- Video: `scripts/data/vietnam-videos.json`, bản đã kiểm ở `content/registries/videos/vietnam-videos.json`.
- Nguồn không truy cập được bằng công cụ tự động: UNESCO, AMS Glossary, WWF.org, Nature (lỗi 503), USF Digital Commons (PDF trả 403), AmphibiaWeb (trang kiểm tra người dùng). NCBI E-utilities chặn; dùng Europe PMC.
- Tổng kết: 10 bài (st-143 tới st-152: 4 bài dạng câu chuyện là st-143 tới st-146 và 6 bài đọc nhanh là st-147 tới st-152; bản ghi đầu tiên ghi nhầm 5 và 5, sửa ngày 26/12/2026), 57 ảnh mới (28 CC BY-SA, 17 CC BY, 12 phạm vi công cộng, không có ảnh AI) cùng một ảnh NASA dùng lại từ kho Renaissance, 10 sơ đồ có mã sinh, 5 video. Kho ý tưởng riêng: [VIET_NAM_KY_THU_BACKLOG.md](VIET_NAM_KY_THU_BACKLOG.md), 110 ý tưởng.
- Bài học của đợt: chạy `npm run content:validate` đầy đủ trước khi push, vì `validate-v2.ts` chạy riêng không bắt ảnh trùng `perceptualHash` (CI trên PR #3 trượt lần đầu vì ảnh Landsat vịnh Bái Tử Long bị đăng ký hai lần). Khi Commons trả lỗi 429, `fetch-commons-media.ts` bỏ bản ghi đó khỏi registry; tải riêng ảnh ấy vào một registry tạm rồi gộp tay.

## Trạng thái nội dung

- 161 bài đã xuất bản trong `content/v2/stories/` (11 tệp batch), 17 chuyên mục, 16 tuyển tập. Đợt Content Renaissance có 104 bài viết lại và 18 bài viết mới (st-125 tới st-142), 20 bài giữ nguyên vì đã đạt; đợt Việt Nam kỳ thú thêm st-143 tới st-152.
- `docs/CONTENT_CATALOG.md`: cả 161 bài ở nhãn giữ nguyên; không còn bài cần biên tập, viết lại, xác minh hay trùng.
- Hình trong bài khi đợt Content Renaissance khép lại: 925 tệp khác nhau. 490 là ảnh chụp và tư liệu (ảnh 312, hiện vật và tư liệu lịch sử 107, thiên văn 37, giải phẫu 15, hiển vi 14, bản đồ 5). 435 là sơ đồ và biểu đồ (sơ đồ SVG 274, biểu đồ SVG 85, đồ họa thông tin SVG 60, sơ đồ dạng ảnh 16). Có 156 video nhúng khác nhau.
- Kho đăng ký của đợt: 427 ảnh (`content/registries/assets/renaissance-photos.json`), 374 sơ đồ (`renaissance-diagrams.json`), 117 video (`content/registries/videos/renaissance-videos.json`).
- `docs/CONTENT_BACKLOG.md` còn 189 ý tưởng có nguồn và gợi ý hình. Ý tưởng nên viết trước: "Nếu mọi vệ tinh nhân tạo ngừng hoạt động cùng lúc".

## Tệp nào chứa gì

| Nội dung | Tệp |
|---|---|
| Bài viết | `content/v2/stories/batch-*.json`; bài mới nhất ở `batch-09-renaissance-02.json` (st-128 tới st-142, theo thứ tự ID) |
| Ảnh: thông số tải | `scripts/data/renaissance-media.json` |
| Ảnh: hồ sơ giấy phép | `content/registries/assets/renaissance-photos.json`, tệp ảnh ở `public/media/photos/` |
| Sơ đồ: chú thích và cơ sở số liệu | `scripts/data/renaissance-diagrams.json` (trường `basis`) |
| Sơ đồ: tệp SVG | `public/media/diagrams/`; mã sinh của 83 hình ở `scripts/diagram-sources/renaissance/` |
| Video | `scripts/data/renaissance-videos.json` (bản nhập), `content/registries/videos/renaissance-videos.json` (bản đã kiểm) |
| Ảnh bìa trang Hôm nay | `public/media/covers/`, sinh bằng `scripts/build-cover-variants.ts` |
| Danh mục và kho ý tưởng | `docs/CONTENT_CATALOG.md` (sinh tự động), `docs/CONTENT_BACKLOG.md` (sửa tay) |

## Thêm hoặc sửa một bài

Quy tắc viết nằm ở mục 7 của [EDITORIAL_GUIDELINES_VI.md](EDITORIAL_GUIDELINES_VI.md) và [SCIENTIFIC_FACT_CHECKING.md](SCIENTIFIC_FACT_CHECKING.md). Bộ kiểm tra tự động bắt những lỗi sau: tiêu đề quá 115 ký tự, dek quá 340 ký tự, quá 6 tiêu đề phụ, đoạn quá 5 câu, gạch ngang giữa câu, các cụm sáo rỗng. Bài dạng câu chuyện cần ít nhất 1.000 chữ, 5 hình, 1 video và 2 nguồn. `sourceType` chỉ nhận agency, journal, book, university, archive hoặc technical_spec; tạp chí phổ thông ghi archive. Không dùng Wikipedia làm nguồn.

1. Ảnh Commons: thêm thông số vào một tệp tạm, tải về một registry tạm, rồi gộp:
   ```sh
   npx tsx scripts/fetch-commons-media.ts new-spec.json new-registry.json
   node scripts/merge-commons-media.mjs new-spec.json new-registry.json
   ```
   Đừng cho `fetch-commons-media.ts` ghi thẳng vào `renaissance-photos.json` với tệp thông số nhỏ: công cụ ghi lại registry chỉ với những ảnh được truyền vào. Đọc chú thích ảnh và đối chiếu giấy phép trong registry trước khi dùng.
2. Sơ đồ: vẽ SVG (xem `scripts/diagram-sources/renaissance/README.md`), thêm mục vào `scripts/data/renaissance-diagrams.json`, rồi chạy `npx tsx scripts/register-diagrams.ts scripts/data/renaissance-diagrams.json content/registries/assets/renaissance-diagrams.json`.
3. Video: viết tệp nhập theo mẫu trong `scripts/data/renaissance-videos.json`, chạy `npx tsx scripts/register-videos.ts <tệp nhập> content/registries/videos/renaissance-videos.json`, rồi thêm mục vào `scripts/data/renaissance-videos.json`. Công cụ tự lấy thời lượng và trạng thái phụ đề từ YouTube. Không tự điền hai thông tin này.
4. Bài: viết một module `.mjs` xuất đối tượng bài (xem các bài trong `batch-09-renaissance-02.json`), rồi chạy `npx tsx scripts/upsert-stories.ts batch-09-renaissance-02.json <tệp bài>...`. Nếu một bài trong lệnh lỗi, không bài nào được ghi, và các bài hợp lệ hiện `NOT WRITTEN`. Sửa bài lỗi rồi chạy lại cả lệnh.
5. Kiểm và dựng:
   ```sh
   npx tsx scripts/build-story-catalog.ts
   npm run reports
   npm run content:validate && npm run typecheck && npm run lint && npm run test
   npm run build && npx tsx scripts/build-cover-variants.ts && npm run build
   npx playwright test
   ```
   Playwright tự mở máy chủ xem trước ở cổng 4173. Tắt mọi máy chủ khác đang chiếm cổng này trước khi chạy.
6. Chuyển ý tưởng đã viết xuống mục "Đã viết" của `docs/CONTENT_BACKLOG.md`.

## Những điều dễ vấp

- `scripts/fetch-commons-media.ts` đổi PNG sang JPEG trên nền trắng. Trước ngày 25/12/2026 công cụ tô nền đen, làm mất chữ đen trên biểu đồ PNG nền trong suốt; ảnh lõi băng Greenland của st-142 đã được tải lại. Các ảnh đã đổi từ PNG khác đều đã được xem lại và vẫn đọc được.
- YouTube đôi khi trả mã 302 cho trang xem video, làm `register-videos.ts` không lấy được thời lượng. Chờ rồi chạy lại.
- Đếm dòng D1 trước và sau phát hành: D1 từ chối câu SELECT nối bảy vế bằng UNION ALL ("too many terms in compound SELECT"). Dùng một câu SELECT với bảy truy vấn con, mỗi bảng một cột.
- API Commons hay trả 429 khi tìm kiếm nhiều. Tra theo tên tệp chính xác hoặc theo thể loại.
- Kiểm tra liên kết nguồn bằng script: Nature và Springer trả 503; Science, PNAS, Wiley, OUP, APS, Taylor & Francis trả 403 hoặc hết giờ chờ. Đó là chặn máy, không phải liên kết hỏng. Kiểm DOI qua `https://api.crossref.org/works/<DOI>`. Tên miền nso.gov.vn có máy chủ tên miền chập chờn, nên một số mạng không phân giải được; trang vẫn trả 200. NASA NTRS và Mark Twain Project đôi khi quá tải.
- Kiểm tra cuối ngày 25/12/2026: mọi hình trong 142 bài đều có hồ sơ và tệp trên đĩa; giấy phép ghi trong chú thích khớp registry; 156 video đều đã đăng ký; không trùng ID, slug hay tiêu đề; 1.014 liên kết nguồn, chỉ một liên kết hỏng thật (bài báo Cantor 1891 trong st-122, đã đổi sang bản của GDZ Göttingen).

## Kiểm thử

Kết quả kiểm thử, CI và các bài chập chờn đã biết ghi trong hai mục ngày 25/12/2026 của [work.log](../work.log).

## Bản đang chạy trên production

- Địa chỉ: https://knowledgeverse.hanpath.workers.dev/
- Dựng từ commit 58330af trên main, tạo khi merge PR #8. Cây thư mục của commit này trùng commit đã kiểm 11dd001. CI đạt trên PR #7 (lượt 51900866147, commit 7e32154) và PR #8 (lượt 51903150701). Các commit chỉ sửa tài liệu sau đó không làm đổi bản đang chạy.
- Worker version 83a8fd4f-58ed-41d9-8dca-c0107c693faf (tag kv3-58330af), deployment e09c604d-95c0-461a-8e14-2f7190d4e257, nhận 100% lưu lượng từ 05:40 UTC ngày 26/12/2026. Nội dung 735529a64f0f, 163 bài, 17 chuyên mục, 16 tuyển tập.
- Worker, binding, migration và schema không đổi so với bản trước. D1 knowledgeverse-db (07bdb632) có số dòng từng bảng như nhau trước và sau cả hai lần phát hành trong ngày. Mốc Time Travel trước mỗi lần phát hành lưu ngoài Git, ở chỗ chủ dự án giữ các mốc của những lần phát hành trước.
- Rollback chỉ phần nhãn bản đồ: `npx wrangler versions deploy 290b0c4c-85a6-4fa2-9a97-a44559f169e2@100% --name knowledgeverse` (commit 28f06e7, có đủ bài mới). Rollback cả đợt: `npx wrangler versions deploy ad86254a-bd33-4c7f-bdea-a84397c51e38@100% --name knowledgeverse` (Final Expedition, commit 51c16c2, 161 bài); khi đó st-165, st-166 và map-31 sẽ hiện "Không tìm thấy". Sau rollback kiểm `/api/v1/health` và `/version.json`. Không khôi phục D1 vì phát hành này không ghi gì vào D1. Không có thay đổi lược đồ, nên dấu trang và ghi chú trên máy người đọc vẫn ở nguyên chỗ.
- Bản trước đó: 290b0c4c (commit 28f06e7, deployment 016ee0bb-395e-42b9-833c-71f64036b690, từ 05:22 UTC ngày 26/12/2026); trước nữa ad86254a (commit 51c16c2, deployment ff3b0cf0, từ 02:34 UTC ngày 26/12/2026).
