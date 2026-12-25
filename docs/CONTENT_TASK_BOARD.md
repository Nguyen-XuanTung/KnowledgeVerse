# Bảng theo dõi tiến độ học liệu KnowledgeVerse 3.0

Ngày cập nhật: `2026-12-11` (`checkpoint.json` phiên bản `3.0.0`). Từ 2026-12-22, trạng thái từng bài và nhãn kiểm duyệt nằm ở [CONTENT_CATALOG.md](CONTENT_CATALOG.md), ý tưởng tuyển chọn cho các đợt tới nằm ở [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md). Số liệu dưới đây là ảnh chụp lúc phát hành 3.0.

## 1. Tổng quan tiến độ mở rộng kho truyện (mục tiêu dài hạn 1.000 bài chất lượng cao)

- Tổng ý tưởng đã tuyển chọn trong `content/v2/topic-backlog.json`: **1.619** chủ đề (`docs/TOPIC_BACKLOG_INDEX.md`, kèm đủ 7 trường tuyển chọn 3.0).
- Tổng câu chuyện đã xuất bản: **124** câu chuyện (`batch-00-golden.json`: 30, `batch-01.json`: 25 gồm `st-040` viết lại toàn diện theo chuẩn 3.0, `batch-02.json`: 25, `batch-03.json`: 25, `batch-04-v3-earth-cosmos.json`: 5, `batch-05-v3-invisible-systems.json`: 4, `batch-06-v3-senses-mind.json`: 5, `batch-07-v3-civilization-intuition.json`: 5).
- Đợt bài viết mẫu KnowledgeVerse 3.0: **20** câu chuyện (`st-040` và `st-106` đến `st-124`), tổng **26.399 từ**, tích hợp **121** lượt ảnh và sơ đồ minh họa, **29** lượt video xác minh, và **6** mô phỏng tương tác.
- Phân bố định dạng toàn bộ 124 bài: **88** `story`, **24** `quick_read`, **12** `deep_explore`.
- Tổng tuyển tập đọc liền mạch (`content/v2/anthologies.json`): **14** tuyển tập, gồm **10** tuyển tập nền 2.0 (`ant-01` đến `ant-10`) và **4** tuyển tập sách mẫu 3.0 (`ant-11` đến `ant-14`, mỗi bộ 5 chương có lời mở đầu và cầu nối chuyển chương tự nhiên).
- Kho ý tưởng đang xếp hàng biên tập tiếp (`queued`): **1.502** chủ đề (trong tổng số 1.619, đã gắn xuất bản **117** mục; 7 bài 2.0 bổ sung không ánh xạ trực tiếp ID backlog cũ).

## 2. Phân bố chi tiết theo 16 chuyên mục khám phá

| Mã chuyên mục | Tên chuyên mục | Tổng đã xuất bản | Trong đó bài mẫu 3.0 |
|---|---|---:|---:|
| `neu-nhu` | Nếu như? | 9 | 2 |
| `tai-sao-lai-the` | Tại sao lại thế? | 7 | 1 |
| `the-gioi-van-hanh` | Thế giới vận hành thế nào? | 7 | 2 |
| `the-gioi-da-tung` | Thế giới đã từng | 9 | 2 |
| `bo-nao-ky-la` | Bộ não kỳ lạ | 7 | 1 |
| `nghe-vo-ly` | Nghe vô lý nhưng có thật | 7 | 1 |
| `hieu-sai` | Những điều chúng ta hiểu sai | 8 | 1 |
| `chua-co-loi-giai` | Những câu hỏi chưa có lời giải | 8 | 1 |
| `phat-minh-tinh-co` | Những phát minh tình cờ | 8 | 1 |
| `nghich-ly` | Những nghịch lý kỳ lạ | 8 | 1 |
| `tien-bac-cuoc-song` | Tiền bạc và cuộc sống | 8 | 1 |
| `tuong-lai` | Tương lai của chúng ta | 7 | 1 |
| `the-gioi-vo-hinh` | Thế giới vô hình | 8 | 1 |
| `sinh-vat-ky-la` | Những sinh vật kỳ lạ | 8 | 2 |
| `vu-tru-ton-tai` | Vũ trụ và sự tồn tại | 7 | 1 |
| `binh-thuong-la-thuong` | Những thứ bình thường không hề bình thường | 8 | 1 |

## 3. Bốn Tuyển tập sách mẫu KnowledgeVerse 3.0 (`ant-11` đến `ant-14`)

| Mã | Tên tuyển tập | Số chương | Tổng thời gian đọc |
|---|---|---:|---:|
| `ant-11` | Từ đáy đại dương đến rìa vũ trụ | 5 | 31 phút |
| `ant-12` | Một ngày của nền văn minh hiện đại | 5 | 30 phút |
| `ant-13` | Những thế giới vượt ngoài giác quan | 5 | 23 phút |
| `ant-14` | Dấu ấn văn minh, nghịch lý và hậu thế | 5 | 41 phút |

## 4. Điểm dừng chờ nghiệm thu trước khi mở rộng

- Theo đúng giai đoạn 3 trong kế hoạch triển khai KnowledgeVerse 3.0, quá trình mở rộng hàng loạt được dừng lại sau 20 bài viết mẫu và 4 tuyển tập sách nhỏ để người dùng trực tiếp đọc, kiểm tra văn phong, tính chính xác, ảnh, video, mô phỏng và trải nghiệm đọc trên máy tính lẫn điện thoại.
- Chỉ mở rộng theo từng đợt tiếp theo lên 100, 300 rồi 500 và 1.000 bài sau khi đợt mẫu 20 bài đầu tiên được xác nhận đạt chuẩn.
