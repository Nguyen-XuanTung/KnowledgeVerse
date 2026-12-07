# Bảng theo dõi tiến độ học liệu KnowledgeVerse 2.0

Ngày cập nhật: `2026-12-07` (`checkpoint.json` phiên bản `2.0.0`).

## 1. Tổng quan tiến độ mở rộng kho truyện (mục tiêu dài hạn 1.000 bài)

- Tổng ý tưởng đã khử trùng lặp trong `content/v2/topic-backlog.json`: **1.581** chủ đề (`docs/CONTENT_CATALOG.md`).
- Tổng câu chuyện đã viết, kiểm chứng nguồn độc lập và xuất bản ở phiên bản 2.0.0: **105** câu chuyện (`batch-00-golden.json`: 30, `batch-01.json`: 25, `batch-02.json`: 25, `batch-03.json`: 25).
- Phân bố định dạng hiện tại: **77** `story` (3 đến 5 phút), **20** `quick_read` (2 phút), **8** `deep_explore` (6 đến 8 phút).
- Tổng tuyển tập đọc liền mạch đã xuất bản (`content/v2/anthologies.json`): **10** tuyển tập (bao phủ đủ 105/105 câu chuyện).
- Số ý tưởng đang xếp hàng biên tập tiếp (`queued`): **1.483** chủ đề (trong đó 98 mục backlog khớp trực tiếp với 105 câu chuyện đã xuất bản; 7 câu chuyện bổ sung được tuyển mới gồm các lát cắt lịch sử và thiên nhiên Việt Nam).

## 2. Phân bố chi tiết theo 16 chuyên mục khám phá

| Mã chuyên mục | Tên chuyên mục | Đã xuất bản | Khớp backlog đã xuất bản | Còn xếp hàng biên tập |
|---|---|---:|---:|---:|
| `neu-nhu` | Nếu như? | 7 | 7 | 91 |
| `tai-sao-lai-the` | Tại sao lại thế? | 6 | 6 | 90 |
| `the-gioi-van-hanh` | Thế giới vận hành thế nào? | 6 | 6 | 94 |
| `the-gioi-da-tung` | Thế giới đã từng | 7 | 5 | 92 |
| `bo-nao-ky-la` | Bộ não kỳ lạ | 6 | 6 | 93 |
| `nghe-vo-ly` | Nghe vô lý nhưng có thật | 6 | 5 | 95 |
| `hieu-sai` | Những điều chúng ta hiểu sai | 7 | 7 | 97 |
| `chua-co-loi-giai` | Những câu hỏi chưa có lời giải | 7 | 7 | 91 |
| `phat-minh-tinh-co` | Những phát minh tình cờ | 7 | 7 | 96 |
| `nghich-ly` | Những nghịch lý kỳ lạ | 7 | 7 | 91 |
| `tien-bac-cuoc-song` | Tiền bạc và cuộc sống | 7 | 7 | 91 |
| `tuong-lai` | Tương lai của chúng ta | 6 | 6 | 92 |
| `the-gioi-vo-hinh` | Thế giới vô hình | 7 | 5 | 93 |
| `sinh-vat-ky-la` | Những sinh vật kỳ lạ | 6 | 5 | 93 |
| `vu-tru-ton-tai` | Vũ trụ và sự tồn tại | 6 | 6 | 92 |
| `binh-thuong-la-thuong` | Những thứ bình thường không hề bình thường | 7 | 6 | 92 |

## 3. Danh sách 10 Tuyển tập đọc liền mạch

| Mã | Tên tuyển tập | Số chương | Tổng thời gian |
|---|---|---:|---:|
| `ant-01` | Nếu quy luật hơi lệch đi một chút | 7 | 31 phút |
| `ant-02` | Bộ não tự đánh lừa mình ra sao | 11 | 42 phút |
| `ant-03` | Hạ tầng vô hình sau một cú chạm | 8 | 35 phút |
| `ant-04` | Dấu ấn Việt Nam và nhịp sống xưa | 9 | 38 phút |
| `ant-05` | Đồ vật bình thường và những phát minh tình cờ | 11 | 40 phút |
| `ant-06` | Khi trực giác va chạm trực diện với nghịch lý | 7 | 29 phút |
| `ant-07` | Những hiểu lầm êm ái và sự thật khó tin | 12 | 31 phút |
| `ant-08` | Từ bầu trời xanh đến rìa hố đen | 13 | 59 phút |
| `ant-09` | Những kỹ sư tý hon và thế giới vô hình | 12 | 38 phút |
| `ant-10` | Tiền bạc tỉnh táo và ranh giới ngày mai | 15 | 69 phút |

## 4. Kế hoạch lô biên tập kế tiếp (Batch 04+)

Để mở rộng chất lượng ổn định từ 105 bài lên 500 rồi 1.000 bài theo đúng cổng thẩm định rubric >= 85/100 (`scripts/validate-v2.ts`), mỗi lô kế tiếp nên xuất bản theo từng đợt 25 câu chuyện ưu tiên:

1. Batch 04: Bổ sung 25 câu chuyện cho 10 chuyên mục đang có 6 bài (`tai-sao-lai-the`, `the-gioi-van-hanh`, `bo-nao-ky-la`, `nghe-vo-ly`, `tuong-lai`, `sinh-vat-ky-la`, `vu-tru-ton-tai`) và câu chuyện lịch sử, thiên nhiên Việt Nam.
2. Batch 05 trở đi: Chuyển dần danh sách `full_rewrite` từ `content/v2/audit/v1-content-audit.json` (531 mục v1 giàu tò mò) kết hợp các chủ đề mới đang xếp hàng trong `topic-backlog.json`.
