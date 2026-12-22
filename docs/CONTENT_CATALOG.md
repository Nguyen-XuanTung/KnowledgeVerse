# Danh mục bài viết KnowledgeVerse

Cập nhật 2026-12-22. Tệp này do `npx tsx scripts/build-story-catalog.ts` tạo ra từ `content/v2/stories` và `content/v2/audit/story-editorial-flags.json`; sửa cờ biên tập trong tệp JSON rồi chạy lại lệnh, không sửa tay bảng dưới.

Kho ý tưởng chưa viết nằm ở [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md) (danh sách tuyển chọn có nguồn và gợi ý hình) và [TOPIC_BACKLOG_INDEX.md](TOPIC_BACKLOG_INDEX.md) (chỉ mục 1.619 chủ đề trong `content/v2/topic-backlog.json`).

## Cách phân loại

Mỗi bài có một nhãn. Nhãn lấy từ số đo của chính bài viết, trừ khi biên tập viên đã đọc và gắn cờ riêng.

| Nhãn | Khi nào dùng |
|---|---|
| Giữ nguyên | Bài đạt chuẩn 3.0 (ảnh có giấy phép, nguồn gốc, độ dài đúng định dạng). |
| Biên tập lại | Nội dung đúng, đã có hình, nhưng mạch kể hoặc độ dài chưa đạt chuẩn 3.0. |
| Viết lại toàn diện | Bài quá ngắn so với định dạng và chưa có ảnh; giữ ID và đường dẫn, viết lại từ nghiên cứu mới. |
| Bổ sung hình ảnh và nguồn | Văn bản đủ dùng nhưng thiếu ảnh hoặc còn dựa vào nguồn tổng quát. |
| Cần xác minh | Có khẳng định bị tranh cãi, phóng đại hoặc số liệu đã cũ; sửa trước mọi việc khác. |
| Trùng lặp hoặc giá trị thấp | Chồng lấn với bài khác; gộp hoặc đổi góc, không xóa tùy tiện. |

Chuẩn độ dài 3.0: đọc nhanh từ 500 từ, câu chuyện từ 1.000 từ, khám phá sâu từ 2.500 từ. Nguồn tổng quát là OpenStax, Britannica, Khan Academy, Wikipedia, MathWorld và HyperPhysics: dùng để định hướng, không dùng làm nguồn kiểm chứng chính.

## Tổng quan

- Bài đã xuất bản: 127, trong đó 29 bài đạt chuẩn 3.0.
- Giữ nguyên: 29 bài.
- Biên tập lại: 24 bài.
- Viết lại toàn diện: 56 bài.
- Bổ sung hình ảnh và nguồn: 0 bài.
- Cần xác minh: 15 bài.
- Trùng lặp hoặc giá trị thấp: 3 bài.
- Bài chưa có ảnh nào: 65. Bài có ít nhất một nguồn tổng quát: 47.
- Kho lưu trữ 1.x (3.150 mục bài học, What If và ngộ nhận) đã được máy phân loại ngày 2026-12-10 trong `content/v2/audit/v3-corpus-audit.json`: giữ 929, nên viết lại 531, nên đổi góc 276, trùng lặp 13, chung chung 1.343, rủi ro nguồn hoặc độ chính xác 58. Đợt này không sửa kho 1.x.

## Thứ tự ưu tiên

1. Cần xác minh: sửa khẳng định sai hoặc phóng đại trước, vì bài đang hiển thị cho người đọc.
2. Viết lại toàn diện những bài có chủ đề hấp dẫn nhất, theo quy trình trong [EDITORIAL_GUIDELINES_VI.md](EDITORIAL_GUIDELINES_VI.md).
3. Gộp hoặc đổi góc các bài trùng lặp.
4. Bổ sung ảnh và nguồn gốc cho bài còn lại.

## Danh mục từng bài

| ID | Tiêu đề | Chuyên mục | Định dạng | Từ | Hình | Video | Nguồn | Phân loại | Ghi chú |
|---|---|---|---|---:|---:|---:|---:|---|---|
| st-001 | Nếu Trái Đất có vành đai đá băng như Sao Thổ? | Nếu như? | Câu chuyện | 625 | 1 | 0 | 2 | Biên tập lại | 625 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-002 | Nếu con người đột nhiên không cần ngủ nữa? | Nếu như? | Câu chuyện | 583 | 1 | 0 | 2 | Biên tập lại | 583 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-003 | Tại sao giọng nói trong bản ghi âm nghe khác hẳn giọng của chính mình? | Tại sao lại thế? | Câu chuyện | 523 | 0 | 0 | 2 | Viết lại toàn diện | 523 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 2/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-004 | Tại sao ta không thể tự cù mình bật cười? | Tại sao lại thế? | Câu chuyện | 549 | 0 | 0 | 2 | Viết lại toàn diện | 549 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-005 | Điều gì thực sự xảy ra trong 2 giây sau khi bạn quẹt thẻ ngân hàng? | Thế giới vận hành thế nào? | Câu chuyện | 588 | 0 | 0 | 2 | Viết lại toàn diện | 588 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-006 | Làm sao Google Maps biết trước con đường phía trước đang tắc nghẽn? | Thế giới vận hành thế nào? | Câu chuyện | 483 | 1 | 0 | 3 | Biên tập lại | 483 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-007 | Người xưa không có đồng hồ báo thức thì dậy đúng giờ đi làm bằng cách nào? | Thế giới đã từng | Câu chuyện | 604 | 0 | 0 | 2 | Viết lại toàn diện | 604 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-008 | Đô thị cổ Hội An thế kỷ 16 đến 18 vận hành như trạm trung chuyển quốc tế ra sao? | Thế giới đã từng | Câu chuyện | 614 | 1 | 0 | 2 | Biên tập lại | 614 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-009 | Ngày nước Mỹ có hai buổi trưa và đường đi của giờ chuẩn tới Việt Nam | Thế giới đã từng | Câu chuyện | 1.177 | 5 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-010 | Tại sao càng lớn tuổi ta càng cảm thấy một năm trôi qua nhanh vùn vụt? | Bộ não kỳ lạ | Câu chuyện | 586 | 0 | 0 | 2 | Viết lại toàn diện | 586 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-011 | Tại sao con người có thể nhớ rành rọt những chuyện chưa từng xảy ra? | Bộ não kỳ lạ | Câu chuyện | 559 | 1 | 0 | 3 | Biên tập lại | 559 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. 1/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-012 | Cá mập đã bơi ngoài đại dương lâu đời hơn cả cây thân gỗ và vành đai Sao Thổ | Nghe vô lý nhưng có thật | Đọc nhanh | 280 | 0 | 0 | 3 | Viết lại toàn diện | Chỉ 280 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. |
| st-013 | Chuối ăn hằng ngày thực chất là quả mọng còn dâu tây lại không phải | Nghe vô lý nhưng có thật | Đọc nhanh | 333 | 0 | 0 | 2 | Viết lại toàn diện | Chỉ 333 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. 2/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-014 | Con người thực sự chỉ dùng có 10% bộ não của mình như lời đồn điện ảnh? | Những điều chúng ta hiểu sai | Câu chuyện | 586 | 1 | 0 | 2 | Biên tập lại | 586 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-015 | Mùa hè có thật xảy ra vì Trái Đất chạy lại gần Mặt Trời hơn không? | Những điều chúng ta hiểu sai | Đọc nhanh | 296 | 0 | 0 | 2 | Viết lại toàn diện | Chỉ 296 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-016 | Ý thức thực sự là gì và làm sao tín hiệu điện tạo ra cảm giác "tôi đang sống"? | Những câu hỏi chưa có lời giải | Khám phá sâu | 1.037 | 1 | 0 | 2 | Biên tập lại | 1037 từ, dưới mức 2.500 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-017 | Vật chất tối chiếm tới 85% vật chất vũ trụ thực sự là thứ gì? | Những câu hỏi chưa có lời giải | Khám phá sâu | 1.022 | 1 | 0 | 3 | Biên tập lại | 1022 từ, dưới mức 2.500 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-018 | Thanh kẹo sô-cô-la chảy mềm trong túi áo kỹ sư radar và chiếc lò vi sóng đầu tiên | Những phát minh tình cờ | Câu chuyện | 626 | 0 | 0 | 2 | Cần xác minh | Các giai thoại thanh kẹo, bỏng ngô và quả trứng quanh phát minh lò vi sóng cần đối chiếu nguồn gốc. |
| st-019 | Đĩa petri nấm mốc bị quên bên cửa sổ và câu chuyện thật sau kháng sinh Penicillin | Những phát minh tình cờ | Câu chuyện | 678 | 0 | 0 | 2 | Cần xác minh | Chuyện Fleming để cửa sổ mở khi phát hiện penicillin là tình tiết bị tranh cãi; cần kể như giai thoại. |
| st-020 | Nghịch lý sinh nhật: Tại sao chỉ cần 23 người là xác suất trùng ngày sinh đã quá nửa? | Những nghịch lý kỳ lạ | Câu chuyện | 615 | 1 | 0 | 2 | Biên tập lại | 615 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. 2/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-021 | Bài toán Monty Hall: Vì sao đổi cánh cửa lại tăng gấp đôi cơ hội thắng? | Những nghịch lý kỳ lạ | Câu chuyện | 603 | 0 | 0 | 2 | Cần xác minh | Câu "hàng nghìn tiến sĩ toán học" phóng đại; theo các bản tường thuật, khoảng 1.000 lá thư có ký tên tiến sĩ trong gần 10.000 lá. |
| st-022 | Tại sao chính phủ không in thêm thật nhiều tiền giấy để chia cho mọi người đều giàu? | Tiền bạc và cuộc sống | Câu chuyện | 623 | 1 | 0 | 3 | Biên tập lại | 623 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. 1/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-023 | Lãi kép thực chất vận hành thế nào mà biến một khoản nhỏ đều đặn thành gia tài? | Tiền bạc và cuộc sống | Câu chuyện | 634 | 0 | 0 | 2 | Viết lại toàn diện | 634 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-024 | Trí tuệ nhân tạo hiện tại đã làm được gì xuất sắc và đâu là điểm mù lớn nhất? | Tương lai của chúng ta | Khám phá sâu | 959 | 1 | 0 | 3 | Cần xác minh | Chủ đề AI thay đổi nhanh; số liệu và mốc thời gian cần cập nhật trước khi biên tập lại. |
| st-025 | Trên màn hình điện thoại bạn đang cầm lúc này có hệ sinh thái vi sinh vật nào? | Thế giới vô hình | Câu chuyện | 576 | 0 | 0 | 2 | Viết lại toàn diện | 576 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-026 | Đại dương tạo ra bao nhiêu oxy? | Thế giới vô hình | Đọc nhanh | 232 | 1 | 0 | 2 | Viết lại toàn diện | Chỉ 232 từ, quá mỏng so với chuẩn 3.0; 1 hình. |
| st-027 | Loài tôm tít tung cú đấm gia tốc ngang viên đạn và tạo tia chớp dưới nước? | Những sinh vật kỳ lạ | Câu chuyện | 597 | 0 | 0 | 2 | Viết lại toàn diện | 597 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-028 | Ánh sáng ngôi sao bạn nhìn thấy đêm nay thực chất là bức ảnh quá khứ? | Vũ trụ và sự tồn tại | Câu chuyện | 641 | 1 | 0 | 3 | Biên tập lại | 641 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-029 | Vì sao nắp cống tròn không thể rơi xuống chính cái hố của nó? | Những thứ bình thường không hề bình thường | Đọc nhanh | 812 | 5 | 0 | 4 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-030 | Tại sao bàn phím máy tính không xếp theo thứ tự A B C D E cho dễ tìm? | Những thứ bình thường không hề bình thường | Câu chuyện | 595 | 0 | 0 | 2 | Cần xác minh | Thuyết bàn phím QWERTY sinh ra để chống kẹt cần là vẫn đang bị tranh luận; cần nói rõ đây là giả thuyết. |
| st-031 | Nếu Mặt Trăng có bầu khí quyển dày như Trái Đất? | Nếu như? | Câu chuyện | 723 | 0 | 0 | 3 | Viết lại toàn diện | 723 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-032 | Nếu mọi chiếc đồng hồ trên thế giới chạy sai cùng một lúc? | Nếu như? | Câu chuyện | 739 | 1 | 0 | 4 | Biên tập lại | 739 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-033 | Nếu mọi người đều có trí nhớ hoàn hảo không quên gì? | Nếu như? | Câu chuyện | 700 | 0 | 0 | 3 | Viết lại toàn diện | 700 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-034 | Nếu Internet biến mất hoàn toàn trong một tuần? | Nếu như? | Khám phá sâu | 1.057 | 1 | 0 | 4 | Biên tập lại | 1057 từ, dưới mức 2.500 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-035 | Nếu bạn nhảy vào một đường hầm xuyên thẳng qua tâm Trái Đất? | Nếu như? | Câu chuyện | 694 | 1 | 0 | 3 | Biên tập lại | 694 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-036 | Tại sao có những mùi hương lập tức kéo ta về ký ức tuổi thơ? | Tại sao lại thế? | Câu chuyện | 667 | 0 | 0 | 3 | Cần xác minh | Cách nói "khứu giác đi thẳng vào não, bỏ qua đồi thị" đơn giản hóa quá mức. |
| st-037 | Tại sao tiếng mưa rơi lại khiến nhiều người cảm thấy dễ ngủ hơn? | Tại sao lại thế? | Đọc nhanh | 247 | 0 | 0 | 3 | Cần xác minh | Bằng chứng về tác dụng của tiếng ồn hồng với giấc ngủ còn yếu; cần hạ mức chắc chắn. |
| st-038 | Tại sao quãng đường đi chơi xa luôn có cảm giác lâu hơn lúc quay về? | Tại sao lại thế? | Câu chuyện | 636 | 0 | 0 | 3 | Viết lại toàn diện | 636 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-039 | Tại sao bầu trời ban ngày có màu xanh còn hoàng hôn lại hóa đỏ cam? | Tại sao lại thế? | Câu chuyện | 577 | 2 | 0 | 3 | Biên tập lại | 577 từ, dưới mức 1.000 từ; đã có 2 hình, cần dựng lại mạch kể. 1/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-040 | Một tin nhắn vượt Thái Bình Dương thế nào? | Thế giới vận hành thế nào? | Khám phá sâu | 2.636 | 10 | 2 | 3 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-041 | Tiền trong tài khoản ngân hàng của bạn thực sự nằm ở đâu? | Thế giới vận hành thế nào? | Câu chuyện | 643 | 1 | 0 | 3 | Biên tập lại | 643 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-042 | Điều gì thực sự xảy ra khi bạn bấm xóa một bức ảnh trên điện thoại? | Thế giới vận hành thế nào? | Câu chuyện | 709 | 0 | 0 | 2 | Viết lại toàn diện | 709 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-043 | Vì sao một chiếc máy bay nặng hơn 300 tấn vẫn cất cánh và bay nhẹ nhàng? | Thế giới vận hành thế nào? | Câu chuyện | 687 | 0 | 0 | 3 | Viết lại toàn diện | 687 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-044 | Cuộc sống hằng ngày của một gia đình trước khi có tủ lạnh diễn ra thế nào? | Thế giới đã từng | Câu chuyện | 664 | 0 | 0 | 3 | Viết lại toàn diện | 664 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-045 | Tại sao loài người phát minh ra tiền thay vì tiếp tục đổi gà lấy thóc? | Thế giới đã từng | Câu chuyện | 644 | 1 | 0 | 3 | Biên tập lại | 644 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. 2/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-046 | Một ngày học tập của sinh viên đại học thời Trung cổ khác gì ngày nay? | Thế giới đã từng | Câu chuyện | 646 | 0 | 0 | 2 | Viết lại toàn diện | 646 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 2/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-047 | Văn Miếu Quốc Tử Giám và hệ thống thi cử Đại Việt từng tuyển chọn nhân tài ra sao? | Thế giới đã từng | Câu chuyện | 616 | 1 | 0 | 3 | Biên tập lại | 616 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-048 | Tại sao chúng ta hay trì hoãn việc quan trọng dù biết rõ hậu quả? | Bộ não kỳ lạ | Câu chuyện | 570 | 0 | 0 | 3 | Viết lại toàn diện | 570 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-049 | Tại sao một điệp khúc bài hát cứ lặp đi lặp lại mãi trong đầu không chịu tắt? | Bộ não kỳ lạ | Đọc nhanh | 283 | 0 | 0 | 2 | Viết lại toàn diện | Chỉ 283 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. |
| st-050 | Tại sao nhiều người biết mình đang sai nhưng vẫn cố tranh luận đến cùng? | Bộ não kỳ lạ | Câu chuyện | 639 | 0 | 0 | 3 | Cần xác minh | Nghiên cứu "motivated numeracy" của Kahan có kết quả tái lập không đồng nhất; cần ghi rõ mức chắc chắn. |
| st-051 | Hiện tượng Deja Vu có phải ký ức kiếp trước hay cú trượt nhỏ của bộ não? | Bộ não kỳ lạ | Câu chuyện | 675 | 0 | 0 | 3 | Viết lại toàn diện | 675 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-052 | Nước nóng đôi khi có thể biến thành băng nhanh hơn nước lạnh đặt cạnh nhau? | Nghe vô lý nhưng có thật | Câu chuyện | 659 | 0 | 0 | 3 | Viết lại toàn diện | 659 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-053 | Hành tinh Sao Thổ có khối lượng riêng nhẹ hơn nước tới mức nổi trên một bể nước khổng lồ | Nghe vô lý nhưng có thật | Đọc nhanh | 236 | 1 | 0 | 2 | Viết lại toàn diện | Chỉ 236 từ, quá mỏng so với chuẩn 3.0; 1 hình. |
| st-054 | Cây xanh trên Trái Đất thực tế còn nhiều hơn số lượng sao trong Dải Ngân Hà | Nghe vô lý nhưng có thật | Đọc nhanh | 280 | 0 | 0 | 2 | Viết lại toàn diện | Chỉ 280 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. |
| st-055 | Khi kim tự tháp Giza hoàn thành, voi ma mút lông xoăn vẫn còn sống trên Trái Đất | Nghe vô lý nhưng có thật | Đọc nhanh | 254 | 1 | 0 | 2 | Viết lại toàn diện | Chỉ 254 từ, quá mỏng so với chuẩn 3.0; 1 hình. |
| st-056 | Trên Trạm Vũ trụ ISS lực hấp dẫn có thực sự bằng không như cách gọi "không trọng lực"? | Những điều chúng ta hiểu sai | Câu chuyện | 727 | 0 | 0 | 2 | Viết lại toàn diện | 727 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-057 | Mặt Trăng có một "mặt tối vĩnh viễn" không bao giờ nhận ánh sáng Mặt Trời? | Những điều chúng ta hiểu sai | Đọc nhanh | 322 | 0 | 0 | 3 | Viết lại toàn diện | Chỉ 322 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. |
| st-058 | Bò tót có thực sự nổi điên vì màu đỏ của tấm vải người đấu bò? | Những điều chúng ta hiểu sai | Đọc nhanh | 322 | 0 | 0 | 2 | Viết lại toàn diện | Chỉ 322 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-059 | Mùa đông ra đường đầu ướt có thực sự làm bạn "cảm lạnh" chỉ vì hơi lạnh lùa vào người? | Những điều chúng ta hiểu sai | Câu chuyện | 663 | 0 | 0 | 3 | Viết lại toàn diện | 663 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-060 | Tóc và móng tay có tiếp tục mọc dài ra sau khi con người đã qua đời? | Những điều chúng ta hiểu sai | Đọc nhanh | 307 | 0 | 0 | 2 | Viết lại toàn diện | Chỉ 307 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-061 | Sự sống đầu tiên trên Trái Đất đã bùng lên từ hóa chất vô cơ bằng bước ngoặt nào? | Những câu hỏi chưa có lời giải | Khám phá sâu | 1.005 | 1 | 0 | 3 | Biên tập lại | 1005 từ, dưới mức 2.500 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-062 | Nếu vũ trụ rộng lớn đến thế, tại sao ta vẫn chưa thấy dấu vết của nền văn minh ngoài Trái Đất? | Những câu hỏi chưa có lời giải | Câu chuyện | 716 | 0 | 0 | 3 | Viết lại toàn diện | 716 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-063 | Vũ trụ của chúng ta kéo dài vô tận hay khép kín như một mặt cầu ba chiều hữu hạn? | Những câu hỏi chưa có lời giải | Câu chuyện | 746 | 0 | 0 | 3 | Viết lại toàn diện | 746 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-064 | Giấc mơ xuất hiện để làm gì: dọn dẹp ký ức, tập dượt hiểm họa hay sản phẩm phụ của não? | Những câu hỏi chưa có lời giải | Câu chuyện | 701 | 1 | 0 | 2 | Biên tập lại | 701 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-065 | Tại sao vũ trụ sau Big Bang lại dư vật chất mà không bị phản vật chất hủy diệt hết? | Những câu hỏi chưa có lời giải | Câu chuyện | 746 | 0 | 0 | 2 | Viết lại toàn diện | 746 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-066 | Thử nghiệm chế tạo keo siêu dính thất bại và sự ra đời của tờ giấy nhớ Post-it | Những phát minh tình cờ | Câu chuyện | 648 | 0 | 0 | 2 | Viết lại toàn diện | 648 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-067 | Chuyến đi dạo cùng chú chó trên núi và những hạt gai móc sinh ra khóa dán Velcro | Những phát minh tình cờ | Câu chuyện | 635 | 0 | 0 | 2 | Viết lại toàn diện | 635 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-068 | Bàn tay đeo nhẫn và cơn sốt tia X năm 1896 | Những phát minh tình cờ | Câu chuyện | 1.877 | 6 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-069 | Tai nạn đổ hỗn hợp cao su lên bếp lò nóng mở đường cho toàn bộ ngành lốp xe hơi | Những phát minh tình cờ | Câu chuyện | 725 | 0 | 0 | 2 | Viết lại toàn diện | 725 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-070 | Tiếng ồn mà lau sạch phân chim cũng không hết | Những phát minh tình cờ | Câu chuyện | 1.591 | 6 | 1 | 7 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-071 | Con tàu Theseus: Thay sạch từng tấm ván gỗ cũ theo năm tháng, liệu đó còn là con tàu ban đầu? | Những nghịch lý kỳ lạ | Câu chuyện | 735 | 0 | 0 | 2 | Viết lại toàn diện | 735 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-072 | Nghịch lý Simpson: Khi từng nhóm riêng đều tăng tỷ lệ thắng, gộp chung cả bảng lại thành thua? | Những nghịch lý kỳ lạ | Câu chuyện | 741 | 0 | 0 | 2 | Viết lại toàn diện | 741 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-073 | Nghịch lý tiết kiệm: Khi mọi người cùng thắt lưng buộc bụng, cả xã hội lại nghèo đi? | Những nghịch lý kỳ lạ | Câu chuyện | 628 | 0 | 0 | 2 | Viết lại toàn diện | 628 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-074 | Nghịch lý lựa chọn: Tại sao một kệ hàng có 24 loại mứt lại bán được ít hơn kệ chỉ bày 6 loại? | Những nghịch lý kỳ lạ | Câu chuyện | 669 | 0 | 0 | 3 | Viết lại toàn diện | 669 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-075 | Nghịch lý Braess: Vì sao mở thêm đường tắt đôi khi khiến cả thành phố tắc nặng hơn? | Những nghịch lý kỳ lạ | Câu chuyện | 686 | 0 | 0 | 2 | Viết lại toàn diện | 686 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-076 | Vì sao cùng một tờ 100.000 đồng bạn tiêu hôm nay sau 15 năm nữa lại mua được ít phở hơn? | Tiền bạc và cuộc sống | Câu chuyện | 697 | 0 | 0 | 3 | Trùng lặp hoặc giá trị thấp | Trùng chủ đề lạm phát với st-022; nên gộp hoặc đổi sang góc giá một bát phở qua các năm có số liệu thật. |
| st-077 | Tại sao ly cà phê cỡ vừa thường đứng cạnh ly cỡ đại có giá chỉ nhỉnh hơn một chút? | Tiền bạc và cuộc sống | Câu chuyện | 637 | 1 | 0 | 3 | Cần xác minh | Dựa vào giai thoại tạp chí The Economist do Dan Ariely kể; cần nguồn gốc độc lập vì các tranh cãi về dữ liệu của tác giả. |
| st-078 | Ngân hàng sống bằng gì khi cho phép chuyển khoản miễn phí không thu một đồng nào? | Tiền bạc và cuộc sống | Câu chuyện | 661 | 1 | 0 | 2 | Trùng lặp hoặc giá trị thấp | Chồng lấn với st-041 (tiền trong ngân hàng nằm ở đâu); nên giữ một bài cơ chế và một bài mô hình kinh doanh tách bạch. |
| st-079 | Bảo hiểm nhân thọ hay bảo hiểm y tế lấy tiền đâu chi trả cho những ca bệnh hàng tỷ đồng? | Tiền bạc và cuộc sống | Câu chuyện | 731 | 0 | 0 | 2 | Viết lại toàn diện | 731 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 2/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-080 | Vì sao tờ tiền giấy hay polymer gần như vô giá trị vật chất lại đổi được bao hàng hóa? | Tiền bạc và cuộc sống | Đọc nhanh | 329 | 1 | 0 | 3 | Trùng lặp hoặc giá trị thấp | Bài 329 từ chồng lấn st-045 (nguồn gốc tiền); nên gộp làm một mục trong st-045. |
| st-081 | Năng lượng nhiệt hạch sắp cho điện sạch vô tận hay còn rào cản gì? | Tương lai của chúng ta | Câu chuyện | 659 | 0 | 0 | 2 | Cần xác minh | Năng lượng nhiệt hạch: các mốc thí nghiệm và dự án cần cập nhật theo nguồn mới nhất. |
| st-082 | Pin thể rắn sẽ thay đổi xe điện và điện thoại thế nào so với pin hiện nay? | Tương lai của chúng ta | Câu chuyện | 757 | 0 | 0 | 2 | Cần xác minh | Pin thể rắn: tình trạng thương mại hóa thay đổi theo năm; cần cập nhật. |
| st-083 | Khi robot hình người vào nhà máy thật, việc gì dễ và việc gì vẫn khó? | Tương lai của chúng ta | Câu chuyện | 624 | 0 | 0 | 2 | Cần xác minh | Robot: các mốc sản phẩm và số liệu cần cập nhật. |
| st-084 | Chỉnh sửa gen CRISPR đang chữa được bệnh di truyền nào ngoài đời thực? | Tương lai của chúng ta | Khám phá sâu | 1.055 | 1 | 0 | 3 | Cần xác minh | CRISPR: các liệu pháp được cấp phép đã thay đổi; cần cập nhật theo cơ quan quản lý. |
| st-085 | Thành phố bọt biển chống ngập lụt và nắng nóng đô thị được thiết kế ra sao? | Tương lai của chúng ta | Câu chuyện | 716 | 1 | 0 | 3 | Biên tập lại | 716 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-086 | Vì sao bức tường gạch cản ánh sáng Mặt Trời nhưng vẫn cho Wi-Fi xuyên qua? | Thế giới vô hình | Câu chuyện | 716 | 0 | 0 | 2 | Viết lại toàn diện | 716 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-087 | Bồn chất tẩy rửa dưới mỏ vàng và hai phần ba số neutrino Mặt Trời mất tích | Thế giới vô hình | Câu chuyện | 1.457 | 5 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-088 | Bên trong cốc nước đứng yên, phân tử nước đang lao đi nhanh cỡ nào? | Thế giới vô hình | Đọc nhanh | 310 | 0 | 0 | 2 | Viết lại toàn diện | Chỉ 310 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-089 | Loài bọ ve Demodex sống âm thầm trong nang lông mặt hầu hết người lớn | Thế giới vô hình | Câu chuyện | 675 | 0 | 0 | 2 | Viết lại toàn diện | 675 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-090 | Vì sao bức xạ hồng ngoại biến cơ thể bạn thành bóng đèn 100 watt trong đêm? | Thế giới vô hình | Đọc nhanh | 320 | 0 | 0 | 3 | Viết lại toàn diện | Chỉ 320 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. 1/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-091 | Vì sao kiến vác nặng gấp hàng chục lần cơ thể mà không gãy chân như người khổng lồ? | Những sinh vật kỳ lạ | Đọc nhanh | 314 | 0 | 0 | 2 | Viết lại toàn diện | Chỉ 314 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-092 | Sao mực và bạch tuộc mù màu mà ngụy trang khớp hoàn hảo với san hô? | Những sinh vật kỳ lạ | Câu chuyện | 719 | 0 | 0 | 2 | Viết lại toàn diện | 719 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-093 | Làm sao chim choắt mỏ thẳng bay 11 ngày liền không nghỉ xuyên Thái Bình Dương? | Những sinh vật kỳ lạ | Câu chuyện | 736 | 0 | 0 | 3 | Viết lại toàn diện | 736 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-094 | Loài nấm nhầy không não bộ vẽ lại mạng lưới đường sắt tối ưu giống Tokyo thế nào? | Những sinh vật kỳ lạ | Câu chuyện | 724 | 0 | 0 | 2 | Viết lại toàn diện | 724 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-095 | Rừng ngập mặn ven biển Việt Nam đứng vững giữa triều cường và bùn mặn bằng cách nào? | Những sinh vật kỳ lạ | Câu chuyện | 714 | 1 | 0 | 2 | Biên tập lại | 714 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. |
| st-096 | Bạn có thể đi tới tương lai hàng chục năm sau mà không cần cỗ máy thời gian? | Vũ trụ và sự tồn tại | Câu chuyện | 664 | 1 | 0 | 3 | Biên tập lại | 664 từ, dưới mức 1.000 từ; đã có 1 hình, cần dựng lại mạch kể. 1/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-097 | Tại sao không có tiếng nổ ầm ĩ nào truyền tới được tai ta trong không gian vũ trụ? | Vũ trụ và sự tồn tại | Đọc nhanh | 332 | 0 | 0 | 2 | Viết lại toàn diện | Chỉ 332 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-098 | Tấm ảnh Trái Đất phải xin tới lần thứ sáu mới được chụp | Vũ trụ và sự tồn tại | Câu chuyện | 1.247 | 6 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-099 | Vành đai Sao Thổ rộng hàng trăm nghìn km thực chất mỏng hơn một tòa nhà | Vũ trụ và sự tồn tại | Đọc nhanh | 314 | 1 | 0 | 2 | Viết lại toàn diện | Chỉ 314 từ, quá mỏng so với chuẩn 3.0; 1 hình. |
| st-100 | Nếu rơi về phía hố đen, hiện tượng 'kéo sợi mì Ý' xảy ra theo cơ chế nào? | Vũ trụ và sự tồn tại | Khám phá sâu | 1.066 | 1 | 0 | 3 | Biên tập lại | 1066 từ, dưới mức 2.500 từ; đã có 1 hình, cần dựng lại mạch kể. 1/3 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-101 | Tại sao hầu hết thang máy nhà cao tầng đều gắn một tấm gương lớn? | Những thứ bình thường không hề bình thường | Câu chuyện | 710 | 0 | 0 | 2 | Cần xác minh | Các khẳng định về gương trong thang máy thiếu nguồn; luật ADA của Mỹ không bắt buộc lắp gương. |
| st-102 | Điều gì thực sự tạo nên mùi thơm khó cưỡng của ổ bánh mì mới nướng? | Những thứ bình thường không hề bình thường | Câu chuyện | 635 | 0 | 0 | 2 | Viết lại toàn diện | 635 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-103 | Tại sao trên bàn phím lại có hai vạch gờ nhỏ nhô lên dưới phím F và J? | Những thứ bình thường không hề bình thường | Đọc nhanh | 322 | 0 | 0 | 2 | Cần xác minh | Khẳng định về bằng sáng chế của June Botich cần đối chiếu với hồ sơ sáng chế gốc. |
| st-104 | Hai lỗ nhỏ cứu mạng và tránh bỏng trên nắp bút bi và cốc cà phê hoạt động ra sao? | Những thứ bình thường không hề bình thường | Đọc nhanh | 272 | 0 | 0 | 2 | Viết lại toàn diện | Chỉ 272 từ, quá mỏng so với chuẩn 3.0; chưa có ảnh. 1/2 nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc. |
| st-105 | Tại sao giấy viết tiêu chuẩn khắp thế giới mang tên A4 có tỷ lệ 1 chia căn 2? | Những thứ bình thường không hề bình thường | Câu chuyện | 739 | 0 | 0 | 2 | Viết lại toàn diện | 739 từ, dưới mức 1.000 từ của định dạng, chưa có ảnh. |
| st-106 | Sự sống dưới đáy vực Mariana | Những sinh vật kỳ lạ | Khám phá sâu | 2.540 | 9 | 1 | 7 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-107 | Khi Sahara còn là đồng cỏ và hồ nước | Thế giới đã từng | Câu chuyện | 1.037 | 7 | 1 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-108 | Tại sao bầu trời ban đêm lại tối dù vũ trụ có hàng tỷ tỷ ngôi sao? | Vũ trụ và sự tồn tại | Câu chuyện | 1.132 | 5 | 2 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-109 | Sao Kim mất hơn một năm để tự quay một vòng | Nghe vô lý nhưng có thật | Đọc nhanh | 618 | 3 | 1 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-110 | Nếu Mặt Trăng ở gần Trái Đất gấp đôi hiện nay thì chuyện gì xảy ra? | Nếu như? | Câu chuyện | 1.003 | 6 | 1 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-111 | Điều gì thực sự xảy ra trong khoảnh khắc bạn bật công tắc đèn? | Thế giới vận hành thế nào? | Câu chuyện | 1.071 | 8 | 2 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-112 | Vì sao GPS cần đồng hồ nguyên tử? | Tương lai của chúng ta | Câu chuyện | 1.216 | 5 | 3 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-113 | Tại sao xà phòng rửa sạch được dầu mỡ và phá vỡ lớp vỏ nhiều loại virus? | Thế giới vô hình | Đọc nhanh | 603 | 4 | 1 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-114 | Vì sao gương có vẻ đảo trái và phải? | Những thứ bình thường không hề bình thường | Đọc nhanh | 551 | 3 | 1 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-115 | Thế giới qua mắt kép của ong mật | Những sinh vật kỳ lạ | Câu chuyện | 1.104 | 7 | 1 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-116 | Mạng nấm dưới rừng có nối cây với nhau? | Những điều chúng ta hiểu sai | Câu chuyện | 1.089 | 6 | 1 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-117 | Cuộc sống của những người không thể hình dung bất kỳ hình ảnh nào trong đầu | Bộ não kỳ lạ | Câu chuyện | 1.107 | 5 | 2 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-118 | Nếu cơ thể không còn cảm giác đau, cuộc sống sẽ biến thành thiên đường hay hiểm họa? | Những câu hỏi chưa có lời giải | Câu chuyện | 1.036 | 5 | 2 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-119 | Vì sao mùi đất sau cơn mưa đầu mùa lại dễ chịu đến lạ kỳ? | Tại sao lại thế? | Đọc nhanh | 559 | 4 | 1 | 4 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-120 | Một ngày ở Pompeii trước vụ phun trào | Thế giới đã từng | Khám phá sâu | 2.536 | 9 | 2 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-121 | Chiếc váy tím từ một thí nghiệm hỏng | Những phát minh tình cờ | Câu chuyện | 1.003 | 5 | 1 | 4 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-122 | Khách sạn vô hạn đã kín phòng, sao vẫn đón thêm khách? | Những nghịch lý kỳ lạ | Câu chuyện | 1.127 | 5 | 1 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-123 | Một siêu thị biết nhập thêm bao nhiêu hàng bằng cách nào? | Tiền bạc và cuộc sống | Câu chuyện | 1.005 | 6 | 1 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-124 | Nếu toàn bộ loài người đột ngột biến mất khỏi Trái Đất ngay hôm nay | Nếu như? | Khám phá sâu | 2.631 | 9 | 1 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-125 | Những cục vôi trắng trong bê tông La Mã từng bị coi là lỗi của thợ | Thế giới đã từng | Câu chuyện | 1.799 | 6 | 1 | 9 | Giữ nguyên | Bài mới trong đợt Content Renaissance (2026-12-22). |
| st-126 | Hai phần ba nơ-ron của bạch tuộc nằm trong tám cánh tay | Những sinh vật kỳ lạ | Câu chuyện | 1.330 | 6 | 1 | 9 | Giữ nguyên | Bài mới trong đợt Content Renaissance (2026-12-22). |
| st-127 | Dưới 800 mét băng Nam Cực có một cái hồ, và nước hồ có sự sống | Vũ trụ và sự tồn tại | Câu chuyện | 1.888 | 6 | 1 | 9 | Giữ nguyên | Bài mới trong đợt Content Renaissance (2026-12-22). |
