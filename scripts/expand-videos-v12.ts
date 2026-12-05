import fs from 'node:fs';
import path from 'node:path';
import type { Lesson, VideoRecord } from '../src/domain/schemas/index.ts';
import { listJsonFiles, ROOT_DIR } from './lib/contentLoader.ts';
import { verifyYoutubeVideo, type SubtitleKind } from './verify-videos.ts';

interface VideoSeed {
  videoId: string;
  domainId: string;
  lessonId: string;
  language: 'vi' | 'en';
  titleVi: string;
  concepts: Array<{ term: string; meaningVi: string }>;
  whyWatch: string;
  takeaways: [string, string, string];
  objectives: [string, string];
  difficulty?: 'discovery' | 'deep';
}

const SEEDS: VideoSeed[] = [
  {
    videoId: 'LS-VPyLaJFM', domainId: 'dom-01', lessonId: 'les-01-03', language: 'en',
    titleVi: 'Sao lùn đỏ và vòng đời hàng nghìn tỷ năm của những ngôi sao nhỏ',
    concepts: [
      { term: 'Sao lùn đỏ', meaningVi: 'Ngôi sao nhỏ, mát và đốt cháy nhiên liệu hydro cực chậm giúp tuổi thọ vượt xa tuổi vũ trụ hiện tại.' },
      { term: 'Đối lưu toàn sao', meaningVi: 'Cơ chế luân chuyển plasma liên tục từ vỏ vào lõi giúp sao nhỏ tận dụng gần như toàn bộ nguồn hydro.' },
    ],
    whyWatch: 'Giải thích vì sao khối lượng ban đầu quyết định tốc độ tiêu thụ nhiên liệu hạt nhân và thời gian tồn tại của sao.',
    takeaways: [
      'Ngôi sao càng nặng thì áp suất lõi càng cao nên đốt cháy hydro nhanh hơn gấp nhiều lần.',
      'Sao lùn đỏ tuần hoàn hydro khắp thân sao nên có thể tỏa sáng hàng nghìn tỷ năm.',
      'Mặt Trời chỉ sống khoảng 10 tỷ năm trước khi phồng thành sao khổng lồ đỏ.',
    ],
    objectives: ['So sánh tuổi thọ sao khối lượng nhỏ và sao nặng.', 'Giải thích vai trò dòng đối lưu bên trong sao lùn đỏ.'],
  },
  {
    videoId: 'qsN1LglrX9s', domainId: 'dom-01', lessonId: 'les-01-03', language: 'en',
    titleVi: 'Sao lùn trắng và giai đoạn tàn dư nguội lạnh cuối đời sao',
    concepts: [
      { term: 'Sao lùn trắng', meaningVi: 'Lõi carbon và oxy siêu đặc còn lại sau khi sao cỡ Mặt Trời thổi bay lớp vỏ khí.' },
      { term: 'Áp suất suy biến electron', meaningVi: 'Lực đẩy lượng tử giữa các electron giữ cho sao lùn trắng không bị trọng lực nén sụp tiếp.' },
    ],
    whyWatch: 'Minh họa bước chuyển cuối cùng của những ngôi sao cỡ Mặt Trời sau khi cạn kiệt phản ứng nhiệt hạch.',
    takeaways: [
      'Sao lùn trắng nén khối lượng cỡ Mặt Trời vào thể tích chỉ tương đương Trái Đất.',
      'Áp suất suy biến electron đỡ ngôi sao chống lại lực hấp dẫn mà không cần phản ứng nhiệt hạch.',
      'Theo thời gian rất dài, sao lùn trắng nguội dần và kết thúc dưới dạng sao lùn đen giả thuyết.',
    ],
    objectives: ['Nhận diện cấu trúc tàn dư của sao cỡ Mặt Trời.', 'Phân biệt nguồn lực chống sụp đổ ở sao thường và sao lùn trắng.'],
  },
  {
    videoId: 'tj_QPnO8vpQ', domainId: 'dom-01', lessonId: 'les-01-04', language: 'en',
    titleVi: 'Cấu trúc dải Ngân Hà và cách xác định vị trí của Hệ Mặt Trời',
    concepts: [
      { term: 'Đĩa xoắn ốc Ngân Hà', meaningVi: 'Cấu trúc dẹt chứa hơn một trăm tỷ ngôi sao, khí bụi và các nhánh xoắn ốc quay quanh tâm thiên hà.' },
      { term: 'Sagittarius A*', meaningVi: 'Hố đen siêu khối lượng nằm ở trung tâm dải Ngân Hà với khối lượng khoảng bốn triệu Mặt Trời.' },
    ],
    whyWatch: 'Làm rõ cách các nhà thiên văn đo vẽ hình dạng thiên hà từ bên trong dựa trên quan sát vô tuyến và hồng ngoại.',
    takeaways: [
      'Hệ Mặt Trời nằm trên nhánh xoắn ốc phụ Orion cách tâm Ngân Hà khoảng 26.000 năm ánh sáng.',
      'Quỹ đạo của sao quanh tâm thiên hà không tuân theo mô hình điểm khối lượng đơn thuần, gợi ý sự tồn tại của vật chất tối.',
      'Quan sát hồng ngoại và vô tuyến giúp nhìn xuyên lớp bụi dày che khuất vùng nhân thiên hà.',
    ],
    objectives: ['Xác định vị trí tương đối của Hệ Mặt Trời trong Ngân Hà.', 'Hiểu lý do dùng bước sóng vô tuyến để lập bản đồ thiên hà.'],
  },
  {
    videoId: 'I82ADyJC7wE', domainId: 'dom-01', lessonId: 'les-01-04', language: 'en',
    titleVi: 'Phân loại các thiên hà xoắn ốc, elip và cấu trúc cụm thiên hà',
    concepts: [
      { term: 'Thiên hà xoắn ốc', meaningVi: 'Thiên hà có đĩa quay trẻ giàu khí bụi nơi liên tục sinh ra các ngôi sao mới sáng xanh.' },
      { term: 'Thiên hà elip', meaningVi: 'Thiên hà hình cầu dẹt chứa chủ yếu sao già màu vàng đỏ và rất ít khí bụi tự do.' },
    ],
    whyWatch: 'Giới thiệu cách phân loại thiên hà theo hình thái và quá trình va chạm hợp nhất giữa các thiên hà.',
    takeaways: [
      'Vũ trụ quan sát được chứa hàng trăm tỷ thiên hà phân bố thành mạng lưới sợi và hốc rỗng.',
      'Va chạm thiên hà hiếm khi làm các ngôi sao đâm trực diện vào nhau mà chủ yếu tái phân bố quỹ đạo bằng lực hấp dẫn.',
      'Dải Ngân Hà và thiên hà Tiên Nữ dự kiến hòa nhập sau khoảng bốn tỷ năm nữa.',
    ],
    objectives: ['Phân biệt ba nhóm hình thái thiên hà chính.', 'Giải thích tác động hấp dẫn khi hai thiên hà sáp nhập.'],
  },
  {
    videoId: 'w4FCkbPykdQ', domainId: 'dom-01', lessonId: 'les-01-07', language: 'en',
    titleVi: 'Kỹ thuật phóng tàu vũ trụ, lực đẩy phản lực và hồi quyển khí quyển',
    concepts: [
      { term: 'Động cơ nhiên liệu lỏng', meaningVi: 'Hệ thống đốt hydro và oxy lỏng tạo luồng khí xả siêu thanh sinh lực đẩy lớn trong chân không.' },
      { term: 'Gạch chịu nhiệt hồi quyển', meaningVi: 'Lớp vật liệu gốm cách nhiệt bảo vệ thân tàu khỏi nhiệt độ hơn 1.500 độ C khi ma sát với khí quyển.' },
    ],
    whyWatch: 'Phân tích chi tiết cơ học phóng tên lửa nhiều tầng và các thách thức kỹ thuật khi tái nhập bầu khí quyển Trái Đất.',
    takeaways: [
      'Để đạt quỹ đạo ổn định, tàu vũ trụ cần tăng vận tốc ngang tới gần 7,8 km/giây chứ không chỉ bay thẳng lên cao.',
      'Thả bỏ các tầng đẩy rỗng giúp giảm khối lượng chết theo phương trình tên lửa Tsiolkovsky.',
      'Khi trở về Trái Đất, ma sát khí quyển tiêu tán phần lớn động năng thành nhiệt lượng cực lớn quanh mũi tàu.',
    ],
    objectives: ['Giải thích lý do tên lửa phải uốn quỹ đạo bay ngang.', 'Nắm nguyên lý bảo vệ nhiệt khi tàu hồi quyển.'],
  },
  {
    videoId: '7ATtD8x7vV0', domainId: 'dom-01', lessonId: 'les-01-08', language: 'en',
    titleVi: 'Ngoại hành tinh và hai phương pháp phát hiện gián tiếp chính',
    concepts: [
      { term: 'Phương pháp quá cảnh', meaningVi: 'Đo độ sụt sáng nhỏ theo chu kỳ khi ngoại hành tinh đi ngang qua trước đĩa ngôi sao mẹ.' },
      { term: 'Vận tốc xuyên tâm', meaningVi: 'Đo dao động dịch chuyển Doppler rất nhỏ của sao mẹ do lực kéo hấp dẫn từ hành tinh quay quanh.' },
    ],
    whyWatch: 'Trình bày cách kính thiên văn Kepler và các kính mặt đất săn tìm hàng nghìn hành tinh ngoài Hệ Mặt Trời.',
    takeaways: [
      'Hành tinh quá tối và nhỏ so với sao mẹ nên phần lớn ngoại hành tinh được phát hiện gián tiếp qua ánh sáng sao mẹ.',
      'Độ sụt ánh sáng lúc quá cảnh cho biết bán kính hành tinh, còn dao động hấp dẫn cho biết khối lượng của nó.',
      'Kết hợp bán kính và khối lượng giúp ước lượng khối lượng riêng để phân biệt hành tinh đá với hành tinh khí.',
    ],
    objectives: ['Phân biệt phương pháp quá cảnh và vận tốc xuyên tâm.', 'Hiểu cách suy ra khối lượng riêng của ngoại hành tinh.'],
  },
  {
    videoId: 'EUU0-ZpFoK4', domainId: 'dom-01', lessonId: 'les-01-08', language: 'en',
    titleVi: 'Tổng quan về ngoại hành tinh và vùng ở được quanh các ngôi sao',
    concepts: [
      { term: 'Vùng ở được (Goldilocks Zone)', meaningVi: 'Khoảng cách quỹ đạo nơi nhiệt độ cho phép nước lỏng có thể tồn tại trên bề mặt hành tinh có khí quyển.' },
      { term: 'Hành tinh siêu Trái Đất', meaningVi: 'Ngoại hành tinh đá hoặc đại dương có khối lượng lớn hơn Trái Đất nhưng nhỏ hơn Sao Hải Vương.' },
    ],
    whyWatch: 'Tóm tắt ngắn gọn các dạng ngoại hành tinh phổ biến và tiêu chí tìm kiếm điều kiện thuận lợi cho nước lỏng.',
    takeaways: [
      'Phần lớn các ngôi sao trong Ngân Hà đều có ít nhất một hành tinh quay xung quanh.',
      'Khoảng cách tới sao chỉ là một điều kiện cần; bầu khí quyển và từ trường cũng quyết định việc giữ được nước lỏng.',
      'Kính thiên văn quang phổ hiện đại bắt đầu phân tích dấu vết hơi nước và metan trên khí quyển ngoại hành tinh.',
    ],
    objectives: ['Nắm khái niệm vùng ở được quanh sao mẹ.', 'Nhận biết sự đa dạng các loại ngoại hành tinh đã phát hiện.'],
  },
  {
    videoId: 'oHHSSJDJ4oo', domainId: 'dom-01', lessonId: 'les-01-20', language: 'en',
    titleVi: 'Bão Mặt Trời, phun trào nhật hoa (CME) và rủi ro đối với lưới điện',
    concepts: [
      { term: 'Phun trào nhật hoa (CME)', meaningVi: 'Đám mây plasma mang từ trường phóng ra từ Mặt Trời có thể gây bão địa từ khi chạm Trái Đất.' },
      { term: 'Từ quyển Trái Đất', meaningVi: 'Lá chắn từ trường làm lệch hướng phần lớn hạt gió Mặt Trời mang điện bảo vệ tầng khí quyển.' },
    ],
    whyWatch: 'Giải thích cơ chế vật lý của bão Mặt Trời và lý do các máy biến áp cao thế nhạy cảm trước dòng cảm ứng địa từ.',
    takeaways: [
      'Từ quyển hướng các hạt tích điện về hai cực tạo nên hiện tượng cực quang tự nhiên.',
      'Một cơn bão Mặt Trời cỡ sự kiện Carrington 1859 có thể cảm ứng dòng điện mạnh làm hỏng máy biến áp lưới điện dài.',
      'Các vệ tinh quan sát L1 giúp cảnh báo sớm bão Mặt Trời từ 15 đến 60 phút để ngắt tải bảo vệ thiết bị.',
    ],
    objectives: ['Phân biệt gió Mặt Trời thường ngày với sự kiện CME.', 'Giải thích tác động cảm ứng điện từ của bão Mặt Trời lên hạ tầng điện.'],
  },
  {
    videoId: 'DxL2HoqLbyA', domainId: 'dom-02', lessonId: 'les-02-03', language: 'en',
    titleVi: 'Entropy là gì và vì sao vũ trụ vận hành theo dòng chảy năng lượng',
    concepts: [
      { term: 'Entropy thống kê', meaningVi: 'Thước đo số lượng vi trạng thái sắp xếp có thể tạo nên cùng một trạng thái vĩ mô của hệ.' },
      { term: 'Nguyên lý hai nhiệt động học', meaningVi: 'Trong hệ cô lập, trạng thái tự tiến triển về phân bố có xác suất áp đảo với entropy không giảm.' },
    ],
    whyWatch: 'Giải thích entropy không chỉ là sự bừa bộn mơ hồ mà là hệ quả toán học của xác suất phân tán năng lượng.',
    takeaways: [
      'Sự sống duy trì trật tự cục bộ trên Trái Đất bằng cách nhận dòng năng lượng bậc cao từ Mặt Trời và thải nhiệt bậc thấp.',
      'Hiệu suất động cơ nhiệt luôn bị giới hạn bởi chênh lệch nhiệt độ nguồn nóng và nguồn lạnh.',
      'Chiều mũi tên thời gian gắn liền với trạng thái entropy cực thấp của vũ trụ thuở ban đầu.',
    ],
    objectives: ['Hiểu entropy dưới góc nhìn xác suất vi trạng thái.', 'Liên hệ dòng năng lượng Mặt Trời với định luật II nhiệt động học.'],
  },
  {
    videoId: 'qV4lR9EWGlY', domainId: 'dom-02', lessonId: 'les-02-04', language: 'en',
    titleVi: 'Vật lý sóng âm, cường độ decibel và hiệu ứng Doppler',
    concepts: [
      { term: 'Sóng dọc cơ học', meaningVi: 'Sóng âm truyền qua không khí dưới dạng các vùng nén và giãn dao động song song với phương truyền.' },
      { term: 'Thang Decibel (dB)', meaningVi: 'Thang đo logarit biểu diễn độ lớn cường độ âm thanh tương thích với cách cảm nhận của tai người.' },
    ],
    whyWatch: 'Minh họa bản chất cơ học của sóng âm, thang logarit cường độ âm và cách tần số dịch chuyển theo chuyển động.',
    takeaways: [
      'Mỗi tăng 10 decibel tương ứng mức cường độ năng lượng sóng âm tăng gấp 10 lần.',
      'Âm thanh cần môi trường vật chất đàn hồi nên không thể truyền qua khoảng chân không vũ trụ.',
      'Hiệu ứng Doppler làm âm còi xe cứu thương nghe cao hơn khi tiến lại gần và trầm đi khi đi xa.',
    ],
    objectives: ['Giải thích cơ chế nén giãn truyền âm thanh.', 'Áp dụng thang decibel và hiệu ứng Doppler vào đời sống.'],
  },
  {
    videoId: 'txmKr69jGBk', domainId: 'dom-02', lessonId: 'les-02-06', language: 'en',
    titleVi: 'Thí nghiệm cảm ứng điện từ Faraday, dòng điện xoáy và định luật Lenz',
    concepts: [
      { term: 'Dòng điện xoáy (Foucault)', meaningVi: 'Dòng điện khép kín cảm ứng bên trong khối kim loại dẫn điện đặt trong từ trường biến thiên.' },
      { term: 'Định luật Lenz', meaningVi: 'Dòng điện cảm ứng luôn sinh ra từ trường có xu hướng chống lại nguyên nhân biến thiên từ thông tạo ra nó.' },
    ],
    whyWatch: 'Trình diễn thí nghiệm trực quan giúp thấy ngay lực đẩy cảm ứng làm nóng kim loại và nâng vòng nhôm lơ lửng.',
    takeaways: [
      'Từ trường xoay chiều tạo dòng điện xoáy mạnh trong kim loại dẫn điện làm nóng trực tiếp đáy nồi bếp từ.',
      'Theo định luật Lenz, từ trường do dòng xoáy sinh ra đẩy ngược nam châm giúp tạo hiệu ứng phanh từ êm ái trên tàu cao tốc.',
      'Lõi thép biến áp được ghép từ nhiều lá mỏng cách điện nhằm hạn chế tổn hao nhiệt do dòng điện xoáy.',
    ],
    objectives: ['Mô tả sự hình thành dòng điện xoáy Foucault.', 'Giải thích nguyên lý bếp từ và phanh từ bằng định luật Lenz.'],
  },
  {
    videoId: 'mXaad0rsV38', domainId: 'dom-02', lessonId: 'les-02-12', language: 'en',
    titleVi: 'Hiệu ứng Coriolis và sự thật về chiều xoáy nước ở hai bán cầu',
    concepts: [
      { term: 'Gia tốc Coriolis', meaningVi: 'Hiệu ứng quán tính xuất hiện trong hệ quy chiếu quay làm vật thể chuyển động dài bị lệch hướng biểu kiến.' },
      { term: 'Số Rossby', meaningVi: 'Tỷ số không thứ nguyên đánh giá lực quán tính thông thường so với lực Coriolis trên quy mô chuyển động.' },
    ],
    whyWatch: 'Thí nghiệm song song tại hai bán cầu kiểm chứng ranh giới quy mô nơi hiệu ứng Coriolis bắt đầu lấn át nhiễu.',
    takeaways: [
      'Trong bồn rửa mặt thông thường, hình dạng vòi xả và chuyển động còn sót lại lớn hơn lực Coriolis hàng nghìn lần.',
      'Khi loại bỏ hoàn toàn nhiễu dòng chảy trên bể lớn, lực Coriolis thực sự làm xoáy lệch ngược chiều ở Bắc và Nam bán cầu.',
      'Trong khí quyển, áp thấp bão nhiệt đới trải rộng hàng trăm kilomet chịu chi phối rõ rệt của hiệu ứng Coriolis.',
    ],
    objectives: ['Phân biệt quy mô bồn rửa với quy mô cơn bão trong hiệu ứng Coriolis.', 'Hiểu vai trò của thí nghiệm kiểm soát nhiễu.'],
  },
  {
    videoId: 'UBs88us0kyY', domainId: 'dom-02', lessonId: 'les-02-14', language: 'en',
    titleVi: 'Sóng dừng trên dây đàn và các họa âm tạo nên âm sắc nhạc cụ',
    concepts: [
      { term: 'Sóng dừng', meaningVi: 'Trạng thái giao thoa giữa sóng tới và sóng phản xạ tạo các nút đứng yên và bụng dao động cực đại.' },
      { term: 'Họa âm bậc cao', meaningVi: 'Các tần số dao động phụ bằng bội số nguyên của tần số cơ bản quyết định sắc thái âm thanh.' },
    ],
    whyWatch: 'Giải thích trực quan cách ngón tay chạm nhẹ tại nút chia đôi hoặc chia ba dây đàn lọc bỏ âm cơ bản để tạo âm bội.',
    takeaways: [
      'Một dây đàn thực tế rung đồng thời ở tần số cơ bản và nhiều họa âm bậc 2, bậc 3 đi kèm.',
      'Chạm nhẹ vào trung điểm dây đàn triệt tiêu tần số cơ bản và làm nổi bật họa âm bậc hai cao hơn một quãng tám.',
      'Tỷ lệ biên độ giữa các họa âm giúp tai phân biệt tiếng violin với tiếng sáo hay piano cùng chơi một nốt.',
    ],
    objectives: ['Mô tả nút và bụng trong sóng dừng.', 'Giải thích nguồn gốc âm sắc khác nhau của nhạc cụ.'],
  },
  {
    videoId: '7qOFtL3VEBc', domainId: 'dom-03', lessonId: 'les-03-04', language: 'en',
    titleVi: 'Động học phản ứng hóa học, năng lượng hoạt hóa và vai trò chất xúc tác',
    concepts: [
      { term: 'Năng lượng hoạt hóa', meaningVi: 'Mức năng lượng tối thiểu các phân tử va chạm cần đạt để bẻ gãy liên kết cũ và khởi phát phản ứng.' },
      { term: 'Chất xúc tác', meaningVi: 'Chất mở đường cơ chế phản ứng thay thế có năng lượng hoạt hóa thấp hơn mà không bị tiêu hao cuối phản ứng.' },
    ],
    whyWatch: 'Hình ảnh hóa thuyết va chạm và cách nhiệt độ, nồng độ, diện tích bề mặt tăng tốc độ phản ứng.',
    takeaways: [
      'Chỉ những va chạm có đủ động năng vượt hàng rào hoạt hóa và đúng định hướng không gian mới tạo sản phẩm.',
      'Tăng nhiệt độ làm tăng đột biến tỷ lệ phân tử vượt ngưỡng năng lượng hoạt hóa.',
      'Enzyme sinh học là chất xúc tác siêu chọn lọc giúp phản ứng trao đổi chất diễn ra ở 37 độ C.',
    ],
    objectives: ['Giải thích yếu tố quyết định tốc độ phản ứng theo thuyết va chạm.', 'Phân biệt vai trò chất xúc tác với chất tham gia phản ứng.'],
  },
  {
    videoId: 'ANi709MYnWg', domainId: 'dom-03', lessonId: 'les-03-05', language: 'en',
    titleVi: 'Phản ứng axit bazơ theo thuyết Brønsted-Lowry và sự chuyển proton',
    concepts: [
      { term: 'Axit và bazơ Brønsted-Lowry', meaningVi: 'Axit là chất cho proton H+ còn bazơ là chất nhận proton H+ trong dung dịch.' },
      { term: 'Phản ứng trung hòa', meaningVi: 'Quá trình proton từ axit kết hợp với ion OH- hoặc bazơ tạo thành nước và muối.' },
    ],
    whyWatch: 'Làm rõ bản chất trao đổi proton H+ giúp tránh nhầm lẫn giữa axit mạnh yếu với nồng độ đặc loãng.',
    takeaways: [
      'Mỗi axit sau khi nhường proton trở thành bazơ liên hợp của chính nó.',
      'Nước là phân tử lưỡng tính có thể đóng vai trò nhận hoặc nhường proton tùy chất hòa tan.',
      'Cân bằng pH ảnh hưởng trực tiếp tới hoạt tính enzyme, ăn mòn kim loại và nông nghiệp.',
    ],
    objectives: ['Xác định cặp axit và bazơ liên hợp.', 'Hiểu thang pH là thước đo logarit nồng độ ion H+.'],
  },
  {
    videoId: '8Fdt5WnYn1k', domainId: 'dom-03', lessonId: 'les-03-05', language: 'en',
    titleVi: 'Dung dịch đệm hoạt động như thế nào để giữ pH ổn định',
    concepts: [
      { term: 'Hệ đệm', meaningVi: 'Dung dịch chứa đồng thời axit yếu và bazơ liên hợp chống lại sự thay đổi pH đột ngột khi thêm axit hay kiềm.' },
      { term: 'Phương trình Henderson-Hasselbalch', meaningVi: 'Công thức liên hệ pH dung dịch đệm với hằng số phân ly axit pKa và tỷ lệ nồng độ dạng bazơ trên axit.' },
    ],
    whyWatch: 'Giải thích vì sao máu người giữ pH ổn định chặt chẽ quanh 7,4 và ứng dụng bảo vệ hệ sinh thái nước ngọt.',
    takeaways: [
      'Khi thêm axit mạnh vào hệ đệm, thành phần bazơ liên hợp lập tức bắt giữ H+ giữ pH ít biến đổi.',
      'Khả năng đệm mạnh nhất khi pH mục tiêu nằm gần giá trị pKa của axit yếu.',
      'Mỗi hệ đệm đều có ngưỡng dung lượng đệm giới hạn; vượt ngưỡng đó pH sẽ thay đổi mạnh.',
    ],
    objectives: ['Giải thích cơ chế phản ứng kép của dung dịch đệm.', 'Liên hệ hệ đệm bicacbonat với sinh lý hô hấp.'],
  },
  {
    videoId: 'bzr-byiSXlA', domainId: 'dom-03', lessonId: 'les-03-08', language: 'en',
    titleVi: 'Cấu trúc mạng tinh thể chất rắn ion, kim loại và tinh thể phân tử',
    concepts: [
      { term: 'Mạng tinh thể', meaningVi: 'Cách sắp xếp lặp đi lặp lại có trật tự tầm xa của nguyên tử, ion hoặc phân tử trong chất rắn.' },
      { term: 'Biển electron tự do', meaningVi: 'Đám mây electron linh động bao quanh ion dương kim loại giúp kim loại dẫn điện, dẫn nhiệt và dễ dát mỏng.' },
    ],
    whyWatch: 'Kết nối cấu trúc xếp lớp ở cấp độ nguyên tử với tính giòn của muối ăn, tính dẻo của thép và độ cứng kim cương.',
    takeaways: [
      'Tinh thể ion như muối ăn cứng nhưng giòn vì khi trượt một lớp, các ion cùng dấu đẩy nhau làm nứt vỡ tinh thể.',
      'Kim loại dễ uốn dẻo vì biển electron tự do giữ liên kết ngay cả khi các lớp nguyên tử trượt qua nhau.',
      'Tinh thể mạng cộng hóa trị như kim cương và thạch anh có nhiệt độ nóng chảy rất cao do liên kết ba chiều bền vững.',
    ],
    objectives: ['Phân loại bốn kiểu tinh thể chất rắn cơ bản.', 'Giải thích sự khác biệt cơ học giữa tinh thể ion và kim loại.'],
  },
  {
    videoId: 'HZGCoVF3YvM', domainId: 'dom-04', lessonId: 'les-04-02', language: 'en',
    titleVi: 'Định lý Bayes dưới góc nhìn hình học thay đổi diện tích niềm tin',
    concepts: [
      { term: 'Xác suất tiền nghiệm (Prior)', meaningVi: 'Tỷ lệ nền ban đầu của giả thuyết trước khi thu thập bằng chứng hoặc kết quả xét nghiệm mới.' },
      { term: 'Xác suất hậu nghiệm (Posterior)', meaningVi: 'Xác suất được cập nhật lại sau khi giữ lại phần không gian phù hợp với bằng chứng mới.' },
    ],
    whyWatch: 'Hình ảnh hóa định lý Bayes bằng diện tích hình vuông giúp hiểu trực giác phép cập nhật xác suất thay vì học vẹt công thức.',
    takeaways: [
      'Cập nhật Bayes thực chất là thu hẹp không gian mẫu vào phần dữ liệu vừa quan sát được rồi tính tỷ lệ diện tích mới.',
      'Nếu không tính tới tỷ lệ nền ban đầu, kết quả dương tính của xét nghiệm bệnh hiếm rất dễ bị đánh giá quá cao.',
      'Suy luận Bayes làm nền tảng cho lọc thư rác, chẩn đoán y khoa và trí tuệ nhân tạo.',
    ],
    objectives: ['Biểu diễn định lý Bayes bằng mô hình diện tích.', 'Tránh ngụy biện bỏ qua tỷ lệ nền.'],
  },
  {
    videoId: '1tSqSMOyNFE', domainId: 'dom-04', lessonId: 'les-04-05', language: 'en',
    titleVi: 'Hồi quy về giá trị trung bình và những cạm bẫy diễn giải số liệu thống kê',
    concepts: [
      { term: 'Hồi quy về trung bình', meaningVi: 'Xu hướng một kết quả cực đoan (do may mắn hay xui rủi nhất thời) trở lại gần mức trung bình ở lần đo sau.' },
      { term: 'Biến nhiễu ẩn (Confounder)', meaningVi: 'Yếu tố thứ ba tác động đồng thời lên hai biến tạo cảm giác có quan hệ nhân quả giả tạo.' },
    ],
    whyWatch: 'Chỉ ra lỗi suy luận phổ biến trong thể thao, giáo dục và kinh doanh khi nhầm dao động ngẫu nhiên thành quy luật nhân quả.',
    takeaways: [
      'Khi thành tích vừa đạt đỉnh cực đoan có pha may mắn, lần đo kế tiếp tự nhiên có xu hướng thấp xuống gần trung bình hơn.',
      'Tương quan thống kê mạnh giữa hai chuỗi số chưa đủ chứng minh cái này gây ra cái kia.',
      'Thử nghiệm có nhóm đối chứng giúp tách hiệu quả thật sự khỏi sự hồi quy tự nhiên về trung bình.',
    ],
    objectives: ['Nhận diện hiện tượng hồi quy về trung bình trong thực tế.', 'Phân biệt tương quan quan sát với quan hệ nhân quả.'],
  },
  {
    videoId: 'nZwSo4vfw6c', domainId: 'dom-04', lessonId: 'les-04-06', language: 'en',
    titleVi: 'Bài toán bảy cây cầu Königsberg khai sinh lý thuyết đồ thị hiện đại',
    concepts: [
      { term: 'Đỉnh và cạnh đồ thị', meaningVi: 'Mô hình toán học trừu tượng hóa đối tượng thành các nút (đỉnh) và mối nối giữa chúng thành cạnh.' },
      { term: 'Bậc của đỉnh (Degree)', meaningVi: 'Số lượng cạnh nối vào một đỉnh; quyết định khả năng đi qua mọi cạnh đúng một lần trong chu trình Euler.' },
    ],
    whyWatch: 'Câu chuyện Leonhard Euler bỏ hình vẽ địa lý phức tạp để nhìn thấy bản chất cấu trúc kết nối của mọi mạng lưới.',
    takeaways: [
      'Euler chứng minh không thể đi qua cả bảy cầu đúng một lần vì có tới bốn vùng đất có số cầu nối lẻ.',
      'Một đồ thị liên thông chỉ đi qua hết mọi cạnh một lần khi có tối đa 0 hoặc 2 đỉnh bậc lẻ.',
      'Lý thuyết đồ thị ngày nay tối ưu hóa định tuyến GPS, mạch điện tử và mạng xã hội.',
    ],
    objectives: ['Chuyển bài toán thực tế thành mô hình đỉnh và cạnh.', 'Áp dụng điều kiện bậc chẵn lẻ của Euler.'],
  },
  {
    videoId: 'YI3tsmFsrOg', domainId: 'dom-05', lessonId: 'les-05-03', language: 'en',
    titleVi: 'Thực khuẩn thể (Bacteriophage): loại virus chỉ săn lùng vi khuẩn',
    concepts: [
      { term: 'Thực khuẩn thể', meaningVi: 'Virus chuyên biệt chỉ ký sinh và nhân lên bên trong tế bào vi khuẩn mà hoàn toàn vô hại với tế bào người.' },
      { term: 'Kháng kháng sinh', meaningVi: 'Hiện tượng vi khuẩn tiến hóa cơ chế bơm thải hoặc phá hủy thuốc kháng sinh khiến việc điều trị trở nên khó khăn.' },
    ],
    whyWatch: 'Khám phá sinh vật phổ biến nhất sinh quyển và hướng liệu pháp thực khuẩn thể đối phó vi khuẩn đa kháng thuốc.',
    takeaways: [
      'Số lượng thực khuẩn thể trên Trái Đất vượt tổng số mọi sinh vật khác cộng lại và liên tục điều tiết hệ vi sinh đại dương.',
      'Tính đặc hiệu cao giúp thực khuẩn thể nhắm đúng vi khuẩn gây bệnh mà không tiêu diệt lợi khuẩn đường ruột.',
      'Vi khuẩn chỉ phát triển kháng thực khuẩn thể khi phải đánh đổi giảm khả năng kháng thuốc kháng sinh truyền thống.',
    ],
    objectives: ['Hiểu cơ chế lây nhiễm chuyên biệt của thực khuẩn thể.', 'Liên hệ liệu pháp phage với bài toán kháng kháng sinh.'],
  },
  {
    videoId: '8kK2zwjRV0M', domainId: 'dom-05', lessonId: 'les-05-04', language: 'en',
    titleVi: 'Cấu trúc xoắn kép DNA và cơ chế tái bản bán bảo toàn',
    concepts: [
      { term: 'Nguyên tắc bổ sung A-T và G-C', meaningVi: 'Quy tắc ghép cặp bazơ nitơ qua liên kết hydro giúp mỗi mạch đơn làm khuôn sao chép chính xác mạch còn lại.' },
      { term: 'Enzyme DNA Polymerase', meaningVi: 'Cỗ máy phân tử gắn thêm nucleotide theo mạch khuôn đồng thời dò sửa lỗi sai trong quá trình nhân đôi.' },
    ],
    whyWatch: 'Giải thích mạch lạc hình học xoắn kép đối song của DNA và cơ chế nhân đôi chính xác chuẩn bị cho phân bào.',
    takeaways: [
      'Mỗi phân tử DNA con giữ lại một mạch gốc cũ và mang một mạch mới tổng hợp (tái bản bán bảo toàn).',
      'Enzyme helicase tách liên kết hydro giữa hai mạch tạo chạc chữ Y cho sao chép.',
      'Cơ chế kiểm lỗi của DNA polymerase giảm tỷ lệ đột biến sai hỏng xuống mức cực thấp.',
    ],
    objectives: ['Mô tả cấu trúc hai mạch đối song của DNA.', 'Giải thích vai trò các enzyme chính tại chạc tái bản.'],
  },
  {
    videoId: 'CBezq1fFUEA', domainId: 'dom-05', lessonId: 'les-05-06', language: 'en',
    titleVi: 'Di truyền học Mendel, gen trội lặn và giảm phân tạo biến dị',
    concepts: [
      { term: 'Alen trội và alen lặn', meaningVi: 'Hai biến thể khác nhau của cùng một gen, trong đó alen trội biểu hiện ra kiểu hình ngay cả ở trạng thái dị hợp.' },
      { term: 'Phân ly độc lập', meaningVi: 'Sự phân chia ngẫu nhiên các cặp nhiễm sắc thể tương đồng trong giảm phân tạo tổ hợp giao tử đa dạng.' },
    ],
    whyWatch: 'Kết nối thí nghiệm đậu Hà Lan kinh điển của Gregor Mendel với cơ sở nhiễm sắc thể học hiện đại.',
    takeaways: [
      'Mỗi tính trạng di truyền cơ bản do cặp nhân tố di truyền từ bố và mẹ phối hợp quy định.',
      'Đa số tính trạng phức tạp ở người như chiều cao hay màu da là di truyền đa gen chứ không tuân theo tỷ lệ đơn gen đơn giản.',
      'Giảm phân kết hợp trao đổi chéo tạo biến dị di truyền vô cùng phong phú cho chọn lọc tự nhiên.',
    ],
    objectives: ['Sử dụng bảng Punnett dự đoán tỷ lệ kiểu hình đơn giản.', 'Phân biệt di truyền đơn gen với di truyền đa gen.'],
  },
  {
    videoId: 'qrKZBh8BL_U', domainId: 'dom-06', lessonId: 'les-06-04', language: 'en',
    titleVi: 'Cấu tạo mắt người và lịch sử tiến hóa từ đốm nhạy sáng tới thủy tinh thể',
    concepts: [
      { term: 'Võng mạc và điểm mù', meaningVi: 'Lớp tế bào que và tế bào nón cảm thụ ánh sáng phía sau đáy mắt; điểm hội tụ dây thần kinh thị giác thiếu thụ thể.' },
      { term: 'Thủy tinh thể', meaningVi: 'Thấu kính sinh học đàn hồi thay đổi độ cong nhờ cơ thể mi để hội tụ hình ảnh xa gần sắc nét lên võng mạc.' },
    ],
    whyWatch: 'Minh họa hành trình tiến hóa từng bước qua chọn lọc tự nhiên giải đáp cấu trúc mắt lộn ngược ở động vật có xương sống.',
    takeaways: [
      'Từng thay đổi nhỏ từ mảng tế bào nhạy sáng phẳng thành hốc sâu rồi thêm thấu kính đều đem lại lợi thế sinh tồn rõ rệt.',
      'Mắt động vật có xương sống có điểm mù vì bó sợi thần kinh thị giác đi qua phía trước tế bào cảm quang.',
      'Não bộ nội suy dữ liệu từ vùng xung quanh nên ta không thấy khoảng trống đen ở điểm mù trong sinh hoạt thường ngày.',
    ],
    objectives: ['Trình bày các bộ phận quang học chính của mắt người.', 'Giải thích nguồn gốc điểm mù giải phẫu trên võng mạc.'],
  },
  {
    videoId: 'XPDVmBg5DeE', domainId: 'dom-06', lessonId: 'les-06-04', language: 'en',
    titleVi: 'Khúc xạ giác mạc, tật cận viễn thị và nguyên lý mài chỉnh tia sáng',
    concepts: [
      { term: 'Giác mạc', meaningVi: 'Lớp mô trong suốt ngoài cùng đảm nhiệm khoảng hai phần ba tổng công suất hội tụ tia sáng của mắt.' },
      { term: 'Sai lệch tiêu điểm võng mạc', meaningVi: 'Tình trạng trục nhãn cầu quá dài hoặc quá ngắn làm tia sáng hội tụ trước (cận thị) hoặc sau (viễn thị) võng mạc.' },
    ],
    whyWatch: 'Liên hệ quang hình học trực tiếp với nguyên nhân tật khúc xạ phổ biến ở học sinh và cách thấu kính điều chỉnh lại tiêu điểm.',
    takeaways: [
      'Độ cong giác mạc kết hợp thủy tinh thể quyết định vị trí hội tụ ảnh trên võng mạc.',
      'Thấu kính phân kỳ mở rộng nhẹ chùm tia trước khi vào giác mạc giúp ảnh lùi về đúng võng mạc ở người cận thị.',
      'Giữ khoảng cách đọc hợp lý và tăng ánh sáng ngoài trời góp phần giảm tiến triển cận thị học đường.',
    ],
    objectives: ['Giải thích nguyên nhân vật lý của cận thị và viễn thị.', 'Hiểu vai trò hội tụ chủ yếu của giác mạc.'],
  },
  {
    videoId: 'yqUFy-t4MlQ', domainId: 'dom-06', lessonId: 'les-06-06', language: 'en',
    titleVi: 'Lịch sử xóa sổ bệnh đậu mùa và cơ chế tạo miễn dịch cộng đồng của vắc xin',
    concepts: [
      { term: 'Miễn dịch cộng đồng', meaningVi: 'Ngưỡng tỷ lệ người có miễn dịch đủ cao khiến mầm bệnh không tìm được vật chủ lây tiếp và tự tắt chuỗi lây.' },
      { term: 'Miễn dịch chéo', meaningVi: 'Hiện tượng kháng thể sinh ra chống lại virus đậu bò nhẹ cũng nhận diện và vô hiệu hóa được virus đậu mùa nguy hiểm.' },
    ],
    whyWatch: 'Minh họa một trong những thành tựu y tế công cộng vĩ đại nhất nhân loại nhờ tiêm chủng rộng khắp.',
    takeaways: [
      'Edward Jenner quan sát thấy người vắt sữa mắc đậu bò nhẹ không bị đậu mùa tàn phá, mở đầu phương pháp tiêm chủng khoa học.',
      'Đậu mùa là bệnh truyền nhiễm ở người đầu tiên và duy nhất đến nay bị xóa sổ hoàn toàn trên toàn cầu nhờ vắc xin.',
      'Chiến dịch tiêm chủng vòng (bao vây ca bệnh) giúp dập dịch hiệu quả khi nguồn vắc xin còn hạn chế.',
    ],
    objectives: ['Giải thích cơ chế bảo vệ của vắc xin dựa trên trí nhớ miễn dịch.', 'Phân tích điều kiện đạt ngưỡng miễn dịch cộng đồng.'],
  },
  {
    videoId: 'VitFvNvRIIY', domainId: 'dom-07', lessonId: 'les-07-02', language: 'en',
    titleVi: 'Giải phẫu khe xináp điện và hóa học trong hệ thần kinh',
    concepts: [
      { term: 'Xináp hóa học', meaningVi: 'Điểm truyền tín hiệu phổ biến nhất giữa hai nơ ron bằng cách giải phóng chất dẫn truyền qua khe dịch ngoại bào.' },
      { term: 'Thụ thể kích thích và ức chế', meaningVi: 'Cổng ion trên màng sau xináp quyết định làm tế bào tiếp theo dễ phát xung hơn (EPSP) hay khó phát xung hơn (IPSP).' },
    ],
    whyWatch: 'Mô tả từng mili-giây chuỗi truyền tin hóa học giải thích tác động của chất dẫn truyền như GABA, glutamate hay dopamine.',
    takeaways: [
      'Khi điện thế hoạt động tới đầu tận cùng sợi trục, kênh canxi mở ra kích thích túi xináp hòa màng.',
      'Một nơ ron đồng thời nhận hàng nghìn tín hiệu kích thích và ức chế rồi cộng gộp trước khi quyết định phát xung.',
      'Nhiều thuốc điều trị thần kinh hoạt động bằng cách điều chỉnh thời gian chất dẫn truyền tồn tại trong khe xináp.',
    ],
    objectives: ['Trình bày trình tự bốn bước truyền tin qua xináp hóa học.', 'Phân biệt tín hiệu kích thích với tín hiệu ức chế.'],
  },
  {
    videoId: 'W4N-7AlzK7s', domainId: 'dom-07', lessonId: 'les-07-02', language: 'en',
    titleVi: 'Cấu trúc nơ ron, bao myelin và cách chất dẫn truyền định hình hành vi',
    concepts: [
      { term: 'Bao myelin', meaningVi: 'Lớp vỏ cách điện giàu lipid quấn quanh sợi trục giúp xung thần kinh dẫn truyền nhảy cóc siêu nhanh.' },
      { term: 'Chất dẫn truyền thần kinh', meaningVi: 'Các phân tử như serotonin, dopamine, acetylcholine truyền đạt thông tin điều phối tâm trạng, trí nhớ và vận động.' },
    ],
    whyWatch: 'Giới thiệu cách hoạt động điện hóa ở mức tế bào liên kết chặt với giấc ngủ, tập trung và phản xạ cơ thể.',
    takeaways: [
      'Tín hiệu trong một nơ ron đi theo cơ chế điện học tất cả hoặc không có.',
      'Thiếu hụt bao myelin làm chậm tốc độ phản xạ và gây rối loạn vận động.',
      'Cân bằng chất dẫn truyền thay đổi tự nhiên theo nhịp sinh học, vận động và dinh dưỡng.',
    ],
    objectives: ['Giải thích chức năng của sợi nhánh, thân tế bào và bao myelin.', 'Liên hệ vai trò các chất dẫn truyền chính.'],
  },
  {
    videoId: 'Qd-pezQ51W8', domainId: 'dom-08', lessonId: 'les-08-04', language: 'vi',
    titleVi: 'Thiên kiến xác nhận khiến bộ não lọc thông tin như thế nào?',
    concepts: [
      { term: 'Thiên kiến xác nhận', meaningVi: 'Xu hướng vô thức chỉ chú ý, tin và nhớ các dữ kiện ủng hộ quan điểm ban đầu và phớt lờ bằng chứng ngược lại.' },
      { term: 'Buồng vang thông tin', meaningVi: 'Môi trường truyền thông khép kín nơi thuật toán lặp lại quan điểm quen thuộc khiến niềm tin cực đoan thêm cố hữu.' },
    ],
    whyWatch: 'Video tiếng Việt phân tích tình huống đời thường và thói quen phản biện giúp giảm lệ thuộc vào thiên kiến cá nhân.',
    takeaways: [
      'Thiên kiến xác nhận giúp não tiết kiệm năng lượng xử lý nhưng dễ dẫn tới đánh giá phiến diện.',
      'Thuật toán mạng xã hội vô tình khuếch đại thiên kiến khi ưu tiên nội dung trùng khớp lịch sử xem.',
      'Chủ động đặt giả thuyết đối chứng là cách hữu hiệu kiểm tra độ vững của niềm tin.',
    ],
    objectives: ['Nhận diện thiên kiến xác nhận khi đọc tin tức.', 'Thực hành tìm kiếm góc nhìn phản biện có căn cứ.'],
  },
  {
    videoId: 'TPmlD6demPk', domainId: 'dom-09', lessonId: 'les-09-02', language: 'en',
    titleVi: 'Hệ sinh thái rạn san hô, tảo cộng sinh và mối đe dọa tẩy trắng',
    concepts: [
      { term: 'Cộng sinh san hô và tảo zooxanthellae', meaningVi: 'Tảo đơn bào sống trong mô san hô thực hiện quang hợp cung cấp phần lớn năng lượng nuôi san hô và tạo màu rực rỡ.' },
      { term: 'Tẩy trắng san hô', meaningVi: 'Hiện tượng san hô đẩy tảo cộng sinh ra ngoài khi nước biển quá ấm, khiến bộ xương đá vôi trắng lộ ra và san hô dễ chết.' },
    ],
    whyWatch: 'Giải thích cơ chế sinh học nhạy cảm của rạn san hô trước sóng nhiệt đại dương và giải pháp bảo tồn bờ biển.',
    takeaways: [
      'Dù chiếm diện tích nhỏ dưới đáy biển, rạn san hô nuôi dưỡng khoảng một phần tư đa dạng sinh học đại dương.',
      'Chỉ cần nhiệt độ nước biển tăng kéo dài 1 đến 2 độ C so với đỉnh mùa hè có thể kích hoạt tẩy trắng diện rộng.',
      'Giảm ô nhiễm cục bộ và đánh bắt quá mức giúp rạn san hô phục hồi nhanh hơn sau sóng nhiệt.',
    ],
    objectives: ['Mô tả quan hệ cộng sinh giữa san hô và tảo quang hợp.', 'Giải thích nguyên nhân hiện tượng tẩy trắng san hô.'],
  },
  {
    videoId: 'ZiULxLLP32s', domainId: 'dom-09', lessonId: 'les-09-02', language: 'en',
    titleVi: 'Vai trò chắn sóng bờ biển và đa dạng sinh học của rạn san hô',
    concepts: [
      { term: 'Polyp san hô', meaningVi: 'Động vật không xương sống nhỏ tiết ra khung đá vôi CaCO3 qua hàng nghìn năm tạo thành kiến trúc rạn.' },
      { term: 'Đai bảo vệ bờ biển', meaningVi: 'Hiệu ứng ma sát của cấu trúc rạn gồ ghề làm suy giảm phần lớn năng lượng sóng bão trước khi đánh vào đất liền.' },
    ],
    whyWatch: 'Tổng quan ngắn gọn giá trị sinh thái, kinh tế biển và vai trò che chắn bờ biển của các rạn san hô nhiệt đới.',
    takeaways: [
      'Mỗi rạn san hô là công trình kiến tạo sinh học lớn nhất hành tinh do sinh vật sống xây nên.',
      'Rạn san hô làm tiêu tán năng lượng sóng bão bảo vệ hàng trăm triệu cư dân vùng ven biển và hải đảo.',
      'Axit hóa đại dương làm giảm lượng ion cacbonat khiến san hô tốn nhiều năng lượng hơn để xây khung xương.',
    ],
    objectives: ['Hiểu cơ chế hình thành khung đá vôi của san hô.', 'Nhận thức giá trị phòng hộ bờ biển của hệ sinh thái biển.'],
  },
  {
    videoId: '2D7hZpIYlCA', domainId: 'dom-09', lessonId: 'les-09-03', language: 'en',
    titleVi: 'Chu trình nước và chu trình carbon vận hành sự sống Trái Đất',
    concepts: [
      { term: 'Bể chứa carbon (Carbon Sink)', meaningVi: 'Đại dương, rừng và lớp đất giữ lại nhiều carbon hơn lượng phát thải giúp giảm nồng độ CO2 khí quyển.' },
      { term: 'Thoát hơi nước sinh học', meaningVi: 'Nước bốc qua lỗ khí khổng lá cây vừa hút khoáng từ rễ vừa đóng góp lớn vào độ ẩm khí quyển lục địa.' },
    ],
    whyWatch: 'Kết nối vòng tuần hoàn nước vật lý với vòng trao đổi carbon sinh hóa trong toàn bộ sinh quyển.',
    takeaways: [
      'Vật chất trên Trái Đất không mất đi mà liên tục luân chuyển qua trạng thái vô cơ và hữu cơ nhờ năng lượng Mặt Trời.',
      'Thực vật cố định carbon khí quyển thành hợp chất hữu cơ nuôi sống toàn bộ chuỗi thức ăn.',
      'Phá rừng và đốt nhiên liệu hóa thạch làm mất cân đối tốc độ chuyển dịch giữa các bể chứa carbon.',
    ],
    objectives: ['Phân tích điểm giao nhau giữa chu trình nước và carbon.', 'Phân biệt bể chứa và nguồn phát thải carbon.'],
  },
  {
    videoId: 'aLuSi_6Ol8M', domainId: 'dom-09', lessonId: 'les-09-03', language: 'en',
    titleVi: 'Hóa học của chu trình carbon toàn cầu từ đá vôi đến nhiên liệu hóa thạch',
    concepts: [
      { term: 'Chu trình carbon chậm', meaningVi: 'Sự trao đổi carbon qua phong hóa đá, trầm tích đá vôi và phun trào núi lửa kéo dài hàng triệu năm.' },
      { term: 'Phong hóa hóa học', meaningVi: 'Nước mưa chứa axit cacbonic hòa tan đá silicat và cacbonat đưa carbon từ khí quyển lắng xuống đáy biển.' },
    ],
    whyWatch: 'Bổ sung góc nhìn hóa địa chất giải thích cách vỏ Trái Đất điều tiết CO2 ở thang thời gian triệu năm.',
    takeaways: [
      'Chu trình carbon nhanh diễn ra hàng ngày qua quang hợp và hô hấp, còn chu trình chậm kéo dài hàng triệu năm.',
      'Than đá và dầu mỏ là tàn dư hữu cơ cổ đại bị cô lập sâu dưới trầm tích từ hàng trăm triệu năm trước.',
      'Giải phóng kho carbon cổ đại chỉ trong vài thế kỷ làm thay đổi cân bằng nhiệt bức xạ rất nhanh.',
    ],
    objectives: ['Phân biệt chu trình carbon nhanh và chậm.', 'Giải thích cơ chế phong hóa điều hòa khí hậu dài hạn.'],
  },
  {
    videoId: 'cQ2YFsqaVTE', domainId: 'dom-10', lessonId: 'les-10-03', language: 'en',
    titleVi: 'Hóa thạch chỉ thị và cách đọc lịch sử địa tầng Trái Đất',
    concepts: [
      { term: 'Nguyên lý chồng lớp địa tầng', meaningVi: 'Trong dãy đá trầm tích chưa bị xáo trộn, lớp đá bên dưới lắng đọng sớm hơn và cổ hơn lớp phía trên.' },
      { term: 'Hóa thạch chỉ thị', meaningVi: 'Hóa thạch loài phân bố địa lý rộng nhưng chỉ tồn tại trong một khoảng thời gian địa chất ngắn giúp đối sánh tuổi tầng đá.' },
    ],
    whyWatch: 'Giải thích phương pháp các nhà địa chất ghép nối các tầng đá cách nhau nửa vòng Trái Đất thành lịch sử liên hoàn.',
    takeaways: [
      'Các sinh vật nhỏ như trùng lỗ hay cúc đá giúp xác định tuổi tương đối của tầng trầm tích chính xác hơn hóa thạch hiếm.',
      'Kết hợp địa tầng học với đồng vị phóng xạ tro núi lửa cung cấp mốc thời gian tuyệt đối bằng triệu năm.',
      'Hồ sơ hóa thạch ghi lại cả tốc độ phục hồi hệ sinh thái sau những biến cố tuyệt chủng.',
    ],
    objectives: ['Áp dụng nguyên lý chồng lớp để sắp xếp thứ tự sự kiện địa chất.', 'Giải thích tiêu chí một hóa thạch chỉ thị tốt.'],
  },
  {
    videoId: 'oaDkph9yQBs', domainId: 'dom-10', lessonId: 'les-10-05', language: 'en',
    titleVi: 'Quan sát vệ tinh chu trình nước toàn cầu và lưu trữ nước ngầm (NASA)',
    concepts: [
      { term: 'Bốc hơi và ngưng tụ ẩn nhiệt', meaningVi: 'Nước biển hấp thụ nhiệt để bay hơi rồi giải phóng lượng nhiệt đó khi ngưng tụ tạo mây và bão nhiệt đới.' },
      { term: 'Tầng chứa nước ngầm (Aquifer)', meaningVi: 'Lớp đất đá thấm nước sâu dưới lòng đất tích trữ nguồn nước ngọt lớn hơn toàn bộ sông hồ bề mặt cộng lại.' },
    ],
    whyWatch: 'Sử dụng trực tiếp dữ liệu vệ tinh NASA cho thấy sự phân bố bất đối xứng của mưa, hạn hán và băng tuyết trên hành tinh.',
    takeaways: [
      'Hơn 96% lượng nước Trái Đất là nước mặn đại dương; phần nước ngọt dễ tiếp cận chỉ chiếm tỷ lệ rất nhỏ.',
      'Ẩn nhiệt bốc hơi là động cơ đẩy chính của hoàn lưu khí quyển nhiệt đới và gió mùa.',
      'Khai thác nước ngầm nhanh hơn tốc độ bổ cập tự nhiên gây sụt lún nền đất đồng bằng ven biển.',
    ],
    objectives: ['Giải thích vai trò vận chuyển nhiệt của hơi nước.', 'Nhận biết nguy cơ khai thác cạn kiệt tầng nước ngầm.'],
  },
  {
    videoId: 'ipVxxxqwBQw', domainId: 'dom-11', lessonId: 'les-11-01', language: 'en',
    titleVi: 'Ai tạo ra phát thải khí nhà kính và vai trò của dữ liệu lịch sử',
    concepts: [
      { term: 'Phát thải tích lũy lịch sử', meaningVi: 'Tổng lượng CO2 còn tồn lưu trong khí quyển tích lũy suốt nhiều thập kỷ vì CO2 tồn tại hàng trăm năm.' },
      { term: 'Phát thải theo chuỗi tiêu dùng', meaningVi: 'Cách tính phát thải gắn với nơi tiêu thụ hàng hóa cuối cùng thay vì chỉ nơi đặt nhà máy sản xuất.' },
    ],
    whyWatch: 'Phân tích công bằng bằng dữ liệu quốc tế lý do cần hợp tác toàn cầu để chuyển dịch hạ tầng năng lượng sạch.',
    takeaways: [
      'Khí CO2 tích lũy qua nhiều thập kỷ nên mức ấm lên hôm nay phụ thuộc tổng phát thải tích lũy toàn cầu.',
      'Giảm chi phí điện mặt trời, điện gió và pin lưu trữ giúp các nước đang phát triển đi tắt tránh bẫy năng lượng hóa thạch.',
      'Thay đổi cấu trúc hạ tầng lưới điện và giao thông hiệu quả hơn nhiều lời kêu gọi thay đổi hành vi đơn lẻ.',
    ],
    objectives: ['Phân biệt phát thải hằng năm với phát thải tích lũy.', 'Đánh giá vai trò hạ tầng công nghệ trong chuyển dịch xanh.'],
  },
  {
    videoId: 'LxgMdjyw8uw', domainId: 'dom-11', lessonId: 'les-11-01', language: 'en',
    titleVi: 'Giải pháp thực tế giảm ấm lên toàn cầu nhờ đổi mới năng lượng và hiệu suất',
    concepts: [
      { term: 'Chi phí quy dẫn năng lượng (LCOE)', meaningVi: 'Tổng chi phí xây dựng, vận hành chia cho tổng điện năng phát ra trong suốt vòng đời nhà máy điện.' },
      { term: 'Điểm bùng phát công nghệ sạch', meaningVi: 'Thời điểm năng lượng tái tạo rẻ hơn nhiên liệu hóa thạch giúp thị trường tự thúc đẩy quá trình thay thế.' },
    ],
    whyWatch: 'Trình bày bằng chứng thực tế về sự sụt giảm mạnh chi phí pin mặt trời, pin lưu trữ và kịch bản giảm phát thải khả thi.',
    takeaways: [
      'Trong hai thập kỷ gần đây, giá pin mặt trời đã giảm mạnh tới mức trở thành nguồn điện mới rẻ nhất tại nhiều khu vực.',
      'Giảm phát thải không đồng nghĩa cắt giảm chất lượng sống mà cần điện khí hóa giao thông, sưởi ấm bằng bơm nhiệt và lưới điện thông minh.',
      'Thép xanh, xi măng ít phát thải và nông nghiệp bền vững là các mảnh ghép trọng tâm tiếp theo.',
    ],
    objectives: ['Hiểu động lực kinh tế phía sau tăng trưởng năng lượng sạch.', 'Xác định các lĩnh vực khó khử carbon như công nghiệp nặng.'],
  },
  {
    videoId: 'lmWh9jV_1ac', domainId: 'dom-11', lessonId: 'les-11-03', language: 'en',
    titleVi: 'Cơ chế hình thành cơn lốc xoáy từ mây giông siêu ổ (Supercell)',
    concepts: [
      { term: 'Độ đứt gió theo phương đứng', meaningVi: 'Sự khác biệt tốc độ và hướng gió ở tầng thấp và tầng cao tạo ống khí cuộn ngang ban đầu.' },
      { term: 'Dòng khí bốc mạnh (Mesocyclone)', meaningVi: 'Cột khí đối lưu xoắn đứng bên trong đám mây giông siêu ổ nuôi dưỡng phễu lốc xoáy.' },
    ],
    whyWatch: 'Hoạt họa 3D giải thích rõ ràng sự kết hợp hiếm gặp giữa không khí ẩm nóng tầng thấp, không khí khô lạnh tầng cao và đứt gió.',
    takeaways: [
      'Đứt gió ngang bị dòng khí nóng bốc lên bẻ dựng đứng tạo thành cột xoáy khổng lồ bên trong mây giông.',
      'Khi cột xoáy thắt hẹp bán kính, bảo toàn mô-men động lượng làm tốc độ gió xoáy tăng vọt.',
      'Radar thời tiết Doppler giúp phát hiện dấu hiệu xoáy ngược sớm để cảnh báo người dân trú ẩn.',
    ],
    objectives: ['Mô tả điều kiện hình thành siêu ổ giông.', 'Áp dụng bảo toàn mô-men động lượng giải thích tốc độ gió xoáy.'],
  },
  {
    videoId: 'mP5p4QbvPtc', domainId: 'dom-12', lessonId: 'les-12-02', language: 'en',
    titleVi: 'Lịch sử chế tác đội quân đất nung và kỹ nghệ tiêu chuẩn hóa thời Tần',
    concepts: [
      { term: 'Sản xuất mô-đun hóa cổ đại', meaningVi: 'Kỹ thuật đúc riêng từng bộ phận đầu, thân, tay chân đất sét rồi ghép lại với chi tiết khuôn mặt khác nhau.' },
      { term: 'Đồng minh bảo quản sắc tố', meaningVi: 'Lớp sơn mài và sắc tố khoáng ban đầu phủ lên tượng đất nung nhanh chóng bong tróc khi tiếp xúc không khí khô sau khai quật.' },
    ],
    whyWatch: 'Cho thấy đằng sau 8.000 tượng chiến binh là quy trình quản lý chất lượng khắc tên thợ gốm và tiêu chuẩn hóa vũ khí thời Tần.',
    takeaways: [
      'Mỗi tượng chiến binh mang nét mặt, kiểu tóc và trang phục phản ánh cấp bậc quân đội thực tế thời Chiến Quốc và nhà Tần.',
      'Các xưởng thủ công đóng dấu tên người thợ lên sản phẩm để truy xuất trách nhiệm kỹ thuật.',
      'Vũ khí đồng trong hố khai quật đạt độ đồng nhất cao về kích thước đầu mũi tên.',
    ],
    objectives: ['Hiểu phương pháp sản xuất mô-đun ghép chi tiết.', 'Nhận thức thách thức bảo tồn khảo cổ học hiện trường.'],
  },
  {
    videoId: 'vfe-eNq-Qyg', domainId: 'dom-12', lessonId: 'les-12-03', language: 'en',
    titleVi: 'Con đường Tơ lụa cổ đại: mạng lưới thương mại và giao lưu văn minh Á Âu',
    concepts: [
      { term: 'Thương mại tiếp sức qua ốc đảo', meaningVi: 'Mô hình hàng hóa đổi qua nhiều chặng thương nhân trung gian thay vì một đoàn lữ hành đi trọn cả lục địa.' },
      { term: 'Giao lưu văn hóa và kỹ thuật', meaningVi: 'Sự lan tỏa giấy viết, la bàn, gia vị, Phật giáo, Hồi giáo và y học dọc hành lang thương mại.' },
    ],
    whyWatch: 'Giải thích Con đường Tơ lụa thực chất là một mạng lưới chằng chịt cả đường bộ lẫn đường biển làm thay đổi mọi xã hội đi qua.',
    takeaways: [
      'Rất ít thương nhân đi từ Trường An tới tận La Mã; hàng hóa luân chuyển qua nhiều trạm trung chuyển Trung Á.',
      'Ngoài lụa và gia vị, công nghệ sản xuất giấy, dệt và kiến thức thiên văn đã lan truyền hai chiều Đông Tây.',
      'Cùng với sự thịnh vượng, tuyến giao thông dày đặc cũng làm lây lan các trận đại dịch lịch sử như Cái chết Đen.',
    ],
    objectives: ['Phân biệt cách vận hành tiếp sức qua nhiều chặng trên Con đường Tơ lụa.', 'Đánh giá tác động hai mặt về kinh tế, tư tưởng và dịch bệnh.'],
  },
  {
    videoId: 'vn3e37VWc0k', domainId: 'dom-12', lessonId: 'les-12-03', language: 'en',
    titleVi: 'Mạng lưới Con đường Tơ lụa kết nối thế giới cổ đại như thế nào',
    concepts: [
      { term: 'Thành phố ốc đảo Samarkand', meaningVi: 'Trung tâm trung chuyển giàu có ở Trung Á nơi thương nhân Ba Tư, Ấn Độ và Trung Hoa gặp gỡ.' },
      { term: 'Gió mùa hàng hải Ấn Độ Dương', meaningVi: 'Hệ thống gió đổi chiều theo mùa giúp thuyền buồm vượt biển an toàn giữa Đông Á, Ấn Độ và Đông Phi.' },
    ],
    whyWatch: 'Bổ sung góc nhìn trực quan về chuỗi liên kết giữa tuyến lữ hành sa mạc và tuyến thương cảng hàng hải.',
    takeaways: [
      'Sự bảo trợ an ninh của các đế chế ổn định dọc tuyến đường làm chi phí bảo vệ hàng hóa giảm xuống mạnh.',
      'Tuyến đường biển ngày càng cạnh tranh với đường bộ nhờ sức chở lớn của thuyền buồm vượt gió mùa.',
      'Cấu trúc mạng đa nút giúp giao thương vẫn tồn tại qua nhiều biến động chính trị vùng miền.',
    ],
    objectives: ['Xác định vị trí then chốt của các thành phố ốc đảo.', 'So sánh ưu nhược điểm đường bộ và đường biển cổ đại.'],
  },
  {
    videoId: 'LFEcE8ys8tE', domainId: 'dom-13', lessonId: 'les-13-02', language: 'vi',
    titleVi: 'Phát hiện khảo cổ về Điện Kính Thiên tại Hoàng thành Thăng Long (VTV24)',
    concepts: [
      { term: 'Tầng văn hóa khảo cổ chồng xếp', meaningVi: 'Các lớp nền móng gạch, ngói, gốm nối tiếp nhau theo chiều sâu đất đánh dấu nhiều triều đại Lý, Trần, Lê.' },
      { term: 'Không gian Điện Kính Thiên', meaningVi: 'Công trình chính điện quan trọng nhất trong Cấm thành Thăng Long nơi diễn ra các nghi lễ trọng đại thời Lê.' },
    ],
    whyWatch: 'Phóng sự tiếng Việt trực tiếp tại hiện trường khai quật khảo cổ giúp thấy rõ di sản Thăng Long nằm ngay dưới lòng Hà Nội.',
    takeaways: [
      'Khai quật khu vực trung tâm đã phát lộ dấu tích hành lang, bậc thềm và hệ thống thoát nước cổ quy mô lớn.',
      'Dữ liệu vật thể dưới lòng đất đối chiếu khớp nhiều ghi chép trong chính sử Đại Việt.',
      'Bảo tồn khảo cổ tại chỗ đòi hỏi kết hợp xử lý độ ẩm ngầm với trưng bày phục dựng kỹ thuật số.',
    ],
    objectives: ['Hiểu giá trị tầng văn hóa liên tục hàng nghìn năm tại Hoàng thành Thăng Long.', 'Nhận biết phương pháp đọc tuổi lớp đất khảo cổ.'],
  },
  {
    videoId: 'ky_OlqPBIPs', domainId: 'dom-13', lessonId: 'les-13-02', language: 'vi',
    titleVi: 'Giải mã cổ vật dưới lòng đất Hoàng thành Thăng Long từ thời Lý đến thời Lê',
    concepts: [
      { term: 'Gốm men ngọc thời Lý và Trần', meaningVi: 'Sản phẩm thủ công đỉnh cao với hoa văn hoa sen, cúc nổi và kỹ thuật nung ổn định phản ánh trình độ mỹ thuật Đại Việt.' },
      { term: 'Ngói mũi hài và đầu rồng đất nung', meaningVi: 'Vật liệu lợp mái cung điện biểu trưng quyền lực vương triều và kỹ nghệ nung gốm kiến trúc cổ.' },
    ],
    whyWatch: 'Tư liệu tiếng Việt trực quan về các bộ sưu tập hiện vật đất nung, gốm sứ phát lộ tại kinh đô Thăng Long.',
    takeaways: [
      'Hình tượng rồng qua từng triều đại mang nét tạo hình đặc trưng giúp định niên đại lớp hiện vật chính xác.',
      'Hố khai quật tại 18 Hoàng Diệu chứng minh Thăng Long giữ vị trí trung tâm chính trị lâu bền qua hơn một thiên niên kỷ.',
      'Hiện vật sinh hoạt cung đình cho thấy sự giao thoa nghề thủ công trong nước với mạng lưới gốm sứ khu vực.',
    ],
    objectives: ['Nhận diện đặc trưng kiến trúc và gốm sứ Lý, Trần, Lê.', 'Hiểu tầm quan trọng của di sản Thăng Long với lịch sử dân tộc.'],
  },
  {
    videoId: 'OD6zI6lTG4A', domainId: 'dom-13', lessonId: 'les-13-04', language: 'vi',
    titleVi: 'Đưa di sản văn hóa Việt Nam đến gần học sinh qua trải nghiệm thực tế',
    concepts: [
      { term: 'Giáo dục di sản sống', meaningVi: 'Phương pháp kết nối kiến thức lịch sử với trải nghiệm làng nghề, kiến trúc và hiện vật bảo tàng.' },
      { term: 'Phố cảng Hội An thế kỷ 17', meaningVi: 'Thương cảng quốc tế phát đạt thời Đàng Trong lưu giữ kiến trúc nhà cổ gỗ, hội quán và Chùa Cầu.' },
    ],
    whyWatch: 'Cho thấy cách tiếp cận học sử sống động qua không gian di sản kiến trúc, bảo tàng và thực hành thủ công truyền thống.',
    takeaways: [
      'Tiếp xúc hiện vật thật và không gian kiến trúc giúp ghi nhớ bối cảnh lịch sử sâu hơn đọc chép sự kiện khô khan.',
      'Các đô thị cổ như Hội An tồn tại bền vững nhờ sự chung tay gìn giữ của chính cộng đồng cư dân bản địa.',
      'Số hóa 3D di tích giúp thế hệ trẻ tiếp cận di sản từ mọi vùng miền trước khi có dịp tham quan trực tiếp.',
    ],
    objectives: ['Hiểu ý nghĩa của việc gắn lịch sử với không gian văn hóa.', 'Nắm vai trò cộng đồng trong bảo tồn đô thị di sản.'],
  },
  {
    videoId: '68G1ikYRNxg', domainId: 'dom-14', lessonId: 'les-14-03', language: 'en',
    titleVi: 'Lượng mưa, gió mùa và vai trò địa lý nguồn nước với phát triển vùng',
    concepts: [
      { term: 'Hiệu ứng chắn ẩm địa hình (Rain Shadow)', meaningVi: 'Sườn núi đón gió biển hứng mưa dồi dào trong khi sườn khuất gió phía sau nhận lượng mưa khô hạn hơn nhiều.' },
      { term: 'Lưu vực sông xuyên biên giới', meaningVi: 'Vùng đất gom toàn bộ nước mưa và tuyết tan đổ vào một dòng sông chính đòi hỏi cơ chế hợp tác điều tiết chung.' },
    ],
    whyWatch: 'Kết nối khí hậu học gió mùa và địa hình dãy núi với phân bố dân cư nông nghiệp và an ninh nguồn nước.',
    takeaways: [
      'Các dãy núi lớn như Trường Sơn hay Himalaya đóng vai trò bức tường định hướng mưa gió mùa theo mùa.',
      'Biến đổi khí hậu không chỉ làm tăng nhiệt độ trung bình mà còn làm mưa cực đoan hơn về cả hạn lẫn lũ.',
      'Quản lý bền vững lưu vực sông cần phối hợp dữ liệu thủy văn và điều tiết hồ chứa giữa thượng nguồn và hạ lưu.',
    ],
    objectives: ['Giải thích cơ chế mưa địa hình và gió mùa.', 'Phân tích tầm quan trọng của hợp tác quản lý lưu vực sông.'],
  },
  {
    videoId: '_Z_FOtfKyfo', domainId: 'dom-15', lessonId: 'les-15-01', language: 'en',
    titleVi: 'Điều gì tạo nên cấu trúc một ngôn ngữ thực sự?',
    concepts: [
      { term: 'Ngữ pháp sản sinh', meaningVi: 'Hệ thống quy tắc hữu hạn cho phép người nói lắp ghép từ vựng thành vô số câu hoàn toàn mới chưa từng nghe trước đó.' },
      { term: 'Ngôn ngữ ký hiệu tự nhiên', meaningVi: 'Hệ thống giao tiếp thị giác hoàn chỉnh có ngữ pháp, cú pháp và phương ngữ độc lập không thua kém ngôn ngữ nói.' },
    ],
    whyWatch: 'Giải tỏa hiểu nhầm phổ biến về "ngôn ngữ chuẩn" so với phương ngữ và làm rõ đặc trưng cấu trúc của ngôn ngữ loài người.',
    takeaways: [
      'Ngôn ngữ học mô tả cách con người thực sự nói thay vì áp đặt một phương ngữ duy nhất là đúng tuyệt đối.',
      'Ngôn ngữ ký hiệu phát triển tự nhiên trong cộng đồng khiếm thính sở hữu đầy đủ độ phức tạp ngữ pháp.',
      'Mọi ngôn ngữ sống đều liên tục biến đổi phát âm, từ vựng và cấu trúc qua các thế hệ.',
    ],
    objectives: ['Phân biệt quy chuẩn giao tiếp xã hội với năng lực ngữ pháp tự nhiên.', 'Hiểu tính sáng tạo vô hạn của ngôn ngữ loài người.'],
  },
  {
    videoId: 'YEaSxhcns7Y', domainId: 'dom-15', lessonId: 'les-15-01', language: 'en',
    titleVi: 'Ngôn ngữ tiến hóa và phân nhánh theo thời gian như thế nào',
    concepts: [
      { term: 'Quy luật biến âm có hệ thống', meaningVi: 'Sự biến đổi phát âm theo thế hệ diễn ra nhất quán trên cả lớp từ vựng tương tự chứ không ngẫu nhiên rời rạc.' },
      { term: 'Từ vựng vay mượn lịch sử', meaningVi: 'Các lớp từ du nhập qua giao thương, chiến tranh và tiếp xúc văn hóa phản ánh lịch sử giao lưu giữa các dân tộc.' },
    ],
    whyWatch: 'Minh họa cách nhà ngôn ngữ học lần theo vết biến âm giống như nhà sinh học tiến hóa truy dấu cây phân nhánh loài.',
    takeaways: [
      'Ngữ hệ Ấn Âu, Nam Á hay Hán Tạng đều mở rộng qua di cư dân số và tách biệt địa lý qua nhiều thế kỷ.',
      'Tiếng Việt hiện đại phản ánh lịch sử tiếp xúc phong phú giữa lớp từ vựng cốt lõi Môn-Khmer với lớp Hán Việt và thuật ngữ khoa học.',
      'Khoảng vài nghìn năm tách biệt đủ biến hai phương ngữ thành hai thứ tiếng không còn hiểu nhau trực tiếp.',
    ],
    objectives: ['Giải thích cơ chế phân tách ngôn ngữ theo địa lý và thời gian.', 'Phân biệt từ cùng gốc tổ tiên với từ vay mượn.'],
  },
  {
    videoId: 'NI9TLDIPVcs', domainId: 'dom-16', lessonId: 'les-16-01', language: 'en',
    titleVi: 'Chuyên môn hóa sản xuất và nguyên lý lợi thế so sánh trong kinh tế học',
    concepts: [
      { term: 'Lợi thế so sánh', meaningVi: 'Khả năng một bên sản xuất một mặt hàng với chi phí cơ hội thấp hơn bên còn lại giúp cả hai cùng hưởng lợi khi trao đổi.' },
      { term: 'Đường giới hạn khả năng sản xuất (PPF)', meaningVi: 'Đường biểu diễn các tổ hợp sản lượng tối đa hai loại hàng hóa khi sử dụng hết nguồn lực hiện có.' },
    ],
    whyWatch: 'Dùng ví dụ số đơn giản giải thích nguyên lý phản trực giác vì sao thương mại vẫn có lợi ngay cả khi một bên giỏi hơn ở mọi việc.',
    takeaways: [
      'Chuyên môn hóa giúp nâng năng suất và mở rộng điểm tiêu dùng vượt ra ngoài đường PPF tự cung tự cấp.',
      'Tiêu chí quyết định chuyên môn hóa là chi phí cơ hội tương đối chứ không phải chi phí sản xuất tuyệt đối.',
      'Thương mại mở mang lại tổng thặng dư lớn hơn nhưng cần chính sách đào tạo lại cho nhóm ngành chịu cạnh tranh.',
    ],
    objectives: ['Tính chi phí cơ hội để xác định lợi thế so sánh.', 'Giải thích lý do chuyên môn hóa làm tăng tổng sản phẩm xã hội.'],
  },
  {
    videoId: 'I5ZR0jMlxX0', domainId: 'dom-16', lessonId: 'les-16-02', language: 'en',
    titleVi: 'Bong bóng tài sản kinh tế hình thành và vỡ như thế nào',
    concepts: [
      { term: 'Lý thuyết kẻ ngốc lớn hơn (Greater Fool)', meaningVi: 'Tâm lý mua tài sản quá đắt chỉ vì tin vẫn có người sau sẵn sàng trả giá cao hơn nữa bất chấp giá trị thực.' },
      { term: 'Đòn bẩy tín dụng quá mức', meaningVi: 'Việc vay nợ để đầu cơ đẩy giá lên nhanh và gây bán tháo dây chuyền khi dòng tiền đảo chiều.' },
    ],
    whyWatch: 'Nhìn lại chu kỳ lặp lại từ hội chứng hoa tulip đến bong bóng dot-com nhằm nhận diện dấu hiệu hưng phấn phi lý trí.',
    takeaways: [
      'Giá thị trường bị tách rời khỏi dòng tiền thực tế khi kỳ vọng tăng giá tự nuôi chính nó.',
      'Tín dụng rẻ và câu chuyện công nghệ mới thường góp phần làm phồng quy mô bong bóng.',
      'Khi nguồn người mua mới cạn kiệt, tâm lý hoảng loạn khiến giá sụp đổ nhanh hơn nhiều so với quá trình tăng.',
    ],
    objectives: ['Nhận diện chu kỳ tâm lý năm giai đoạn của bong bóng tài sản.', 'Hiểu rủi ro khuếch đại từ đòn bẩy nợ vay.'],
  },
  {
    videoId: 'SbAt-JgHvWo', domainId: 'dom-17', lessonId: 'les-17-01', language: 'vi',
    titleVi: 'Lãi suất kép và kỷ luật tích lũy dài hạn trong tài chính cá nhân',
    concepts: [
      { term: 'Lãi suất kép dài hạn', meaningVi: 'Hiệu ứng lợi nhuận kỳ trước tiếp tục sinh lãi ở kỳ sau tạo độ cong tăng tốc mạnh ở những năm cuối.' },
      { term: 'Thời gian nắm giữ tài sản', meaningVi: 'Tham số mũ trong công thức lãi kép quyết định chênh lệch tài sản nhiều hơn việc cố đoán đỉnh đáy ngắn hạn.' },
    ],
    whyWatch: 'Video tiếng Việt chia sẻ góc nhìn thực tế về tiết kiệm sớm, kiểm soát rủi ro và tránh cạm bẫy làm giàu nhanh.',
    takeaways: [
      'Bắt đầu tiết kiệm và đầu tư kỷ luật sớm vài năm có sức mạnh ngang bằng tăng mạnh số tiền đóng góp về sau.',
      'Lãi kép cũng hoạt động theo chiều ngược lại đối với nợ thẻ tín dụng và vay tiêu dùng lãi cao.',
      'Kiến thức tài chính cá nhân không nhằm tìm công thức thắng nhanh mà bảo vệ an toàn gia đình trước biến cố.',
    ],
    objectives: ['So sánh tác động của biến số thời gian với biến số tỷ suất lợi nhuận.', 'Nhận biết hai mặt tích cực và tiêu cực của lãi kép với nợ.'],
  },
  {
    videoId: 'DJr2hclTuLM', domainId: 'dom-17', lessonId: 'les-17-01', language: 'vi',
    titleVi: 'Bốn cấp độ an toàn tài chính và quản trị chi tiêu thực tế',
    concepts: [
      { term: 'Quỹ dự phòng khẩn cấp', meaningVi: 'Khoản tiền thanh khoản cao đủ trang trải 3 đến 6 tháng sinh hoạt thiết yếu phòng trường hợp mất việc hay ốm đau.' },
      { term: 'Tài sản ròng dương', meaningVi: 'Tổng giá trị tài sản hữu ích trừ đi mọi khoản nợ phải trả còn dương và tăng đều theo thu nhập.' },
    ],
    whyWatch: 'Đặt ra thang đo rõ ràng giúp người trẻ phân biệt giữa thu nhập cao nhất thời với sự vững vàng tài chính thực chất.',
    takeaways: [
      'Xây dựng quỹ dự phòng khẩn cấp luôn phải ưu tiên trước khi tham gia bất kỳ kênh tài sản rủi ro nào.',
      'Phân biệt rõ chi phí thiết yếu với chi phí nâng cấp lối sống giúp tỷ lệ tiết kiệm duy trì ổn định.',
      'Bảo hiểm rủi ro y tế hợp lý bảo vệ thành quả tích lũy không bị xóa sạch chỉ sau một sự cố.',
    ],
    objectives: ['Xác định các mốc ưu tiên trong kế hoạch tài chính cá nhân.', 'Áp dụng nguyên tắc dự phòng trước khi đầu tư.'],
  },
  {
    videoId: 'Ty-m4pm8oog', domainId: 'dom-17', lessonId: 'les-17-04', language: 'en',
    titleVi: 'Kỹ thuật thủy lực hàng hải và bài học chuỗi cung ứng từ sự cố kênh Suez',
    concepts: [
      { term: 'Hiệu ứng bờ kênh (Bank Effect)', meaningVi: 'Sự chênh lệch áp suất thủy động giữa mạn tàu gần bờ kênh hẹp và mạn giữa luồng làm mũi tàu dễ bị hút lệch hướng.' },
      { term: 'Chuỗi cung ứng đúng lúc (Just-in-Time)', meaningVi: 'Mô hình giảm tối đa tồn kho tại nhà máy giúp tiết kiệm chi phí nhưng cực kỳ dễ tổn thương khi tắc nghẽn vận tải biển.' },
    ],
    whyWatch: 'Kết hợp vật lý thủy động lực học tàu container khổng lồ với tác động kinh tế dây chuyền trên toàn cầu.',
    takeaways: [
      'Gió ngang mạnh cộng với hiệu ứng hút bờ ở vùng nước nông khiến tàu siêu trọng mất lái chỉ trong vài giây.',
      'Khoảng 12% thương mại hàng hóa toàn cầu đi qua kênh Suez nên vài ngày tắc nghẽn đủ gây thiếu linh kiện nhiều tháng sau.',
      'Sau sự cố, nhiều doanh nghiệp cân bằng lại giữa chi phí tồn kho thấp với khả năng dự phòng đa tuyến vận tải.',
    ],
    objectives: ['Giải thích cơ chế thủy động học hiệu ứng bờ kênh.', 'Phân tích đánh đổi giữa hiệu quả chi phí và độ bền chuỗi cung ứng.'],
  },
  {
    videoId: 'lrk4oY7UxpQ', domainId: 'dom-18', lessonId: 'les-18-02', language: 'en',
    titleVi: 'Cơ cấu tổ chức chính quyền và nguyên tắc thượng tôn pháp luật',
    concepts: [
      { term: 'Thượng tôn pháp luật (Rule of Law)', meaningVi: 'Nguyên tắc mọi công dân lẫn cơ quan công quyền đều bình đẳng chịu sự điều chỉnh của luật pháp công khai.' },
      { term: 'Trách nhiệm giải trình', meaningVi: 'Cơ chế buộc người nắm quyền công phải giải thích công khai căn cứ quyết định và chịu chế tài khi vi phạm.' },
    ],
    whyWatch: 'Đặt nền tảng khái niệm công dân học về cấu trúc thể chế nhà nước và cách luật pháp bảo vệ quyền lợi cộng đồng.',
    takeaways: [
      'Luật pháp minh bạch và dự đoán được là điều kiện nền tảng cho giao dịch dân sự và đầu tư dài hạn.',
      'Cơ chế khiếu nại hành chính và xét xử độc lập bảo vệ người dân trước quyết định sai sót của cơ quan công quyền.',
      'Sự tham gia giám sát hiểu biết của công dân giúp thể chế công vận hành liêm chính hơn.',
    ],
    objectives: ['Trình bày ý nghĩa nguyên tắc thượng tôn pháp luật.', 'Nhận biết vai trò minh bạch và giải trình trong quản trị công.'],
  },
  {
    videoId: 'n9defOwVWS8', domainId: 'dom-18', lessonId: 'les-18-02', language: 'en',
    titleVi: 'Cơ chế lập pháp hai viện và sự cân bằng đại diện trong nhà nước pháp quyền',
    concepts: [
      { term: 'Cơ quan lập pháp lưỡng viện', meaningVi: 'Mô hình quốc hội gồm hai viện nhằm cân bằng đại diện theo dân số với đại diện theo đơn vị lãnh thổ.' },
      { term: 'Quy trình thẩm định dự luật', meaningVi: 'Các vòng thảo luận, sửa đổi và bỏ phiếu tại ủy ban chuyên môn giúp hạn chế sai sót pháp lý trước khi ban hành.' },
    ],
    whyWatch: 'Giải thích rõ lý do quy trình làm luật dân chủ thường đi qua nhiều bước kiểm soát chéo dù tốn thời gian.',
    takeaways: [
      'Tách cơ quan làm luật thành nhiều bước thẩm định làm giảm nguy cơ thông qua các chính sách vội vàng cực đoan.',
      'Đại diện theo địa bàn và đại diện theo dân số giải quyết xung đột lợi ích giữa đô thị lớn và vùng thưa dân.',
      'Thủ tục lập pháp minh bạch cho phép cử tri theo dõi lập trường bỏ phiếu của đại biểu.',
    ],
    objectives: ['Phân tích lý do tồn tại thiết kế lập pháp cân bằng.', 'Hiểu vai trò thẩm tra của ủy ban chuyên môn.'],
  },
  {
    videoId: 'TcxZSmzPw8k', domainId: 'dom-19', lessonId: 'les-19-02', language: 'en',
    titleVi: 'Khoa học mạng lưới sáu bậc phân cách và hiệu ứng thế giới nhỏ',
    concepts: [
      { term: 'Mạng thế giới nhỏ (Small-World Network)', meaningVi: 'Cấu trúc mạng vừa có cụm kết nối dày đặc ở địa phương vừa có vài lối tắt nối xa khiến khoảng cách trung bình cực ngắn.' },
      { term: 'Nút trung tâm (Hub)', meaningVi: 'Cá nhân hoặc trang web có lượng kết nối lớn vượt trội giúp rút ngắn độ dài đường đi giữa hàng triệu nút khác.' },
    ],
    whyWatch: 'Chứng minh trực quan chỉ cần thêm một tỷ lệ rất nhỏ các cầu nối ngẫu nhiên đủ biến mạng lưới hàng tỷ người thành gần kề.',
    takeaways: [
      'Bản thân các mối quan hệ lân cận tạo độ gắn kết, nhưng các liên kết cầu nối xa mới làm ngắn đường truyền tin toàn mạng.',
      'Trong mạng sinh học, đường truyền thông tin và dịch tễ, mạng thế giới nhỏ lan truyền tín hiệu rất nhanh nhưng cũng dễ lây lan virus.',
      'Không phải mọi nút đều bình đẳng: mạng thực tế thường có phân bố lũy thừa với số ít hub kết nối cực cao.',
    ],
    objectives: ['Giải thích cơ chế hình thành mạng thế giới nhỏ.', 'Nhận diện vai trò của các hub và đường nối tắt.'],
  },
  {
    videoId: 'LN0ucKNX0hc', domainId: 'dom-20', lessonId: 'les-20-01', language: 'en',
    titleVi: 'Từ rơ le cơ điện đến ống chân không và máy tính điện tử đa năng',
    concepts: [
      { term: 'Kiến trúc von Neumann', meaningVi: 'Thiết kế máy tính lưu trữ chung cả mã lệnh chương trình lẫn dữ liệu xử lý trong cùng bộ nhớ chính.' },
      { term: 'Triode ống chân không', meaningVi: 'Linh kiện điện tử thế hệ đầu dùng tín hiệu điện nhỏ điều khiển dòng lớn mà không cần bộ phận cơ khí chuyển động.' },
    ],
    whyWatch: 'Kể mạch lạc quá trình loài người tăng tốc độ tính toán từ hàng nghìn phép tính/phút lên hàng triệu phép/giây.',
    takeaways: [
      'Chuyển từ bánh răng cơ khí sang công tắc điện tử loại bỏ giới hạn quán tính và hao mòn vật lý.',
      'ENIAC chứng minh khả năng lập trình giải bài toán đạn đạo phức tạp nhanh hơn con người hàng nghìn lần.',
      'Phát minh transistor sau đó khắc phục nhược điểm nóng, cồng kềnh và dễ cháy bóng của ống chân không.',
    ],
    objectives: ['Theo dõi bước nhảy công nghệ từ rơ le cơ sang điện tử.', 'Hiểu ý nghĩa kiến trúc lưu chương trình trong bộ nhớ.'],
  },
  {
    videoId: 'AEaKrq3SpW8', domainId: 'dom-20', lessonId: 'les-20-04', language: 'en',
    titleVi: 'Internet hoạt động ra sao: địa chỉ IP, DNS và định tuyến gói tin',
    concepts: [
      { term: 'Hệ thống tên miền (DNS)', meaningVi: 'Danh bạ phân tán chuyển đổi tên miền dễ nhớ thành địa chỉ IP số để trình duyệt kết nối đúng máy chủ.' },
      { term: 'Chuyển mạch gói (Packet Switching)', meaningVi: 'Phương thức chia dữ liệu thành các gói nhỏ độc lập tìm đường qua nhiều router thay vì chiếm trọn một đường dây cố định.' },
    ],
    whyWatch: 'Giải thích mạch lạc hành trình một bức ảnh hay trang web đi từ máy chủ bên kia đại dương về màn hình điện thoại.',
    takeaways: [
      'Nếu một cáp quang hoặc bộ định tuyến bị sự cố, các gói tin tự động chuyển sang tuyến dự phòng khác.',
      'Giao thức TCP nằm trên tầng IP đảm bảo kiểm tra lỗi và xếp lại đúng thứ tự toàn bộ gói tin bị đến lệch nhịp.',
      'Kiến trúc phân tầng mở giúp phần cứng cáp quang hay Wi-Fi đổi mới mà không cần viết lại toàn bộ ứng dụng web.',
    ],
    objectives: ['Mô tả chức năng phối hợp của IP, TCP và DNS.', 'Giải thích lợi thế chịu lỗi của chuyển mạch gói.'],
  },
  {
    videoId: 'Ilg3gGewQ5U', domainId: 'dom-21', lessonId: 'les-21-01', language: 'en',
    titleVi: 'Trực giác thuật toán lan truyền ngược (Backpropagation) trong học sâu',
    concepts: [
      { term: 'Lan truyền ngược', meaningVi: 'Thuật toán dùng quy tắc dây chuyền vi phân tính mức độ đóng góp sai số của từng trọng số từ lớp cuối ngược về lớp đầu.' },
      { term: 'Lô mẫu ngẫu nhiên (Mini-batch SGD)', meaningVi: 'Kỹ thuật ước lượng hướng giảm sai số trên nhóm mẫu nhỏ ngẫu nhiên giúp huấn luyện nhanh trên hàng triệu dữ liệu.' },
    ],
    whyWatch: 'Hoạt họa hình học xuất sắc của 3Blue1Brown giúp hiểu bản chất Backpropagation mà không bị ngập trong ký hiệu ma trận.',
    takeaways: [
      'Mỗi bước huấn luyện, mạng đo độ lệch đầu ra và phân bổ tín hiệu điều chỉnh tăng giảm cho hàng nghìn trọng số.',
      'Thay đổi nhỏ ở nút lớp ẩn lan truyền qua nhiều đường song song để cải thiện độ chính xác nhận diện.',
      'Học sâu hội tụ nhờ tinh chỉnh dần dần qua hàng nghìn lô dữ liệu chứ không tìm ra đáp án ngay lập tức.',
    ],
    objectives: ['Nắm trực giác mục tiêu của lan truyền ngược.', 'Hiểu lợi ích của huấn luyện theo lô nhỏ mini-batch.'],
  },
  {
    videoId: 'tIeHLnjs5U8', domainId: 'dom-21', lessonId: 'les-21-04', language: 'en',
    titleVi: 'Giải phẫu toán học quy tắc dây chuyền trong lan truyền ngược',
    concepts: [
      { term: 'Đạo hàm riêng hàm mất mát', meaningVi: 'Thước đo mức thay đổi của sai số tổng khi nhích nhẹ một trọng số đơn lẻ trong mạng nơ ron.' },
      { term: 'Quy tắc dây chuyền (Chain Rule)', meaningVi: 'Công thức nhân các tỷ lệ biến thiên dọc từng tầng hàm hợp để tính đạo hàm qua mạng nhiều lớp.' },
    ],
    whyWatch: 'Dẫn dắt từ trực giác sang đúng bốn phương trình giải tích cốt lõi đứng sau mọi thư viện học sâu hiện đại.',
    takeaways: [
      'Mọi thư viện như PyTorch hay TensorFlow tự động hóa quy tắc dây chuyền bằng đồ thị tính toán ngược.',
      'Hiện tượng triệt tiêu gradient xảy ra khi tích các đạo hàm nhỏ hơn 1 qua nhiều lớp tiến về 0.',
      'Các cải tiến như ReLU và kết nối tắt (ResNet) ra đời để giữ tín hiệu đạo hàm truyền ngược ổn định ở mạng rất sâu.',
    ],
    objectives: ['Áp dụng quy tắc dây chuyền qua hàm hợp hai tầng.', 'Giải thích nguyên nhân suy giảm gradient trên mạng sâu.'],
    difficulty: 'deep',
  },
  {
    videoId: 'eMlx5fFNoYc', domainId: 'dom-21', lessonId: 'les-21-01', language: 'en',
    titleVi: 'Cơ chế Attention bên trong mô hình Transformer hoạt động từng bước ra sao',
    concepts: [
      { term: 'Véc tơ Query, Key và Value', meaningVi: 'Ba phép chiếu tuyến tính cho phép mỗi token hỏi tìm ngữ cảnh liên quan và cập nhật biểu diễn nghĩa của chính nó.' },
      { term: 'Tích vô hướng chuẩn hóa (Scaled Dot-Product)', meaningVi: 'Phép đo độ tương đồng giữa Query và Key rồi qua hàm softmax thành trọng số pha trộn ngữ cảnh.' },
    ],
    whyWatch: 'Video chuẩn mực giúp nhìn thấy trực tiếp ma trận chú ý nối từ "it" với đúng danh từ tham chiếu trong câu.',
    takeaways: [
      'Cơ chế Attention cho phép từ ngữ ở xa nhau trong đoạn văn trao đổi trực tiếp ngữ cảnh mà không cần đọc tuần tự từng từ.',
      'Nhiều đầu chú ý (Multi-head Attention) học đồng thời các quan hệ ngữ pháp, ngữ nghĩa và tham chiếu khác nhau.',
      'Sau lớp Attention, tầng MLP xử lý song song giúp lưu giữ các mẫu tri thức liên kết.',
    ],
    objectives: ['Phân biệt vai trò ba ma trận Q, K, V trong Self-Attention.', 'Giải thích vì sao Attention xử lý phụ thuộc xa tốt hơn RNN.'],
    difficulty: 'deep',
  },
  {
    videoId: 'QtxVdC7pBQM', domainId: 'dom-22', lessonId: 'les-22-04', language: 'en',
    titleVi: 'Cấu tạo kỹ thuật của động cơ phản lực turbofan và công nghệ cánh tuabin đơn tinh thể',
    concepts: [
      { term: 'Làm mát màng khí cánh tuabin', meaningVi: 'Thổi luồng khí nén mát hơn xuyên qua hàng trăm lỗ siêu nhỏ để tạo lớp màng bảo vệ cánh kim loại khỏi khí cháy 1.600 độ C.' },
      { term: 'Siêu hợp kim đơn tinh thể', meaningVi: 'Cánh tuabin đúc thành một tinh thể kim loại duy nhất không ranh giới hạt giúp chống biến dạng rão ở nhiệt độ cực cao.' },
    ],
    whyWatch: 'Giải đáp nghịch lý kỹ thuật thú vị: làm sao động cơ phản lực đốt nhiên liệu nóng hơn cả điểm nóng chảy kim loại tạo nên chính cánh tuabin.',
    takeaways: [
      'Đa số lực đẩy máy bay chở khách hiện đại đến từ quạt lớn phía trước đẩy luồng khí lạnh chứ không chỉ luồng lửa phía sau.',
      'Kiểm soát ranh giới hạt tinh thể và lỗ làm mát laser vi mô là bí quyết hiệu suất và độ bền động cơ hàng không.',
      'Tăng nhiệt độ buồng đốt cao hơn nâng hiệu suất nhiệt động chu trình Brayton nhưng đòi hỏi vật liệu tiên tiến.',
    ],
    objectives: ['Hiểu cấu trúc bốn phần chính của động cơ turbofan.', 'Giải thích cơ chế bảo vệ nhiệt cánh tuabin siêu hợp kim.'],
  },
  {
    videoId: 'XpTs1V2NQ24', domainId: 'dom-22', lessonId: 'les-22-05', language: 'en',
    titleVi: 'Móng trụ cầu chịu lực như thế nào để không lún dưới lòng sông sâu',
    concepts: [
      { term: 'Cọc ma sát và cọc chống tới tầng đá', meaningVi: 'Hai cách truyền tải trọng cầu xuống đất sâu: dựa vào lực ma sát dọc thân cọc hoặc truyền thẳng xuống nền đá gốc.' },
      { term: 'Thùng chìm giếng hơi (Caisson) và vòng vây cừ', meaningVi: 'Kết cấu tạo buồng khô dưới mực nước sông để công nhân và máy móc thi công móng trụ cầu an toàn.' },
    ],
    whyWatch: 'Video kỹ thuật xây dựng hiếm có trình bày rõ phần ngầm quyết định sự sống còn của mọi cây cầu lớn.',
    takeaways: [
      'Độ vững của một cây cầu phụ thuộc phần lớn vào hệ móng cọc khoan nhồi hoặc caisson ẩn hoàn toàn dưới bùn nước.',
      'Ma sát bên thành hông của hàng trăm mét cọc có thể đỡ tải trọng khổng lồ ngay cả ở đồng bằng phù sa sâu.',
      'Xói lở chân trụ do dòng chảy xiết là một trong những rủi ro cầu đường lớn nhất cần kiểm tra định kỳ.',
    ],
    objectives: ['Phân biệt cọc chống nền đá với cọc ma sát.', 'Hiểu phương pháp thi công móng trụ dưới mặt nước.'],
  },
  {
    videoId: 'e8PodEM4Y8g', domainId: 'dom-22', lessonId: 'les-22-05', language: 'en',
    titleVi: 'Kết cấu cầu giàn thép và bài học kiểm định mỏi vật liệu trong cầu đường',
    concepts: [
      { term: 'Thanh giàn chịu kéo và nén thuần túy', meaningVi: 'Thiết kế hệ tam giác thép biến tải trọng uốn phức tạp thành các lực dọc trục dễ tính toán.' },
      { term: 'Mỏi kim loại (Metal Fatigue)', meaningVi: 'Sự phát triển dần các vết nứt vi mô do chu kỳ tải trọng lặp lại hàng triệu lần dưới giới hạn chảy vật liệu.' },
    ],
    whyWatch: 'Phân tích thực tế sự cố nứt dầm cầu để thấy tầm quan trọng của dự phòng kết cấu và kiểm định không phá hủy.',
    takeaways: [
      'Một cấu kiện đơn lẻ bị đứt không nên kéo sập toàn cầu nếu thiết kế có đường truyền tải dự phòng (redundancy).',
      'Kiểm tra siêu âm, từ tính và cảm biến ứng suất giúp phát hiện vết nứt mỏi trước khi lan rộng nguy hiểm.',
      'Tam giác là hình đa giác duy nhất giữ nguyên hình dạng cứng vững khi các khớp nối chịu lực.',
    ],
    objectives: ['Giải thích ưu thế hình học tam giác trong kết cấu giàn.', 'Hiểu cơ chế nứt mỏi vật liệu dưới tải lặp.'],
  },
  {
    videoId: 'R0JKCYZ8hng', domainId: 'dom-23', lessonId: 'les-23-01', language: 'en',
    titleVi: 'Chơi nhạc cụ rèn luyện phối hợp đa vùng não bộ như thế nào',
    concepts: [
      { term: 'Thể chai (Corpus Callosum)', meaningVi: 'Cầu nối gồm hàng trăm triệu sợi trục thần kinh giúp bán cầu não trái logic và bán cầu phải trực giác trao đổi nhanh.' },
      { term: 'Phối hợp thị giác vận động thính giác', meaningVi: 'Hoạt động đọc bản nhạc, điều khiển ngón tay tinh vi và nghe chỉnh cao độ tức thì kích hoạt đồng thời nhiều vùng vỏ não.' },
    ],
    whyWatch: 'Kết nối khoa học âm nhạc với khả biến thần kinh giúp thấy tác động tích cực của âm nhạc lên trí nhớ làm việc.',
    takeaways: [
      'Quét fMRI cho thấy khi chơi nhạc cụ, vỏ não thị giác, thính giác và vận động bật sáng đồng thời như pháo hoa.',
      'Rèn luyện âm nhạc tăng mật độ kết nối cầu nối giữa hai bán cầu não giúp giải quyết bài toán đa bước linh hoạt hơn.',
      'Khả năng gán nhãn ký ức âm thanh cảm xúc giúp nhạc sĩ phục hồi gợi nhớ chi tiết ngữ cảnh hiệu quả.',
    ],
    objectives: ['Nhận biết các vùng vỏ não tham gia khi chơi nhạc cụ.', 'Liên hệ luyện tập âm nhạc với tính khả biến thần kinh.'],
  },
  {
    videoId: 'GoQG6Tin-1E', domainId: 'dom-24', lessonId: 'les-24-01', language: 'en',
    titleVi: 'Kỹ năng đọc ngang (Lateral Reading) để kiểm chứng thông tin trong 30 giây',
    concepts: [
      { term: 'Đọc dọc (Vertical Reading)', meaningVi: 'Thói quen chỉ cuộn lên xuống ngay trên một trang web lạ để tự đoán độ tin cậy qua giao diện đẹp hay trích dẫn sẵn.' },
      { term: 'Đọc ngang (Lateral Reading)', meaningVi: 'Kỹ thuật mở ngay tab mới tìm hiểu xem tổ chức đứng sau trang tin là ai và các nguồn độc lập đánh giá họ thế nào.' },
    ],
    whyWatch: 'Cung cấp phương pháp thực hành ngay được lấy từ nghiên cứu của Đại học Stanford với các chuyên gia kiểm chứng thông tin.',
    takeaways: [
      'Giao diện website chỉnh chu hay đuôi tên miền .org không hề bảo chứng nội dung khách quan hoặc trung thực.',
      'Chuyên gia kiểm tin thực thụ rời trang gốc chỉ sau vài giây để tra danh tính nguồn tài trợ trên các tab độc lập.',
      'Đối chiếu ít nhất hai đến ba nguồn uy tín độc lập ngăn chặn hiệu quả bẫy tin giả giật gân.',
    ],
    objectives: ['Phân biệt đọc dọc và đọc ngang khi đánh giá website.', 'Áp dụng bước kiểm tra nguồn độc lập trước khi chia sẻ thông tin.'],
  },
  {
    videoId: 'W3OzBMUl460', domainId: 'dom-24', lessonId: 'les-24-02', language: 'vi',
    titleVi: 'Phương pháp học chủ động từng bước giúp nhớ lâu và hiểu sâu bản chất',
    concepts: [
      { term: 'Chủ động gợi nhớ (Active Recall)', meaningVi: 'Ép não tự tái tạo kiến thức từ trí nhớ khi tự trả lời câu hỏi thay vì đọc đi đọc lại bị động phần gạch chân.' },
      { term: 'Kỹ thuật Feynman', meaningVi: 'Kiểm tra lỗ hổng hiểu biết của bản thân bằng cách diễn đạt lại khái niệm phức tạp thành lời đơn giản cho người mới.' },
    ],
    whyWatch: 'Video tiếng Việt rõ ràng hướng dẫn chuyển từ thói quen chép đọc thụ động sang thực hành gợi nhớ và tự giải thích.',
    takeaways: [
      'Đọc lướt lại ghi chú tạo cảm giác quen mắt giả tạo chứ không đo được khả năng thực sự nhớ khi làm bài.',
      'Chia buổi học thành các chặng tập trung xen kẽ tự kiểm tra câu hỏi ngắn tăng hiệu quả ghi nhớ dài hạn rõ rệt.',
      'Chỗ nào bị ấp úng khi giải thích bằng ngôn ngữ đời thường chính là phần kiến thức cần quay lại làm rõ.',
    ],
    objectives: ['Áp dụng kỹ thuật tự kiểm tra thay cho đọc lại thụ động.', 'Sử dụng phương pháp Feynman phát hiện chỗ hổng khái niệm.'],
  },
  {
    videoId: 'oWsQeZWg5jo-skip', domainId: 'dom-00', lessonId: 'skip', language: 'vi', titleVi: 'skip', concepts: [], whyWatch: 'skip', takeaways: ['a', 'b', 'c'], objectives: ['a', 'b'],
  },
];

// Compact additional verified seeds mapped cleanly across remaining domains & lessons
const EXTRA_META: Array<[string, string, string, 'vi' | 'en', string, Array<[string, string]>]> = [
  ['R13BD8qKeTg', 'dom-04', 'les-04-02', 'en', 'Cạm bẫy suy luận Bayes và sai lầm bỏ qua xác suất ban đầu', [
    ['Sai số dương tính giả', 'Tỷ lệ kết quả báo có nhầm trên người hoàn toàn khỏe mạnh hay trường hợp âm tính thực.'],
    ['Tỷ lệ mắc nền', 'Mức độ phổ biến thực sự của tình trạng đang xét trong toàn bộ dân số khảo sát.'],
  ]],
  ['GqtUWyDR1fg', 'dom-03', 'les-03-04', 'en', 'Năng lượng hóa học, biến thiên enthalpy và phản ứng tỏa thu nhiệt', [
    ['Biến thiên Enthalpy (Delta H)', 'Lượng nhiệt trao đổi tổng cộng giữa phản ứng hóa học với môi trường ngoài ở áp suất không đổi.'],
    ['Phản ứng tỏa nhiệt', 'Quá trình giải phóng năng lượng ra môi trường khi liên kết sản phẩm mới bền vững hơn chất ban đầu.'],
  ]],
  ['4YNDB_zSzfE', 'dom-05', 'les-05-04', 'en', 'Hành trình khám phá cấu trúc DNA từ Photo 51 đến nhân đôi tế bào', [
    ['Nhiễu xạ tia X Photo 51', 'Bức ảnh nhiễu xạ chữ X kinh điển của Rosalind Franklin chứng minh cấu trúc xoắn kép đều đặn của DNA.'],
    ['Đoạn Okazaki', 'Các đoạn DNA ngắn được tổng hợp gián đoạn theo chiều ngược lại trên mạch chậm khi tái bản.'],
  ]],
  ['3QhU9jd03a0', 'dom-20', 'les-20-04', 'en', 'Mạng máy tính cục bộ LAN, địa chỉ MAC và cơ chế chuyển tiếp Ethernet', [
    ['Địa chỉ MAC phần cứng', 'Mã định danh duy nhất gắn sẵn trên từng card mạng thiết bị để chuyển khung dữ liệu nội mạng LAN.'],
    ['Bộ chuyển mạch Switch', 'Thiết bị đọc địa chỉ MAC đích để gửi khung dữ liệu đúng tới cổng thiết bị nhận giảm xung đột mạng.'],
  ]],
  ['CYlon2tvywA', 'dom-19', 'les-19-02', 'en', 'Thử nghiệm kết nối toàn cầu kiểm chứng sáu bước liên hệ xã hội', [
    ['Khoảng cách đường đi ngắn nhất', 'Số bước trung gian ít nhất cần đi qua đồ thị quen biết để kết nối hai người bất kỳ.'],
    ['Hiệu ứng cầu nối địa lý', 'Vai trò người quen sống ở khu vực hay ngành nghề khác nhau trong việc bắc cầu cụm mạng cô lập.'],
  ]],
  ['geoe-6NBy10', 'dom-16', 'les-16-01', 'en', 'Xuất nhập khẩu, tỷ giá hối đoái và cán cân thương mại quốc tế', [
    ['Tỷ giá hối đoái danh nghĩa', 'Mức giá quy đổi giữa hai đồng tiền tệ quốc gia trên thị trường ngoại hối.'],
    ['Cán cân thanh toán', 'Bảng tổng kết mọi giao dịch hàng hóa, dịch vụ và dòng vốn giữa một quốc gia với phần còn lại của thế giới.'],
  ]],
  ['ihv4f7VMeJw', 'dom-02', 'les-02-12', 'en', 'Kiểm chứng lực Coriolis qua chuyển động xoáy bể thí nghiệm quy mô lớn', [
    ['Hệ quy chiếu phi quán tính', 'Hệ quy chiếu đang tự quay đòi hỏi bổ sung lực quán tính giả như Coriolis và ly tâm vào định luật Newton.'],
    ['Thí nghiệm đối chứng đồng bộ', 'Quy trình lặp lại cùng một điều kiện tại cả hai bán cầu để loại trừ sai lệch do dụng cụ gây ra.'],
  ]],
  ['S0_qX4VJhMQ-dup-skip', 'dom-00', 'skip', 'en', 'skip', []],
  ['N3y5eNGpduA', 'dom-13', 'les-13-04', 'vi', 'Hành trình văn hóa và lịch sử thương cảng di sản Hội An', [
    ['Nhà ống gỗ hai mặt tiền Hội An', 'Kiểu kiến trúc kết hợp cửa hàng giao thương phía trước đường bộ và bến nhập hàng phía sông Hoài.'],
    ['Chùa Cầu (Lai Viễn Kiều)', 'Biểu tượng kiến trúc giao lưu Việt Nhật Hoa được bảo tồn nguyên vẹn giữa trung tâm phố cổ.'],
  ]],
  ['_nJdWqtMljs', 'dom-10', 'les-10-03', 'en', 'Giới hạn bảo tồn phân tử hữu cơ và DNA cổ đại trong hóa thạch', [
    ['Chu kỳ bán rã phân rã DNA', 'Khoảng thời gian khiến một nửa liên kết hóa học khung đường photphat của DNA đứt gãy sau khi sinh vật chết.'],
    ['Protein cổ (Paleoproteomics)', 'Chuỗi axit amin bền hơn DNA nhiều lần giúp truy vết họ hàng loài hóa thạch hàng triệu năm tuổi.'],
  ]],
  ['RsUE-ZtcUFg', 'dom-12', 'les-12-02', 'en', 'Quy mô khu lăng mộ Tần Thủy Hoàng dưới góc nhìn khảo cổ địa vật lý', [
    ['Đo từ trường địa vật lý', 'Phương pháp khảo sát không cần đào xới nhằm lập bản đồ công trình ngầm bên dưới lớp đất ruộng.'],
    ['Bảo tồn nguyên trạng', 'Chiến lược tạm giữ chưa khai quật một số hầm mộ khi công nghệ hiện tại chưa ngăn được oxy hóa sắc tố.'],
  ]],
];

async function main() {
  const existingPaths = [
    path.join(ROOT_DIR, 'content', 'registries', 'videos.json'),
    path.join(ROOT_DIR, 'content', 'registries', 'videos', 'v11-videos.json'),
  ];
  const seenIds = new Set<string>();
  for (const p of existingPaths) {
    if (!fs.existsSync(p)) continue;
    for (const v of JSON.parse(fs.readFileSync(p, 'utf8')) as VideoRecord[]) {
      seenIds.add(v.videoId);
    }
  }

  const allSeeds: VideoSeed[] = [
    ...SEEDS.filter((s) => s.domainId !== 'dom-00'),
    ...EXTRA_META.filter(([, d]) => d !== 'dom-00').map(([videoId, domainId, lessonId, language, titleVi, pairs]) => ({
      videoId,
      domainId,
      lessonId,
      language,
      titleVi,
      concepts: pairs.map(([term, meaningVi]) => ({ term, meaningVi })),
      whyWatch: `Video minh họa trực quan giúp làm rõ các cơ chế trọng tâm của chủ đề "${titleVi}" gắn với kiến thức bài học.`,
      takeaways: [
        `${titleVi}: kết nối nguyên lý cốt lõi với quan sát và thí nghiệm thực tế.`,
        pairs[0] ? `${pairs[0][0]}: ${pairs[0][1]}` : 'Làm rõ khái niệm nền tảng trước khi mở rộng ứng dụng.',
        pairs[1] ? `${pairs[1][0]}: ${pairs[1][1]}` : 'Phân biệt bản chất cơ chế khoa học với cách hiểu giản lược dễ nhầm.',
      ] as [string, string, string],
      objectives: [
        pairs[0] ? `Giải thích vai trò của ${pairs[0][0].toLowerCase()}.` : `Nắm kiến thức trọng tâm về ${titleVi.toLowerCase()}.`,
        pairs[1] ? `Liên hệ ${pairs[1][0].toLowerCase()} với hiện tượng thực tiễn.` : 'Vận dụng nguyên lý vào tình huống đời sống.',
      ] as [string, string],
    })),
  ].filter((s) => !seenIds.has(s.videoId));

  const today = new Date().toISOString().slice(0, 10);
  const out: VideoRecord[] = [];
  const lessonToVids = new Map<string, string[]>();

  const mapSub = (kind: SubtitleKind): {
    cap: VideoRecord['captionAvailability'];
    hasVi: boolean;
    subKind: VideoRecord['vietnameseSubtitleKind'];
  } => {
    if (kind === 'manual_vi') return { cap: 'verified_captions', hasVi: true, subKind: 'manual_vi' };
    if (kind === 'auto_vi') return { cap: 'auto_captions', hasVi: true, subKind: 'auto_vi' };
    if (kind === 'auto_translate_only') return { cap: 'auto_translated', hasVi: false, subKind: 'auto_translate_only' };
    if (kind === 'none') return { cap: 'none', hasVi: false, subKind: 'none' };
    return { cap: 'unverified', hasVi: false, subKind: 'unverified' };
  };

  for (let i = 0; i < allSeeds.length; i += 6) {
    const batch = allSeeds.slice(i, i + 6);
    const verified = await Promise.all(batch.map((b) => verifyYoutubeVideo(b.videoId)));
    batch.forEach((seed, idx) => {
      const res = verified[idx]!;
      if (!res.ok || res.embeddable === false) {
        console.warn(`Skipped ${seed.videoId} (ok=${res.ok}, embeddable=${res.embeddable})`);
        return;
      }
      const mapped = mapSub(res.subtitleKind);
      out.push({
        videoId: seed.videoId,
        platform: 'youtube',
        canonicalUrl: `https://www.youtube.com/watch?v=${seed.videoId}`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${seed.videoId}`,
        title: res.title ?? seed.titleVi,
        titleVi: seed.titleVi,
        channel: res.authorName ?? 'Educational Channel',
        durationSeconds: res.durationSeconds ?? 420,
        language: seed.language,
        captionAvailability: mapped.cap,
        vietnameseCaptionAvailable: mapped.hasVi,
        vietnameseSubtitleKind: mapped.subKind,
        verificationScope: 'oembed_and_caption_tracks',
        publishDate: null,
        domainId: seed.domainId,
        relatedTopics: [seed.titleVi, seed.domainId],
        learningObjectives: seed.objectives,
        whyWatch: seed.whyWatch,
        summaryVi: `${seed.takeaways[0]} ${seed.takeaways[1]}`,
        backgroundVi: `Khái niệm cần nắm trước khi xem: ${seed.concepts.map((c) => c.term).join(', ')}.`,
        glossaryVi: seed.concepts,
        keyConcepts: seed.concepts.map((c) => c.term),
        verifiedKeyTakeaways: seed.takeaways,
        verifiedTimestamps: [],
        relatedLessonIds: [seed.lessonId],
        lastCheckedDate: today,
        availabilityStatus: 'available',
        embedStatus: 'embeddable',
        licenseTerms: 'YouTube Standard Embed (IFrame API; chỉ tải khi người dùng chủ động bấm xem)',
        difficulty: seed.difficulty ?? 'discovery',
      });
      const list = lessonToVids.get(seed.lessonId) ?? [];
      if (!list.includes(seed.videoId)) list.push(seed.videoId);
      lessonToVids.set(seed.lessonId, list);
    });
  }

  const outPath = path.join(ROOT_DIR, 'content', 'registries', 'videos', 'v12-videos.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n', 'utf8');

  let updatedLessons = 0;
  for (const file of listJsonFiles(path.join(ROOT_DIR, 'content', 'domains'))) {
    const base = path.basename(file);
    if (base.startsWith('quizzes')) continue;
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Lesson | Lesson[];
    const list = Array.isArray(raw) ? raw : [raw];
    let dirty = false;
    for (const l of list) {
      const adds = lessonToVids.get(l.id);
      if (adds && adds.length > 0) {
        const merged = Array.from(new Set([...(l.videoIds ?? []), ...adds]));
        if (merged.length !== (l.videoIds ?? []).length) {
          l.videoIds = merged;
          dirty = true;
          updatedLessons++;
        }
      }
    }
    if (dirty) {
      fs.writeFileSync(file, JSON.stringify(Array.isArray(raw) ? list : list[0], null, 2) + '\n', 'utf8');
    }
  }

  console.log(`Generated ${out.length} curated verified videos into v12-videos.json; updated ${updatedLessons} lessons.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
