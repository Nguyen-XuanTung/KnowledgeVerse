import fs from 'node:fs';
import path from 'node:path';
import type { VideoRecord } from '../src/domain/schemas/index.ts';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';
import { verifyYoutubeVideo, type SubtitleKind } from './verify-videos.ts';

interface VideoSeed {
  videoId: string;
  titleVi: string;
  domainId: string;
  relatedTopics: string[];
  learningObjectives: string[];
  whyWatch: string;
  summaryVi: string;
  keyConcepts: string[];
  verifiedKeyTakeaways: string[];
  difficulty: VideoRecord['difficulty'];
}

const NEW_V3_VIDEOS: VideoSeed[] = [
  {
    videoId: 'PaErPyEnDvk',
    titleVi: 'Những gì ẩn giấu ở nơi sâu và cô độc nhất Trái Đất: Đáy đại dương',
    domainId: 'dom-11',
    relatedTopics: ['đại dương', 'vực mariana', 'sinh vật biển sâu'],
    learningObjectives: ['Hình dung cấu trúc các tầng đại dương từ mặt biển xuống 11 km', 'Hiểu điều kiện ánh sáng, áp suất và sự thích nghi sinh học vùng biển thẳm'],
    whyWatch: 'Hoạt họa so sánh trực quan tỷ lệ độ sâu đại dương từ vùng sáng mặt biển xuống tận rãnh Mariana.',
    summaryVi: 'Video dẫn người xem lặn qua vùng chiếu sáng, vùng chạng vạng, tầng tối vĩnh cửu tới các miệng thủy nhiệt và rãnh Hadal.',
    keyConcepts: ['biển thẳm', 'áp suất thủy tĩnh', 'phát quang sinh học'],
    verifiedKeyTakeaways: ['Phần lớn đại dương sâu chìm trong bóng tối vĩnh cửu và áp suất cực cao', 'Sinh vật biển sâu phát triển phát quang sinh học và hóa tổng hợp quanh miệng thủy nhiệt'],
    difficulty: 'discovery',
  },
  {
    videoId: 'Y2tm40uMhDI',
    titleVi: 'Hành trình xuống rãnh Mariana cùng tàu lặn thám hiểm',
    domainId: 'dom-11',
    relatedTopics: ['vực mariana', 'thám hiểm đại dương', 'challenger deep'],
    learningObjectives: ['Quan sát quy trình lặn thực địa xuống rãnh Mariana sâu gần 11 km'],
    whyWatch: 'Tư liệu thực địa của National Geographic ghi lại bối cảnh và áp suất khắc nghiệt khi đưa người xuống Challenger Deep.',
    summaryVi: 'Phóng sự khoa học theo chân đội thám hiểm khảo sát rãnh Mariana và thách thức kỹ thuật chịu áp lực hơn 1.000 atm.',
    keyConcepts: ['rãnh đại dương', 'tàu lặn sâu', 'địa chất hút chìm'],
    verifiedKeyTakeaways: ['Rãnh Mariana hình thành tại đới hút chìm giữa mảng Thái Bình Dương và mảng Philippines', 'Thiết bị lặn sâu đòi hỏi buồng cầu chịu nén đặc biệt và thử nghiệm áp suất nghiêm ngặt'],
    difficulty: 'mechanism',
  },
  {
    videoId: 'ZQP-7BPvvq0',
    titleVi: 'Khi sa mạc Sahara từng là vùng đất xanh tươi',
    domainId: 'dom-11',
    relatedTopics: ['sahara xanh', 'khí hậu cổ đại', 'tuế sai trái đất'],
    learningObjectives: ['Hiểu bằng chứng khảo cổ và địa chất về thời kỳ ẩm châu Phi', 'Giải thích vai trò của chu kỳ quỹ đạo Trái Đất trong biến đổi gió mùa'],
    whyWatch: 'PBS Eons kết nối tranh khắc đá, hóa thạch động vật nước ngọt và lõi bụi đại dương để kể câu chuyện Sahara đổi màu.',
    summaryVi: 'Từ hàng nghìn năm trước, thay đổi chu kỳ nghiêng và tuế sai trục quay Trái Đất đã kéo dải mưa châu Phi lên Bắc Phi tạo thành đồng cỏ và hồ lớn.',
    keyConcepts: ['thời kỳ ẩm châu Phi', 'tuế sai trục quay', 'trầm tích hồ cổ'],
    verifiedKeyTakeaways: ['Khoảng 11.000 đến 5.500 năm trước, Sahara từng có mạng lưới sông hồ và thảo nguyên rộng lớn', 'Chu kỳ tuế sai khoảng 23.000 năm làm thay đổi cường độ gió mùa Bắc Phi'],
    difficulty: 'mechanism',
  },
  {
    videoId: 'vEiSZaRnfIg',
    titleVi: 'Vì sao sao Kim lại tự quay ngược chiều?',
    domainId: 'dom-01',
    relatedTopics: ['sao kim', 'quay nghịch hành', 'hành tinh đá'],
    learningObjectives: ['Phân biệt chiều tự quay ngược của sao Kim với các hành tinh khác', 'Nắm các giả thuyết va chạm cổ đại và thủy triều khí quyển'],
    whyWatch: 'SciShow Space giải thích súc tích lý do một ngày tự quay của sao Kim kéo dài hơn cả một năm quay quanh Mặt Trời.',
    summaryVi: 'Video tóm tắt cơ chế tự quay nghịch hành kỳ lạ của sao Kim cùng hai giả thuyết chính: va chạm thiên thể lớn và ma sát khí quyển dày đặc.',
    keyConcepts: ['quay nghịch hành', 'ngày thiên văn', 'khí quyển sao Kim'],
    verifiedKeyTakeaways: ['Sao Kim quay theo chiều kim đồng hồ khi nhìn từ cực Bắc, ngược với hầu hết hành tinh Hệ Mặt Trời', 'Một vòng tự quay mất 243 ngày Trái Đất, dài hơn chu kỳ quỹ đạo 224,7 ngày quanh Mặt Trời'],
    difficulty: 'discovery',
  },
  {
    videoId: 'gxJ4M7tyLRE',
    titleVi: 'Vì sao bầu trời ban đêm lại tối?',
    domainId: 'dom-01',
    relatedTopics: ['nghịch lý olbers', 'vũ trụ giãn nở', 'tốc độ ánh sáng'],
    learningObjectives: ['Hiểu vì sao mô hình vũ trụ vô hạn tĩnh dẫn tới bầu trời đêm rực sáng', 'Giải thích vai trò của tuổi vũ trụ hữu hạn và dịch chuyển đỏ'],
    whyWatch: 'MinutePhysics minh họa bằng nét vẽ tay trực quan cách nghịch lý Olbers hé lộ vũ trụ có khởi đầu và đang giãn nở.',
    summaryVi: 'Nếu vũ trụ vô hạn và tồn tại mãi mãi, mọi hướng nhìn đều chạm một ngôi sao; bầu trời tối là bằng chứng ánh sáng có tuổi hữu hạn và bị kéo giãn bước sóng.',
    keyConcepts: ['nghịch lý Olbers', 'dịch chuyển đỏ', 'tuổi vũ trụ'],
    verifiedKeyTakeaways: ['Bầu trời đêm không sáng rực vì vũ trụ hữu hạn tuổi nên ánh sáng từ các vùng quá xa chưa tới kịp', 'Sự giãn nở không gian làm ánh sáng sơ khai dịch chuyển sang vùng hồng ngoại và vi sóng'],
    difficulty: 'discovery',
  },
  {
    videoId: '-LKVUarhtvE',
    titleVi: 'Cách phân tử xà phòng phá vỡ lớp vỏ virus và dầu mỡ',
    domainId: 'dom-03',
    relatedTopics: ['xà phòng', 'micelle', 'màng lipid'],
    learningObjectives: ['Hình dung cấu trúc hai đầu ưa nước và kỵ nước của xà phòng', 'Hiểu cơ chế tách dầu mỡ và phá màng vỏ virus'],
    whyWatch: 'Minh họa trực quan của Vox cho thấy lý do rửa tay bằng xà phòng thường đủ phá vỡ lớp màng béo của nhiều loại virus.',
    summaryVi: 'Phân tử chất hoạt động bề mặt chèn đuôi kỵ nước vào lớp vỏ lipid và vết bẩn dầu mỡ, cô lập chúng thành hạt cầu micelle trôi theo nước.',
    keyConcepts: ['chất hoạt động bề mặt', 'micelle', 'màng lipid'],
    verifiedKeyTakeaways: ['Mỗi phân tử xà phòng có một đầu ưa nước và một đuôi ưa dầu béo', 'Xà phòng kéo tách vết bẩn dầu mỡ và phá vỡ cấu trúc màng bọc lipid của virus sau ít nhất 20 giây cọ rửa'],
    difficulty: 'discovery',
  },
  {
    videoId: 'Pz5XRyo5fiw',
    titleVi: 'Hàng triệu kilomet cáp ngầm dưới đáy biển gánh toàn bộ Internet thế giới ra sao?',
    domainId: 'dom-14',
    relatedTopics: ['cáp quang dưới biển', 'internet toàn cầu', 'hạ tầng mạng'],
    learningObjectives: ['Biết cấu trúc bảo vệ cáp quang biển và vai trò của tàu sửa chữa cáp', 'Hiểu tỷ lệ truyền tải dữ liệu quốc tế qua cáp ngầm so với vệ tinh'],
    whyWatch: 'Phóng sự kỹ thuật giúp người xem tận mắt thấy sợi cáp quang thật nhỏ cỡ vòi nước và cách các trạm cập bờ vận hành.',
    summaryVi: 'Video khảo sát quy trình sản xuất, rải cáp dưới đáy đại dương, trạm lặp tín hiệu và lý do hơn 95% lưu lượng dữ liệu liên lục địa đi qua cáp ngầm.',
    keyConcepts: ['cáp quang ngầm', 'trạm cập bờ', 'bộ khuếch đại quang'],
    verifiedKeyTakeaways: ['Phần lõi truyền ánh sáng chỉ mảnh bằng sợi tóc nhưng được bọc nhiều lớp thép và nhựa chống mài mòn', 'Tàu rải và sửa cáp chuyên dụng đảm bảo mạng Internet phục hồi khi có sự cố đứt cáp dưới biển'],
    difficulty: 'mechanism',
  },
  {
    videoId: 'aKwJayXTZUs',
    titleVi: 'Phép kiểm chứng thuyết tương đối rộng từ hai vệ tinh đi lạc quỹ đạo',
    domainId: 'dom-02',
    relatedTopics: ['đồng hồ nguyên tử', 'gps', 'thuyết tương đối rộng'],
    learningObjectives: ['Hiểu sự chênh lệch tốc độ trôi thời gian ở các độ cao trường hấp dẫn khác nhau', 'Thấy cách vệ tinh định vị kiểm chứng giãn nở thời gian bằng đồng hồ nguyên tử'],
    whyWatch: 'Veritasium kể câu chuyện thực tế khi hai vệ tinh Galileo vào nhầm quỹ đạo elip vô tình trở thành thí nghiệm đồng hồ nguyên tử chính xác.',
    summaryVi: 'Khi quỹ đạo elip liên tục đưa vệ tinh lại gần rồi ra xa Trái Đất, đồng hồ nguyên tử trên tàu ghi nhận nhịp chạy nhanh chậm thay đổi đúng như Einstein dự đoán.',
    keyConcepts: ['giãn nở thời gian hấp dẫn', 'đồng hồ nguyên tử', 'quỹ đạo elip'],
    verifiedKeyTakeaways: ['Đồng hồ đặt ở vùng trường hấp dẫn yếu hơn chạy nhanh hơn đồng hồ dưới mặt đất', 'Hệ thống định vị vệ tinh bắt buộc hiệu chỉnh hiệu ứng tương đối để tránh sai lệch hàng kilomet mỗi ngày'],
    difficulty: 'mechanism',
  },
  {
    videoId: 'ky4RgRvVDoA',
    titleVi: 'GPS, thuyết tương đối và hệ thống phát hiện vụ nổ hạt nhân',
    domainId: 'dom-02',
    relatedTopics: ['gps', 'đồng hồ nguyên tử', 'thuyết tương đối'],
    learningObjectives: ['Hiểu nguyên lý định vị ba cầu từ tín hiệu thời gian 4 vệ tinh', 'Nắm con số trôi thời gian tương đối tính trên quỹ đạo GPS'],
    whyWatch: 'MinutePhysics giải thích ngắn gọn lý do đồng hồ trên vệ tinh GPS lệch tổng cộng khoảng 38 microgiây mỗi ngày so với mặt đất.',
    summaryVi: 'Video trình bày sự kết hợp giữa định vị vô tuyến chính xác tới nano giây và cơ chế hiệu chỉnh hai hiệu ứng ngược dấu của thuyết tương đối hẹp và rộng.',
    keyConcepts: ['định vị vệ tinh', '38 microgiây', 'đồng bộ thời gian'],
    verifiedKeyTakeaways: ['Sai số thời gian 1 nano giây tương ứng khoảng 30 cm sai lệch vị trí', 'Hiệu ứng trọng lực làm đồng hồ vệ tinh nhanh hơn khoảng 45 microgiây và hiệu ứng vận tốc làm chậm khoảng 7 microgiây mỗi ngày'],
    difficulty: 'mechanism',
  },
  {
    videoId: 'N1TUDFCOwjY',
    titleVi: 'Loài ong nhìn thấy thế giới vô hình mà mắt người bỏ lỡ ra sao?',
    domainId: 'dom-05',
    relatedTopics: ['mắt ong', 'tia cực tím', 'thụ phấn'],
    learningObjectives: ['So sánh ba kênh màu cực tím, lam, lục của ong với đỏ, lục, lam của người', 'Quan sát hoa văn chỉ dẫn mật hoa dưới ánh sáng cực tím'],
    whyWatch: 'Video thực nghiệm chiếu đèn tia cực tím lên cánh hoa giúp bạn trực tiếp thấy cách bông hoa hóa thành đường băng chỉ hướng cho ong.',
    summaryVi: 'Giải thích giải phẫu mắt ghép và dải nhạy sáng cực tím giúp ong định vị nhụy hoa cũng như đọc hướng ánh sáng phân cực trên bầu trời.',
    keyConcepts: ['thị giác cực tím', 'mắt ghép', 'hoa văn mật hoa'],
    verifiedKeyTakeaways: ['Ong nhìn thấy tia cực tím khoảng 300 đến 400 nm nhưng gần như mù với màu đỏ thuần', 'Nhiều loài hoa tiến hóa sắc tố hấp thụ tia cực tím tạo vòng tâm hướng dẫn ong tới đúng túi mật'],
    difficulty: 'discovery',
  },
  {
    videoId: 'PDrElHWBT6A',
    titleVi: 'Vì sao mưa lại có mùi đặc trưng sau những ngày nắng?',
    domainId: 'dom-03',
    relatedTopics: ['petrichor', 'geosmin', 'khí dung giọt mưa'],
    learningObjectives: ['Biết hai thành phần chính tạo nên mùi đất sau mưa là dầu thực vật và geosmin', 'Hiểu cơ chế giọt mưa bẫy bọt khí và bắn sương aerosol lên không khí'],
    whyWatch: 'SciShow giải thích gọn gàng phát hiện của camera tốc độ cao MIT về cách giọt mưa biến mặt đất thành bộ khuếch tán mùi hương tự nhiên.',
    summaryVi: 'Video phân tích nguồn gốc hợp chất geosmin từ vi khuẩn xạ khuẩn Streptomyces và hiện tượng vật lý khi giọt mưa va chạm bề mặt đất khô xốp.',
    keyConcepts: ['petrichor', 'geosmin', 'bọt khí aerosol'],
    verifiedKeyTakeaways: ['Khứu giác người phát hiện được geosmin ở nồng độ cực thấp khoảng vài phần nghìn tỷ', 'Giọt mưa đập vào đất xốp tạo ra hàng trăm bọt khí nhỏ vỡ tung thành màn sương mang mùi hương bay lên'],
    difficulty: 'discovery',
  },
  {
    videoId: 'Z_gV1hEqlA8',
    titleVi: 'Có những người hoàn toàn không nhìn thấy hình ảnh trong tâm trí',
    domainId: 'dom-07',
    relatedTopics: ['aphantasia', 'tưởng tượng thị giác', 'não bộ'],
    learningObjectives: ['Hiểu khái niệm aphantasia qua câu chuyện của nhà thần kinh học Adam Zeman', 'Phân biệt trí nhớ sự kiện và khả năng dựng hình ảnh tinh thần'],
    whyWatch: 'Chính giáo sư Adam Zeman, người đặt tên cho hội chứng aphantasia năm 2015, kể lại ca bệnh đã mở ra lĩnh vực nghiên cứu này.',
    summaryVi: 'Bài giảng hoạt họa của TED-Ed mô tả cách bộ não tái tạo ký ức bằng mạng lưới khái niệm hoặc âm thanh ngay cả khi không kích hoạt màn hình thị giác nội tâm.',
    keyConcepts: ['aphantasia', 'mắt tâm trí', 'phổ tưởng tượng'],
    verifiedKeyTakeaways: ['Chứng aphantasia không phải bệnh lý suy giảm trí tuệ mà là một biến thể trải nghiệm nhận thức tự nhiên', 'Khoảng một vài phần trăm dân số thuộc nhóm ít hoặc không dựng hình ảnh thị giác trong đầu'],
    difficulty: 'discovery',
  },
  {
    videoId: 'A91tvp0b1fY',
    titleVi: 'Thí nghiệm khoa học chứng minh sự khác biệt của người không có mắt tâm trí',
    domainId: 'dom-07',
    relatedTopics: ['aphantasia', 'phản xạ đồng tử', 'thần kinh học'],
    learningObjectives: ['Hiểu cách đo khách quan hiện tượng tâm trí tưởng tượng thay vì chỉ hỏi bảng tự khai'],
    whyWatch: 'SciShow Psych tóm tắt các nghiên cứu đo phản ứng sinh lý như phản xạ đồng tử và đối chiếu hai mắt ở người có và không có aphantasia.',
    summaryVi: 'Video trình bày các bằng chứng thực nghiệm chứng minh aphantasia là khác biệt sinh lý có thể đo lường chứ không phải hiểu lầm về ngôn từ.',
    keyConcepts: ['phản xạ đồng tử', 'thí nghiệm tâm lý', 'vỏ não thị giác'],
    verifiedKeyTakeaways: ['Khi được yêu cầu tưởng tượng mặt trời chói chang, đồng tử người bình thường hơi co lại nhưng người aphantasia không đổi', 'Người aphantasia vẫn thực hiện tốt nhiều bài toán xoay hình không gian bằng chiến lược suy luận khác'],
    difficulty: 'mechanism',
  },
  {
    videoId: 'eakyDiXX6Uc',
    titleVi: 'Khoa học bí ẩn đằng sau cảm giác đau của cơ thể',
    domainId: 'dom-06',
    relatedTopics: ['cảm giác đau', 'thụ thể đau', 'hệ thần kinh'],
    learningObjectives: ['Phân biệt tín hiệu nguy hiểm từ mô tổn thương với cảm giác đau được não tổng hợp', 'Hiểu vai trò sống còn của hệ thống báo động đau'],
    whyWatch: 'TED-Ed minh họa sinh động vì sao đau không phải phép đo trực tiếp vết thương mà là kết quả đánh giá nguy cơ của bộ não.',
    summaryVi: 'Video giải thích đường truyền tín hiệu từ thụ thể đau qua sừng sau tủy sống lên não và lý do cơ chế này bảo vệ cơ thể khỏi tự làm tổn thương.',
    keyConcepts: ['thụ thể đau nociceptor', 'tủy sống', 'bảo vệ sinh tồn'],
    verifiedKeyTakeaways: ['Cảm giác đau là hệ thống cảnh báo sinh tồn chứ không đơn thuần là phản hồi cơ học của vết thương', 'Bộ não điều chỉnh cường độ đau dựa trên bối cảnh nguy hiểm và ký ức'],
    difficulty: 'discovery',
  },
  {
    videoId: 'I7wfDenj6CQ',
    titleVi: 'Bộ não xử lý và phản ứng với tín hiệu đau như thế nào?',
    domainId: 'dom-06',
    relatedTopics: ['cảm giác đau', 'não bộ', 'kênh ion'],
    learningObjectives: ['Theo dõi mạng lưới đa vùng não cùng hoạt động khi xử lý tín hiệu đau'],
    whyWatch: 'Giải thích rõ ràng cách nhiều vùng vỏ não xử lý song song vị trí, mức độ và cảm xúc khó chịu của cơn đau.',
    summaryVi: 'TED-Ed trình bày cơ chế dẫn truyền điện sinh học và các mạch ức chế đau tự nhiên của hệ thần kinh trung ương.',
    keyConcepts: ['mạch dẫn truyền đau', 'chất dẫn truyền thần kinh', 'điều biến đau'],
    verifiedKeyTakeaways: ['Không chỉ có một trung tâm đau duy nhất mà là mạng lưới nhiều vùng não phối hợp', 'Hiểu mạch dẫn truyền đau giúp nghiên cứu thuốc giảm đau đích phân tử an toàn hơn'],
    difficulty: 'mechanism',
  },
  {
    videoId: 'dWKOaZY6yjY',
    titleVi: 'Những câu chuyện đời thường ẩn dưới lớp tro tàn thành phố Pompeii',
    domainId: 'dom-12',
    relatedTopics: ['pompeii', 'núi lửa vesuvius', 'khảo cổ học'],
    learningObjectives: ['Quan sát hiện trường khảo cổ Pompeii và bằng chứng sinh hoạt dân cư trước năm 79'],
    whyWatch: 'Tư liệu National Geographic quay trực tiếp tại khu khai quật Pompeii kết hợp phân tích dấu tích khảo cổ học.',
    summaryVi: 'Video khám phá các bằng chứng vật chất về đời sống cư dân La Mã tại Pompeii từ đường phố, tiệm ăn nhanh đến tầng tro núi lửa Vesuvius.',
    keyConcepts: ['pompeii', 'khảo cổ học La Mã', 'tro núi lửa'],
    verifiedKeyTakeaways: ['Tro và đá bọt của Vesuvius đã chôn vùi và bảo tồn nguyên vẹn cấu trúc kiến trúc cùng đồ dùng sinh hoạt năm 79', 'Các khai quật mới tiếp tục hé lộ bức tranh chi tiết về tầng lớp lao động và thương nhân La Mã'],
    difficulty: 'discovery',
  },
  {
    videoId: 'IRXsruIyndE',
    titleVi: 'Sai lầm màu tím năm 1856: Mauveine của William Henry Perkin',
    domainId: 'dom-03',
    relatedTopics: ['mauveine', 'william perkin', 'hóa học hữu cơ'],
    learningObjectives: ['Hiểu bối cảnh William Perkin định tổng hợp thuốc sốt rét ký ninh từ nhựa than đá', 'Biết tác động của thuốc nhuộm tổng hợp đầu tiên lên công nghiệp hóa chất'],
    whyWatch: 'Kể lại trọn vẹn bước ngoặt năm 1856 biến thứ cặn đen phế thải của đèn khí đốt thành ngành hóa chất tổng hợp hiện đại.',
    summaryVi: 'Video tái hiện thí nghiệm kỳ nghỉ lễ Phục sinh năm 1856 khi cậu sinh viên 18 tuổi thu được sắc tím bền màu trên lụa thay vì thuốc chữa sốt rét.',
    keyConcepts: ['mauveine', 'nhựa than đá', 'thuốc nhuộm tổng hợp'],
    verifiedKeyTakeaways: ['Thuốc nhuộm tím tự nhiên thời cổ đại vô cùng đắt đỏ nên màu tím từng gắn với giới quý tộc', 'Thành công thương mại của mauveine kích thích đầu tư nghiên cứu hóa hữu cơ, dẫn tới nhiều thuốc chữa bệnh thế kỷ 19 và 20'],
    difficulty: 'discovery',
  },
  {
    videoId: 'BNpk_OGEGlA',
    titleVi: 'Chuỗi hậu cần đáng kinh ngạc giữ cho siêu thị luôn đầy ắp hàng hóa',
    domainId: 'dom-16',
    relatedTopics: ['siêu thị', 'chuỗi cung ứng', 'hậu cần'],
    learningObjectives: ['Hiểu cách trung tâm phân phối, kho lạnh và dự báo nhu cầu phối hợp theo ngày', 'Nắm lý do siêu thị cân bằng giữa hàng tươi sống dễ hỏng và tồn kho dự phòng'],
    whyWatch: 'Wendover Productions giải mã từng mắt xích từ cảng biển, kho trung chuyển đến kệ hàng siêu thị một cách trực quan và sắc bén.',
    summaryVi: 'Phân tích chi tiết chuỗi cung ứng bán lẻ hiện đại: luân chuyển cross-docking, chuỗi lạnh thực phẩm tươi sống và hiệu ứng khuếch đại biến động nhu cầu.',
    keyConcepts: ['cross-docking', 'chuỗi lạnh', 'hiệu ứng roi da'],
    verifiedKeyTakeaways: ['Siêu thị chỉ giữ lượng tồn kho hạn chế tại cửa hàng và phụ thuộc vào lịch giao hàng liên tục từ trung tâm phân phối', 'Dự báo sai lệch nhỏ ở khâu bán lẻ có thể khuếch đại thành biến động lớn ở nhà máy sản xuất'],
    difficulty: 'mechanism',
  },
  {
    videoId: 'Uj3_KqkI9Zo',
    titleVi: 'Nghịch lý Khách sạn Vô hạn của David Hilbert',
    domainId: 'dom-04',
    relatedTopics: ['khách sạn vô hạn', 'hilbert', 'tập hợp vô hạn'],
    learningObjectives: ['Hiểu cách sắp xếp lại phòng để đón thêm một khách, đoàn khách hữu hạn và vô hạn xe buýt', 'Nhận ra sự khác biệt giữa vô hạn đếm được và vô hạn không đếm được'],
    whyWatch: 'Bài giảng hoạt họa kinh điển của TED-Ed biến phép song ánh toán học trừu tượng thành câu chuyện khách sạn dễ nhớ.',
    summaryVi: 'Video minh họa từng kịch bản đón khách tại Khách sạn Vô hạn bằng phép dời phòng n sang n+1, n sang 2n và phân bổ theo lũy thừa số nguyên tố.',
    keyConcepts: ['vô hạn đếm được', 'song ánh', 'Georg Cantor'],
    verifiedKeyTakeaways: ['Với tập hợp vô hạn đếm được, phòng đầy vẫn có thể nhận thêm vô số khách bằng cách ánh xạ lại chỉ số phòng', 'Số thực không thể đánh số theo kiểu khách sạn này vì kích thước vô hạn của nó lớn hơn bậc của số tự nhiên'],
    difficulty: 'discovery',
  },
  {
    videoId: 'v6Agqm4K7Ok',
    titleVi: 'Điều gì sẽ xảy ra nếu toàn bộ con người đột ngột biến mất?',
    domainId: 'dom-11',
    relatedTopics: ['trái đất không có con người', 'sinh thái phục hồi', 'hạ tầng đô thị'],
    learningObjectives: ['Theo dõi chuỗi biến đổi của lưới điện, thành phố và hệ sinh thái theo thang thời gian', 'Hiểu những dấu vết nào tồn tại lâu nhất ở quy mô địa chất'],
    whyWatch: 'TED-Ed phác thảo mạch lạc trình tự sụp đổ hạ tầng nhân tạo và quá trình thiên nhiên tái chiếm từ vài ngày đầu đến hàng triệu năm.',
    summaryVi: 'Chỉ sau vài giờ thiếu người vận hành, lưới điện sập và máy bơm ngầm dừng chạy làm ngập tàu điện ngầm, mở đầu hành trình thiên nhiên xóa dần dấu tích bê tông và thép.',
    keyConcepts: ['tái hoang dã', 'tầng nhân sinh', 'phân rã vật liệu'],
    verifiedKeyTakeaways: ['Bê tông, đường hầm và lưới điện cần bảo trì liên tục của con người nên biến đổi rất nhanh khi vắng người', 'Một số vật liệu bền vững như tượng đồng, nhựa phân mảnh và đồng vị phóng xạ lưu dấu rất lâu trong tầng địa chất'],
    difficulty: 'discovery',
  },
];

function mapSubtitleFields(kind: SubtitleKind): {
  captionAvailability: VideoRecord['captionAvailability'];
  vietnameseCaptionAvailable: boolean;
  vietnameseSubtitleKind: VideoRecord['vietnameseSubtitleKind'];
} {
  switch (kind) {
    case 'manual_vi':
      return { captionAvailability: 'verified_captions', vietnameseCaptionAvailable: true, vietnameseSubtitleKind: 'manual_vi' };
    case 'auto_vi':
      return { captionAvailability: 'auto_captions', vietnameseCaptionAvailable: true, vietnameseSubtitleKind: 'auto_vi' };
    case 'auto_translate_only':
      return { captionAvailability: 'auto_translated', vietnameseCaptionAvailable: false, vietnameseSubtitleKind: 'auto_translate_only' };
    case 'none':
      return { captionAvailability: 'none', vietnameseCaptionAvailable: false, vietnameseSubtitleKind: 'none' };
    default:
      return { captionAvailability: 'unverified', vietnameseCaptionAvailable: false, vietnameseSubtitleKind: 'unverified' };
  }
}

async function main() {
  const corpus = loadCorpus();
  const existingIds = new Set(corpus.videos.map((v) => v.videoId));
  const today = new Date().toISOString().slice(0, 10);

  const outRecords: VideoRecord[] = [];
  for (const seed of NEW_V3_VIDEOS) {
    if (existingIds.has(seed.videoId)) {
      console.log(`Skipping already registered video ${seed.videoId}`);
      continue;
    }
    const res = await verifyYoutubeVideo(seed.videoId);
    if (!res.ok || !res.title || !res.authorName) {
      throw new Error(`Live verification failed for ${seed.videoId} (status=${res.statusCode}, reason=${res.playabilityReason ?? 'unknown'})`);
    }
    const subs = mapSubtitleFields(res.subtitleKind);
    const rec: VideoRecord = {
      videoId: seed.videoId,
      platform: 'youtube',
      canonicalUrl: `https://www.youtube.com/watch?v=${seed.videoId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${seed.videoId}`,
      title: res.title,
      titleVi: seed.titleVi,
      channel: res.authorName,
      durationSeconds: res.durationSeconds ?? null,
      language: 'en',
      captionAvailability: subs.captionAvailability,
      vietnameseCaptionAvailable: subs.vietnameseCaptionAvailable,
      vietnameseSubtitleKind: subs.vietnameseSubtitleKind,
      verificationScope: 'oembed_and_caption_tracks',
      publishDate: null,
      domainId: seed.domainId,
      relatedTopics: seed.relatedTopics,
      learningObjectives: seed.learningObjectives,
      whyWatch: seed.whyWatch,
      summaryVi: seed.summaryVi,
      glossaryVi: [],
      keyConcepts: seed.keyConcepts,
      verifiedKeyTakeaways: seed.verifiedKeyTakeaways,
      verifiedTimestamps: [],
      relatedLessonIds: [],
      lastCheckedDate: today,
      availabilityStatus: 'available',
      embedStatus: res.embeddable === false ? 'external_only' : 'embeddable',
      licenseTerms: 'YouTube Standard License (embed via youtube-nocookie.com or open canonical YouTube link)',
      difficulty: seed.difficulty,
    };
    outRecords.push(rec);
    console.log(
      `VERIFIED ${rec.videoId} | ${rec.channel} | ${rec.durationSeconds ?? '?'}s | ${rec.embedStatus} | sub=${rec.vietnameseSubtitleKind} | ${rec.title}`,
    );
  }

  const outPath = path.join(ROOT_DIR, 'content', 'registries', 'videos', 'v3-flagship.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(outRecords, null, 2) + '\n', 'utf8');
  console.log(`\nSaved ${outRecords.length} live-verified videos to ${outPath}`);
}

void main();
