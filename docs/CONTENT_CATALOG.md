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

- Bài đã xuất bản: 163, trong đó 163 bài đạt chuẩn 3.0.
- Giữ nguyên: 163 bài.
- Biên tập lại: 0 bài.
- Viết lại toàn diện: 0 bài.
- Bổ sung hình ảnh và nguồn: 0 bài.
- Cần xác minh: 0 bài.
- Trùng lặp hoặc giá trị thấp: 0 bài.
- Bài chưa có ảnh nào: 0. Bài có ít nhất một nguồn tổng quát: 24.
- Kho lưu trữ 1.x (3.150 mục bài học, What If và ngộ nhận) đã được máy phân loại ngày 2026-12-10 trong `content/v2/audit/v3-corpus-audit.json`: giữ 929, nên viết lại 531, nên đổi góc 276, trùng lặp 13, chung chung 1.343, rủi ro nguồn hoặc độ chính xác 58. Đợt này không sửa kho 1.x.

## Thứ tự ưu tiên

1. Cần xác minh: sửa khẳng định sai hoặc phóng đại trước, vì bài đang hiển thị cho người đọc.
2. Viết lại toàn diện những bài có chủ đề hấp dẫn nhất, theo quy trình trong [EDITORIAL_GUIDELINES_VI.md](EDITORIAL_GUIDELINES_VI.md).
3. Gộp hoặc đổi góc các bài trùng lặp.
4. Bổ sung ảnh và nguồn gốc cho bài còn lại.

## Danh mục từng bài

| ID | Tiêu đề | Chuyên mục | Định dạng | Từ | Hình | Video | Nguồn | Phân loại | Ghi chú |
|---|---|---|---|---:|---:|---:|---:|---|---|
| st-001 | Nếu Trái Đất có một vành đai như Sao Thổ? | Nếu như? | Câu chuyện | 2.525 | 8 | 1 | 13 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-24). |
| st-002 | Nếu con người đột nhiên không cần ngủ nữa? | Nếu như? | Câu chuyện | 1.383 | 5 | 1 | 12 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-003 | Vì sao nghe lại giọng mình trong bản ghi âm thấy lạ tai? Xương sọ mới giải thích được một phần | Tại sao lại thế? | Câu chuyện | 1.338 | 5 | 1 | 8 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-004 | Vì sao tự cù mình thì chẳng thấy nhột? Lời giải đến từ hai cánh tay robot | Tại sao lại thế? | Câu chuyện | 1.644 | 9 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-005 | Vài giây sau khi quẹt thẻ, con chip nói gì với ngân hàng? Một nhóm ở Cambridge từng nghe lén cuộc trò chuyện ấy | Thế giới vận hành thế nào? | Câu chuyện | 1.502 | 7 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-006 | Làm sao Google Maps biết đường phía trước đang tắc? Một xe kéo chở 99 chiếc điện thoại đã cho thấy câu trả lời | Thế giới vận hành thế nào? | Câu chuyện | 1.607 | 7 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-007 | Trước khi đồng hồ báo thức thành đồ thường dùng, ai gõ cửa sổ gọi công nhân dậy lúc 3 giờ sáng? | Thế giới đã từng | Câu chuyện | 1.028 | 5 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-008 | Đô thị cổ Hội An thế kỷ 16 đến 18 vận hành như trạm trung chuyển quốc tế ra sao? | Thế giới đã từng | Câu chuyện | 2.463 | 7 | 1 | 9 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-24). |
| st-009 | Ngày nước Mỹ có hai buổi trưa và đường đi của giờ chuẩn tới Việt Nam | Thế giới đã từng | Câu chuyện | 1.177 | 5 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-010 | Vì sao càng lớn, năm tháng càng trôi nhanh? Các khảo sát chỉ thấy điều đó ở quãng 10 năm | Bộ não kỳ lạ | Câu chuyện | 1.719 | 7 | 1 | 9 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-011 | Tại sao ta nhớ rành rọt cả chuyện chưa từng xảy ra? Thí nghiệm kính vỡ năm 1974 | Bộ não kỳ lạ | Câu chuyện | 1.649 | 6 | 1 | 4 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-012 | Cá mập có trước cây gỗ, có khi trước cả vành đai Sao Thổ: câu nghe vô lý ấy đúng tới đâu? | Nghe vô lý nhưng có thật | Câu chuyện | 2.675 | 7 | 1 | 15 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-013 | Chuối là quả mọng còn dâu tây thì không? Một vụ kiện cà chua, quả chuối dại đầy hạt và thí nghiệm bóc hạt dâu | Nghe vô lý nhưng có thật | Câu chuyện | 1.638 | 6 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-014 | Con người thực sự chỉ dùng có 10% bộ não của mình như lời đồn điện ảnh? | Những điều chúng ta hiểu sai | Câu chuyện | 1.531 | 8 | 1 | 9 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-24). |
| st-015 | Mùa hè có phải vì Trái Đất tới gần Mặt Trời hơn? Lịch thiên văn năm 2026 nói ngược lại | Những điều chúng ta hiểu sai | Câu chuyện | 1.154 | 5 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-016 | Ý thức là gì, và làm sao biết một người còn ý thức khi họ không thể lên tiếng? | Những câu hỏi chưa có lời giải | Khám phá sâu | 3.768 | 10 | 1 | 19 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-017 | Vật chất tối là gì, và vì sao gần một thế kỷ vẫn chưa ai bắt được nó? | Những câu hỏi chưa có lời giải | Khám phá sâu | 3.157 | 10 | 1 | 27 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-018 | Thanh kẹo tan trong túi áo kỹ sư radar: giai thoại lò vi sóng và điều hồ sơ ghi lại | Những phát minh tình cờ | Câu chuyện | 1.928 | 6 | 1 | 9 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-019 | Đĩa nấm mốc của Fleming phải chờ mười hai năm mới thành thuốc | Những phát minh tình cờ | Câu chuyện | 1.876 | 7 | 1 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-020 | Nghịch lý sinh nhật: vì sao chỉ cần 23 người, khả năng có hai người trùng ngày sinh đã quá nửa | Những nghịch lý kỳ lạ | Câu chuyện | 1.099 | 5 | 3 | 4 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-24). |
| st-021 | Bài toán ba cánh cửa từng khiến gần một nghìn tiến sĩ viết thư bắt lỗi | Những nghịch lý kỳ lạ | Câu chuyện | 1.592 | 5 | 1 | 3 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-022 | Tại sao chính phủ không in thêm thật nhiều tiền giấy để chia cho mọi người đều giàu? | Tiền bạc và cuộc sống | Câu chuyện | 1.767 | 8 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-023 | Lãi kép vận hành thế nào: 1.000 bảng của Benjamin Franklin và một kế hoạch kéo dài 200 năm | Tiền bạc và cuộc sống | Câu chuyện | 1.534 | 7 | 2 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-24). |
| st-024 | Trí tuệ nhân tạo giỏi đến đâu, và vì sao vẫn bịa ra được cả một bản án? | Tương lai của chúng ta | Khám phá sâu | 3.359 | 10 | 1 | 14 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-025 | Trên màn hình điện thoại có những vi khuẩn nào? Phần lớn là vi khuẩn của chính chủ máy | Thế giới vô hình | Câu chuyện | 1.345 | 6 | 2 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-026 | Biển tạo ra khoảng một nửa lượng oxy của Trái Đất, rồi tự dùng lại gần hết | Thế giới vô hình | Câu chuyện | 1.684 | 6 | 1 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-027 | Tôm tít công đập vỡ vỏ ốc bằng hai cú đánh cách nhau chưa tới nửa phần nghìn giây | Những sinh vật kỳ lạ | Câu chuyện | 1.517 | 6 | 1 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-028 | Ánh sao bạn thấy đêm nay rời đi từ bao giờ? Ngôi sao "nổ năm 1987" thật ra đã nổ từ khoảng 168.000 năm trước | Vũ trụ và sự tồn tại | Câu chuyện | 2.233 | 8 | 1 | 9 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-029 | Vì sao nắp cống tròn không thể rơi xuống chính cái hố của nó? | Những thứ bình thường không hề bình thường | Đọc nhanh | 812 | 5 | 0 | 4 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-030 | Bàn phím từng xếp theo A B C. Vì sao nó thành QWERTY? | Những thứ bình thường không hề bình thường | Câu chuyện | 1.549 | 6 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-031 | Nếu Mặt Trăng có bầu khí quyển dày như Trái Đất, nó giữ được bao lâu? | Nếu như? | Câu chuyện | 1.921 | 7 | 1 | 12 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-032 | Nếu mọi chiếc đồng hồ trên thế giới chạy sai cùng một lúc? | Nếu như? | Câu chuyện | 2.105 | 6 | 1 | 13 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-033 | Nếu ai cũng nhớ được từng ngày trong đời, chuyện gì sẽ đổi khác? | Nếu như? | Câu chuyện | 2.329 | 6 | 1 | 11 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-034 | Nếu Internet biến mất trong một tuần, thứ gì sẽ hỏng trước tiên? | Nếu như? | Khám phá sâu | 2.628 | 11 | 2 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-035 | Nhảy vào đường hầm xuyên qua tâm Trái Đất, bao lâu sau bạn trồi lên ở đầu bên kia? | Nếu như? | Câu chuyện | 1.968 | 5 | 1 | 4 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-036 | Chiếc bánh madeleine của Proust và vì sao mùi hương kéo ta về tuổi thơ | Tại sao lại thế? | Câu chuyện | 1.288 | 5 | 1 | 7 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-037 | Tiếng mưa ru ngủ: điều khoa học đo được và điều còn chưa chắc | Tại sao lại thế? | Đọc nhanh | 684 | 3 | 0 | 4 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-038 | Vì sao đường đi chơi có vẻ dài hơn đường về? Các thí nghiệm chỉ ra kỳ vọng ở chặng đi | Tại sao lại thế? | Câu chuyện | 1.439 | 5 | 1 | 4 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-039 | Tại sao bầu trời ban ngày có màu xanh còn hoàng hôn lại hóa đỏ cam? | Tại sao lại thế? | Câu chuyện | 2.137 | 8 | 3 | 11 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-24). |
| st-040 | Một tin nhắn vượt Thái Bình Dương thế nào? | Thế giới vận hành thế nào? | Khám phá sâu | 2.636 | 10 | 2 | 3 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-041 | Tiền trong tài khoản ngân hàng thực sự nằm ở đâu? Hàng người trước Northern Rock năm 2007 cho thấy câu trả lời | Thế giới vận hành thế nào? | Câu chuyện | 2.420 | 7 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-042 | Bấm xóa một bức ảnh, nó biến khỏi màn hình nhưng chưa chắc đã rời khỏi chip nhớ | Thế giới vận hành thế nào? | Câu chuyện | 2.265 | 7 | 1 | 9 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-043 | Vì sao chiếc máy bay nặng 575 tấn vẫn bay lên được? Lời giải thích quen thuộc sai ở đâu | Thế giới vận hành thế nào? | Câu chuyện | 1.811 | 6 | 1 | 8 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-044 | Trước khi có tủ lạnh, người ta giữ thức ăn ra sao? Từ hố cá ủ chua 9.200 năm tuổi tới tàu chở băng | Thế giới đã từng | Câu chuyện | 1.875 | 7 | 2 | 7 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-045 | Trước khi có tiền, loài người có thật sự đổi gà lấy thóc không? | Thế giới đã từng | Câu chuyện | 2.256 | 8 | 1 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-046 | Đi học đại học thời Trung cổ: sinh viên Bologna đặt luật cho thầy, sinh viên khắp nơi viết thư xin tiền nhà | Thế giới đã từng | Câu chuyện | 1.990 | 6 | 2 | 3 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-047 | Đỗ tiến sĩ thời Lê khó cỡ nào, và vì sao tên người đỗ được khắc vào đá? | Thế giới đã từng | Câu chuyện | 1.427 | 9 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-048 | Biết rõ hậu quả mà vẫn trì hoãn? Một học kỳ theo dõi sinh viên: người dồn việc được lợi trước, trả giá sau | Bộ não kỳ lạ | Câu chuyện | 1.831 | 6 | 1 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-049 | Một câu hát cứ phát lại mãi trong đầu? Lần theo con sâu tai từ vài nốt nhạc tới cái lưỡi, vỏ não và giấc ngủ | Bộ não kỳ lạ | Câu chuyện | 2.594 | 6 | 1 | 14 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-050 | Cùng bốn con số, hai cách đọc: khoa học nói gì về chuyện cãi đến cùng | Bộ não kỳ lạ | Câu chuyện | 1.973 | 6 | 1 | 11 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-051 | Déjà vu có phải ký ức kiếp trước? Một ngôi làng ảo dựng bằng The Sims cho thấy cảm giác "đã từng ở đây" đến từ đâu | Bộ não kỳ lạ | Câu chuyện | 2.701 | 6 | 1 | 14 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-052 | Nước nóng có đông đá nhanh hơn nước lạnh? Câu hỏi của cậu học trò Mpemba sau sáu mươi năm | Nghe vô lý nhưng có thật | Câu chuyện | 2.074 | 7 | 1 | 9 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-053 | Sao Thổ nhẹ hơn nước thì có nổi trong bồn tắm không? Làm thử thí nghiệm tưởng tượng ấy tới tận lõi hành tinh | Nghe vô lý nhưng có thật | Câu chuyện | 2.238 | 6 | 1 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-054 | Trái Đất có nhiều cây hơn số sao trong Dải Ngân Hà? Hành trình đếm ba nghìn tỷ cây, từ cuộn thước dây tới bầu trời | Nghe vô lý nhưng có thật | Câu chuyện | 1.613 | 5 | 1 | 4 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-055 | Khi Đại Kim tự tháp sắp hoàn thành, voi ma mút vẫn còn sống trên một hòn đảo Bắc Cực | Nghe vô lý nhưng có thật | Câu chuyện | 2.020 | 8 | 1 | 7 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-056 | Ở trạm ISS, Trái Đất vẫn kéo mạnh gần bằng mặt đất. Vậy sao phi hành gia lại lơ lửng? | Những điều chúng ta hiểu sai | Câu chuyện | 2.242 | 9 | 1 | 8 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-057 | Mặt Trăng có "mặt tối vĩnh viễn" không? Nửa ta không bao giờ thấy vẫn có ngày và đêm | Những điều chúng ta hiểu sai | Câu chuyện | 1.694 | 7 | 1 | 16 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-058 | Bò tót có ghét màu đỏ không? Mắt bò chỉ có hai loại tế bào nón, nhưng vẫn phân biệt được màu đỏ | Những điều chúng ta hiểu sai | Đọc nhanh | 826 | 3 | 0 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-059 | Đầu ướt ra gió có làm bạn cảm lạnh? Câu trả lời nằm ở nhiệt độ bên trong mũi | Những điều chúng ta hiểu sai | Câu chuyện | 1.617 | 6 | 1 | 9 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-060 | Tóc và móng có mọc tiếp sau khi chết? Phép tính ba ngày và lớp da co lại | Những điều chúng ta hiểu sai | Đọc nhanh | 584 | 4 | 0 | 3 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-061 | Sự sống bắt đầu từ hóa chất như thế nào, và khoa học đã đi được tới đâu? | Những câu hỏi chưa có lời giải | Khám phá sâu | 3.236 | 9 | 1 | 21 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-062 | Vũ trụ rộng thế, sao chưa thấy ai? Câu hỏi bên bàn ăn trưa của Enrico Fermi | Những câu hỏi chưa có lời giải | Câu chuyện | 2.706 | 7 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-063 | Vũ trụ kéo dài vô tận, hay khép kín mà không có mép? | Những câu hỏi chưa có lời giải | Câu chuyện | 1.817 | 7 | 1 | 12 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-064 | Giấc mơ để làm gì, và các nhà khoa học hỏi người đang ngủ bằng cách nào? | Những câu hỏi chưa có lời giải | Câu chuyện | 1.431 | 5 | 1 | 8 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-065 | Phản vật chất đã đi đâu? Từ tấm ảnh năm 1932 đến phát hiện của CERN năm 2025 | Những câu hỏi chưa có lời giải | Câu chuyện | 2.552 | 6 | 1 | 9 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-066 | Keo dán yếu tới mức bóc ra được: mười hai năm từ phòng thí nghiệm 3M tới tờ giấy nhớ Post-it | Những phát minh tình cờ | Câu chuyện | 1.097 | 5 | 1 | 3 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-067 | Cái móc nhỏ hơn nửa milimét trên quả ngưu bàng đã thành khóa dán Velcro như thế nào? | Những phát minh tình cờ | Câu chuyện | 1.496 | 6 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-068 | Bàn tay đeo nhẫn và cơn sốt tia X năm 1896 | Những phát minh tình cờ | Câu chuyện | 1.877 | 6 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-069 | Miếng cao su cháy sém trên bếp lò năm 1839 là tai nạn, hay kết quả của bốn năm mày mò? | Những phát minh tình cờ | Câu chuyện | 2.321 | 6 | 1 | 8 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-070 | Tiếng ồn mà lau sạch phân chim cũng không hết | Những phát minh tình cờ | Câu chuyện | 1.591 | 6 | 1 | 7 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-071 | Con tàu Theseus: thay hết ván cũ thì còn là con tàu ấy không? Một chiến hạm và một ngôi đền trả lời khác nhau | Những nghịch lý kỳ lạ | Câu chuyện | 2.277 | 6 | 2 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-072 | Berkeley có thiên vị nam giới không? Nghịch lý Simpson trong bảng tuyển sinh năm 1973 | Những nghịch lý kỳ lạ | Câu chuyện | 2.129 | 8 | 1 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-073 | Nghịch lý tiết kiệm: một nhà bớt ăn tiệm là khôn, cả nước cùng bớt thì thu nhập của ai cũng hụt | Những nghịch lý kỳ lạ | Câu chuyện | 2.029 | 7 | 2 | 8 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-24). |
| st-074 | Quầy 24 loại mứt đông khách hơn mà chỉ 4 người mua, quầy 6 loại có 31 người: nghịch lý ấy đúng tới đâu? | Những nghịch lý kỳ lạ | Câu chuyện | 1.501 | 5 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-075 | Mở thêm một con đường, ai cũng về nhà muộn hơn: bài toán bốn ngã tư của Dietrich Braess | Những nghịch lý kỳ lạ | Câu chuyện | 2.384 | 7 | 1 | 8 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-076 | Tờ 100.000 đồng sau 15 năm chỉ còn khoảng nửa sức mua: ai đo, và giá tô phở được tính vào thế nào? | Tiền bạc và cuộc sống | Câu chuyện | 1.718 | 7 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-077 | Món không ai mua trên bảng giá: hiệu ứng chim mồi mạnh tới đâu ngoài đời? | Tiền bạc và cuộc sống | Câu chuyện | 1.538 | 6 | 1 | 7 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-078 | Chuyển khoản miễn phí thì ngân hàng sống bằng gì? Đọc báo cáo năm của một ngân hàng Việt | Tiền bạc và cuộc sống | Câu chuyện | 1.339 | 5 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-079 | Bảo hiểm lấy tiền đâu để trả những ca bệnh hàng tỷ đồng: lần theo dòng tiền của một quỹ chung | Tiền bạc và cuộc sống | Câu chuyện | 1.882 | 6 | 2 | 7 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-24). |
| st-080 | Tờ tiền polymer gần như vô giá trị vật chất, vì sao phải chống giả kỹ đến vậy? | Tiền bạc và cuộc sống | Đọc nhanh | 896 | 4 | 0 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-081 | Nhiệt hạch đã đánh lửa mười hai lần ở Mỹ, vậy bao giờ mới có điện? | Tương lai của chúng ta | Câu chuyện | 1.135 | 6 | 1 | 11 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-082 | Pin thể rắn: xe chạy thử được 1.205 km, vậy bao giờ đến lượt xe bán ở đại lý? | Tương lai của chúng ta | Câu chuyện | 1.322 | 6 | 1 | 11 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-083 | Khi robot hình người vào nhà máy thật, việc gì dễ và việc gì vẫn khó? | Tương lai của chúng ta | Câu chuyện | 1.154 | 6 | 1 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-084 | CRISPR đã chữa được bệnh gì ngoài đời thật? Một danh sách rất ngắn, tính đến cuối năm 2026 | Tương lai của chúng ta | Câu chuyện | 1.479 | 6 | 2 | 18 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-085 | Vì sao các thành phố bắt đầu giữ nước mưa lại, thay vì vội đẩy nó xuống cống? | Tương lai của chúng ta | Câu chuyện | 1.403 | 8 | 2 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-086 | Vì sao tường gạch chặn được nắng mà không chặn được Wi-Fi? Câu trả lời bắt đầu từ tia lửa của Hertz năm 1888 | Thế giới vô hình | Câu chuyện | 3.133 | 7 | 1 | 12 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-087 | Bồn chất tẩy rửa dưới mỏ vàng và hai phần ba số neutrino Mặt Trời mất tích | Thế giới vô hình | Câu chuyện | 1.457 | 5 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-088 | Bên trong cốc nước đứng yên, phân tử nước đang lao đi nhanh cỡ nào? | Thế giới vô hình | Câu chuyện | 3.414 | 7 | 1 | 14 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-089 | Trên mặt bạn có bọ sống không? Từ con số 14% đến 100% của một nghiên cứu năm 2014 | Thế giới vô hình | Câu chuyện | 2.049 | 7 | 1 | 7 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-090 | Nếu mắt nhìn được tia hồng ngoại, phòng tối sẽ ra sao? Cơ thể bạn mất chừng 100 watt qua thứ ánh sáng ấy | Thế giới vô hình | Đọc nhanh | 1.025 | 6 | 1 | 8 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-091 | Kiến khỏe thật hay chỉ vì nhỏ? Từ khúc xương phóng to của Galileo tới những miếng băng dán trên lá | Những sinh vật kỳ lạ | Câu chuyện | 2.343 | 7 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-092 | Mực và bạch tuộc mù màu, sao vẫn đổi màu khớp với nền? Hồ sơ một vụ án thị giác chưa khép | Những sinh vật kỳ lạ | Câu chuyện | 3.040 | 7 | 1 | 9 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-093 | Bay 11 ngày không nghỉ từ Alaska tới Tasmania: theo chân một con chim choắt non bốn tháng tuổi | Những sinh vật kỳ lạ | Câu chuyện | 2.551 | 6 | 1 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-094 | Không có não, sao nấm nhầy vẽ được mạng gần giống đường sắt Tokyo? Đi từ một ống nhỏ tới cả tấm bản đồ | Những sinh vật kỳ lạ | Câu chuyện | 2.217 | 6 | 1 | 8 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-095 | Rừng ngập mặn chặn sóng bằng cách nào, và phải rộng bao nhiêu mới đủ? | Những sinh vật kỳ lạ | Câu chuyện | 2.152 | 8 | 1 | 10 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-25). |
| st-096 | Đi tới tương lai không cần cỗ máy thời gian? Năm 1971, bốn đồng hồ nguyên tử được mua vé bay vòng quanh Trái Đất | Vũ trụ và sự tồn tại | Câu chuyện | 2.463 | 8 | 1 | 11 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-097 | Vì sao vụ nổ ngoài vũ trụ không có tiếng? Năm 1660, Robert Boyle hút không khí quanh một chiếc đồng hồ đang chạy | Vũ trụ và sự tồn tại | Câu chuyện | 1.992 | 7 | 1 | 11 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-098 | Tấm ảnh Trái Đất phải xin tới lần thứ sáu mới được chụp | Vũ trụ và sự tồn tại | Câu chuyện | 1.247 | 6 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-099 | Năm 1612, hai "ngôi sao" bên Sao Thổ biến mất khỏi kính của Galileo vì vành đai mỏng tới khó tin | Vũ trụ và sự tồn tại | Câu chuyện | 1.715 | 6 | 1 | 13 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-100 | Rơi vào hố đen, cơ thể có bị kéo dài như sợi mì? Năm 1992, Sao Mộc đã xé một sao chổi theo đúng cách ấy | Vũ trụ và sự tồn tại | Câu chuyện | 2.505 | 7 | 1 | 12 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-101 | Tấm gương trong thang máy: giai thoại về sự chờ đợi và một công dụng ít ai để ý | Những thứ bình thường không hề bình thường | Đọc nhanh | 964 | 3 | 0 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-102 | Mùi bánh mì mới nướng từ đâu ra? Từ những chất đang rời khỏi ổ bánh, theo hai đợt | Những thứ bình thường không hề bình thường | Câu chuyện | 1.447 | 6 | 1 | 6 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-103 | Hai vạch gờ trên phím F và J, và bằng sáng chế bị dẫn sai | Những thứ bình thường không hề bình thường | Đọc nhanh | 593 | 4 | 0 | 3 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-22). |
| st-104 | Lỗ nhỏ trên nắp bút bi và nắp cốc cà phê để làm gì? Một lỗ giữ đường thở, một lỗ cho không khí vào | Những thứ bình thường không hề bình thường | Đọc nhanh | 771 | 3 | 0 | 5 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
| st-105 | Vì sao tờ A4 rộng 210 mm, dài 297 mm? Một phép gập đôi không làm đổi hình dạng | Những thứ bình thường không hề bình thường | Câu chuyện | 1.245 | 7 | 1 | 4 | Giữ nguyên | Viết lại trong đợt Content Renaissance (2026-12-23). |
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
| st-128 | Năm 1854, John Snow lần theo dịch tả tới một chiếc bơm nước. Điều gì thật sự cho thấy ông đúng? | Thế giới đã từng | Câu chuyện | 2.069 | 10 | 1 | 6 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-129 | Khối đồng gỉ vớt từ tàu đắm năm 1900 từng tính được nhật thực. Làm sao biết điều đó, khi hai phần ba đã mất? | Thế giới đã từng | Câu chuyện | 2.250 | 10 | 1 | 7 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-130 | Bản tin thời tiết sáng nay được tính ra thế nào? Năm 1950, ENIAC mất 24 giờ để tính dự báo cho 24 giờ | Thế giới vận hành thế nào? | Câu chuyện | 1.964 | 9 | 1 | 7 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-131 | Đá tự trượt ở Thung lũng Chết: năm 2013 đã có người tận mắt thấy, còn những tảng nặng nhất thì chưa | Những câu hỏi chưa có lời giải | Câu chuyện | 2.358 | 9 | 1 | 5 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-132 | Năm 1883, Sài Gòn nghe thấy tiếng nổ Krakatoa, còn khí áp kế ở London ghi được sóng của nó bảy lần | Nghe vô lý nhưng có thật | Câu chuyện | 2.559 | 9 | 1 | 3 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-133 | Năm 1800, Herschel đặt nhiệt kế ra ngoài mép đỏ của dải màu và thấy nó nóng lên ở chỗ mắt không thấy gì | Những phát minh tình cờ | Câu chuyện | 2.206 | 7 | 1 | 5 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-134 | Năm 1896, trời Paris nhiều mây, Becquerel cất thí nghiệm vào ngăn kéo, và tấm phim vẫn đen lại như đã phơi nắng | Những phát minh tình cờ | Câu chuyện | 2.205 | 10 | 1 | 7 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-135 | Năm 2017, các nhà vật lý đếm hạt từ vũ trụ xuyên qua Đại Kim tự tháp và thấy một khoảng trống dài ít nhất 30 mét | Thế giới vô hình | Câu chuyện | 2.088 | 10 | 1 | 6 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-136 | Bờ biển Việt Nam dài 3.260 km hay 3.658 km? Câu trả lời tùy vào cây thước bạn cầm | Những nghịch lý kỳ lạ | Câu chuyện | 1.826 | 8 | 1 | 9 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-137 | Chân ếch đã chết co giật trên lan can sắt ở Bologna, và cuộc tranh cãi sau đó sinh ra chiếc pin của Volta | Những phát minh tình cờ | Câu chuyện | 1.614 | 10 | 1 | 6 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-138 | Năm 1865, Jevons viết rằng máy hơi nước càng tiết kiệm than, nước Anh sẽ càng đốt nhiều than hơn | Những nghịch lý kỳ lạ | Câu chuyện | 1.341 | 8 | 1 | 3 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-139 | Năm 2015, hai cánh tay dài 4 km co giãn chưa bằng một phần trăm proton, và LIGO bắt được sóng từ hai lỗ đen va nhau | Thế giới vô hình | Câu chuyện | 1.244 | 8 | 1 | 4 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-140 | Năm 1800, Humboldt tả lươn điện lao vào đánh ngựa. Hơn 200 năm sau, người ta mới thấy lươn thật sự làm vậy | Những sinh vật kỳ lạ | Câu chuyện | 1.209 | 6 | 1 | 5 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-141 | Sau ca mổ năm 1953, H.M. quên điều mới ngay khi chúng xảy ra, nhưng vẫn giỏi dần một kỹ năng ông không nhớ đã học | Bộ não kỳ lạ | Câu chuyện | 1.262 | 6 | 1 | 3 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-142 | Mùa hè năm 1816 lạnh và mưa đến mức châu Âu mất mùa. Trước đó hơn một năm, một ngọn núi lửa ở Indonesia đã nổ | Thế giới đã từng | Câu chuyện | 1.067 | 7 | 1 | 5 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-143 | Cái hang thở ra sương | Việt Nam kỳ thú | Câu chuyện | 1.544 | 9 | 1 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-144 | Biển đến sau núi | Việt Nam kỳ thú | Câu chuyện | 1.223 | 9 | 1 | 5 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-145 | Cặp sừng trên vách nhà thợ săn | Việt Nam kỳ thú | Câu chuyện | 1.279 | 9 | 1 | 7 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-146 | Đi tìm những con rùa Hồ Gươm cuối cùng | Việt Nam kỳ thú | Câu chuyện | 1.179 | 8 | 1 | 6 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-147 | Ai đã sấy khô gió Lào? | Việt Nam kỳ thú | Đọc nhanh | 593 | 4 | 1 | 4 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-148 | Đá cũng biết nứt thành cột | Việt Nam kỳ thú | Đọc nhanh | 588 | 5 | 0 | 3 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-149 | Ông bác sĩ tàu biển ở lại Nha Trang | Việt Nam kỳ thú | Đọc nhanh | 524 | 4 | 0 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-150 | Hàng cọc dưới ruộng lúa | Việt Nam kỳ thú | Đọc nhanh | 535 | 5 | 0 | 4 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-151 | Ngọn đồi do người đắp | Việt Nam kỳ thú | Đọc nhanh | 883 | 6 | 0 | 2 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-152 | Chuyến tàu Đà Lạt giờ chạy trên dãy Alps | Việt Nam kỳ thú | Đọc nhanh | 652 | 7 | 0 | 4 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-153 | Ánh biển trên những bức tranh gà lợn | Việt Nam kỳ thú | Đọc nhanh | 979 | 7 | 0 | 8 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-154 | Hát tình ca cả đêm mà không được lấy nhau | Việt Nam kỳ thú | Đọc nhanh | 1.054 | 6 | 0 | 8 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-156 | Trăm năm đoán cách đúc trống đồng | Việt Nam kỳ thú | Đọc nhanh | 1.414 | 7 | 0 | 7 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-157 | Ai làm ra nước mắm: con cá hay vi khuẩn? | Việt Nam kỳ thú | Đọc nhanh | 1.029 | 7 | 0 | 7 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-158 | Ly phin nhỏ giọt và hạt cà phê đến muộn | Việt Nam kỳ thú | Đọc nhanh | 899 | 9 | 0 | 6 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-159 | Năm 1923, biển Việt Nam mọc thêm một hòn đảo | Việt Nam kỳ thú | Đọc nhanh | 1.044 | 8 | 0 | 11 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-160 | Những cây cầu không dành cho người | Việt Nam kỳ thú | Đọc nhanh | 1.016 | 8 | 0 | 11 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-163 | Thuở tiếng Việt chưa có thanh điệu | Việt Nam kỳ thú | Đọc nhanh | 1.203 | 5 | 0 | 6 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-164 | Mười chín nhịp thép bắc qua sông Hồng | Việt Nam kỳ thú | Đọc nhanh | 986 | 9 | 0 | 5 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-165 | Mảnh đất đã chọn xong cho nhà Quốc hội | Việt Nam kỳ thú | Câu chuyện | 1.505 | 11 | 2 | 8 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
| st-166 | Người kiến trúc sư ngủ trong tháp Chăm | Việt Nam kỳ thú | Câu chuyện | 1.342 | 11 | 1 | 6 | Giữ nguyên | Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này. |
