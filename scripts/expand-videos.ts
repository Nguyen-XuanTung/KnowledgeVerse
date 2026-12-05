import fs from 'node:fs';
import path from 'node:path';
import type { VideoRecord } from '../src/domain/schemas/index.ts';
import { listJsonFiles, loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';
import { verifyYoutubeVideo } from './verify-videos.ts';

interface VideoSeed {
  videoId: string;
  domainId: string;
  language: 'vi' | 'en';
  difficulty: 'discovery' | 'mechanism' | 'deep';
  titleVi: string;
  summaryVi: string;
  backgroundVi: string;
  whyWatch: string;
  learningObjectives: [string, string];
  keyConcepts: [string, string, string];
  verifiedKeyTakeaways: [string, string];
  preferredLessonId: string;
  relatedSimulationId?: string;
}

const VIDEO_SEEDS: VideoSeed[] = [
  // dom-01
  {
    videoId: 'udFxKZRyQt4',
    domainId: 'dom-01',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Sao neutron và vật chất cực hạn ngoài hố đen',
    summaryVi: 'Video mô phỏng quá trình lõi sao khối lượng lớn sụp đổ thành sao neutron đậm đặc với từ trường siêu mạnh và tốc độ quay cực nhanh.',
    backgroundVi: 'Nắm trước khái niệm trọng lực cân bằng áp suất nhiệt hạt nhân trong lõi sao và mật độ hạt nguyên tử.',
    whyWatch: 'Giải thích trực quan lý do một thìa vật chất sao neutron nặng tương đương cả ngọn núi trên Trái Đất.',
    learningObjectives: [
      'Phân biệt điều kiện hình thành sao lùn trắng, sao neutron và hố đen.',
      'Giải thích cơ chế phát xung vô tuyến của sao xung (pulsar).',
    ],
    keyConcepts: ['Sao neutron', 'Áp suất suy biến neutron', 'Sao xung'],
    verifiedKeyTakeaways: [
      'Khi sao nặng sụp đổ mà chưa vượt ngưỡng tạo hố đen, proton và electron ép sát kết hợp thành neutron siêu đặc.',
      'Bảo toàn mô men động lượng khiến bán kính co nhỏ làm tốc độ tự quay tăng vọt thành sao xung.',
    ],
    preferredLessonId: 'les-01-14',
    relatedSimulationId: 'sim-01',
  },
  {
    videoId: '3tCMd1ytvWg',
    domainId: 'dom-01',
    language: 'en',
    difficulty: 'deep',
    titleVi: 'Bức xạ nền vi sóng vũ trụ (CMB) kể gì về vũ trụ sơ khai',
    summaryVi: 'Phân tích ánh sáng cổ xưa nhất còn sót lại từ thời điểm tái tổ hợp khoảng 380.000 năm sau Vụ Nổ Lớn.',
    backgroundVi: 'Cần hiểu mối liên hệ giữa giãn nở vũ trụ, dịch chuyển đỏ bước sóng và trạng thái plasma nóng ban đầu.',
    whyWatch: 'Làm rõ vì sao các dao động nhiệt độ cực nhỏ trong bản đồ CMB lại là dấu vết hạt giống của mọi thiên hà ngày nay.',
    learningObjectives: [
      'Hiểu thời điểm vũ trụ trở nên trong suốt đối với photon.',
      'Đọc được ý nghĩa thăng giáng mật độ trên bản đồ bức xạ nền.',
    ],
    keyConcepts: ['Bức xạ nền vi sóng', 'Kỷ nguyên tái tổ hợp', 'Dịch chuyển đỏ vũ trụ'],
    verifiedKeyTakeaways: [
      'Bức xạ nền có phổ vật đen ở khoảng 2,725 Kelvin phân bố gần như đồng đều khắp bầu trời.',
      'Những chênh lệch mật độ phần trăm nghìn giúp lực hấp dẫn gom vật chất tạo thành mạng lưới thiên hà.',
    ],
    preferredLessonId: 'les-01-16',
    relatedSimulationId: 'sim-04',
  },
  {
    videoId: 'rCM6dvK2Hjg',
    domainId: 'dom-01',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Kỹ thuật thiết kế kính thiên văn không gian khổng lồ',
    summaryVi: 'Trình bày các bài toán cơ khí, quang học và kiểm soát nhiệt giúp gương thu sáng đặt ngoài khí quyển quan sát thiên hà xa xôi.',
    backgroundVi: 'Độ phân giải góc tỷ lệ thuận với đường kính gương chính và bị hạn chế bởi nhiễu khí quyển mặt đất.',
    whyWatch: 'Cho thấy kỹ sư giải bài toán gấp gọn gương phân mảnh vào tên lửa và giữ chuẩn xác ở cấp độ nanomet.',
    learningObjectives: [
      'Giải thích ưu thế của kính không gian so với kính mặt đất.',
      'Hiểu vai trò của lá chắn nhiệt trong quan sát hồng ngoại sâu.',
    ],
    keyConcepts: ['Quang học phân mảnh', 'Điểm Lagrange L2', 'Quan sát hồng ngoại'],
    verifiedKeyTakeaways: [
      'Gương càng lớn thu càng nhiều photon yếu từ rìa vũ trụ khả kiến.',
      'Tấm chắn nhiệt giữ cảm biến hồng ngoại đủ lạnh để không bị nhiễu bởi nhiệt lượng chính con tàu.',
    ],
    preferredLessonId: 'les-01-13',
    relatedSimulationId: 'sim-03',
  },

  // dom-02
  {
    videoId: 'rtaRzsM9vhM',
    domainId: 'dom-02',
    language: 'en',
    difficulty: 'deep',
    titleVi: 'Hiệu ứng đường hầm lượng tử vượt rào thế năng',
    summaryVi: 'Minh họa sự khác biệt giữa hạt cổ điển bật ngược lại rào thế và hàm sóng lượng tử suy giảm hàm mũ xuyên qua rào.',
    backgroundVi: 'Ôn lại tính chất lưỡng tính sóng hạt của electron và ý nghĩa xác suất của biên độ hàm sóng.',
    whyWatch: 'Kết nối phương trình Schrodinger trừu tượng với phản ứng nhiệt hạch trong Mặt Trời và bộ nhớ flash.',
    learningObjectives: [
      'Mô tả định tính hành vi hàm sóng bên trong rào thế năng.',
      'Nêu được yếu tố độ dày rào ảnh hưởng mạnh đến xác suất xuyên hầm.',
    ],
    keyConcepts: ['Hàm sóng', 'Hiệu ứng đường hầm', 'Rào thế năng'],
    verifiedKeyTakeaways: [
      'Xác suất xuyên rào giảm nhanh theo hàm mũ khi bề rộng hoặc độ cao rào thế tăng lên.',
      'Nhờ hiệu ứng đường hầm mà phản ứng nhiệt hạch trong lõi Mặt Trời xảy ra ở nhiệt độ thấp hơn ngưỡng cổ điển.',
    ],
    preferredLessonId: 'les-02-19',
    relatedSimulationId: 'sim-14',
  },
  {
    videoId: '9Uh5mTxRQcg',
    domainId: 'dom-02',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Trường Higgs và nguồn gốc khối lượng hạt cơ bản',
    summaryVi: 'Giải thích trực giác về trường lượng tử phủ khắp không gian và cơ chế tương tác tạo khối lượng quán tính cho hạt cơ bản.',
    backgroundVi: 'Phân biệt khối lượng nghỉ của hạt sơ cấp với năng lượng liên kết mạnh trong hạt nhân nguyên tử.',
    whyWatch: 'Tránh các ẩn dụ sai lầm phổ biến và chỉ rõ hạt boson Higgs là kích thích của trường Higgs.',
    learningObjectives: [
      'Phân biệt hạt Higgs với trường Higgs phủ khắp không gian.',
      'Nêu được tỷ lệ đóng góp khối lượng của trường Higgs so với năng lượng tương tác mạnh.',
    ],
    keyConcepts: ['Trường Higgs', 'Boson Higgs', 'Mô hình Chuẩn'],
    verifiedKeyTakeaways: [
      'Các hạt cơ bản như electron hay quark thu được khối lượng khi tương tác với trường Higgs nền.',
      'Phần lớn khối lượng của proton và neutron thực chất đến từ năng lượng liên kết gluon chứ không chỉ từ trường Higgs.',
    ],
    preferredLessonId: 'les-02-20',
  },
  {
    videoId: 'MiUHjLxm3V0',
    domainId: 'dom-02',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Quang khắc cực tím EUV chế tạo bóng bán dẫn nanomet',
    summaryVi: 'Khám phá công nghệ bắn tia laser vào giọt thiếc nóng chảy để phát ra tia cực tím bước sóng 13,5 nm in mạch chip.',
    backgroundVi: 'Nhớ công thức giới hạn nhiễu xạ quang học: kích thước nét khắc tối thiểu tỷ lệ thuận với bước sóng ánh sáng.',
    whyWatch: 'Minh chứng đỉnh cao ứng dụng vật lý plasma và quang học chính xác vào công nghiệp bán dẫn.',
    learningObjectives: [
      'Giải thích vì sao công nghệ in chip đòi hỏi bước sóng ngày càng ngắn.',
      'Nhận diện chuỗi phản xạ gương Bragg thay cho thấu kính thủy tinh ở dải EUV.',
    ],
    keyConcepts: ['Quang khắc EUV', 'Giới hạn nhiễu xạ', 'Bóng bán dẫn'],
    verifiedKeyTakeaways: [
      'Ánh sáng 13,5 nm bị không khí và thủy tinh hấp thụ nên toàn bộ hệ quang khắc phải đặt trong chân không với gương phản xạ.',
      'Giảm bước sóng giúp tăng mật độ linh kiện trên mỗi milimet vuông đĩa silicon.',
    ],
    preferredLessonId: 'les-02-17',
  },
  {
    videoId: 'EAuscabJPAk',
    domainId: 'dom-02',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Vì sao phi hành gia trôi nổi trên trạm vũ trụ ISS',
    summaryVi: 'Sửa hiểu lầm phổ biến rằng ngoài quỹ đạo không còn trọng lực bằng thí nghiệm rơi tự do liên tục quanh Trái Đất.',
    backgroundVi: 'Tại độ cao 400 km của ISS, gia tốc trọng trường Trái Đất vẫn còn khoảng gần 90% so với mặt đất.',
    whyWatch: 'Đoạn minh họa rõ ràng sự khác nhau giữa không trọng lực thực sự và trạng thái rơi tự do có vận tốc ngang.',
    learningObjectives: [
      'Giải thích khái niệm rơi tự do liên tục tạo ra quỹ đạo tròn.',
      'Tính được lực hấp dẫn vẫn giữ Mặt Trăng và vệ tinh bay quanh Trái Đất.',
    ],
    keyConcepts: ['Rơi tự do', 'Trạng thái không trọng lượng biểu kiến', 'Quỹ đạo'],
    verifiedKeyTakeaways: [
      'Phi hành gia và trạm ISS cùng rơi tự do về phía Trái Đất với cùng gia tốc nên không có phản lực tựa giữa người và sàn.',
      'Vận tốc ngang khoảng 7,7 km/s khiến đường cong rơi luôn hụt bề mặt cong của Trái Đất.',
    ],
    preferredLessonId: 'les-02-11',
    relatedSimulationId: 'sim-05',
  },

  // dom-03
  {
    videoId: 'XYfv0T2k4h8',
    domainId: 'dom-03',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Vì sao ngọn lửa có màu xanh và màu vàng đỏ',
    summaryVi: 'Giải thích cơ chế phát quang phân tử gốc tự do (CH, C2) tạo ánh sáng xanh và bức xạ muội than nung nóng tạo màu vàng cam.',
    backgroundVi: 'Liên kết năng lượng chuyển mức electron nguyên tử và bức xạ nhiệt vật đen theo nhiệt độ.',
    whyWatch: 'Thí nghiệm hóa lý quen thuộc ngay trên bếp gas nhưng chạm tới quang phổ phát xạ phân tử.',
    learningObjectives: [
      'Phân biệt phát xạ phổ vạch phân tử với bức xạ nhiệt của hạt muội.',
      'Giải thích vì sao cấp đủ oxy giúp ngọn lửa cháy sạch và xanh hơn.',
    ],
    keyConcepts: ['Phản ứng cháy hoàn toàn', 'Bức xạ muội carbon', 'Phổ phát xạ'],
    verifiedKeyTakeaways: [
      'Màu xanh ở vùng cháy đủ oxy xuất phát từ các phân tử trung gian kích thích chuyển mức năng lượng electron.',
      'Ngọn lửa vàng xuất hiện khi thiếu oxy tạo hạt muội nóng đỏ phát xạ gần giống vật đen.',
    ],
    preferredLessonId: 'les-03-14',
    relatedSimulationId: 'sim-22',
  },
  {
    videoId: 'V8rT6UI3Crg',
    domainId: 'dom-03',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Phản ứng oxy hóa khử và động học cháy nhanh của thuốc súng đen',
    summaryVi: 'Khảo sát vai trò chất oxy hóa (KNO3), chất khử (than, lưu huỳnh) và tốc độ phản ứng phụ thuộc diện tích tiếp xúc.',
    backgroundVi: 'Ôn lại cân bằng phản ứng oxy hóa khử và lý thuyết va chạm trong động học hóa học.',
    whyWatch: 'Thấy rõ vai trò chất oxy hóa rắn nội tại cho phép phản ứng diễn ra mà không cần lấy oxy từ không khí.',
    learningObjectives: [
      'Xác định chất oxy hóa và chất khử trong hỗn hợp phản ứng rắn.',
      'Hiểu ảnh hưởng của độ nghiền mịn và áp suất nén lên tốc độ phản ứng.',
    ],
    keyConcepts: ['Phản ứng oxy hóa khử', 'Chất oxy hóa rắn', 'Tốc độ phản ứng'],
    verifiedKeyTakeaways: [
      'Nitrat kali cung cấp trực tiếp oxy hóa học giúp phản ứng giải phóng khí nóng cực nhanh trong không gian kín.',
      'Kích thước hạt nhỏ làm tăng diện tích tiếp xúc pha rắn và tốc độ truyền nhiệt phản ứng.',
    ],
    preferredLessonId: 'les-03-17',
    relatedSimulationId: 'sim-20',
  },

  // dom-04
  {
    videoId: '2QSkkhbl3v4',
    domainId: 'dom-04',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Nghịch lý tỷ lệ nền: Vì sao xét nghiệm chính xác 99% vẫn dễ nhầm',
    summaryVi: 'Áp dụng định lý Bayes và sơ đồ tần suất tự nhiên để tính xác suất dương tính thật khi tỷ lệ bệnh nền rất thấp.',
    backgroundVi: 'Cần phân biệt độ nhạy, độ đặc hiệu của xét nghiệm với giá trị tiên đoán dương tính phụ thuộc quần thể.',
    whyWatch: 'Video kinh điển giúp tránh sai lầm xác suất có điều kiện trong y học, kiểm toán và an ninh.',
    learningObjectives: [
      'Tính được xác suất hậu nghiệm từ tỷ lệ nền và sai số dương tính giả.',
      'Biết cách chuyển bài toán xác suất phần trăm sang bảng tần suất 1.000 người.',
    ],
    keyConcepts: ['Định lý Bayes', 'Nghịch lý tỷ lệ nền', 'Dương tính giả'],
    verifiedKeyTakeaways: [
      'Khi tỷ lệ bệnh hiếm là 0,1% thì 1% dương tính giả ở nhóm khỏe vẫn tạo ra số ca báo nhầm áp đảo ca bệnh thật.',
      'Biểu diễn bằng tần suất tự nhiên giúp tính nhẩm chính xác hơn tư duy phần trăm đơn thuần.',
    ],
    preferredLessonId: 'les-04-12',
    relatedSimulationId: 'sim-38',
  },
  {
    videoId: 'uXuQF_PPg5U',
    domainId: 'dom-04',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Bản chất của tính ngẫu nhiên và phân phối xác suất',
    summaryVi: 'Khảo sát sự khác biệt giữa quá trình hỗn loạn tất định, phân phối đồng đều và phân phối chuẩn trong tự nhiên.',
    backgroundVi: 'Làm quen với khái niệm biến ngẫu nhiên, kỳ vọng và độ phân tán mẫu.',
    whyWatch: 'Giải đáp vì sao con người thường nhận nhầm cụm ngẫu nhiên thành quy luật có chủ đích.',
    learningObjectives: [
      'Phân biệt tính ngẫu nhiên thống kê với tính bất định lượng tử.',
      'Hiểu cách máy tính tạo chuỗi giả ngẫu nhiên từ hạt giống ban đầu.',
    ],
    keyConcepts: ['Ngẫu nhiên thống kê', 'Số giả ngẫu nhiên', 'Định luật số lớn'],
    verifiedKeyTakeaways: [
      'Chuỗi tung đồng xu ngẫu nhiên thực sự thường có những dãy liên tiếp cùng mặt dài hơn trực giác con người dự đoán.',
      'Định luật số lớn mô tả sự hội tụ của trung bình mẫu khi số phép thử tăng mạnh, không bù trừ kết quả ngắn hạn.',
    ],
    preferredLessonId: 'les-04-14',
    relatedSimulationId: 'sim-40',
  },
  {
    videoId: 'wGffBCfrAsE',
    domainId: 'dom-04',
    language: 'en',
    difficulty: 'deep',
    titleVi: 'Xác suất hình học qua bài toán 100 dây cung ngẫu nhiên',
    summaryVi: 'Tính số giao điểm kỳ vọng giữa các dây cung trên đường tròn bằng tính tuyến tính của giá trị kỳ vọng.',
    backgroundVi: 'Cần biết khái niệm tổ hợp chập và tính chất cộng của kỳ vọng ngay cả khi các biến phụ thuộc nhau.',
    whyWatch: 'Minh họa sức mạnh của tư duy tổ hợp đối xứng rút gọn bài toán tưởng chừng cực phức tạp.',
    learningObjectives: [
      'Áp dụng tính tuyến tính của kỳ vọng cho bài toán đếm giao điểm.',
      'Nhận diện điều kiện đối xứng để tính xác suất hai dây cung cắt nhau.',
    ],
    keyConcepts: ['Kỳ vọng tuyến tính', 'Xác suất hình học', 'Bài toán dây cung'],
    verifiedKeyTakeaways: [
      'Hai dây cung chọn từ 4 điểm phân biệt cắt nhau khi và chỉ khi 4 điểm chia theo thứ tự xen kẽ (xác suất 1/3).',
      'Tính tuyến tính của kỳ vọng cho phép cộng trực tiếp xác suất từng cặp dù chúng có phụ thuộc thống kê.',
    ],
    preferredLessonId: 'les-04-11',
    relatedSimulationId: 'sim-39',
  },

  // dom-05
  {
    videoId: 'xlNKNnXdtN4',
    domainId: 'dom-05',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Chu trình nitơ và vai trò vi sinh vật cố định đạm trong hệ sinh thái',
    summaryVi: 'Giải thích cách vi khuẩn nốt sần và quy trình công nghiệp chuyển nitơ trơ trong khí quyển thành nguồn dinh dưỡng cho thực vật.',
    backgroundVi: 'Phân tử N2 có liên kết ba cực bền khiến phần lớn sinh vật không thể hấp thụ trực tiếp từ không khí.',
    whyWatch: 'Kết nối sinh học tế bào, enzyme nitrogenase với an ninh lương thực toàn cầu.',
    learningObjectives: [
      'Nêu vai trò của liên kết ba N2 trong chu trình sinh địa hóa nitơ.',
      'Phân biệt cố định đạm sinh học với quy trình tổng hợp amoniac công nghiệp.',
    ],
    keyConcepts: ['Chu trình nitơ', 'Cố định đạm sinh học', 'Vi khuẩn cộng sinh'],
    verifiedKeyTakeaways: [
      'Vi khuẩn cố định đạm dùng enzyme đặc hiệu phá vỡ liên kết ba của N2 ở nhiệt độ thường.',
      'Cân bằng dòng nitơ giúp cây trồng phát triển mà tránh gây phú dưỡng nguồn nước.',
    ],
    preferredLessonId: 'les-05-15',
  },
  {
    videoId: 'NPJ9KZqrl50',
    domainId: 'dom-05',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Cơ chế tái lập trình tế bào ở sứa bất tử Turritopsis',
    summaryVi: 'Mô tả quá trình chuyển biệt hóa ngược (transdifferentiation) giúp sứa trưởng thành quay lại giai đoạn polyp khi gặp stress.',
    backgroundVi: 'Hiểu quy trình phân bào nguyên phân và sự biệt hóa chuyên môn hóa của tế bào động vật.',
    whyWatch: 'Gợi mở câu hỏi khoa học về lão hóa tế bào và ranh giới sinh học của tuổi thọ.',
    learningObjectives: [
      'Giải thích khái niệm chuyển biệt hóa tế bào.',
      'Phân biệt khả năng tái tạo mô đơn giản với tuổi thọ sinh học ở động vật có vú.',
    ],
    keyConcepts: ['Chuyển biệt hóa tế bào', 'Lão hóa sinh học', 'Tái tạo mô'],
    verifiedKeyTakeaways: [
      'Turritopsis không miễn nhiễm tử vong; nó vẫn chết do bị ăn thịt hoặc bệnh tật nhưng có thể đảo ngược chu kỳ tế bào khi tổn thương.',
      'Nghiên cứu tế bào gốc tìm hiểu cơ chế tắt mở gen quy định tính ổn định của mô trưởng thành.',
    ],
    preferredLessonId: 'les-05-17',
    relatedSimulationId: 'sim-25',
  },

  // dom-06
  {
    videoId: 'Kap7mRzr13w',
    domainId: 'dom-06',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Vì sao cơ tim đập hàng tỷ lần suốt đời mà không bị chuột rút',
    summaryVi: 'Phân tích mật độ ty thể dày đặc trong tế bào cơ tim, thời kỳ trơ điện học dài và hệ mạch vành nuôi tim liên tục.',
    backgroundVi: 'So sánh cơ vân xương dễ tích tụ acid lactic với cơ tim ưu tiên chuyển hóa hiếu khí hoàn toàn.',
    whyWatch: 'Giúp người học hiểu nền tảng giải phẫu sinh lý của nhịp tim và nguyên nhân nhồi máu cơ tim khi tắc mạch vành.',
    learningObjectives: [
      'Nêu 3 đặc điểm giúp cơ tim chống mỏi và chống co cứng.',
      'Giải thích ý nghĩa thời kỳ trơ kéo dài trong chu kỳ co bóp tâm thất.',
    ],
    keyConcepts: ['Cơ tim và ty thể', 'Thời kỳ trơ tuyệt đối', 'Động mạch vành'],
    verifiedKeyTakeaways: [
      'Khoảng 30 đến 35 phần trăm thể tích tế bào cơ tim là ty thể giúp sản xuất ATP hiếu khí liên tục.',
      'Thời kỳ trơ dài ngăn không cho cơ tim co cứng (tetanus) để buồng tim luôn có pha giãn hút máu.',
    ],
    preferredLessonId: 'les-06-11',
  },
  {
    videoId: 'UyPwj8qgaLw',
    domainId: 'dom-06',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Cơ chế vắc xin mRNA cá nhân hóa huấn luyện hệ miễn dịch',
    summaryVi: 'Trình bày cách giải trình tự kháng nguyên đột biến trên khối u để tổng hợp đoạn mRNA hướng dẫn tế bào miễn dịch nhận diện.',
    backgroundVi: 'Cần hiểu vai trò trình diện kháng nguyên của tế bào đuôi gai và phản ứng tế bào T gây độc.',
    whyWatch: 'Cập nhật hướng tiếp cận miễn dịch học hiện đại đi từ phòng ngừa truyền nhiễm sang điều trị đích.',
    learningObjectives: [
      'Hiểu bản chất mRNA là bản hướng dẫn tổng hợp protein tạm thời không chèn vào DNA nhân.',
      'Nêu nguyên lý hệ miễn dịch nhận biết tân kháng nguyên đặc hiệu.',
    ],
    keyConcepts: ['mRNA trị liệu', 'Tế bào T gây độc', 'Tân kháng nguyên'],
    verifiedKeyTakeaways: [
      'mRNA truyền chỉ dẫn tổng hợp protein mục tiêu trong bào tương rồi nhanh chóng phân hủy tự nhiên.',
      'Mục tiêu của liệu pháp miễn dịch là giúp tế bào T phân biệt tế bào bất thường với mô lành.',
    ],
    preferredLessonId: 'les-06-14',
    relatedSimulationId: 'sim-27',
  },
  {
    videoId: '7pGCRPvKBXA',
    domainId: 'dom-06',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Phản ứng dị ứng và cách hệ miễn dịch nhận diện tác nhân lạ',
    summaryVi: 'Giải thích cơ chế kháng thể IgE kích hoạt tế bào mast giải phóng histamin khi tiếp xúc dị nguyên vô hại.',
    backgroundVi: 'Phân biệt phản ứng bảo vệ hữu ích chống ký sinh trùng với phản ứng quá mẫn gây dị ứng.',
    whyWatch: 'Làm rõ cơ chế thuốc kháng histamin và tầm quan trọng của chẩn đoán y khoa thay vì tự suy đoán.',
    learningObjectives: [
      'Mô tả vai trò của IgE và histamin trong phản ứng dị ứng cấp.',
      'Phân biệt dị ứng miễn dịch với bất dung nạp thực phẩm không qua kháng thể.',
    ],
    keyConcepts: ['Kháng thể IgE', 'Histamin', 'Phản ứng quá mẫn'],
    verifiedKeyTakeaways: [
      'Dị ứng xảy ra khi hệ miễn dịch phản ứng quá mức trước protein thực phẩm, phấn hoa hoặc mạt bụi.',
      'Bằng chứng dịch tễ học về mối liên hệ giữa dị ứng và ung thư vẫn đang được giới y học tiếp tục nghiên cứu thận trọng.',
    ],
    preferredLessonId: 'les-06-15',
    relatedSimulationId: 'sim-26',
  },

  // dom-07
  {
    videoId: 'yuvAjI2B8zo',
    domainId: 'dom-07',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Kiến trúc giấc ngủ, sóng não sâu và nhịp sinh học tự nhiên',
    summaryVi: 'Đánh giá bằng chứng khoa học về chu kỳ ngủ NREM/REM 90 phút và lý do cắt ngủ sâu thành nhiều mảnh ngắn thường gây suy kiệt nhận thức.',
    backgroundVi: 'Nắm được vai trò của hai hệ điều hòa giấc ngủ: áp lực ngủ adenosine và đồng hồ sinh học ánh sáng.',
    whyWatch: 'Bác bỏ lầm tưởng về mẹo ngủ đa pha khắc nghiệt bằng dữ liệu điện não đồ và đồng hồ sinh học.',
    learningObjectives: [
      'Giải thích sự cần thiết của đủ thời lượng cả pha ngủ sâu NREM và pha mơ REM.',
      'Nhận biết tác hại của thiếu ngủ mạn tính lên trí nhớ và điều hòa cảm xúc.',
    ],
    keyConcepts: ['Nhịp sinh học', 'Giấc ngủ REM và NREM', 'Áp lực ngủ Adenosine'],
    verifiedKeyTakeaways: [
      'Não cần các chu kỳ NREM/REM liền mạch để củng cố ký ức và đào thải sản phẩm chuyển hóa qua hệ glymphatic.',
      'Chế độ ngủ phân mảnh quá ngắn không thể nén đủ giấc ngủ phục hồi ở đa số người bình thường.',
    ],
    preferredLessonId: 'les-07-11',
  },
  {
    videoId: 'o5S5YWSfoK4',
    domainId: 'dom-07',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Điều hòa cảm xúc và hoạt động hạch hạnh nhân trong não bộ',
    summaryVi: 'Phân tích tương tác giữa vỏ não trước trán và hệ viền trong đáp ứng cảm xúc mạnh, nhấn mạnh tầm quan trọng của đánh giá lâm sàng chuẩn xác.',
    backgroundVi: 'Hiểu khái niệm ức chế từ trên xuống (top-down regulation) từ vỏ não trước trán lên hạch hạnh nhân.',
    whyWatch: 'Cung cấp góc nhìn khoa học thần kinh khách quan và xóa bỏ định kiến đối với sức khỏe tâm thần.',
    learningObjectives: [
      'Nêu vai trò phối hợp giữa vỏ não trước trán và hạch hạnh nhân.',
      'Nhấn mạnh mọi chẩn đoán tâm thần kinh phải do bác sĩ chuyên khoa thực hiện.',
    ],
    keyConcepts: ['Hệ viền não bộ', 'Vỏ não trước trán', 'Điều hòa cảm xúc'],
    verifiedKeyTakeaways: [
      'Sự mất cân bằng giữa tín hiệu báo động cảm xúc và khả năng điều tiết của vỏ trán góp phần gây dao động tâm trạng mạnh.',
      'Trị liệu tâm lý dựa trên bằng chứng giúp củng cố kỹ năng điều tiết cảm xúc theo thời gian.',
    ],
    preferredLessonId: 'les-07-15',
  },

  // dom-08
  {
    videoId: 'CAdVng3-FyM',
    domainId: 'dom-08',
    language: 'vi',
    difficulty: 'discovery',
    titleVi: 'Tâm lý học thuyết phục không ép buộc trong giao tiếp',
    summaryVi: 'Phân tích các nguyên tắc tâm lý học xã hội giúp hiểu cách con người thay đổi thái độ khi cảm thấy tự chủ và được lắng nghe.',
    backgroundVi: 'Liên hệ khái niệm phản kháng tâm lý (psychological reactance) khi bị áp đặt mệnh lệnh trực tiếp.',
    whyWatch: 'Video tiếng Việt rõ ràng, giúp nhận diện cơ chế ảnh hưởng xã hội cả để giao tiếp hiệu quả lẫn phòng tránh bị thao túng.',
    learningObjectives: [
      'Nhận diện phản ứng phản kháng khi quyền tự quyết bị đe dọa.',
      'Phân biệt thuyết phục dựa trên lắng nghe với thủ thuật thao túng cảm xúc.',
    ],
    keyConcepts: ['Phản kháng tâm lý', 'Tự chủ nhận thức', 'Ảnh hưởng xã hội'],
    verifiedKeyTakeaways: [
      'Con người dễ tiếp thu lập luận khi nhận thấy lý do hợp lý và vẫn giữ quyền tự lựa chọn.',
      'Hiểu kỹ thuật thuyết phục giúp người nghe bình tĩnh kiểm chứng thông tin thay vì quyết định vội vàng.',
    ],
    preferredLessonId: 'les-08-14',
  },
  {
    videoId: 'a_4eFB8pPwI',
    domainId: 'dom-08',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Thiên kiến neo giá và kiến trúc lựa chọn trong hành vi tiêu dùng',
    summaryVi: 'Giải thích cách hiệu ứng neo (anchoring), hiệu ứng mồi nhử và khan hiếm giả tác động lên phán đoán giá trị.',
    backgroundVi: 'Phân biệt tư duy Hệ thống 1 phản xạ nhanh và Hệ thống 2 cân nhắc phân tích.',
    whyWatch: 'Những ví dụ đời thường trực quan giúp bạn nhìn thấu các bẫy tâm lý khi ra quyết định hằng ngày.',
    learningObjectives: [
      'Mô tả cách con số đầu tiên tạo điểm neo cho ước lượng giá trị.',
      'Áp dụng thói quen trì hoãn và so sánh giá trị thực trước khi mua sắm.',
    ],
    keyConcepts: ['Thiên kiến neo giá', 'Kiến trúc lựa chọn', 'Ác cảm mất mát'],
    verifiedKeyTakeaways: [
      'Bộ não thường đánh giá lợi ích theo sự chênh lệch tương đối quanh điểm tham chiếu hơn là giá trị tuyệt đối.',
      'Đặt câu hỏi về nhu cầu thực và ngân sách cố định giúp giảm ảnh hưởng của thiên kiến neo.',
    ],
    preferredLessonId: 'les-08-13',
  },

  // dom-09
  {
    videoId: 'ZDRsHBGi8_8',
    domainId: 'dom-09',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Cơ chế sắc tố và cấu trúc tạo màu sắc hiếm ở động vật',
    summaryVi: 'Giải thích vì sao nhiều loài mang màu sắc lạ nhờ đột biến sắc tố melanin hoặc tán xạ cấu trúc vi mô thay vì chất màu xanh.',
    backgroundVi: 'Phân biệt màu hóa học (hấp thụ ánh sáng qua sắc tố) với màu cấu trúc (giao thoa quang học nano).',
    whyWatch: 'Mở rộng hiểu biết về đa dạng di truyền và tiến hóa hình thái trong tự nhiên.',
    learningObjectives: [
      'Phân biệt sắc tố sinh học với màu sắc cấu trúc quang học.',
      'Giải thích cách đột biến lặn biểu hiện màu sắc cá thể hiếm gặp.',
    ],
    keyConcepts: ['Sắc tố melanin', 'Màu cấu trúc', 'Biến dị di truyền'],
    verifiedKeyTakeaways: [
      'Hầu hết màu xanh lam ở chim và bướm không đến từ sắc tố xanh mà từ cấu trúc nano tán xạ ánh sáng.',
      'Biến dị di truyền hiếm tạo lợi thế hoặc bất lợi ngụy trang tùy môi trường chọn lọc tự nhiên.',
    ],
    preferredLessonId: 'les-09-16',
  },
  {
    videoId: 'r1wwtGgnzg4',
    domainId: 'dom-09',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Loài kiến tạo hệ sinh thái: Đập hải ly và thủy văn tự nhiên',
    summaryVi: 'Khảo sát kỹ thuật thủy lợi bản năng của hải ly giúp làm chậm dòng chảy, giữ nước ngầm và phục hồi đa dạng sinh học vùng ngập nước.',
    backgroundVi: 'Hiểu khái niệm loài chủ chốt (keystone species) và kỹ sư hệ sinh thái (ecosystem engineer).',
    whyWatch: 'Kết hợp thú vị giữa sinh thái học tự nhiên và thủy văn công trình.',
    learningObjectives: [
      'Giải thích vai trò giữ nước ngầm và giảm lũ hạ lưu của vùng đất ngập nước.',
      'Nhận diện tác động lan tỏa của một loài kỹ sư hệ sinh thái lên toàn quần xã.',
    ],
    keyConcepts: ['Kỹ sư hệ sinh thái', 'Đất ngập nước', 'Điều tiết dòng chảy'],
    verifiedKeyTakeaways: [
      'Đập thấm nước tự nhiên làm giảm vận tốc đỉnh lũ và tăng độ ẩm đất ven suối trong mùa khô.',
      'Nhiều loài cá, lưỡng cư và chim nước phụ thuộc vào sinh cảnh ao tĩnh do hệ đập tạo ra.',
    ],
    preferredLessonId: 'les-09-12',
    relatedSimulationId: 'sim-34',
  },

  // dom-10
  {
    videoId: 'ij1OCs04vQQ',
    domainId: 'dom-10',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Cơ chế hình thành mắc ma và sự thật về lớp phủ Trái Đất',
    summaryVi: 'Sửa hiểu lầm rằng dưới lớp vỏ là biển dung nham lỏng đồng nhất; thực chất mắc ma chỉ hình thành cục bộ khi giảm áp hoặc thêm nước.',
    backgroundVi: 'Ôn lại cấu trúc các lớp Trái Đất từ vỏ cứng, lớp phủ rắn biến dạng dẻo đến lõi ngoài lỏng.',
    whyWatch: 'Giải thích rõ ràng ba con đường nóng chảy đá trong lớp phủ bằng ngôn ngữ dễ hiểu.',
    learningObjectives: [
      'Phân biệt lớp phủ rắn đối lưu chậm với các túi mắc ma cục bộ.',
      'Nêu 3 nguyên nhân nóng chảy tạo núi lửa (nóng chảy giảm áp, thêm chất bốc, gia nhiệt).',
    ],
    keyConcepts: ['Nóng chảy giảm áp', 'Lớp phủ Trái Đất', 'Đới hút chìm'],
    verifiedKeyTakeaways: [
      'Lớp phủ Trái Đất chủ yếu ở trạng thái rắn nóng biến dạng cực chậm theo thang triệu năm.',
      'Nước giải phóng từ mảng đại dương chìm xuống làm hạ điểm nóng chảy của đá tạo vành đai núi lửa.',
    ],
    preferredLessonId: 'les-10-12',
    relatedSimulationId: 'sim-29',
  },
  {
    videoId: 'bx0glWbuP20',
    domainId: 'dom-10',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Va chạm kiến tạo mảng nâng cao dãy Himalaya và đá trầm tích cổ',
    summaryVi: 'Lý giải vì sao hóa thạch sinh vật biển cổ đại nằm trên đỉnh núi cao nhất thế giới qua lịch sử đóng mở đại dương Tethys.',
    backgroundVi: 'Hiểu cơ chế va chạm lục địa giữa mảng Ấn Độ và mảng Á Âu suốt hàng chục triệu năm.',
    whyWatch: 'Minh chứng sống động cho thuyết kiến tạo mảng bằng chứng cứ địa tầng học ngoài thực địa.',
    learningObjectives: [
      'Giải thích sự hiện diện của hóa thạch biển ở độ cao trên 8.000 mét.',
      'Phân biệt ranh giới hội tụ lục địa lục địa với đới hút chìm đại dương.',
    ],
    keyConcepts: ['Kiến tạo mảng', 'Đại dương Tethys', 'Địa tầng đảo ngược'],
    verifiedKeyTakeaways: [
      'Hai mảng lục địa có khối lượng riêng tương đương nên xô đẩy nén ép đá trầm tích đáy biển lên cao thay vì hút chìm hết.',
      'Hoạt động kiến tạo vẫn tiếp tục nâng dãy Himalaya với tốc độ vài milimet mỗi năm.',
    ],
    preferredLessonId: 'les-10-11',
    relatedSimulationId: 'sim-29',
  },
  {
    videoId: '9-JFgpMIb_I',
    domainId: 'dom-10',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Nguồn nhiệt địa nhiệt trong lòng Trái Đất và khai thác bền vững',
    summaryVi: 'Tìm hiểu hai nguồn sinh nhiệt chính bên trong Trái Đất và cách nhà máy địa nhiệt chuyển hóa hơi nước ngầm thành điện năng.',
    backgroundVi: 'Nhiệt lòng đất bắt nguồn từ nhiệt tồn dư thuở hình thành hành tinh và phân rã đồng vị phóng xạ tự nhiên.',
    whyWatch: 'Nối liền địa vật lý hành tinh với công nghệ năng lượng tái tạo chạy nền 24/7.',
    learningObjectives: [
      'Nêu hai nguồn sinh nhiệt chính bên trong vỏ và lớp phủ Trái Đất.',
      'Giải thích điều kiện địa chất thuận lợi để phát triển điện địa nhiệt.',
    ],
    keyConcepts: ['Phân rã phóng xạ địa chất', 'Gradien địa nhiệt', 'Điện địa nhiệt'],
    verifiedKeyTakeaways: [
      'Nhiệt bên trong Trái Đất chủ yếu do phân rã urani, thori, kali-40 kết hợp với nhiệt nguyên thủy còn lưu lại.',
      'Bơm hoàn trả nước sau khi lấy nhiệt giúp duy trì áp suất tầng chứa địa nhiệt dài hạn.',
    ],
    preferredLessonId: 'les-10-15',
  },

  // dom-11
  {
    videoId: 'y5RqfQvCaBY',
    domainId: 'dom-11',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Các chỉ dấu cổ khí hậu trong lõi băng và trầm tích biển',
    summaryVi: 'Giải thích cách nhà khoa học đo tỷ lệ đồng vị oxy O-18/O-16 và bọt khí cổ bị kẹt trong băng để tái dựng nhiệt độ hàng trăm nghìn năm trước.',
    backgroundVi: 'Liên hệ khối lượng khác nhau của đồng vị nước nặng nhẹ với tốc độ bay hơi và kết tủa tuyết.',
    whyWatch: 'Trả lời thuyết phục câu hỏi: Làm sao nhân loại biết khí hậu quá khứ khi xưa chưa có nhiệt kế.',
    learningObjectives: [
      'Hiểu nguyên lý sử dụng tỷ lệ đồng vị oxy làm nhiệt kế cổ khí hậu.',
      'Biết cách lõi băng Nam Cực lưu giữ mẫu khí quyển cổ trực tiếp.',
    ],
    keyConcepts: ['Lõi băng cổ khí hậu', 'Đồng vị Oxy-18', 'Hồ sơ CO2 lịch sử'],
    verifiedKeyTakeaways: [
      'Bọt khí kẹt trong băng cung cấp mẫu khí quyển cổ trực tiếp trải dài hơn 800.000 năm.',
      'Tỷ lệ đồng vị O-18 và O-16 phản ánh nhiệt độ khí quyển và thể tích băng hà tại thời điểm tuyết rơi.',
    ],
    preferredLessonId: 'les-11-11',
    relatedSimulationId: 'sim-31',
  },
  {
    videoId: 'rL0qEmTRI-I',
    domainId: 'dom-11',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Vì sao sa mạc nóng rát ban ngày nhưng lại lạnh buốt ban đêm',
    summaryVi: 'Phân tích vai trò của hơi nước như khí nhà kính tự nhiên mạnh nhất trong việc giữ bức xạ hồng ngoại vào ban đêm.',
    backgroundVi: 'So sánh nhiệt dung riêng của cát khô với nước và cơ chế hấp thụ hồng ngoại của phân tử H2O.',
    whyWatch: 'Thí nghiệm đơn giản nhưng làm sáng tỏ cơ chế cân bằng bức xạ bề mặt Trái Đất.',
    learningObjectives: [
      'Giải thích hai lý do sa mạc dao động nhiệt ngày đêm lớn: thiếu hơi nước và nhiệt dung cát thấp.',
      'Phân biệt bức xạ Mặt Trời bước sóng ngắn và bức xạ nhiệt bước sóng dài.',
    ],
    keyConcepts: ['Hiệu ứng nhà kính hơi nước', 'Cân bằng bức xạ', 'Nhiệt dung riêng'],
    verifiedKeyTakeaways: [
      'Không khí khô trên sa mạc thiếu hơi nước hấp thụ tia hồng ngoại nên bề mặt phát tán nhiệt thẳng vào vũ trụ về đêm.',
      'Đất ẩm và thảm thực vật chứa nhiều nước có nhiệt dung cao giúp ổn định biên độ nhiệt ngày đêm.',
    ],
    preferredLessonId: 'les-11-12',
    relatedSimulationId: 'sim-32',
  },
  {
    videoId: 'GJrG2AxmD3g',
    domainId: 'dom-11',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Tác động địa chất của con người trong hệ sinh quyển hiện đại',
    summaryVi: 'Tổng hợp bằng chứng khoa học về thay đổi chu trình carbon, sử dụng đất và đa dạng sinh học trên quy mô toàn cầu.',
    backgroundVi: 'Đặt biến đổi hiện đại vào bối cảnh thang thời gian địa chất hàng triệu năm.',
    whyWatch: 'Cho thấy cách các hệ thống tự nhiên liên kết chặt chẽ từ khí quyển đến trầm tích biển.',
    learningObjectives: [
      'Nhận diện dấu ấn đồng vị carbon từ nhiên liệu hóa thạch trong khí quyển.',
      'Hiểu khái niệm giới hạn an toàn của các chu trình sinh địa hóa.',
    ],
    keyConcepts: ['Chu trình carbon', 'Axit hóa đại dương', 'Cân bằng sinh quyển'],
    verifiedKeyTakeaways: [
      'Tốc độ biến đổi nồng độ CO2 công nghiệp diễn ra nhanh hơn nhiều so với các chu kỳ tự nhiên thông thường trong băng hà.',
      'Đại dương hấp thụ một phần CO2 dư thừa dẫn tới giảm độ pH nước mặt và ảnh hưởng sinh vật vỏ vôi.',
    ],
    preferredLessonId: 'les-11-14',
    relatedSimulationId: 'sim-33',
  },

  // dom-12
  {
    videoId: '_y9JuojAIg0',
    domainId: 'dom-12',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Đô thị sơ khai và bình minh của nền văn minh nhân loại',
    summaryVi: 'Tổng hợp phát hiện khảo cổ mới về quá trình chuyển từ săn bắt hái lượm sang định cư nông nghiệp, phân công lao động và tổ chức đô thị.',
    backgroundVi: 'Xem xét các yếu tố khí hậu ổn định thế Toàn Tân và thuần hóa ngũ cốc ở vùng Lưỡi liềm Phì nhiêu.',
    whyWatch: 'Hoạt họa giàu dẫn chứng khảo cổ giúp hình dung bước ngoặt định hình xã hội loài người.',
    learningObjectives: [
      'Lý giải mối liên hệ giữa thặng dư nông nghiệp, chữ viết kế toán và bộ máy nhà nước cổ đại.',
      'Nhận biết vai trò của trao đổi thương mại liên vùng ở các đô thị đầu tiên.',
    ],
    keyConcepts: ['Cách mạng nông nghiệp', 'Đô thị cổ đại', 'Thặng dư lương thực'],
    verifiedKeyTakeaways: [
      'Chữ viết sơ khai ở nhiều nền văn minh phát triển trực tiếp từ nhu cầu ghi sổ thuế, kho thóc và hợp đồng trao đổi.',
      'Quá trình hình thành nhà nước diễn ra đa trung tâm ở Lưỡng Hà, Ai Cập, lưu vực sông Ấn, Hoàng Hà và châu Mỹ.',
    ],
    preferredLessonId: 'les-12-11',
    relatedSimulationId: 'sim-47',
  },
  {
    videoId: 'EQr_eJOFy4Q',
    domainId: 'dom-12',
    language: 'en',
    difficulty: 'deep',
    titleVi: 'Hệ thống kết nối và biến động của các nền văn minh thế giới',
    summaryVi: 'Khảo sát bức tranh rộng về sự hình thành mạng lưới giao thương liên lục địa, trao đổi công nghệ và bài học thích nghi của xã hội loài người.',
    backgroundVi: 'Kết nối mốc thời gian các đế chế cổ đại, Con đường Tơ lụa và bước chuyển công nghiệp cận đại.',
    whyWatch: 'Nguồn tư liệu tổng quan giúp hệ thống hóa lại mạch lịch sử thế giới xuyên suốt nhiều thiên niên kỷ.',
    learningObjectives: [
      'So sánh vai trò địa lý giao thông trong giao lưu tri thức Đông Tây.',
      'Nhận diện các nhân tố dẫn đến hưng thịnh và khủng hoảng của thể chế lớn.',
    ],
    keyConcepts: ['Giao lưu liên lục địa', 'Chu kỳ văn minh', 'Cách mạng công nghiệp'],
    verifiedKeyTakeaways: [
      'Lịch sử thế giới vận động theo mạng lưới tương tác thương mại, công nghệ và dịch bệnh xuyên biên giới.',
      'Khả năng cải tiến thể chế và phân bổ nguồn lực quyết định sức chống chịu trước biến động khí hậu hay kinh tế.',
    ],
    preferredLessonId: 'les-12-13',
    relatedSimulationId: 'sim-47',
  },

  // dom-13
  {
    videoId: '1T1eOD3r0v4',
    domainId: 'dom-13',
    language: 'vi',
    difficulty: 'discovery',
    titleVi: 'Hiện đại hóa quốc phòng và năng lực tự chủ bảo vệ chủ quyền Việt Nam',
    summaryVi: 'Ghi nhận tư liệu báo chí chính thống về diễn tập và triển lãm công nghệ quốc phòng hiện đại phục vụ bảo vệ độc lập, chủ quyền lãnh thổ.',
    backgroundVi: 'Đặt trong bối cảnh lịch sử dựng nước đi đôi với giữ nước xuyên suốt các triều đại Việt Nam.',
    whyWatch: 'Tư liệu tiếng Việt xác thực từ VTV24 về năng lực làm chủ công nghệ quốc phòng hiện nay.',
    learningObjectives: [
      'Hiểu mối liên hệ giữa truyền thống giữ nước lịch sử và tự chủ khoa học công nghệ hiện đại.',
      'Nhận thức trách nhiệm công dân đối với chủ quyền đất nước trên đất liền, vùng trời và Biển Đông.',
    ],
    keyConcepts: ['Chủ quyền quốc gia', 'Truyền thống giữ nước', 'Tự chủ công nghệ'],
    verifiedKeyTakeaways: [
      'Bảo vệ Tổ quốc trong thời đại mới kết hợp chặt chẽ giữa lịch sử hào hùng với làm chủ khoa học kỹ thuật.',
      'Truyền thống kiên cường giữ vững độc lập là sợi chỉ đỏ xuyên suốt lịch sử dân tộc Việt Nam.',
    ],
    preferredLessonId: 'les-13-19',
  },
  {
    videoId: 'uCq-JxMoR8s',
    domainId: 'dom-13',
    language: 'vi',
    difficulty: 'discovery',
    titleVi: 'Chuyển đổi số và hiện đại hóa quản trị xã hội tại Việt Nam',
    summaryVi: 'Phóng sự VTV24 về ứng dụng hạ tầng dữ liệu số vào sắp xếp tổ chức và nâng cao hiệu quả phục vụ người dân.',
    backgroundVi: 'Gắn kết quá trình cải cách hành chính lịch sử của Việt Nam với xu hướng chính phủ số.',
    whyWatch: 'Bổ sung góc nhìn thực tiễn Việt Nam đương đại sau các bài học về lịch sử cải cách hành chính qua các triều đại.',
    learningObjectives: [
      'Nêu được lợi ích của dữ liệu liên thông trong giảm thủ tục hành chính.',
      'Liên hệ tiến trình hiện đại hóa bộ máy nhà nước Việt Nam qua các thời kỳ.',
    ],
    keyConcepts: ['Chuyển đổi số', 'Cải cách hành chính', 'Quản trị công'],
    verifiedKeyTakeaways: [
      'Chuẩn hóa dữ liệu công dân và quy trình điện tử giúp minh bạch hóa dịch vụ công và tiết kiệm thời gian xã hội.',
      'Cải cách tổ chức bộ máy luôn đòi hỏi đồng bộ hóa hạ tầng, quy định pháp lý và năng lực nhân sự.',
    ],
    preferredLessonId: 'les-13-20',
  },

  // dom-14
  {
    videoId: 'bgifRcFiWgs',
    domainId: 'dom-14',
    language: 'vi',
    difficulty: 'discovery',
    titleVi: 'Địa lý tài nguyên đất hiếm và vị trí chiến lược Đông Nam Á',
    summaryVi: 'Bản tin phân tích phân bố tài nguyên đất hiếm tại Đông Nam Á và tác động tới chuỗi cung ứng công nghiệp xanh toàn cầu.',
    backgroundVi: 'Đất hiếm gồm 17 nguyên tố dùng sản xuất nam châm vĩnh cửu cho động cơ điện và tuabin gió.',
    whyWatch: 'Video tiếng Việt cập nhật, nối kiến thức địa lý khoáng sản tự nhiên với địa kinh tế khu vực.',
    learningObjectives: [
      'Hiểu vì sao địa chất mỏ đất hiếm không đều dẫn tới phụ thuộc chuỗi tinh luyện.',
      'Nhận diện vai trò kinh tế hàng hải và tài nguyên của khu vực Đông Nam Á.',
    ],
    keyConcepts: ['Đất hiếm', 'Địa lý tài nguyên', 'Chuỗi cung ứng khoáng sản'],
    verifiedKeyTakeaways: [
      'Trữ lượng mỏ tự nhiên mới chỉ là bước đầu; năng lực tinh luyện sạch mới quyết định giá trị gia tăng.',
      'Khai thác tài nguyên luôn đòi hỏi cân bằng chặt chẽ giữa lợi ích kinh tế và bảo vệ môi trường sinh thái.',
    ],
    preferredLessonId: 'les-14-16',
  },
  {
    videoId: 'gLkbK8h_9fc',
    domainId: 'dom-14',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Địa lý tự nhiên và kỹ thuật đường hầm xuyên eo biển Manche',
    summaryVi: 'Khảo sát địa tầng đá phấn (chalk marl) dưới đáy biển giúp đào tuyến đường sắt nối liền đảo Anh với lục địa châu Âu.',
    backgroundVi: 'Cần nắm mối liên hệ giữa cấu trúc địa chất đáy biển nông và hành lang vận tải chiến lược.',
    whyWatch: 'Cho thấy cách điều kiện địa lý tự nhiên trực tiếp định hình hạ tầng giao thông liên quốc gia.',
    learningObjectives: [
      'Giải thích vì sao lớp đá phấn không thấm nước thuận lợi cho khoan hầm biển.',
      'Phân tích ý nghĩa địa kinh tế của tuyến nối trực tiếp đảo và lục địa.',
    ],
    keyConcepts: ['Địa tầng đá phấn', 'Eo biển hàng hải', 'Hành lang giao thông'],
    verifiedKeyTakeaways: [
      'Khảo sát địa chất chính xác quyết định chọn tuyến đường hầm an toàn và chống thấm áp lực nước biển.',
      'Các công trình kết nối qua eo biển làm thay đổi căn bản thời gian vận chuyển hàng hóa và hành khách liên vùng.',
    ],
    preferredLessonId: 'les-14-14',
  },

  // dom-15
  {
    videoId: 'tRJOvFZcJhs',
    domainId: 'dom-15',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Chữ hình nêm (Cuneiform) và sự tiến hóa từ ký hiệu sang ngữ âm',
    summaryVi: 'Khám phá quá trình chữ viết Lưỡng Hà chuyển từ hình vẽ tượng hình vật phẩm sang hệ ký tự ghi âm tiết dùng cho nhiều ngôn ngữ.',
    backgroundVi: 'Phân biệt hệ chữ biểu ý (logographic), chữ ghi âm tiết (syllabary) và bảng chữ cái âm vị (alphabet).',
    whyWatch: 'Nghiên cứu ngôn ngữ học lịch sử mạch lạc, bóc tách cách chữ viết truyền qua ranh giới văn hóa.',
    learningObjectives: [
      'Hiểu nguyên tắc vay mượn ký tự theo giá trị âm thanh (rebus principle).',
      'Phân biệt chữ hình nêm Sumer với bảng chữ cái Phoenicia sau này.',
    ],
    keyConcepts: ['Chữ hình nêm', 'Nguyên tắc ghi âm Rebus', 'Văn tự cổ'],
    verifiedKeyTakeaways: [
      'Một hệ chữ viết có thể được thích nghi để ghi các ngôn ngữ hoàn toàn khác họ như tiếng Akkad.',
      'Cách viết nhanh bằng bút sậy vạt cạnh trên đất sét tạo nên nét hình nêm đặc trưng thay thế nét cong ban đầu.',
    ],
    preferredLessonId: 'les-15-11',
  },
  {
    videoId: 'gAWZdQLUR78',
    domainId: 'dom-15',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Đặc điểm văn tự Abugida và lịch sử chữ viết Đông Nam Á',
    summaryVi: 'Giải thích cơ chế nguyên âm mặc định gắn với phụ âm gốc trong nhóm chữ viết nguồn gốc Ấn Độ phổ biến khắp Đông Nam Á.',
    backgroundVi: 'So sánh cách ký hiệu nguyên âm trong chữ Latin (Alphabet) với chữ Thái, Khmer, Miến Điện và Chăm.',
    whyWatch: 'Giúp người học Việt Nam hiểu bức tranh đa dạng văn tự láng giềng trong không gian văn hóa khu vực.',
    learningObjectives: [
      'Định nghĩa hệ chữ Abugida và dấu phụ biến đổi nguyên âm.',
      'Nhận diện mối liên hệ lịch sử văn hóa giữa chữ viết Đông Nam Á với chữ Brahmi cổ.',
    ],
    keyConcepts: ['Hệ chữ Abugida', 'Giao lưu văn hóa Đông Nam Á', 'Ngôn ngữ học so sánh'],
    verifiedKeyTakeaways: [
      'Trong hệ chữ Abugida, mỗi phụ âm mang sẵn một nguyên âm mặc định và dùng dấu phụ quanh chữ để đổi sang nguyên âm khác.',
      'Con đường giao thương biển Ấn Độ Dương lan tỏa mô hình chữ viết sang nhiều cộng đồng Đông Nam Á từ thế kỷ đầu Công nguyên.',
    ],
    preferredLessonId: 'les-15-13',
  },
  {
    videoId: 'EY-kFDKNTrI',
    domainId: 'dom-15',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Di sản văn hóa phi vật thể du mục theo mùa (UNESCO)',
    summaryVi: 'Tư liệu UNESCO giới thiệu tập quán chăn thả di chuyển đàn gia súc theo mùa thích nghi nhịp sinh thái vùng núi và đồng cỏ.',
    backgroundVi: 'Khái niệm văn hóa phi vật thể gắn kết tri thức bản địa về khí hậu, cỏ tự nhiên và quản lý tài nguyên cộng đồng.',
    whyWatch: 'Nguồn tư liệu chuẩn xác từ UNESCO về cách cộng đồng gìn giữ tri thức sinh thái truyền thống.',
    learningObjectives: [
      'Hiểu giá trị của tri thức bản địa trong sử dụng bền vững đồng cỏ theo mùa.',
      'Phân biệt di sản vật thể với di sản văn hóa phi vật thể được truyền dạy qua thế hệ.',
    ],
    keyConcepts: ['Di sản phi vật thể', 'Tri thức bản địa', 'Thích nghi sinh thái'],
    verifiedKeyTakeaways: [
      'Tập quán chăn thả luân phiên theo cao độ cho phép thảm thực vật phục hồi tự nhiên sau mùa nắng hoặc mùa đông.',
      'Di sản phi vật thể tồn tại qua thực hành cộng đồng sống động chứ không tách rời đời sống mưu sinh.',
    ],
    preferredLessonId: 'les-15-16',
  },

  // dom-16
  {
    videoId: 'PXuQ5ZEBfTA',
    domainId: 'dom-16',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Vai trò thể chế minh bạch giúp chuyển tài nguyên thành tăng trưởng',
    summaryVi: 'Nghiên cứu trường hợp kinh tế học phát triển về quản trị nguồn thu khoáng sản, đầu tư y tế giáo dục và tránh lời nguyền tài nguyên.',
    backgroundVi: 'Khái niệm thể chế kinh tế dung hợp (inclusive institutions) và quỹ ổn định tài khóa.',
    whyWatch: 'Dữ liệu thực tế giải đáp câu hỏi tại sao hai nước cùng giàu tài nguyên lại có quỹ đạo thu nhập khác hẳn nhau.',
    learningObjectives: [
      'Giải thích khái niệm lời nguyền tài nguyên (resource curse) và bệnh Hà Lan.',
      'Nêu vai trò của pháp quyền và đầu tư vốn con người trong tăng trưởng dài hạn.',
    ],
    keyConcepts: ['Thể chế kinh tế', 'Lời nguyền tài nguyên', 'Vốn con người'],
    verifiedKeyTakeaways: [
      'Khoáng sản chỉ tạo phát triển bền vững khi nguồn thu được tái đầu tư vào hạ tầng, giáo dục và thể chế kiểm soát tham nhũng.',
      'Đa dạng hóa cơ cấu xuất khẩu giảm rủi ro phụ thuộc biến động giá hàng hóa thô.',
    ],
    preferredLessonId: 'les-16-14',
    relatedSimulationId: 'sim-50',
  },
  {
    videoId: 'hIOW2HKgzPk',
    domainId: 'dom-16',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Cấu trúc chi phí biên, chuỗi cung ứng và lạm phát giá thực phẩm',
    summaryVi: 'Phân tích tác động của chi phí nhân công, nguyên liệu đầu vào, năng lượng và năng lực định giá lên mặt bằng giá tiêu dùng.',
    backgroundVi: 'Phân biệt lạm phát cầu kéo và lạm phát chi phí đẩy trong kinh tế vĩ mô.',
    whyWatch: 'Lấy ví dụ siêu gần gũi từ hóa đơn ăn uống hằng ngày để minh họa động lực kinh tế vi mô và lạm phát.',
    learningObjectives: [
      'Phân biệt biến động giá tương đối của một mặt hàng với lạm phát chung.',
      'Hiểu cách chi phí vận tải và tiền lương tác động vào giá bán lẻ.',
    ],
    keyConcepts: ['Lạm phát chi phí đẩy', 'Biên lợi nhuận', 'Độ co giãn cầu'],
    verifiedKeyTakeaways: [
      'Khi chi phí đầu vào tăng đồng loạt, doanh nghiệp chỉ chuyển hết sang giá bán nếu độ co giãn cầu của khách hàng thấp.',
      'Năng suất lao động tăng là yếu tố then chốt giúp tiền lương thực tăng mà không đẩy giá cả leo thang tương ứng.',
    ],
    preferredLessonId: 'les-16-12',
    relatedSimulationId: 'sim-49',
  },

  // dom-17
  {
    videoId: 'r_pi976OD0A',
    domainId: 'dom-17',
    language: 'vi',
    difficulty: 'discovery',
    titleVi: 'Quản trị rủi ro và tâm lý đầu tư dài hạn khi thị trường biến động',
    summaryVi: 'Phân tích nguyên tắc phân bổ tài sản, giữ quỹ dự phòng tiền mặt và tránh bán tháo theo cảm xúc khi tài sản tài chính giảm giá.',
    backgroundVi: 'Nội dung mang tính giáo dục tài chính phổ thông, không phải khuyến nghị mua bán cổ phiếu hay tài sản cụ thể.',
    whyWatch: 'Giải thích bình tĩnh bằng tiếng Việt giúp người mới hiểu mối quan hệ giữa kỳ vọng lợi nhuận, biến động ngắn hạn và kỳ hạn đầu tư.',
    learningObjectives: [
      'Phân biệt biến động thị trường ngắn hạn với mất vốn vĩnh viễn do đòn bẩy quá mức.',
      'Hiểu vai trò của quỹ dự phòng khẩn cấp trước khi cân nhắc đầu tư.',
    ],
    keyConcepts: ['Quản trị rủi ro', 'Đa dạng hóa danh mục', 'Kỷ luật tài chính'],
    verifiedKeyTakeaways: [
      'Không sử dụng tiền cần dùng trong ngắn hạn hoặc tiền vay đòn bẩy cao cho các tài sản có biên độ dao động mạnh.',
      'Kế hoạch phân bổ tài sản rõ ràng giúp giảm sai lầm do hoảng loạn hoặc hưng phấn đám đông.',
    ],
    preferredLessonId: 'les-17-12',
    relatedSimulationId: 'sim-52',
  },
  {
    videoId: 'PJPhR58LBYA',
    domainId: 'dom-17',
    language: 'vi',
    difficulty: 'discovery',
    titleVi: 'Nguyên tắc quản lý chi tiêu cá nhân và kiểm soát lạm phát lối sống',
    summaryVi: 'Trình bày phương pháp lập ngân sách chủ động, phân biệt nhu cầu thiết yếu với mong muốn tức thời và duy trì tỷ lệ tiết kiệm đều đặn.',
    backgroundVi: 'Liên hệ nguyên tắc chi tiêu với bài toán tích lũy tài sản ròng dài hạn và phòng ngừa nợ tiêu dùng lãi cao.',
    whyWatch: 'Thực tế, dễ áp dụng ngay trên sổ chi tiêu cá nhân mà không cổ vũ làm giàu nhanh.',
    learningObjectives: [
      'Nhận diện hiện tượng lạm phát lối sống khi thu nhập tăng lên.',
      'Xây dựng nguyên tắc theo dõi dòng tiền vào ra hằng tháng.',
    ],
    keyConcepts: ['Ngân sách cá nhân', 'Lạm phát lối sống', 'Tỷ lệ tiết kiệm'],
    verifiedKeyTakeaways: [
      'Khoản tiết kiệm nên được trích lập ngay khi nhận thu nhập thay vì đợi cuối tháng còn dư mới để dành.',
      'Phân tích chi phí sử dụng thực tế giúp tránh tiêu tiền vào các khoản đăng ký định kỳ ít dùng.',
    ],
    preferredLessonId: 'les-17-11',
    relatedSimulationId: 'sim-54',
  },
  {
    videoId: '2Tb9BRdOEc4',
    domainId: 'dom-17',
    language: 'vi',
    difficulty: 'discovery',
    titleVi: 'Ba góc nhìn nền tảng về thu nhập, tài sản sinh lời và thời gian',
    summaryVi: 'Hệ thống hóa khung tư duy tài chính cá nhân xoay quanh việc nâng cao thu nhập chủ động, kiểm soát chi phí và tích lũy dài hạn.',
    backgroundVi: 'Kết hợp công thức lãi kép với quản trị rủi ro cá nhân trong từng giai đoạn cuộc đời.',
    whyWatch: 'Video tiếng Việt giúp xâu chuỗi mục tiêu tiết kiệm, quỹ khẩn cấp và giá trị thời gian của tiền.',
    learningObjectives: [
      'Cân đối giữa đầu tư nâng cao kỹ năng nghề nghiệp với tích lũy tài chính.',
      'Hiểu giá trị thời gian của tiền và chi phí cơ hội.',
    ],
    keyConcepts: ['Thu nhập chủ động', 'Giá trị thời gian của tiền', 'Chi phí cơ hội'],
    verifiedKeyTakeaways: [
      'Ở giai đoạn mới đi làm, đầu tư vào năng lực nghề nghiệp thường tạo tăng trưởng dòng tiền lớn hơn đầu cơ ngắn hạn.',
      'Kiến thức tài chính cá nhân giúp bạn đưa ra quyết định độc lập phù hợp với khẩu vị rủi ro của bản thân.',
    ],
    preferredLessonId: 'les-17-13',
    relatedSimulationId: 'sim-52',
  },

  // dom-18
  {
    videoId: '9Q9WAe_aqPs',
    domainId: 'dom-18',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Phân tích cơ chế bầu cử gián tiếp và đại diện đa số',
    summaryVi: 'Tìm hiểu lịch sử thiết kế mô hình đại cử tri, cơ chế thắng toàn bộ theo bang và các tranh luận cải cách công bằng đại diện.',
    backgroundVi: 'Phân biệt bầu cử phổ thông trực tiếp (popular vote) với hệ thống đại biểu theo khu vực.',
    whyWatch: 'Trình bày trung lập, rõ ràng cách quy tắc bỏ phiếu ảnh hưởng trực tiếp tới kết quả chính trị.',
    learningObjectives: [
      'So sánh ưu nhược điểm của mô hình phổ thông trực tiếp và mô hình đại biểu vùng.',
      'Hiểu định lý bất khả thi Arrow ở mức cơ bản trong lý thuyết lựa chọn xã hội.',
    ],
    keyConcepts: ['Hệ thống bầu cử', 'Đại diện khu vực', 'Thể chế lập hiến'],
    verifiedKeyTakeaways: [
      'Quy tắc đếm phiếu (đa số tương đối, hai vòng hay tỷ lệ) định hình cấu trúc đảng phái và chiến lược vận động.',
      'Thiết kế thể chế luôn là sự cân bằng giữa quyền đại diện đa số dân cư và bảo vệ tiếng nói địa phương.',
    ],
    preferredLessonId: 'les-18-13',
  },
  {
    videoId: 'oJXxCfwkb-o',
    domainId: 'dom-18',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Kỹ thuật phân chia khu vực bầu cử (Gerrymandering) và minh bạch pháp lý',
    summaryVi: 'Minh họa hai kỹ thuật chia ranh giới địa lý ("nhồi" và "xé lẻ") làm sai lệch tỷ lệ ghế đại diện so với tổng số phiếu phổ thông.',
    backgroundVi: 'Cần nắm vai trò tòa án và ủy ban độc lập trong kiểm soát tính công bằng của quy trình bầu cử.',
    whyWatch: 'Ví dụ hình học sắc nét cho thấy luật thủ tục và bản đồ hành chính quan trọng ra sao trong quản trị công.',
    learningObjectives: [
      'Phân biệt hiện tượng chia khu vực thiên lệch (cracking và packing).',
      'Nêu các giải pháp thể chế như ủy ban phân khu độc lập để tăng tính đại diện.',
    ],
    keyConcepts: ['Phân khu bầu cử', 'Kiểm soát quyền lực', 'Minh bạch thể chế'],
    verifiedKeyTakeaways: [
      'Cùng một phân bố cử tri nhưng vẽ lại đường ranh giới khu vực bầu cử có thể đảo ngược hoàn toàn số ghế giành được.',
      'Các chỉ số toán học hình học và hội đồng độc lập ngày càng được dùng để phát hiện thiên lệch phân khu.',
    ],
    preferredLessonId: 'les-18-14',
  },

  // dom-19
  {
    videoId: '8wDha-G35KA',
    domainId: 'dom-19',
    language: 'en',
    difficulty: 'deep',
    titleVi: 'Giới hạn của thuyết tất định và khả năng dự báo trong khoa học',
    summaryVi: 'Thảo luận giữa tất định luận Laplace, bất định lượng tử và hệ hỗn loạn nhạy cảm điều kiện ban đầu trong triết học khoa học.',
    backgroundVi: 'Phân biệt thuyết tất định vật lý lý thuyết với khả năng tính toán dự báo thực tế.',
    whyWatch: 'Cầu nối súc tích giữa vật lý hiện đại, toán học hỗn loạn và triết học nhận thức.',
    learningObjectives: [
      'Phân biệt tính tất định của phương trình với tính khả dự (predictability).',
      'Nêu vai trò của giới hạn đo lường hữu hạn trong các hệ động lực phi tuyến.',
    ],
    keyConcepts: ['Thuyết tất định', 'Hệ hỗn loạn', 'Triết học khoa học'],
    verifiedKeyTakeaways: [
      'Ngay cả trong hệ cơ học hoàn toàn tất định, sai số đo lường cực nhỏ vẫn khuếch đại theo cấp số nhân khiến dự báo dài hạn bất khả thi.',
      'Phân biệt rạch ròi giữa điều khoa học đã kiểm chứng, giả thuyết mô hình và câu hỏi siêu hình còn mở.',
    ],
    preferredLessonId: 'les-19-13',
  },
  {
    videoId: 'vWC_NUjt5Gk',
    domainId: 'dom-19',
    language: 'vi',
    difficulty: 'discovery',
    titleVi: 'Nhận diện giới hạn tri thức và bẫy tự tin thái quá (Dunning-Kruger)',
    summaryVi: 'Bàn luận bằng tiếng Việt về tầm quan trọng của khiêm tốn nhận thức (epistemic humility) và khả năng phân biệt điều mình biết với điều mình chưa biết.',
    backgroundVi: 'Liên hệ thái độ học hỏi trọn đời với phương pháp phản biện Socratic trong triết học.',
    whyWatch: 'Video ngắn gọn, dễ tiếp cận, thúc đẩy thói quen kiểm chứng đa nguồn thay vì vội khẳng định.',
    learningObjectives: [
      'Giải thích khái niệm vùng mù nhận thức khi mới tìm hiểu một lĩnh vực phức tạp.',
      'Thực hành phân loại mức độ chắc chắn của thông tin trước khi chia sẻ.',
    ],
    keyConcepts: ['Khiêm tốn nhận thức', 'Tư duy phản biện', 'Phản biện Socratic'],
    verifiedKeyTakeaways: [
      'Người hiểu sâu một lĩnh vực thường nhận rõ giới hạn điều kiện áp dụng hơn người chỉ mới nắm vài khái niệm bề mặt.',
      'Đặt câu hỏi kiểm tra giả định nền giúp giảm rủi ro sai lầm nhận thức.',
    ],
    preferredLessonId: 'les-19-14',
  },

  // dom-20
  {
    videoId: 'NDgS__J1U-M',
    domainId: 'dom-20',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Bài học thực tế từ lỗi cấu hình khóa bí mật TLS trong bảo mật web',
    summaryVi: 'Computerphile phân tích rủi ro bảo mật khi khóa riêng mật mã bị lộ hoặc sinh thiếu ngẫu nhiên trong giao thức HTTPS/TLS.',
    backgroundVi: 'Hiểu nguyên lý mã hóa khóa bất đối xứng (public/private key) và bắt tay xác thực chứng chỉ.',
    whyWatch: 'Chứng minh rằng thuật toán toán học mạnh đến đâu vẫn dễ sụp đổ nếu khâu sinh số ngẫu nhiên hoặc quản lý khóa cẩu thả.',
    learningObjectives: [
      'Hiểu vai trò của khóa bí mật máy chủ trong xác thực danh tính TLS.',
      'Giải thích tầm quan trọng của nguồn entropy tốt khi tạo khóa mật mã.',
    ],
    keyConcepts: ['Giao thức TLS', 'Quản lý khóa bí mật', 'Entropy mật mã'],
    verifiedKeyTakeaways: [
      'Chứng chỉ số gắn danh tính tên miền với khóa công khai thông qua chữ ký của tổ chức cấp chứng chỉ (CA).',
      'Khóa bí mật rò rỉ cho phép kẻ tấn công giả mạo máy chủ nên phải thu hồi chứng chỉ ngay lập tức.',
    ],
    preferredLessonId: 'les-20-12',
    relatedSimulationId: 'sim-57',
  },
  {
    videoId: '2EJh6l_JXss',
    domainId: 'dom-20',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Toán học mật mã đằng sau bảo mật dữ liệu ngân hàng và Internet',
    summaryVi: 'Giải thích trực giác về hàm một chiều, phép chia lấy dư đồng dư (modular arithmetic) và độ phức tạp phân tích thừa số nguyên tố.',
    backgroundVi: 'Phân biệt bài toán dễ theo chiều thuận (nhân hai số nguyên tố lớn) với khó theo chiều ngược.',
    whyWatch: 'Biến khái niệm số học đồng dư thành câu chuyện bảo mật chạm vào mọi giao dịch trực tuyến.',
    learningObjectives: [
      'Giải thích khái niệm hàm một chiều cửa sập trong mật mã khóa công khai.',
      'Nêu lý do các chuẩn hiện đại tăng độ dài khóa để chống tấn công brute-force.',
    ],
    keyConcepts: ['Số học đồng dư', 'Mật mã khóa công khai', 'Hàm một chiều'],
    verifiedKeyTakeaways: [
      'An toàn giao dịch web hiện đại dựa trên sự chênh lệch chi phí tính toán khổng lồ giữa mã hóa và phá mã không có khóa.',
      'Các chuẩn mật mã hậu lượng tử đang được nghiên cứu để sẵn sàng cho thế hệ máy tính tương lai.',
    ],
    preferredLessonId: 'les-20-12',
    relatedSimulationId: 'sim-57',
  },
  {
    videoId: 'NIg8sV88qcE',
    domainId: 'dom-20',
    language: 'vi',
    difficulty: 'discovery',
    titleVi: 'Phòng chống mã độc và an toàn không gian mạng tại Việt Nam',
    summaryVi: 'Phóng sự VTV24 cảnh báo phương thức phát tán mã độc qua liên kết giả mạo, tệp đính kèm độc hại và biện pháp phòng vệ cá nhân.',
    backgroundVi: 'Kết nối kiến thức về tên miền, chứng chỉ HTTPS và kỹ thuật lừa đảo kỹ nghệ xã hội (phishing).',
    whyWatch: 'Bổ sung kiến thức an ninh mạng thiết thực bằng tiếng Việt cho người dùng điện thoại và máy tính hằng ngày.',
    learningObjectives: [
      'Nhận diện dấu hiệu đường dẫn giả mạo tên miền và yêu cầu cấp quyền đáng ngờ.',
      'Áp dụng xác thực hai lớp (2FA) và nguyên tắc không cài tệp không rõ nguồn.',
    ],
    keyConcepts: ['An toàn không gian mạng', 'Lừa đảo Phishing', 'Xác thực đa yếu tố'],
    verifiedKeyTakeaways: [
      'Phần lớn sự cố mất tài khoản cá nhân xuất phát từ lừa đảo kỹ nghệ xã hội chứ không phải phá mã TLS trực tiếp.',
      'Kiểm tra kỹ tên miền gốc trên thanh địa chỉ và bật khóa bảo mật hai lớp giúp chặn phần lớn nguy cơ đánh cắp phiên đăng nhập.',
    ],
    preferredLessonId: 'les-20-15',
  },

  // dom-21
  {
    videoId: 'GlYgs6v2YfU',
    domainId: 'dom-21',
    language: 'en',
    difficulty: 'deep',
    titleVi: 'Cross-Entropy: Từ lý thuyết thông tin đến hàm mất mát trong AI',
    summaryVi: '3Blue1Brown minh họa cách độ dài mã tối ưu theo xác suất dự đoán liên hệ trực tiếp tới hàm mất mát Cross-Entropy huấn luyện mô hình ngôn ngữ.',
    backgroundVi: 'Ôn lại khái niệm xác suất có điều kiện, logarit cơ số 2 (bit thông tin) và hàm softmax.',
    whyWatch: 'Giải đáp tận gốc tại sao các mạng nơ-ron phân loại và LLM lại tối ưu hàm Cross-Entropy thay vì sai số bình phương.',
    learningObjectives: [
      'Hiểu ý nghĩa bit bất ngờ (surprisal) -log2(p) của một sự kiện.',
      'Giải thích mối liên hệ giữa phân kỳ KL, entropy thông tin và mục tiêu huấn luyện AI.',
    ],
    keyConcepts: ['Entropy thông tin', 'Hàm mất mát Cross-Entropy', 'Phân kỳ KL'],
    verifiedKeyTakeaways: [
      'Entropy là số bit trung bình tối thiểu để mã hóa tin nhắn khi biết phân phối xác suất đúng.',
      'Giảm thiểu Cross-Entropy ép phân phối xác suất do mô hình AI dự đoán tiến sát phân phối dữ liệu thực.',
    ],
    preferredLessonId: 'les-21-13',
    relatedSimulationId: 'sim-58',
  },
  {
    videoId: 'qbsb9DpdZ6s',
    domainId: 'dom-21',
    language: 'en',
    difficulty: 'deep',
    titleVi: 'Nén dữ liệu dự đoán và bản chất mô hình ngôn ngữ AI',
    summaryVi: 'Khám phá mối tương đương toán học giữa khả năng dự đoán từ tiếp theo của AI với thuật toán nén dữ liệu không mất mát.',
    backgroundVi: 'Hiểu khái niệm nén dữ liệu thống kê (arithmetic coding) dựa trên xác suất ngữ cảnh.',
    whyWatch: 'Đưa ra góc nhìn sâu sắc vượt ra ngoài sự thổi phồng: dự đoán tốt tương đương nắm bắt được cấu trúc quy luật dữ liệu.',
    learningObjectives: [
      'Giải thích tại sao dự đoán xác suất tốt cho phép nén tệp dữ liệu nhỏ hơn.',
      'Nhận diện giới hạn của học thống kê khi thiếu hiểu biết nhân quả thực thế.',
    ],
    keyConcepts: ['Nén dữ liệu', 'Dự đoán token', 'Học thống kê'],
    verifiedKeyTakeaways: [
      'Một bộ dự đoán phân phối xác suất chuẩn xác có thể dùng trực tiếp để nén dữ liệu đạt sát giới hạn entropy Shannon.',
      'AI tối ưu hóa dự đoán phân phối thống kê không đồng nghĩa với có ý thức hay đảm bảo không bịa đặt dữ kiện.',
    ],
    preferredLessonId: 'les-21-14',
    relatedSimulationId: 'sim-56',
  },

  // dom-22
  {
    videoId: 'rj-G_gmFWtE',
    domainId: 'dom-22',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Kỹ thuật lưới truyền tải điện cao thế và hình dạng cột tháp',
    summaryVi: 'Giải thích bài toán cơ học kết cấu, khoảng cách cách điện không khí và lý do truyền tải điện ở điện áp rất cao giảm hao phí nhiệt.',
    backgroundVi: 'Nhớ công thức hao phí truyền tải tỷ lệ nghịch với bình phương điện áp (P_loss = I^2 * R = (P/U)^2 * R).',
    whyWatch: 'Biến những hàng cột điện dọc đường trở thành bài học trực quan về kỹ thuật điện và kết cấu thép.',
    learningObjectives: [
      'Chứng minh vì sao tăng điện áp giúp giảm dòng điện và giảm tỏa nhiệt trên dây dẫn.',
      'Hiểu vai trò của chuỗi sứ cách điện và dây chống sét trên đỉnh cột.',
    ],
    keyConcepts: ['Truyền tải cao thế', 'Hao phí Joule', 'Cách điện không khí'],
    verifiedKeyTakeaways: [
      'Tăng điện áp truyền tải lên gấp 10 lần giúp giảm tổn hao nhiệt Joule trên đường dây tới 100 lần với cùng công suất.',
      'Mỗi kiểu tháp điện được thiết kế cân bằng giữa tải trọng gió, sức căng dây dẫn khi rẽ góc và chi phí nền móng.',
    ],
    preferredLessonId: 'les-22-12',
  },
  {
    videoId: 'DWLcmq_DiaA',
    domainId: 'dom-22',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Kỹ thuật gia cố đập thủy điện và kiểm soát áp lực thấm nền đá',
    summaryVi: 'Phân tích nguyên nhân xói ngầm nền đập và giải pháp xây tường chắn thấm bê tông kết hợp cảm biến quan trắc công trình lớn.',
    backgroundVi: 'Hiểu khái niệm áp suất thủy tĩnh theo độ sâu và ứng suất cắt do dòng thấm dưới móng đập.',
    whyWatch: 'Cho thấy tư duy quản trị rủi ro và hệ số an toàn trong kỹ thuật xây dựng dân dụng.',
    learningObjectives: [
      'Giải thích nguy cơ xói ngầm (piping) dưới nền móng công trình thủy lợi.',
      'Nêu nguyên lý hoạt động của tường chống thấm và hành lang tiêu áp.',
    ],
    keyConcepts: ['Áp suất thủy tĩnh', 'Chống thấm nền đập', 'An toàn công trình'],
    verifiedKeyTakeaways: [
      'Dòng nước ngầm chênh lệch áp suất cao có thể cuốn trôi dần hạt đất mịn dưới móng đập nếu không được kiểm soát.',
      'Kỹ sư vừa phải chặn dòng thấm mất kiểm soát vừa bố trí hệ thống thoát nước giảm áp đẩy nổi lên đáy đập.',
    ],
    preferredLessonId: 'les-22-13',
    relatedSimulationId: 'sim-59',
  },
  {
    videoId: 'VzZQz0cOMsc',
    domainId: 'dom-22',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Kỹ thuật mạch nguồn xung và sự khác biệt giữa bộ sạc an toàn và kém chuẩn',
    summaryVi: 'Mổ xẻ cấu tạo biến áp cách ly cao tần, tụ lọc và bán dẫn công suất bên trong bộ sạc điện thoại nhỏ gọn hiện đại.',
    backgroundVi: 'Phân biệt nguồn biến áp sắt từ cồng kềnh với bộ nguồn chuyển mạch tần số cao (SMPS) và GaN.',
    whyWatch: 'Kiến thức điện tử ứng dụng thiết thực giúp hiểu lý do cách ly điện áp lưới 220V và bảo vệ quá áp.',
    learningObjectives: [
      'Hiểu vì sao tăng tần số đóng cắt giúp thu nhỏ kích thước cuộn biến áp.',
      'Nhận diện tầm quan trọng của khe hở cách ly sơ cấp thứ cấp cho an toàn điện.',
    ],
    keyConcepts: ['Nguồn chuyển mạch SMPS', 'Cách ly điện áp', 'Bán dẫn công suất GaN'],
    verifiedKeyTakeaways: [
      'Tăng tần số đóng cắt lên hàng trăm kilohertz cho phép truyền cùng công suất qua lõi biến áp nhỏ hơn rất nhiều.',
      'Bộ sạc đạt chuẩn phải đảm bảo khoảng cách cách ly vật lý đủ lớn giữa phía điện lưới cao áp và cổng USB.',
    ],
    preferredLessonId: 'les-22-14',
    relatedSimulationId: 'sim-15',
  },

  // dom-23
  {
    videoId: 'UiPJbxryrkU',
    domainId: 'dom-23',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Hình học dây xích ngược (Catenary) trong kiến trúc Sagrada Familia',
    summaryVi: 'Khám phá cách kiến trúc sư Antoni Gaudi dùng mô hình dây treo chịu kéo làm chuẩn cho kết cấu cột nghiêng và vòm nén bằng đá.',
    backgroundVi: 'Khi lộn ngược đường cong dây xích treo chịu kéo thuần túy, ta thu được vòm chịu nén thuần túy không sinh mô men uốn.',
    whyWatch: 'Điểm giao thoa tuyệt đẹp giữa mỹ học điêu khắc tự nhiên với cơ học kết cấu chính xác.',
    learningObjectives: [
      'Phân biệt vòm tròn cổ điển với đường cong dây xích catenary tối ưu chịu nén.',
      'Hiểu cách phân nhánh cột giống thân cây giúp dẫn tải trọng mái xuống móng.',
    ],
    keyConcepts: ['Đường cong Catenary', 'Kết cấu chịu nén', 'Kiến trúc hữu cơ'],
    verifiedKeyTakeaways: [
      'Đường cong dây xích lộn ngược truyền toàn bộ tải trọng dọc theo trục vòm nên vật liệu đá chịu nén phát huy tối đa độ bền.',
      'Kết cấu cột nghiêng theo đường truyền lực loại bỏ nhu cầu xây vòm bay phụ trợ bên ngoài.',
    ],
    preferredLessonId: 'les-23-13',
    relatedSimulationId: 'sim-59',
  },
  {
    videoId: 'Zmt2DGUYLdg',
    domainId: 'dom-23',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Hình học đối xứng trong nghệ thuật ghép gốm Zellij truyền thống',
    summaryVi: 'Tư liệu UNESCO ghi lại kỹ nghệ cắt tay hàng trăm mảnh gốm tráng men khớp khít thành hoa văn đối xứng phẳng phức tạp.',
    backgroundVi: 'Liên kết khái niệm lát mặt phẳng (tessellation) và nhóm đối xứng quay trong toán học hình học.',
    whyWatch: 'Thấy rõ sự gặp gỡ giữa thủ công mỹ nghệ truyền thống với toán học lát gạch phi tuần hoàn và đối xứng.',
    learningObjectives: [
      'Nhận diện phép quay và đối xứng trục trong hoa văn lát mặt phẳng.',
      'Trân trọng quy trình thủ công ghép mảnh không dùng máy cắt laser.',
    ],
    keyConcepts: ['Lát mặt phẳng hình học', 'Đối xứng quay', 'Nghệ thuật khảm gốm'],
    verifiedKeyTakeaways: [
      'Mỗi mảnh gốm cắt vát cạnh mặt sau để các đường mạch mặt trước khít sát liên tục.',
      'Các nghệ nhân ghép ngược hoa văn từ trung tâm tỏa ra theo quy tắc hình học truyền đời.',
    ],
    preferredLessonId: 'les-23-14',
  },

  // dom-24
  {
    videoId: 'NKeZ_HRk_O8',
    domainId: 'dom-24',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Nguyên lý nhiệt động lực học của tủ lạnh và máy điều hòa',
    summaryVi: 'Giải đáp thí nghiệm đời thường: Vì sao mở cửa tủ lạnh không thể làm mát căn phòng kín theo định luật II nhiệt động lực học.',
    backgroundVi: 'Bơm nhiệt không tiêu hủy nhiệt mà vận chuyển nhiệt lượng từ ngăn lạnh ra dàn nóng phía sau.',
    whyWatch: 'Áp dụng trực tiếp nguyên lý bảo toàn năng lượng và chu trình nén hơi vào thiết bị quen thuộc trong bếp.',
    learningObjectives: [
      'Vẽ được dòng truyền nhiệt từ ngăn mát ra dàn ngưng tụ phía sau tủ.',
      'Giải thích tại sao nhiệt lượng thải ra phòng luôn lớn hơn nhiệt lượng hút vào.',
    ],
    keyConcepts: ['Bơm nhiệt', 'Nhiệt động lực học', 'Chuyển pha môi chất lạnh'],
    verifiedKeyTakeaways: [
      'Môi chất lạnh bay hơi thu nhiệt trong ngăn đá và ngưng tụ tỏa nhiệt ở dàn nóng phía sau.',
      'Do máy nén tiêu thụ thêm điện năng biến thành nhiệt, mở cửa tủ lạnh trong phòng kín thực chất làm phòng nóng thêm.',
    ],
    preferredLessonId: 'les-24-12',
    relatedSimulationId: 'sim-21',
  },
  {
    videoId: 'YBKuWCA5pug',
    domainId: 'dom-24',
    language: 'en',
    difficulty: 'discovery',
    titleVi: 'Tại sao sắt nung nóng chuyển từ đỏ sẫm sang vàng trắng sáng',
    summaryVi: 'Giải thích trực giác bức xạ vật đen và định luật dịch chuyển Wien gắn màu sắc ánh sáng phát ra với nhiệt độ vật.',
    backgroundVi: 'Mọi vật có nhiệt độ trên 0 Kelvin đều phát bức xạ điện từ do chuyển động nhiệt của hạt tích điện.',
    whyWatch: 'Liên kết thanh sắt nung trong lò rèn, dây tóc bóng đèn sợi đốt với cách đo nhiệt độ các ngôi sao xa xôi.',
    learningObjectives: [
      'Nêu mối quan hệ giữa nhiệt độ bề mặt vật và bước sóng cực đại phát xạ.',
      'Giải thích vì sao cơ thể người ấm 37°C phát bức xạ chủ yếu ở dải hồng ngoại không nhìn thấy.',
    ],
    keyConcepts: ['Bức xạ vật đen', 'Định luật Wien', 'Quang phổ nhiệt'],
    verifiedKeyTakeaways: [
      'Nhiệt độ tăng đẩy đỉnh phổ bức xạ về phía bước sóng ngắn hơn, chuyển màu phát sáng từ hồng ngoại qua đỏ, cam đến trắng xanh.',
      'Bức xạ ở 6.000 K của bề mặt Mặt Trời khớp với đỉnh nhạy sáng của thị giác con người.',
    ],
    preferredLessonId: 'les-24-14',
    relatedSimulationId: 'sim-11',
  },
];

async function main() {
  const baselinePath = path.join(ROOT_DIR, 'content', 'registries', 'videos.json');
  const outPath = path.join(ROOT_DIR, 'content', 'registries', 'videos', 'v11-videos.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8')) as VideoRecord[];
  const existingIds = new Set(baseline.map((v) => v.videoId));
  const corpus = loadCorpus();
  const domainFallbackLesson = new Map<string, string>();
  const lessonIds = new Set(corpus.lessons.map((l) => l.id));
  for (const l of corpus.lessons) {
    if (!domainFallbackLesson.has(l.domainId)) domainFallbackLesson.set(l.domainId, l.id);
  }

  const verifiedList: VideoRecord[] = [];
  const today = new Date().toISOString().slice(0, 10);
  const videoToLesson = new Map<string, string>();

  console.log(`Verifying ${VIDEO_SEEDS.length} candidate educational videos against live YouTube endpoints...`);
  for (let i = 0; i < VIDEO_SEEDS.length; i += 6) {
    const batch = VIDEO_SEEDS.slice(i, i + 6);
    const results = await Promise.all(batch.map((s) => verifyYoutubeVideo(s.videoId)));
    for (let j = 0; j < batch.length; j++) {
      const seed = batch[j]!;
      const res = results[j]!;
      if (existingIds.has(seed.videoId)) {
        console.log(`Skip existing ID: ${seed.videoId}`);
        continue;
      }
      if (!res.ok) {
        console.warn(`Exclude unavailable video: ${seed.videoId} (HTTP ${res.statusCode})`);
        continue;
      }
      const targetLesson = lessonIds.has(seed.preferredLessonId)
        ? seed.preferredLessonId
        : domainFallbackLesson.get(seed.domainId) ?? 'les-01-01';

      videoToLesson.set(seed.videoId, targetLesson);
      verifiedList.push({
        videoId: seed.videoId,
        platform: 'youtube',
        canonicalUrl: `https://www.youtube.com/watch?v=${seed.videoId}`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${seed.videoId}`,
        title: (res.title ?? seed.titleVi).trim(),
        titleVi: seed.titleVi,
        channel: (res.authorName ?? 'Educational Creator').trim(),
        durationSeconds: null,
        language: seed.language,
        captionAvailability:
          res.subtitleKind === 'manual_vi'
            ? 'verified_captions'
            : res.subtitleKind === 'auto_vi'
              ? 'auto_captions'
              : res.subtitleKind === 'auto_translate_only'
                ? 'auto_translated'
                : res.subtitleKind === 'none'
                  ? 'none'
                  : 'unverified',
        vietnameseCaptionAvailable: res.hasViCaption === true,
        vietnameseSubtitleKind: res.subtitleKind,
        verificationScope: 'oembed_and_caption_tracks',
        publishDate: null,
        domainId: seed.domainId,
        relatedTopics: [seed.titleVi, seed.domainId],
        learningObjectives: seed.learningObjectives,
        whyWatch: seed.whyWatch,
        keyConcepts: seed.keyConcepts,
        verifiedKeyTakeaways: seed.verifiedKeyTakeaways,
        verifiedTimestamps: [],
        lastCheckedDate: today,
        availabilityStatus: 'available',
        embedStatus: res.embeddable === false ? 'external_only' : 'embeddable',
        licenseTerms: 'YouTube Standard Embed (IFrame API; chỉ tải khi người dùng chủ động bấm xem)',
        difficulty: seed.difficulty,
        summaryVi: seed.summaryVi,
        backgroundVi: seed.backgroundVi,
        glossaryVi: seed.keyConcepts.map((term) => ({
          term,
          meaningVi: `Khái niệm trọng tâm giúp nắm vững chủ đề ${seed.titleVi.toLowerCase()}.`,
        })),
        relatedLessonIds: [targetLesson],
        ...(seed.relatedSimulationId ? { relatedSimulationId: seed.relatedSimulationId } : {}),
      });
    }
  }

  fs.writeFileSync(outPath, JSON.stringify(verifiedList, null, 2) + '\n', 'utf8');

  // Wire new verified videos into matching lessons inside content/domains/dom-XX/v11-*.json
  const lessonToVideos = new Map<string, string[]>();
  for (const [vid, lid] of videoToLesson.entries()) {
    const arr = lessonToVideos.get(lid) ?? [];
    arr.push(vid);
    lessonToVideos.set(lid, arr);
  }

  let linkedLessons = 0;
  for (const file of listJsonFiles(path.join(ROOT_DIR, 'content', 'domains'))) {
    const b = path.basename(file);
    if (!b.startsWith('v11-')) continue;
    const arr = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(arr)) continue;
    let dirty = false;
    for (const l of arr) {
      const addVids = lessonToVideos.get(l.id);
      if (addVids && addVids.length > 0) {
        l.videoIds = Array.from(new Set([...addVids, ...(l.videoIds ?? [])]));
        dirty = true;
        linkedLessons++;
      }
    }
    if (dirty) {
      fs.writeFileSync(file, JSON.stringify(arr, null, 2) + '\n', 'utf8');
    }
  }

  console.log(`M54 complete: ${verifiedList.length} verified new videos written to v11-videos.json; linked into ${linkedLessons} v11 lessons.`);
}

main();
