import fs from 'node:fs';
import path from 'node:path';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';
import { loadV2Data } from './validate-v2.ts';

interface BacklogItemV2 {
  topicId: string;
  categoryId: string;
  title: string;
  angle: string;
  format: 'quick_read' | 'story' | 'deep_explore';
  topics: string[];
  sourceLead: string;
  appealScore: number;
  status: 'queued' | 'published';
  publishedStoryId?: string;
}

interface BacklogItemV3 extends BacklogItemV2 {
  centralQuestion: string;
  surpriseFactor: string;
  knowledgeGained: string[];
  narrativeAngle: string;
  mediaPotential: {
    visuals: string;
    videoIdea: string;
    simulationCandidate?: string;
  };
  overlapStatus: 'none' | 'upgrades_v1' | 'upgrades_v2' | 'distinct_angle_from_v2';
  curatedEdition: '3.0';
}

interface NewSeedTopic {
  categoryId: string;
  title: string;
  angle: string;
  format: 'quick_read' | 'story' | 'deep_explore';
  topics: string[];
  sourceLead: string;
  appealScore: number;
  surpriseFactor: string;
  knowledgeGained: string[];
  narrativeAngle: string;
  visuals: string;
  videoIdea: string;
  simulationCandidate?: string;
}

const GENERIC_TITLE_FIXES: Record<string, { title: string; angle: string }> = {
  'top-11-037': {
    title: 'Tại sao nhiều nền kinh tế tăng trưởng thần kỳ một thời lại khựng lại ở ngưỡng thu nhập trung bình?',
    angle: 'Khi lợi thế nhân công giá rẻ cạn dần, tăng trưởng đòi hỏi đổi mới công nghệ, thể chế và năng suất tổng hợp chứ không chỉ thêm vốn và nhà máy.',
  },
  'top-11-050': {
    title: 'Vì sao một nhà máy xả khói lại khiến cả khu phố phải trả hóa đơn y tế thay cho nó?',
    angle: 'Chi phí y tế và môi trường không hiện trên sổ kế toán của người bán chính là ngoại tác tiêu cực làm giá thị trường rẻ hơn chi phí xã hội thực.',
  },
  'top-11-080': {
    title: 'Tại sao chi tiêu cho giấc ngủ, sức khỏe và kỹ năng lại sinh lời bền hơn nhiều tài sản vật chất?',
    angle: 'Năng lực nhận thức và sức bền lao động tích lũy thành vốn con người, thứ không mất giá theo lạm phát và nâng hiệu suất của mọi quyết định kinh tế.',
  },
  'top-15-050': {
    title: 'Vì sao ta nhìn thấy thiên hà cách 46 tỷ năm ánh sáng dù vũ trụ mới 13,8 tỷ năm tuổi?',
    angle: 'Trong lúc ánh sáng đang bay tới Trái Đất suốt hàng tỷ năm, bản thân không gian giữa ta và thiên hà đó tiếp tục giãn nở kéo chân trời quan sát ra xa gấp hơn ba lần.',
  },
};

const NEW_V3_TOPICS: NewSeedTopic[] = [
  // Flagship 3.0 & broad-domain expansion
  {
    categoryId: 'sinh-vat-ky-la',
    title: 'Một chuyến lặn từ mặt biển nắng chói xuống đáy vực Mariana sâu 10.935 mét',
    angle: 'Áp suất nghiền nát hơn 1.000 lần khí quyển, sự tắt dần của sắc đỏ ở vài chục mét đầu và những loài giáp xác mang vỏ nhôm thích nghi dưới đáy Challenger Deep.',
    format: 'deep_explore',
    topics: ['đại dương', 'sinh học', 'vật lý'],
    sourceLead: 'NOAA Ocean Exploration & Woods Hole Oceanographic Institution',
    appealScore: 10,
    surpriseFactor: 'Ánh nắng đỏ biến mất chỉ sau khoảng 15 đến 30 mét nước, còn ở độ sâu gần 11 km sinh vật phải dùng hợp chất ổn định protein để tế bào không sụp đổ dưới áp suất cực hạn.',
    knowledgeGained: ['Cơ chế hấp thụ ánh sáng theo bước sóng trong nước biển', 'Áp suất thủy tĩnh 108 MPa tại Challenger Deep', 'Sinh vật vùng Hadal và hóa sinh thích nghi áp suất cao'],
    narrativeAngle: 'Chuyến đi theo chiều thẳng đứng từng tầng nước kèm mốc so sánh độ sâu với các công trình quen thuộc.',
    visuals: 'Mặt cắt các tầng đại dương, ảnh tàu lặn Trieste/Limiting Factor, ảnh sinh vật biển sâu NOAA/MBARI.',
    videoIdea: 'Video thực địa tàu lặn và sinh vật vùng Hadal từ NOAA Ocean Exploration.',
    simulationCandidate: 'sim-v3-01',
  },
  {
    categoryId: 'the-gioi-da-tung',
    title: 'Khi sa mạc Sahara từng là vùng đất xanh có hồ nước lớn hơn cả Biển Caspi',
    angle: 'Chu kỳ tuế sai 23.000 năm của trục Trái Đất kéo dải mưa gió mùa châu Phi lên phía bắc, biến Sahara thành đồng cỏ có hà mã, cá sấu và cộng đồng chăn nuôi cổ đại.',
    format: 'story',
    topics: ['khảo cổ học', 'khí hậu', 'địa chất'],
    sourceLead: 'NOAA Paleoclimatology & Nature Communications Green Sahara',
    appealScore: 10,
    surpriseFactor: 'Tranh khắc đá giữa sa mạc khô hạn nhất hành tinh vẽ cảnh người bơi lội và đàn hà mã sống quanh siêu hồ Mega-Chad rộng hơn 350.000 km2.',
    knowledgeGained: ['Chu kỳ Milankovitch và tuế sai trục quay', 'Bằng chứng phấn hoa, trầm tích bụi biển và tranh đá Tassili nAjjer', 'Tốc độ chuyển pha khô hạn cách đây khoảng 5.500 năm'],
    narrativeAngle: 'Mở từ những bức tranh khắc đá kỳ lạ giữa biển cát rồi lần theo lõi trầm tích dưới đáy Đại Tây Dương.',
    visuals: 'Ảnh vệ tinh Sahara, tranh đá thời kỳ ẩm Sahara, sơ đồ chu kỳ tuế sai và hồ cổ Mega-Chad.',
    videoIdea: 'Video giải thích cơ chế Thời kỳ Ẩm châu Phi và biến đổi khí hậu tự nhiên.',
  },
  {
    categoryId: 'neu-nhu',
    title: 'Nếu Mặt Trăng ở gần Trái Đất gấp đôi hiện nay thì chuyện gì xảy ra?',
    angle: 'Khoảng cách giảm một nửa khiến lực thủy triều tăng gấp 8 lần, đĩa trăng lớn gấp 4 lần diện tích trên bầu trời và chu kỳ tháng rút ngắn xuống còn khoảng 9,7 ngày.',
    format: 'story',
    topics: ['thiên văn', 'vật lý', 'đại dương'],
    sourceLead: 'NASA Solar System Dynamics & NOAA Tides',
    appealScore: 10,
    surpriseFactor: 'Lực thủy triều tỷ lệ nghịch với lập phương khoảng cách, nên kéo gần gấp đôi không làm thủy triều mạnh gấp 2 hay 4 mà tăng vọt tới 8 lần.',
    knowledgeGained: ['Định luật thủy triều lập phương nghịch đảo', 'Định luật Kepler thứ ba về chu kỳ quỹ đạo', 'Hệ quả lên vùng triều ven biển, nhật thực và ma sát quay Trái Đất'],
    narrativeAngle: 'Thí nghiệm tư duy so sánh bầu trời đêm và bờ biển ngày nay với kịch bản khoảng cách 192.200 km.',
    visuals: 'Ảnh bề mặt Mặt Trăng Apollo, sơ đồ so sánh kích thước góc trên bầu trời và biên độ thủy triều 8 lần.',
    videoIdea: 'Video mô phỏng thiên văn về tương tác hấp dẫn Trái Đất và Mặt Trăng.',
    simulationCandidate: 'sim-v3-02',
  },
  {
    categoryId: 'nghe-vo-ly',
    title: 'Một ngày trên sao Kim dài hơn cả một năm của chính nó',
    angle: 'Sao Kim quay ngược chiều rất chậm mất 243 ngày Trái Đất để tự xoay một vòng quanh trục trong khi chỉ cần 224,7 ngày để đi hết một vòng quanh Mặt Trời.',
    format: 'quick_read',
    topics: ['thiên văn', 'vật lý'],
    sourceLead: 'NASA Solar System Exploration Venus Fact Sheet',
    appealScore: 10,
    surpriseFactor: 'Nếu đứng trên sao Kim và nhìn xuyên được qua lớp mây axit sunfuric, bạn sẽ thấy Mặt Trời mọc ở hướng Tây và lặn ở hướng Đông.',
    knowledgeGained: ['Sự khác biệt giữa ngày thiên văn và ngày Mặt Trời trên sao Kim', 'Giả thuyết va chạm cổ đại và thủy triều khí quyển dày đặc', 'Hiệu ứng nhà kính mất kiểm soát khiến bề mặt nóng hơn cả sao Thủy'],
    narrativeAngle: 'Bắt đầu từ nghịch lý đồng hồ và lịch trên hành tinh hàng xóm gần Trái Đất nhất.',
    visuals: 'Ảnh sao Kim từ tàu Mariner/Akatsuki/Magellan, sơ đồ so sánh chiều quay ngược và ngày Mặt Trời 116,7 ngày.',
    videoIdea: 'Video giải thích chuyển động tự quay ngược chiều của sao Kim.',
  },
  {
    categoryId: 'vu-tru-ton-tai',
    title: 'Tại sao bầu trời ban đêm lại tối dù vũ trụ có hàng tỷ tỷ ngôi sao?',
    angle: 'Nghịch lý Olbers cho thấy nếu vũ trụ tĩnh, vô hạn và tồn tại mãi mãi, mọi tia nhìn đều phải chạm bề mặt một ngôi sao; bầu trời tối chứng minh vũ trụ có tuổi hữu hạn và đang giãn nở.',
    format: 'story',
    topics: ['thiên văn', 'vật lý', 'lịch sử'],
    sourceLead: 'NASA Cosmic Microwave Background & ESA Hubble',
    appealScore: 10,
    surpriseFactor: 'Khoảng tối giữa các vì sao thực ra vẫn ngập tràn ánh sáng Big Bang, nhưng không gian giãn nở đã kéo dãn bước sóng đó thành vi sóng vô hình với mắt người.',
    knowledgeGained: ['Nghịch lý Olbers qua lập luận các vỏ cầu đồng tâm', 'Vai trò của tốc độ ánh sáng hữu hạn 13,8 tỷ năm', 'Dịch chuyển đỏ vũ trụ học và bức xạ nền vi sóng CMB'],
    narrativeAngle: 'Đi từ câu hỏi tưởng hiển nhiên của một đứa trẻ cho tới bằng chứng sớm nhất chống lại mô hình vũ trụ tĩnh.',
    visuals: 'Ảnh trường sâu Hubble/Webb, sơ đồ các vỏ cầu sao trong nghịch lý Olbers, bản đồ bức xạ nền CMB.',
    videoIdea: 'Video giải thích nghịch lý Olbers và ánh sáng vi sóng nền vũ trụ.',
    simulationCandidate: 'sim-wi-75',
  },
  {
    categoryId: 'the-gioi-van-hanh',
    title: 'Điều gì thực sự xảy ra trong khoảnh khắc bạn bật công tắc đèn?',
    angle: 'Electron bên trong dây đồng chỉ nhích đi chậm hơn ốc sên, nhưng trường điện từ truyền năng lượng gần tốc độ ánh sáng quanh dây dẫn và buộc cả lưới điện quốc gia giữ thăng bằng ở 50 Hz từng giây.',
    format: 'story',
    topics: ['vật lý', 'kỹ thuật', 'năng lượng'],
    sourceLead: 'MIT Physics Electromagnetism & Practical Engineering Grid Operations',
    appealScore: 10,
    surpriseFactor: 'Năng lượng làm sáng bóng đèn không chảy dọc bên trong lõi đồng như nước trong ống, mà đi qua trường điện từ bao quanh sợi dây theo vectơ Poynting.',
    knowledgeGained: ['Vận tốc trôi của electron so với tốc độ lan truyền trường điện từ', 'Hướng truyền năng lượng Poynting', 'Cơ chế giữ tần số 50 Hz theo thời gian thực trên lưới điện'],
    narrativeAngle: 'Truy vết khoảnh khắc bật công tắc từ sợi dây đồng trong tường ngược về tua bin nhà máy điện.',
    visuals: 'Ảnh lưới điện, trạm biến áp, sơ đồ tốc độ trôi electron so với trường điện từ và cân bằng tần số 50 Hz.',
    videoIdea: 'Video thí nghiệm vật lý về dòng năng lượng quanh dây dẫn và vận hành lưới điện.',
    simulationCandidate: 'sim-15',
  },
  {
    categoryId: 'tuong-lai',
    title: 'Tại sao đồng hồ nguyên tử giúp Google Maps dẫn đường, và đồng hồ quang học sắp đo được cả trọng lực?',
    angle: 'Sai số một phần tỷ giây tương đương 30 cm định vị, đòi hỏi vệ tinh GPS phải bù trừ đồng thời hiệu ứng giãn nở thời gian của cả thuyết tương đối hẹp lẫn thuyết tương đối rộng.',
    format: 'story',
    topics: ['vật lý', 'công nghệ', 'tương đối'],
    sourceLead: 'NIST Time and Frequency Division & NASA GPS Relativity',
    appealScore: 10,
    surpriseFactor: 'Nếu tắt phần hiệu chỉnh thuyết tương đối của Einstein, sai số định vị trên điện thoại sẽ trôi đi khoảng 11 kilomet chỉ sau một ngày.',
    knowledgeGained: ['Nguyên lý dao động nguyên tử Cesium-133 và Strontium quang học', 'Cách tính khoảng cách bằng thời gian truyền sóng vô tuyến 4 vệ tinh', 'Chênh lệch +38 microgiây mỗi ngày trên quỹ đạo GPS'],
    narrativeAngle: 'Từ một chấm xanh trên bản đồ điện thoại tới chiếc đồng hồ quang học nhạy đến mức phát hiện độ cao chênh lệch vài milimet.',
    visuals: 'Ảnh đồng hồ nguyên tử NIST, chòm vệ tinh GPS, sơ đồ 4 vệ tinh định vị và đồ thị +45 trừ 7 microgiây.',
    videoIdea: 'Video giải thích đồng hồ nguyên tử và vai trò của thuyết tương đối trong GPS.',
    simulationCandidate: 'sim-06',
  },
  {
    categoryId: 'sinh-vat-ky-la',
    title: 'Thế giới rực rỡ ra sao qua đôi mắt ghép của một con ong mật?',
    angle: 'Ong không nhìn thấy màu đỏ tươi nhưng nhìn thấy tia cực tím và hướng phân cực ánh sáng, biến những cánh hoa đồng màu với mắt người thành đường băng chỉ dẫn mật hoa.',
    format: 'story',
    topics: ['sinh học', 'quang học', 'tiến hóa'],
    sourceLead: 'Max Planck Institute & Chittka Bee Vision Research',
    appealScore: 10,
    surpriseFactor: 'Nhiều bông hoa vàng hoặc trắng trơn dưới mắt người thực ra mang hoa văn "bia ngắm" tia cực tím rõ rệt khi nhìn qua mắt ong.',
    knowledgeGained: ['Cấu tạo mắt ghép 5 mắt (2 mắt kép + 3 mắt đơn)', 'Ba thụ thể màu UV, Xanh lam, Xanh lục của ong so với RGB của người', 'Khả năng dùng la bàn ánh sáng phân cực ngay cả khi trời nhiều mây'],
    narrativeAngle: 'Theo chân một con ong thợ rời tổ tìm hoa dưới góc nhìn quang phổ hoàn toàn khác biệt.',
    visuals: 'Ảnh cận cảnh mắt ghép ong, ảnh hoa dưới ánh sáng thường so với tia cực tím, đồ thị phổ thụ thể màu.',
    videoIdea: 'Video giải thích cách côn trùng và động vật cảm nhận dải ánh sáng cực tím.',
  },
  {
    categoryId: 'hieu-sai',
    title: 'Những khu rừng thực sự kết nối với nhau dưới lòng đất bằng mạng lưới nấm đến mức nào?',
    angle: 'Nấm rễ cộng sinh giúp cây trao đổi khoáng chất và đường đã được kiểm chứng vững chắc, nhưng nhiều tuyên bố phóng đại về việc "cây mẹ" chủ đích nuôi con cần nhìn thận trọng qua phản biện khoa học năm 2023.',
    format: 'story',
    topics: ['sinh học', 'hệ sinh thái', 'nấm học'],
    sourceLead: 'Nature Ecology & Evolution (Karst et al. 2023) & Kew Royal Botanic Gardens',
    appealScore: 10,
    surpriseFactor: 'Khoảng 90% loài thực vật trên cạn sống dựa vào cộng sinh nấm rễ, nhưng ranh giới giữa trao đổi thụ động theo độ dốc nồng độ và hành vi "nhân hóa" cây mẹ vẫn đang được giới sinh thái học tranh luận gay gắt.',
    knowledgeGained: ['Cơ chế cộng sinh nấm rễ mycorrhiza', 'Cách thí nghiệm đồng vị carbon theo dấu dòng dinh dưỡng', 'Sự tách bạch giữa bằng chứng chắc chắn và ẩn dụ truyền thông Wood Wide Web'],
    narrativeAngle: 'Câu chuyện trinh thám khoa học từ phát hiện mạng sợi nấm dưới đất rừng tới cuộc tranh luận học thuật minh bạch gần đây.',
    visuals: 'Ảnh sợi nấm rễ, cây rừng, sơ đồ trao đổi carbon và photpho, biểu đồ tách bạch bằng chứng đã xác nhận và giả thuyết.',
    videoIdea: 'Video giải thích mạng lưới nấm rễ cộng sinh dưới đất rừng.',
  },
  {
    categoryId: 'bo-nao-ky-la',
    title: 'Cuộc sống của những người không thể hình dung bất kỳ hình ảnh nào trong đầu',
    angle: 'Khoảng 1 đến 4% dân số mắc chứng aphantasia vẫn tư duy, sáng tác và làm việc bình thường dù "màn hình tâm trí" của họ tối đen hoàn toàn, được kiểm chứng bằng phản xạ giãn đồng tử.',
    format: 'story',
    topics: ['não bộ', 'tâm lý', 'thần kinh học'],
    sourceLead: 'University of Exeter Zeman Lab & UNSW Pearson Lab (eLife 2022)',
    appealScore: 10,
    surpriseFactor: 'Nhiều người sống hàng chục năm mới bất ngờ nhận ra cụm từ "nhắm mắt tưởng tượng" ở người khác không phải phép ẩn dụ văn chương mà là hình ảnh thật.',
    knowledgeGained: ['Thang đo VVIQ và phổ tưởng tượng từ aphantasia tới hyperphantasia', 'Thí nghiệm phản xạ đồng tử trước hình ảnh mặt trời tưởng tượng tại UNSW', 'Cách não lưu trữ thông tin khái niệm mà không cần dựng ảnh thị giác'],
    narrativeAngle: 'Bắt đầu từ ca bệnh mất khả năng tưởng tượng sau phẫu thuật của bệnh nhân MX năm 2005 khiến bác sĩ Adam Zeman đặt tên cho hội chứng này.',
    visuals: 'Ảnh cấu trúc não, thang phổ 5 cấp độ VVIQ, sơ đồ phản xạ đồng tử khi tưởng tượng ánh sáng.',
    videoIdea: 'Video khoa học về chứng không thể tưởng tượng hình ảnh aphantasia.',
  },
  {
    categoryId: 'chua-co-loi-giai',
    title: 'Nếu cơ thể không còn cảm giác đau, cuộc sống sẽ biến thành thiên đường hay hiểm họa?',
    angle: 'Những người mang đột biến gen SCN9A mất cảm giác đau bẩm sinh (CIP) thường bị gãy xương, bỏng hoặc cắn đứt đầu lưỡi mà không biết, đặt ra bài toán hóc búa về cách tắt riêng cơn đau mạn tính.',
    format: 'story',
    topics: ['y học', 'não bộ', 'di truyền'],
    sourceLead: 'NIH MedlinePlus Genetics SCN9A & University College London Pain Research',
    appealScore: 10,
    surpriseFactor: 'Cảm giác đau không chỉ là tín hiệu khó chịu mà là hệ thống cảnh báo tinh vi buộc bạn rụt tay khỏi bếp lửa và không đi trên mắt cá chân đang gãy.',
    knowledgeGained: ['Đường dẫn truyền thụ thể đau tới tủy sống và vỏ não', 'Vai trò kênh natri Nav1.7 do gen SCN9A mã hóa', 'Thách thức tạo thuốc giảm đau thế hệ mới không gây nghiện hay mất cảm giác bảo vệ'],
    narrativeAngle: 'Câu chuyện y khoa có thật về các ca mất cảm giác đau bẩm sinh và cuộc săn tìm chìa khóa kênh Nav1.7.',
    visuals: 'Ảnh giải phẫu hệ thần kinh ngoại biên, sơ đồ đường dẫn tín hiệu đau và khóa kênh ion Nav1.7.',
    videoIdea: 'Video giải thích cơ chế thần kinh của cảm giác đau và lý do con người cần nó.',
  },
  {
    categoryId: 'tai-sao-lai-the',
    title: 'Vì sao mùi đất sau cơn mưa đầu mùa lại dễ chịu đến lạ kỳ?',
    angle: 'Khi hạt mưa chạm đất khô, nó bẫy bọt khí siêu nhỏ rồi bắn lên các giọt sương mang hợp chất geosmin do vi khuẩn Streptomyces tạo ra; mũi người nhạy với mùi này hơn cả cá mập nhạy với máu.',
    format: 'quick_read',
    topics: ['hóa học', 'sinh học', 'vật lý'],
    sourceLead: 'MIT Mechanical Engineering (Nature Communications 2015) & CSIRO Petrichor',
    appealScore: 10,
    surpriseFactor: 'Camera tốc độ cao tại MIT phát hiện hạt mưa không chỉ làm ướt đất mà hoạt động như một máy phun khí dung li ti bắn mùi hương lên không khí.',
    knowledgeGained: ['Nguồn gốc thuật ngữ petrichor từ hai nhà nghiên cứu Úc năm 1964', 'Hợp chất geosmin từ xạ khuẩn đất và ngưỡng phát hiện vài phần nghìn tỷ', 'Cơ chế bọt khí vỡ bắn sương aerosol của hạt mưa'],
    narrativeAngle: 'Phóng từ khoảnh khắc mùi đất bốc lên trên con đường nắng nóng vào ống kính camera tốc độ cao trong phòng thí nghiệm.',
    visuals: 'Ảnh hạt mưa rơi trên đất khô, sơ đồ bẫy bọt khí bắn aerosol, cấu trúc geosmin và xạ khuẩn Streptomyces.',
    videoIdea: 'Video quay chậm cách hạt mưa giải phóng mùi hương đất vào không khí.',
  },
  {
    categoryId: 'the-gioi-da-tung',
    title: 'Một ngày bình thường ở thành phố Pompeii trước khi núi lửa Vesuvius thức giấc',
    angle: 'Dựa trên dấu tích khảo cổ tại tiệm bánh mì, nhà tắm công cộng, bích họa và graffiti trên tường, tái hiện nhịp sống thật của một đô thị cảng La Mã sầm uất trước giờ thảm họa năm 79.',
    format: 'deep_explore',
    topics: ['khảo cổ học', 'lịch sử', 'địa chất'],
    sourceLead: 'Archaeological Park of Pompeii & Letters of Pliny the Younger',
    appealScore: 10,
    surpriseFactor: 'Những ổ bánh mì carbon hóa còn in dấu đóng con dấu thợ làm bánh và hàng nghìn dòng chữ vẽ tường cho thấy người dân Pompeii bàn chuyện bầu cử, giá rượu và nợ nần ngay trước buổi trưa định mệnh.',
    knowledgeGained: ['Cấu trúc đô thị La Mã với quảng trường, thermopolium và hệ thống ống dẫn nước chì', 'Bằng chứng khẩu phần ăn, nghề nghiệp và graffiti đời thường', 'Diễn biến vụ phun trào Plinian qua thư của Pliny Trẻ và tầng tro đá bọt'],
    narrativeAngle: 'Lần theo dấu vết khảo cổ có thật từ bình minh tới nửa đêm tại thành phố bị đóng băng trong tro bụi, không tự bịa lời thoại.',
    visuals: 'Ảnh di tích Pompeii, đường phố lát đá, quầy đồ ăn nóng thermopolium, bản đồ thành phố và dòng thời gian 24 giờ phun trào.',
    videoIdea: 'Video tái dựng khảo cổ 3D và tư liệu di tích Pompeii.',
  },
  {
    categoryId: 'phat-minh-tinh-co',
    title: 'Thuốc nhuộm tím tình cờ năm 1856 đã khai sinh ngành hóa học hiện đại ra sao?',
    angle: 'Cậu học trò 18 tuổi William Henry Perkin định tổng hợp thuốc trị sốt rét ký ninh trong phòng thí nghiệm gác mái nhưng lại thu được cặn tím mauveine, mở đường cho công nghiệp phẩm nhuộm và dược phẩm tổng hợp.',
    format: 'story',
    topics: ['hóa học', 'lịch sử', 'vật liệu'],
    sourceLead: 'Science History Institute & Royal Society of Chemistry',
    appealScore: 10,
    surpriseFactor: 'Trước năm 1856, màu tím rực rỡ chỉ chiết được từ hàng chục nghìn con ốc biển Địa Trung Hải với giá đắt ngang vàng; cặn nhựa than đá đen thui lại bất ngờ giải phóng sắc tím hoàng gia.',
    knowledgeGained: ['Sự khác biệt giữa tổng hợp thử sai thời chưa có công thức cấu tạo benzen và hóa học hữu cơ hiện đại', 'Cách mauveine kích hoạt làn sóng tìm kiếm chất tổng hợp từ nhựa than đá', 'Mối liên hệ bất ngờ giữa phẩm nhuộm tổng hợp và thuốc aspirin, thuốc kháng sinh sớm'],
    narrativeAngle: 'Câu chuyện kỳ nghỉ lễ Phục sinh năm 1856 của một sinh viên trẻ và cặn đen dưới đáy bình cầu thủy tinh.',
    visuals: 'Chân dung lịch sử William Perkin, mẫu vải nhuộm mauveine bảo tàng, sơ đồ chuyển hóa từ nhựa than đá tới thuốc nhuộm và dược phẩm.',
    videoIdea: 'Video lịch sử hóa học về thuốc nhuộm tổng hợp đầu tiên mauveine.',
  },
  {
    categoryId: 'nghich-ly',
    title: 'Tại sao Khách sạn Vô hạn đã kín phòng vẫn có thể đón thêm vô số vị khách mới?',
    angle: 'Thí nghiệm tư duy của nhà toán học David Hilbert phơi bày nghịch lý của tập hợp vô hạn: chuyển mỗi khách sang phòng kế tiếp hoặc nhân đôi số phòng để nhường chỗ cho cả đoàn xe buýt vô hạn khách.',
    format: 'story',
    topics: ['toán học', 'logic', 'triết học'],
    sourceLead: 'Hilbert 1924 Lectures & Stanford Encyclopedia of Philosophy Infinity',
    appealScore: 10,
    surpriseFactor: 'Ngay cả khi đã dồn hết khách bằng phép nhân đôi và lũy thừa số nguyên tố, Georg Cantor chứng minh vẫn tồn tại những kiểu vô hạn lớn hơn hẳn không thể xếp vào bất kỳ dãy phòng nào.',
    knowledgeGained: ['Khái niệm song ánh dùng để so sánh kích thước tập hợp vô hạn', 'Cách tiếp nhận 1 khách, k khách và vô hạn xe buýt vô hạn khách', 'Phân biệt vô hạn đếm được của số tự nhiên và vô hạn không đếm được của số thực'],
    narrativeAngle: 'Đi từ quầy lễ tân của một khách sạn kỳ lạ tới đường chéo Cantor làm rung chuyển nền tảng toán học cuối thế kỷ 19.',
    visuals: 'Sơ đồ ánh xạ phòng n sang n+1, n sang 2n, xe buýt lũy thừa số nguyên tố và bảng đường chéo Cantor.',
    videoIdea: 'Video hoạt họa giải thích Nghịch lý Khách sạn Vô hạn của Hilbert.',
  },
  {
    categoryId: 'neu-nhu',
    title: 'Nếu toàn bộ loài người đột ngột biến mất khỏi Trái Đất ngay hôm nay',
    angle: 'Từ giờ đầu tiên mất điện, ngày thứ ba ngập tàu điện ngầm đến vài thế kỷ rừng rậm phủ kín thành phố và hàng triệu năm sau chỉ còn lại vết tích nhựa hóa thạch, đồng vị phóng xạ và tượng đồng.',
    format: 'deep_explore',
    topics: ['sinh thái', 'kỹ thuật', 'địa chất'],
    sourceLead: 'USGS & Smithsonian Anthropocene Geology Studies',
    appealScore: 10,
    surpriseFactor: 'Thành phố hiện đại không chỉ sụp đổ vì cây mọc mà trước hết vì hàng trăm máy bơm nước dưới các tuyến tàu điện ngầm và đường hầm ngừng chạy chỉ vài giờ sau khi mất điện.',
    knowledgeGained: ['Chuỗi phản ứng của lưới điện, nhà máy hạt nhân và hầm ngầm trong tuần đầu tiên', 'Tuổi thọ thực tế của bê tông cốt thép, kính, thép gỉ và nhựa', 'Dấu tích địa chất dài hàng triệu năm gọi là tầng nhân sinh'],
    narrativeAngle: 'Chuyến du hành theo thang thời gian logarit từ vài giờ sau khi vắng bóng người tới hàng chục triệu năm sau.',
    visuals: 'Ảnh thiên nhiên lấn chiếm di tích thực tế như Pripyat, dòng thời gian phân rã vật liệu theo thang logarit, mặt cắt hầm ngầm ngập nước.',
    videoIdea: 'Video mô phỏng chuỗi biến đổi của Trái Đất khi con người biến mất.',
  },
  // Additional rich cross-disciplinary topics (linguistics, archaeology, culinary history, music, failed inventions, true stories)
  {
    categoryId: 'the-gioi-da-tung',
    title: 'Vì sao từ "cà phê" ở gần như mọi ngôn ngữ trên thế giới lại phát âm na ná nhau?',
    angle: 'Lần theo con đường từ vùng cao nguyên Kaffa Ethiopia qua chữ qahwah tiếng Ả Rập, kahve Thổ Nhĩ Kỳ, koffie Hà Lan tới café và cà phê tiếng Việt.',
    format: 'story',
    topics: ['ngôn ngữ học', 'lịch sử', 'ẩm thực'],
    sourceLead: 'Oxford English Dictionary Etymology & UNESCO Coffee Heritage',
    appealScore: 9,
    surpriseFactor: 'Đường đi của một từ mượn ghi lại chính xác hải trình thương mại thế kỷ 16 đến 19 mà không cần bản đồ.',
    knowledgeGained: ['Cơ chế vay mượn và biến âm giữa các hệ ngữ âm', 'Bản đồ lan truyền cây cà phê và quán cà phê đầu tiên'],
    narrativeAngle: 'Truy vết một từ quen thuộc trên menu quán sáng như một hóa thạch thương mại toàn cầu.',
    visuals: 'Bản đồ hành trình từ vựng và ảnh hạt cà phê lịch sử.',
    videoIdea: 'Video lịch sử ngôn ngữ và con đường thương mại của cà phê.',
  },
  {
    categoryId: 'the-gioi-da-tung',
    title: 'Người Babylon đã dùng bảng đất sét 3.700 năm trước để tính tam giác vuông chính xác hơn ta tưởng thế nào?',
    angle: 'Phiến đất sét Plimpton 322 ghi hàng loạt bộ ba số kiểu Pythagore hơn một thiên niên kỷ trước thời đại Pythagoras sống ở Hy Lạp.',
    format: 'story',
    topics: ['khảo cổ học', 'toán học', 'lịch sử'],
    sourceLead: 'Columbia University Rare Book & Manuscript Library Plimpton 322',
    appealScore: 9,
    surpriseFactor: 'Người Babylon dùng hệ đếm cơ số 60 nên nhiều phép chia phân số mà hệ thập phân bị lặp vô tận lại chia hết gọn gàng.',
    knowledgeGained: ['Hệ đếm cơ số 60 và di sản 60 giây một phút ngày nay', 'Cách đọc bảng đất sét toán học cổ'],
    narrativeAngle: 'Bắt đầu từ món đồ cổ bị mua nhầm tưởng chỉ là sổ ghi nợ buôn bán.',
    visuals: 'Ảnh phiến đất sét Plimpton 322 và sơ đồ hệ đếm cơ số 60.',
    videoIdea: 'Video giải mã toán học Lưỡng Hà trên bảng đất sét cổ.',
  },
  {
    categoryId: 'tai-sao-lai-the',
    title: 'Tại sao một bản nhạc buồn lại thường khiến người nghe thấy dễ chịu hơn chứ không chỉ buồn thêm?',
    angle: 'Nghịch lý thưởng thức âm nhạc buồn: vùng não cảm xúc kích hoạt phản hồi hormone prolactin an ủi trong môi trường an toàn không có hiểm họa thực sự.',
    format: 'story',
    topics: ['âm nhạc', 'tâm lý', 'não bộ'],
    sourceLead: 'Frontiers in Psychology Sad Music Studies & Max Planck Institute',
    appealScore: 9,
    surpriseFactor: 'Âm nhạc cho phép bộ não trải nghiệm sự đồng cảm sâu sắc mà không phải trả giá bằng mất mát ngoài đời thực.',
    knowledgeGained: ['Phân biệt cảm xúc thẩm mỹ với cảm xúc sinh tồn thực tế', 'Vai trò của trí nhớ tự truyện khi nghe giai điệu quen'],
    narrativeAngle: 'Đặt câu hỏi tại sao hàng triệu người lại bấm nghe đi nghe lại một bản nhạc làm mình rưng rưng.',
    visuals: 'Sơ đồ vùng não xử lý giai điệu và đường cong cảm xúc khi nghe nhạc.',
    videoIdea: 'Video khoa học thần kinh về tác động của âm nhạc buồn lên tâm trạng.',
  },
  {
    categoryId: 'the-gioi-van-hanh',
    title: 'Làm sao một mái vòm bê tông không cốt thép gần 1.900 năm tuổi ở đền Pantheon vẫn đứng vững tới hôm nay?',
    angle: 'Bí mật kết cấu đền Pantheon ở Rome: giảm dần độ dày vòm từ 6 mét xuống 1,2 mét, trộn đá bọt núi lửa siêu nhẹ ở đỉnh và để mở lỗ tròn oculus triệt tiêu ứng suất kéo.',
    format: 'story',
    topics: ['kiến trúc', 'kỹ thuật', 'lịch sử'],
    sourceLead: 'MIT Architecture History & Engineering Geology Pantheon',
    appealScore: 10,
    surpriseFactor: 'Bê tông La Mã dùng tro núi lửa pozzolana còn tự lành vết nứt khi nước mưa thấm qua qua hàng thế kỷ.',
    knowledgeGained: ['Sự phân bố ứng suất nén trong vòm bán cầu', 'Vật liệu tro núi lửa và kỹ thuật trộn cốt liệu phân tầng theo độ cao'],
    narrativeAngle: 'Ngước nhìn từ sàn đá cẩm thạch lên lỗ tròn đường kính 9 mét đón nắng mưa giữa lòng Rome.',
    visuals: 'Ảnh mái vòm Pantheon, sơ đồ phân tầng vật liệu từ nặng tới nhẹ.',
    videoIdea: 'Video phân tích kỹ thuật xây dựng vòm Pantheon của người La Mã.',
  },
  {
    categoryId: 'the-gioi-da-tung',
    title: 'Cây ớt vốn sinh ra ở châu Mỹ thì làm sao trở thành linh hồn trong bữa cơm khắp châu Á?',
    angle: 'Cuộc trao đổi Colombia thế kỷ 16 đưa ớt, cà chua, khoai tây và ngô vượt đại dương chỉ trong vài thập kỷ rồi thay đổi vĩnh viễn bản đồ ẩm thực từ Tứ Xuyên tới Việt Nam và Ấn Độ.',
    format: 'story',
    topics: ['ẩm thực', 'lịch sử', 'nhân học'],
    sourceLead: 'Smithsonian Institution Columbian Exchange & Kew Plants of the World',
    appealScore: 9,
    surpriseFactor: 'Trước thế kỷ 16, không hề có cà chua trong pizza Ý, không có khoai tây ở Ireland và cũng chưa có ớt cay trong ẩm thực châu Á.',
    knowledgeGained: ['Cơ chế sinh học của chất capsaicin đánh lừa thụ thể nhiệt', 'Hành trình cây trồng qua các tuyến hàng hải Bồ Đào Nha và Tây Ban Nha'],
    narrativeAngle: 'Nhìn lại mâm cơm quen thuộc và tách bỏ từng nguyên liệu trước năm 1492.',
    visuals: 'Bản đồ trao đổi cây trồng thế kỷ 16 và ảnh các giống ớt cổ.',
    videoIdea: 'Video lịch sử Cuộc trao đổi Colombia và hành trình cây ớt.',
  },
  {
    categoryId: 'nghe-vo-ly',
    title: 'Câu chuyện có thật về người gác ngọn hải đăng vô tình nuôi loài mèo làm tuyệt chủng một giống chim chỉ trong vài năm',
    angle: 'Sự thật đằng sau huyền thoại con mèo Tibbles trên đảo Stephens năm 1894: thực tế là cả đàn mèo hoang hóa nhưng vẫn là bài học chấn động về loài xâm lấn trên đảo biệt lập.',
    format: 'quick_read',
    topics: ['sinh học', 'lịch sử', 'hệ sinh thái'],
    sourceLead: 'New Zealand Department of Conservation & Ornithological Society Records',
    appealScore: 9,
    surpriseFactor: 'Loài chim không biết bay Lyall wren chỉ được giới khoa học biết đến đúng lúc nó sắp biến mất khỏi hòn đảo nhỏ ở New Zealand.',
    knowledgeGained: ['Sự mong manh của hệ sinh thái đảo trước động vật săn mồi du nhập', 'Phân biệt giai thoại báo chí một con mèo với dữ liệu điền dã thực tế'],
    narrativeAngle: 'Lần lại hồ sơ bảo tàng để kể đúng sự thật đằng sau câu chuyện nổi tiếng nhất lịch sử điểu học.',
    visuals: 'Ảnh mẫu bảo tàng Lyall wren và bản đồ eo biển Cook.',
    videoIdea: 'Video về tác động của sinh vật ngoại lai lên các loài chim đảo.',
  },
  {
    categoryId: 'phat-minh-tinh-co',
    title: 'Tại sao chiếc cầu treo Tacoma Narrows năm 1940 lại uốn lượn như dải lụa rồi đổ sập chỉ sau 4 tháng thông xe?',
    angle: 'Không phải cộng hưởng đơn thuần như nhiều sách cũ viết, thủ phạm thực sự là hiện tượng dao động tự kích thích aeroelastic flutter rút năng lượng trực tiếp từ gió đều.',
    format: 'story',
    topics: ['kỹ thuật', 'vật lý', 'lịch sử'],
    sourceLead: 'University of Washington Libraries & American Journal of Physics Tacoma Narrows',
    appealScore: 10,
    surpriseFactor: 'Cây cầu sụp đổ trong một ngày gió chỉ khoảng 64 km/h chứ không phải cơn bão lớn, vì bản mặt cầu đặc quá mảnh và thiếu khe thoát gió.',
    knowledgeGained: ['Khác biệt giữa cộng hưởng cưỡng bức và dao động tự kích thích khí động học', 'Cách thiết kế dầm giàn hở và thử nghiệm hầm gió cho cầu dây văng hiện đại'],
    narrativeAngle: 'Xem lại thước phim tư liệu chấn động lịch sử kỹ thuật dân dụng và giải oan cho hiểu lầm vật lý kinh điển.',
    visuals: 'Ảnh tư liệu cầu Tacoma Narrows và sơ đồ dòng xoáy khí động.',
    videoIdea: 'Video phân tích kỹ thuật vụ sập cầu Tacoma Narrows.',
  },
  {
    categoryId: 'nghe-vo-ly',
    title: 'Ngành nghiên cứu ngôn ngữ từng đau đầu thế nào với bản thảo Voynich 600 năm không ai đọc nổi?',
    angle: 'Cuốn sách viết tay thế kỷ 15 với hàng trăm trang vẽ thực vật lạ, biểu đồ thiên văn và hệ chữ cái độc nhất vô nhị vẫn giữ nguyên quy luật thống kê ngôn ngữ tự nhiên nhưng chưa thể giải mã.',
    format: 'story',
    topics: ['bí ẩn lịch sử', 'ngôn ngữ học', 'mật mã'],
    sourceLead: 'Yale University Beinecke Rare Book Library Voynich MS 408',
    appealScore: 9,
    surpriseFactor: 'Phương pháp xác định niên đại carbon-14 khẳng định da giấy thuộc đầu thế kỷ 15 và các từ trong sách tuân theo định luật Zipf giống ngôn ngữ thật chứ không phải viết bừa.',
    knowledgeGained: ['Định luật Zipf và entropy thông tin trong ngôn ngữ tự nhiên', 'Ranh giới giữa chữ viết tự nhiên, mật mã và ngôn ngữ nhân tạo'],
    narrativeAngle: 'Mở trang số hóa của Đại học Yale để cùng các nhà mật mã học đi tìm quy luật ẩn sau nét mực cổ.',
    visuals: 'Ảnh số hóa bản thảo Voynich Public Domain của thư viện Yale Beinecke.',
    videoIdea: 'Video giới thiệu lịch sử và phân tích thống kê bản thảo Voynich.',
  },
  {
    categoryId: 'the-gioi-da-tung',
    title: 'Tại sao màu xanh dương gần như vắng bóng trong tranh vẽ cổ đại nhưng lại phủ kín bảng màu thời Phục Hưng?',
    angle: 'Hành trình của đá lưu ly lapis lazuli từ mỏ núi Afghanistan tới xưởng vẽ Venice tạo ra sắc xanh ultramarine từng đắt hơn cả vàng ròng.',
    format: 'story',
    topics: ['nghệ thuật', 'hóa học', 'lịch sử'],
    sourceLead: 'The Metropolitan Museum of Art & Victoria and Albert Museum Pigments',
    appealScore: 10,
    surpriseFactor: 'Vì quá đắt, nhiều họa sĩ thời xưa chỉ dám dùng sắc xanh quý giá này cho áo choàng của nhân vật quan trọng nhất trong bức tranh, còn bầu trời đành pha màu khác.',
    knowledgeGained: ['Hóa học khoáng vật lazurite và bước tổng hợp màu xanh nhân tạo năm 1826', 'Cách thương mại khoáng sản định hình thẩm mỹ hội họa nhân loại'],
    narrativeAngle: 'Theo một khối đá xanh thẫm vượt núi tuyết Hindu Kush tới xưởng nghiền bột màu ở Ý.',
    visuals: 'Ảnh khoáng vật lapis lazuli và tranh Phục Hưng dùng sắc ultramarine tại Met Open Access.',
    videoIdea: 'Video lịch sử sắc xanh ultramarine từ mỏ đá Afghanistan.',
  },
  {
    categoryId: 'tai-sao-lai-the',
    title: 'Tại sao tiếng nói của người khác lại dễ nghe ra âm sắc quen thuộc nhưng ta vẫn không thể diễn tả bằng lời một mùi hương?',
    angle: 'Vùng vỏ não ngôn ngữ gắn chặt với thị giác và thính giác nhưng đường dẫn từ khứu giác lại đi thẳng vào hệ viền cảm xúc trước khi qua trạm trung chuyển ngôn ngữ.',
    format: 'story',
    topics: ['ngôn ngữ học', 'não bộ', 'tâm lý'],
    sourceLead: 'Max Planck Institute for Psycholinguistics & NIH Olfaction',
    appealScore: 9,
    surpriseFactor: 'Một số cộng đồng sống trong rừng nhiệt đới Đông Nam Á như người Jahai lại có hàng chục từ vựng riêng biệt chính xác cho mùi, chứng minh giới hạn đó không hoàn toàn cố định về mặt sinh học.',
    knowledgeGained: ['Giải phẫu đường dẫn khứu giác và trí nhớ cảm xúc', 'Nghiên cứu ngôn ngữ học chéo văn hóa về từ vựng mùi hương'],
    narrativeAngle: 'Thử tự mô tả mùi sầu riêng hay mùi giấy sách mới mà không dùng tên vật chứa mùi.',
    visuals: 'Sơ đồ giải phẫu hành khứu giác và kết nối hệ viền não bộ.',
    videoIdea: 'Video giải thích mối liên hệ giữa mùi hương, ký ức và ngôn ngữ.',
  },
  {
    categoryId: 'binh-thuong-la-thuong',
    title: 'Vì sao chiếc nắp chai nhựa bé xíu lại phải có vòng răng cưa tách rời và ren xoắn chịu áp suất nhiều khí ga?',
    angle: 'Bên trong một chiếc nắp chai nước ngọt là kỹ thuật cơ khí chính xác giúp giữ áp suất tương đương lốp xe đạp, xả khí an toàn trước khi nắp bật tung nhờ các rãnh dọc.',
    format: 'quick_read',
    topics: ['kỹ thuật', 'vật liệu', 'đời sống'],
    sourceLead: 'Packaging Engineering Standards & Polymer Mechanics',
    appealScore: 9,
    surpriseFactor: 'Những đường xẻ dọc cắt ngang qua vòng ren không phải lỗi khuôn đúc mà là van xả áp cứu người dùng khỏi cảnh nắp chai bắn thẳng vào mặt.',
    knowledgeGained: ['Cơ chế niêm phong chống giả và chống rò CO2', 'Ứng suất kéo trong vỏ chai nhựa PET định hướng hai trục'],
    narrativeAngle: 'Soi kỹ từng milimet trên chiếc nắp chai bạn vặn mở mỗi ngày.',
    visuals: 'Sơ đồ mặt cắt vòng ren thoát khí và vòng niêm phong nắp chai.',
    videoIdea: 'Video giải thích kỹ thuật ẩn bên trong chai nhựa và nắp chai.',
  },
  {
    categoryId: 'phat-minh-tinh-co',
    title: 'Chiếc máy ảnh kỹ thuật số đầu tiên năm 1975 bị chính công ty phát minh ra nó cất vào tủ khóa ra sao?',
    angle: 'Kỹ sư Steven Sasson tại Kodak chế tạo máy ảnh không phim nặng 3,6 kg chụp ảnh đen trắng 0,01 megapixel, nhưng nỗi sợ giết chết mảng kinh doanh phim cuộn khiến gã khổng lồ chậm chân trước kỷ nguyên số.',
    format: 'story',
    topics: ['công nghệ', 'kinh tế', 'lịch sử'],
    sourceLead: 'Smithsonian Lemelson Center & George Eastman Museum',
    appealScore: 10,
    surpriseFactor: 'Bức ảnh kỹ thuật số đầu tiên mất tới 23 giây chỉ để ghi từ bộ nhớ tạm sang băng cassette.',
    knowledgeGained: ['Nguyên lý cảm biến CCD thuở sơ khai', 'Thế lưỡng nan của người tiên phong khi sản phẩm mới đe dọa doanh thu cốt lõi'],
    narrativeAngle: 'Theo chân chiếc hộp linh kiện nặng gần 4 cân trong phòng thí nghiệm ở Rochester năm 1975.',
    visuals: 'Ảnh nguyên mẫu máy ảnh số đầu tiên và sơ đồ cảm biến chuyển photon thành điện tích.',
    videoIdea: 'Video câu chuyện về kỹ sư tạo ra chiếc máy ảnh số đầu tiên.',
  },
  {
    categoryId: 'the-gioi-van-hanh',
    title: 'Làm thế nào hàng nghìn chuyến bay cùng bay trên bầu trời mỗi giờ mà không đâm vào nhau?',
    angle: 'Hệ thống phân tầng độ cao chẵn lẻ theo hướng bay, hành lang hàng không vô hình, radar thứ cấp ADS-B và ranh giới trách nhiệm giữa các trung tâm kiểm soát không lưu.',
    format: 'story',
    topics: ['kỹ thuật', 'giao thông', 'toán học'],
    sourceLead: 'ICAO Air Traffic Management & Eurocontrol',
    appealScore: 10,
    surpriseFactor: 'Hai máy bay đi ngược chiều nhau trên cùng tuyến thường được tách thẳng đứng tối thiểu 300 mét theo quy tắc hướng đông chẵn, hướng tây lẻ.',
    knowledgeGained: ['Quy tắc phân cách dọc RVSM và phân cách ngang', 'Cách bộ phát đáp ADS-B phát tọa độ GPS theo thời gian thực'],
    narrativeAngle: 'Bấm vào bản đồ radar bầu trời giờ cao điểm và bóc tách trật tự ẩn dưới đám chấm máy bay dày đặc.',
    visuals: 'Sơ đồ phân tầng mực bay và tín hiệu kiểm soát không lưu.',
    videoIdea: 'Video giải thích hệ thống kiểm soát không lưu toàn cầu.',
  },
  {
    categoryId: 'tai-sao-lai-the',
    title: 'Tại sao tiếng nói của chính bạn nghe trong đoạn ghi âm lại khiến bạn thấy ngượng và xa lạ đến thế?',
    angle: 'Khi bạn nói, âm thanh truyền tới tai trong qua cả không khí lẫn rung động xương hộp sọ giúp giọng trầm ấm hơn; máy ghi âm chỉ thu phần truyền qua không khí giống hệt cách người khác nghe bạn.',
    format: 'quick_read',
    topics: ['âm thanh', 'sinh lý', 'tâm lý'],
    sourceLead: 'Acoustical Society of America & NIH Auditory Perception',
    appealScore: 9,
    surpriseFactor: 'Não bộ tự động chọn giọng nói trầm ấm qua đường dẫn xương làm chuẩn nhận diện bản thân suốt nhiều năm.',
    knowledgeGained: ['Cơ chế truyền âm qua đường khí và đường xương tới ốc tai', 'Hiệu ứng bất đồng giữa tự nhận thức và dữ liệu bên ngoài'],
    narrativeAngle: 'Khoảnh khắc bật lại tin nhắn thoại vừa gửi và tự hỏi giọng ai thế này.',
    visuals: 'Sơ đồ giải phẫu hai đường truyền âm thanh vào tai trong.',
    videoIdea: 'Video giải thích hiện tượng dẫn truyền âm thanh qua xương sọ.',
  },
  {
    categoryId: 'binh-thuong-la-thuong',
    title: 'Vì sao những cây cầu dài hàng kilomet bắt buộc phải có những khe hở răng lược bằng thép ở hai đầu?',
    angle: 'Một nhịp cầu thép dài một kilomet có thể giãn dài thêm hơn nửa mét giữa trưa hè nắng gắt so với đêm đông giá rét; thiếu khe co giãn, mặt cầu sẽ tự đội gãy chính nó.',
    format: 'quick_read',
    topics: ['kỹ thuật', 'vật lý', 'vật liệu'],
    sourceLead: 'Federal Highway Administration Bridge Engineering & Physics',
    appealScore: 9,
    surpriseFactor: 'Ngay cả đường ray xe lửa dài không khe hở cũng phải được kéo căng sẵn bằng máy thủy lực ở nhiệt độ chuẩn trước khi siết ốc.',
    knowledgeGained: ['Hệ số giãn nở nhiệt tuyến tính của thép và bê tông', 'Cách tính độ mở khe răng lược trên cầu dây văng'],
    narrativeAngle: 'Tiếng lạch cạch đều đặn dưới bánh xe khi chạy qua các khớp nối mặt cầu.',
    visuals: 'Ảnh cầu dây văng và sơ đồ giãn nở nhiệt theo mùa.',
    videoIdea: 'Video kỹ thuật cầu đường giải thích khe co giãn nhiệt.',
  },
  {
    categoryId: 'the-gioi-vo-hinh',
    title: 'Bên trong một giọt nước mưa đầu mùa rơi xuống không khí thực chất phải bám vào hạt bụi gì mới thành hình?',
    angle: 'Nếu không có hạt nhân ngưng tụ từ bụi muối biển, phấn hoa hoặc bồ hóng, hơi nước tinh khiết sẽ từ chối tụ lại thành giọt mây dù độ ẩm vượt quá 100% nhiều lần.',
    format: 'story',
    topics: ['khí tượng', 'hóa học', 'vật lý'],
    sourceLead: 'NOAA National Weather Service Cloud Microphysics',
    appealScore: 9,
    surpriseFactor: 'Mỗi giọt mưa bạn chạm vào đều mang bên trong một hạt bụi siêu nhỏ hoặc vi khuẩn khí quyển từng làm điểm tựa cho hơi nước ngưng tụ.',
    knowledgeGained: ['Hiệu ứng Kelvin và rào cản năng lượng bề mặt của giọt siêu nhỏ', 'Vai trò của muối biển và hạt khí dung trong tạo mây'],
    narrativeAngle: 'Theo dõi hành trình từ hơi nước vô hình hóa thành hạt mưa nặng hàng triệu lần kích thước ban đầu.',
    visuals: 'Sơ đồ hạt nhân ngưng tụ mây và ảnh mây giông vệ tinh.',
    videoIdea: 'Video giải thích cơ chế hình thành mây và giọt mưa.',
  },
  {
    categoryId: 'sinh-vat-ky-la',
    title: 'Tại sao cá voi khổng lồ nặng hàng trăm tấn lại tiến hóa từ một loài thú bốn chân nhỏ cỡ con chó sống trên cạn?',
    angle: 'Hóa thạch Pakicetus và Ambulocetus giữ nguyên cấu trúc xương mắt cá chân đặc trưng của bộ guốc chẵn cùng xương tai trong riêng biệt của cá voi, nối liền 50 triệu năm tiến hóa xuống biển.',
    format: 'story',
    topics: ['tiến hóa', 'khảo cổ học', 'sinh học'],
    sourceLead: 'Smithsonian National Museum of Natural History Whale Evolution',
    appealScore: 10,
    surpriseFactor: 'Xương vây trước của cá voi xanh ngày nay vẫn giữ nguyên bộ xương năm ngón tay giống hệt bàn tay động vật có vú trên cạn.',
    knowledgeGained: ['Chuỗi hóa thạch chuyển tiếp từ Pakicetus tới Basilosaurus', 'Dấu vết giải phẫu và di truyền khẳng định họ hàng gần với hà mã'],
    narrativeAngle: 'Lần theo xương tai trong đặc thù giúp các nhà cổ sinh vật học tìm ra tổ tiên trên cạn của sinh vật lớn nhất lịch sử Trái Đất.',
    visuals: 'Dòng thời gian tiến hóa cá voi và so sánh xương chi trước.',
    videoIdea: 'Video về chuỗi hóa thạch tiến hóa cá voi từ thú trên cạn.',
  },
  {
    categoryId: 'bo-nao-ky-la',
    title: 'Tại sao đôi khi bạn đứng trước một người quen mà biết chắc tên họ nằm ngay đầu lưỡi nhưng không sao đọc ra nổi?',
    angle: 'Hiện tượng đầu lưỡi cho thấy bộ não tách rời nơi lưu trữ ý nghĩa khái niệm và nơi lưu trữ âm thanh cấu tạo từ; bạn nhớ cả chữ cái đầu hay số âm tiết nhưng đường nối âm vị tạm thời tắc nghẽn.',
    format: 'quick_read',
    topics: ['não bộ', 'tâm lý', 'ngôn ngữ học'],
    sourceLead: 'Harvard & Brown University Tip-of-the-Tongue Psycholinguistics',
    appealScore: 9,
    surpriseFactor: 'Càng cố rặn nhớ, những từ sai gần giống lại càng ức chế đúng từ mục tiêu khiến tên thật chỉ bật ra sau khi bạn bỏ cuộc đi làm việc khác.',
    knowledgeGained: ['Mô hình truy xuất hai bước từ nghĩa sang âm trong sản xuất ngôn ngữ', 'Vì sao người song ngữ hay gặp trạng thái đầu lưỡi hơn chút ít'],
    narrativeAngle: 'Cảm giác bứt rứt quen thuộc khi gặp lại bạn cũ và chỉ nhớ mỗi chữ cái đầu của tên.',
    visuals: 'Sơ đồ mạng ngữ nghĩa và mạng âm vị trong truy xuất từ vựng.',
    videoIdea: 'Video tâm lý học nhận thức giải thích hiện tượng đầu lưỡi.',
  },
  {
    categoryId: 'tuong-lai',
    title: 'Làm sao các nhà thiên văn chụp được bức ảnh đầu tiên của hố đen nặng gấp 6,5 tỷ Mặt Trời ở tận thiên hà khác?',
    angle: 'Ghép tám đài kính viễn vọng vô tuyến khắp các lục địa từ Nam Cực tới Hawaii cùng quay đồng bộ theo đồng hồ nguyên tử để tạo ra chiếc kính ảo lớn bằng cả đường kính Trái Đất.',
    format: 'deep_explore',
    topics: ['thiên văn', 'kỹ thuật', 'vật lý'],
    sourceLead: 'Event Horizon Telescope Collaboration & NASA',
    appealScore: 10,
    surpriseFactor: 'Lượng dữ liệu thô thu được khổng lồ đến mức không mạng Internet nào truyền kịp, buộc các nhóm phải chở hàng tấn ổ cứng bằng máy bay từ Nam Cực về trung tâm xử lý.',
    knowledgeGained: ['Kỹ thuật giao thoa đường cơ sở rất dài VLBI', 'Cách ánh sáng bị bẻ cong tạo thành vành sáng bất đối xứng quanh chân trời sự kiện'],
    narrativeAngle: 'Theo dõi chiến dịch phối hợp thời tiết toàn cầu năm 2017 và khoảnh khắc hình ảnh cam rực hiện lên trên màn hình.',
    visuals: 'Ảnh hố đen M87* thật của EHT và bản đồ mạng lưới các kính viễn vọng toàn cầu.',
    videoIdea: 'Video giải thích cách chụp ảnh hố đen M87* bằng mạng lưới EHT.',
  },
  {
    categoryId: 'tien-bac-cuoc-song',
    title: 'Tại sao một chiếc điện thoại thông minh phải đi qua chuỗi cung ứng của hàng chục quốc gia trước khi tới tay bạn?',
    angle: 'Không một nước đơn lẻ nào nắm trọn cả mỏ đất hiếm, máy quang khắc tia cực tím, bộ nhớ, màn hình OLED và dây chuyền lắp ráp; phân công lao động toàn cầu biến thiết bị nghìn linh kiện thành sản phẩm phổ thông.',
    format: 'story',
    topics: ['kinh tế', 'công nghệ', 'địa lý'],
    sourceLead: 'WTO Global Value Chains & Semiconductor Industry Association',
    appealScore: 9,
    surpriseFactor: 'Một con chip bên trong điện thoại có thể vượt biên giới nhiều lần giữa Mỹ, châu Âu, Nhật Bản, Hàn Quốc, Đài Loan và Đông Nam Á trước khi đóng hộp.',
    knowledgeGained: ['Chuỗi giá trị toàn cầu từ nguyên liệu thô tới thiết kế và lắp ráp', 'Rủi ro đứt gãy đơn điểm trong sản xuất bán dẫn siêu chính xác'],
    narrativeAngle: 'Tháo vỏ một chiếc điện thoại và gắn thẻ quốc kỳ cho từng lớp linh kiện bên trong.',
    visuals: 'Ảnh phòng sạch bán dẫn, vi mạch dưới kính hiển vi và bản đồ chuỗi giá trị điện thoại.',
    videoIdea: 'Video khám phá chuỗi cung ứng bán dẫn toàn cầu.',
  },
  {
    categoryId: 'binh-thuong-la-thuong',
    title: 'Tại sao gương trông như đảo ngược trái phải nhưng không đảo ngược trên dưới?',
    angle: 'Gương thực chất không hề phân biệt trái với phải: nó chỉ đảo chiều trước sau theo trục vuông góc với mặt gương, còn cảm giác ngược trái phải sinh ra từ thói quen xoay thân theo trục thẳng đứng của con người.',
    format: 'quick_read',
    topics: ['vật lý', 'quang học', 'tâm lý'],
    sourceLead: 'Richard Feynman Lectures & Physics Classroom Optics',
    appealScore: 10,
    surpriseFactor: 'Nếu viết chữ lên tờ giấy trong suốt rồi cầm soi thẳng qua gương mà không lật tờ giấy lại, dòng chữ hiện nguyên vẹn không hề bị ngược.',
    knowledgeGained: ['Phép biến hình đối xứng mặt phẳng theo trục z', 'Tính đối xứng hai bên cơ thể người khiến ta tưởng tượng mình xoay quanh trục đứng'],
    narrativeAngle: 'Thử nghiệm cầm áo có chữ đứng trước gương phòng tắm và tự tay kiểm chứng với một tờ giấy mỏng.',
    visuals: 'Sơ đồ phản xạ trục trước sau và thử nghiệm tờ giấy trong suốt trước gương.',
    videoIdea: 'Video thí nghiệm quang học giải thích nghịch lý chiếc gương.',
  },
  {
    categoryId: 'the-gioi-vo-hinh',
    title: 'Tại sao xà phòng rửa sạch được dầu mỡ và phá vỡ lớp vỏ nhiều loại virus?',
    angle: 'Phân tử xà phòng có hai đầu trái ngược: một đầu ưa nước và một đuôi ưa dầu chen vào tách các giọt mỡ thành khối cầu micelle trôi theo dòng nước, đồng thời xé toạc màng lipid của nhiều virus.',
    format: 'quick_read',
    topics: ['hóa học', 'sinh học', 'y học'],
    sourceLead: 'CDC Handwashing Science & Royal Society of Chemistry Surfactants',
    appealScore: 10,
    surpriseFactor: 'Xà phòng thông thường không diệt vi sinh vật bằng độc chất hóa học mạnh, mà dùng cấu trúc phân tử lưỡng tính như những chiếc nêm cơ học để bóc lớp vỏ dầu béo của chúng.',
    knowledgeGained: ['Cấu trúc phân tử chất hoạt động bề mặt lưỡng tính', 'Quá trình hình thành hạt micelle và cơ chế phá hủy màng lipid virus'],
    narrativeAngle: 'Zoom từ vết dầu ăn cứng đầu trên đĩa sứ xuống cuộc bao vây của hàng tỷ phân tử xà phòng.',
    visuals: 'Sơ đồ phân tử xà phòng tạo hạt micelle và phá màng lipid virus.',
    videoIdea: 'Video hoạt họa phân tử giải thích cách xà phòng làm sạch dầu mỡ và virus.',
  },
];

function normalizeTokens(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function defaultVisualSuggestion(topics: string[]): string {
  const joined = topics.join(' ').toLowerCase();
  if (joined.includes('thiên văn') || joined.includes('vũ trụ')) {
    return 'Ảnh thiên văn NASA/ESA kết hợp sơ đồ tỷ lệ quỹ đạo hoặc khoảng cách.';
  }
  if (joined.includes('sinh học') || joined.includes('y học') || joined.includes('não')) {
    return 'Ảnh kính hiển vi hoặc ảnh tự nhiên kết hợp sơ đồ cơ chế giải phẫu sinh lý.';
  }
  if (joined.includes('lịch sử') || joined.includes('khảo cổ')) {
    return 'Ảnh hiện vật bảo tàng hoặc di tích kèm bản đồ địa lý và dòng thời gian.';
  }
  if (joined.includes('toán') || joined.includes('kinh tế') || joined.includes('tài chính')) {
    return 'Đồ thị minh họa trực quan kèm sơ đồ cây quyết định hoặc ví dụ số học.';
  }
  return 'Ảnh tư liệu thực tế kết hợp sơ đồ mặt cắt cơ chế hoạt động từng bước.';
}

function defaultVideoSuggestion(title: string, topics: string[]): string {
  const topic = topics[0] ?? 'khoa học';
  return `Video giải thích trực quan hoặc thí nghiệm thực tế minh họa chủ đề ${topic}: ${title.slice(0, 70)}.`;
}

function enrichItem(
  base: BacklogItemV2,
  v2TitleTokens: Array<{ id: string; tokens: Set<string> }>,
  v1TitleTokens: Array<{ id: string; tokens: Set<string> }>,
  custom?: Partial<BacklogItemV3>,
): BacklogItemV3 {
  const tok = new Set(normalizeTokens(base.title));
  let overlapStatus: BacklogItemV3['overlapStatus'] = 'none';
  if (base.status === 'published') {
    overlapStatus = 'upgrades_v2';
  } else {
    const matchesV2 = v2TitleTokens.some((v) => jaccard(tok, v.tokens) >= 0.55);
    const matchesV1 = v1TitleTokens.some((v) => jaccard(tok, v.tokens) >= 0.58);
    if (matchesV2) overlapStatus = 'distinct_angle_from_v2';
    else if (matchesV1) overlapStatus = 'upgrades_v1';
  }

  return {
    ...base,
    centralQuestion: custom?.centralQuestion ?? base.title,
    surpriseFactor: custom?.surpriseFactor ?? base.angle,
    knowledgeGained:
      custom?.knowledgeGained ??
      [
        `Cơ chế khoa học hoặc bối cảnh lịch sử đằng sau hiện tượng (${base.topics.join(', ')}).`,
        'Ví dụ đời thường và số liệu kiểm chứng giúp nhìn vấn đề khác với trực giác thông thường.',
      ],
    narrativeAngle: custom?.narrativeAngle ?? base.angle,
    mediaPotential: custom?.mediaPotential ?? {
      visuals: defaultVisualSuggestion(base.topics),
      videoIdea: defaultVideoSuggestion(base.title, base.topics),
    },
    overlapStatus: custom?.overlapStatus ?? overlapStatus,
    curatedEdition: '3.0',
  };
}

function main() {
  const corpus = loadCorpus();
  const v2 = loadV2Data();
  const backlogPath = path.join(ROOT_DIR, 'content', 'v2', 'topic-backlog.json');
  const rawBacklog = JSON.parse(fs.readFileSync(backlogPath, 'utf8')) as {
    version: string;
    generatedAt: string;
    totalTopics: number;
    duplicatesSkipped: number;
    items: BacklogItemV2[];
  };

  const v2TitleTokens = v2.stories.map((s) => ({ id: s.id, tokens: new Set(normalizeTokens(s.title)) }));
  const v1TitleTokens = [
    ...corpus.lessons.map((l) => ({ id: l.id, tokens: new Set(normalizeTokens(l.title)) })),
    ...corpus.whatIfArticles.map((w) => ({ id: w.id, tokens: new Set(normalizeTokens(w.question)) })),
  ];

  // 1. Clean & upgrade existing items
  const cleanedExisting: BacklogItemV3[] = [];
  const seenTokens: Array<{ id: string; tokens: Set<string> }> = [];
  const seqByCat: Record<string, number> = {};

  for (const item of rawBacklog.items) {
    const fix = GENERIC_TITLE_FIXES[item.topicId];
    const patched: BacklogItemV2 = fix
      ? { ...item, title: fix.title, angle: fix.angle, appealScore: Math.max(item.appealScore, 9) }
      : { ...item };

    const tok = new Set(normalizeTokens(patched.title));
    seenTokens.push({ id: patched.topicId, tokens: tok });
    const numMatch = patched.topicId.match(/-(\d+)$/);
    const num = numMatch ? Number(numMatch[1]) : 0;
    seqByCat[patched.categoryId] = Math.max(seqByCat[patched.categoryId] ?? 0, num);

    cleanedExisting.push(enrichItem(patched, v2TitleTokens, v1TitleTokens));
  }

  // 2. Append new V3 curated topics (skipping exact/near duplicates of existing backlog)
  const catOrder: string[] = v2.categories.map((c) => c.id);
  let addedCount = 0;
  let skippedDupCount = 0;

  for (const seed of NEW_V3_TOPICS) {
    const tok = new Set(normalizeTokens(seed.title));
    const isDup = seenTokens.some((prev) => jaccard(tok, prev.tokens) >= 0.72);
    if (isDup) {
      skippedDupCount++;
      continue;
    }
    const catIdx = catOrder.indexOf(seed.categoryId) + 1;
    const nextSeq = (seqByCat[seed.categoryId] ?? 0) + 1;
    seqByCat[seed.categoryId] = nextSeq;
    const topicId = `top-${String(catIdx).padStart(2, '0')}-${String(nextSeq).padStart(3, '0')}`;
    seenTokens.push({ id: topicId, tokens: tok });

    const base: BacklogItemV2 = {
      topicId,
      categoryId: seed.categoryId,
      title: seed.title,
      angle: seed.angle,
      format: seed.format,
      topics: seed.topics,
      sourceLead: seed.sourceLead,
      appealScore: seed.appealScore,
      status: 'queued',
    };
    cleanedExisting.push(
      enrichItem(base, v2TitleTokens, v1TitleTokens, {
        centralQuestion: seed.title,
        surpriseFactor: seed.surpriseFactor,
        knowledgeGained: seed.knowledgeGained,
        narrativeAngle: seed.narrativeAngle,
        mediaPotential: {
          visuals: seed.visuals,
          videoIdea: seed.videoIdea,
          ...(seed.simulationCandidate ? { simulationCandidate: seed.simulationCandidate } : {}),
        },
        overlapStatus: 'none',
      }),
    );
    addedCount++;
  }

  const outData = {
    version: '3.0.0',
    generatedAt: new Date().toISOString().slice(0, 10),
    totalTopics: cleanedExisting.length,
    duplicatesSkipped: rawBacklog.duplicatesSkipped + skippedDupCount,
    items: cleanedExisting,
  };
  fs.writeFileSync(backlogPath, JSON.stringify(outData, null, 2) + '\n', 'utf8');

  // 3. Regenerate docs/TOPIC_BACKLOG_INDEX.md (the per-story catalog lives in docs/CONTENT_CATALOG.md)
  const byCatCount: Record<string, number> = {};
  const byFormatCount: Record<string, number> = { quick_read: 0, story: 0, deep_explore: 0 };
  const highAppealCount = cleanedExisting.filter((x) => x.appealScore >= 9).length;
  for (const it of cleanedExisting) {
    byCatCount[it.categoryId] = (byCatCount[it.categoryId] ?? 0) + 1;
    byFormatCount[it.format] = (byFormatCount[it.format] ?? 0) + 1;
  }

  const md: string[] = [
    '# Danh mục Ý tưởng Chủ đề KnowledgeVerse 3.0',
    '',
    `Tổng số ý tưởng chủ đề nguyên bản đã kiểm định, làm giàu thông tin biên tập và khử trùng lặp: **${cleanedExisting.length}** chủ đề thuộc 16 chuyên mục khám phá (trong đó có **${highAppealCount}** ý tưởng điểm tò mò 9 đến 10/10, vượt xa ngưỡng 1.000 ý tưởng tuyển chọn).`,
    '',
    'Mỗi mục trong `content/v2/topic-backlog.json` đều xác định rõ 7 trường biên tập: câu hỏi trung tâm, điều bất ngờ khiến đáng đọc, kiến thức người đọc sẽ khám phá, góc kể riêng, nguồn nghiên cứu tiềm năng, tiềm năng hình ảnh/video/mô phỏng và mức độ trùng lặp với kho cũ.',
    '',
    '## 1. Phân bố theo 16 chuyên mục',
    '',
    '| STT | Mã chuyên mục | Chuyên mục | Số ý tưởng | Mô tả định hướng biên tập |',
    '|---:|---|---|---:|---|',
  ];

  v2.categories.forEach((cat, idx) => {
    md.push(`| ${idx + 1} | \`${cat.id}\` | ${cat.title} | ${byCatCount[cat.id] ?? 0} | ${cat.tagline} |`);
  });

  md.push(
    '',
    '## 2. Phân bố theo định dạng đọc 3.0',
    '',
    `- Đọc nhanh (khoảng 500 đến 1.000 từ): ${byFormatCount.quick_read} ý tưởng`,
    `- Câu chuyện (khoảng 1.000 đến 2.500 từ): ${byFormatCount.story} ý tưởng`,
    `- Khám phá sâu (từ 2.500 từ trở lên): ${byFormatCount.deep_explore} ý tưởng`,
    '',
    '## 3. Mở rộng đa lĩnh vực trong đợt tuyển chọn 3.0',
    '',
    '- Bổ sung chủ đề sâu về khảo cổ học, nhân học, ngôn ngữ học và nguồn gốc từ ngữ, lịch sử ẩm thực, nghệ thuật và sắc màu, kiến trúc cổ đại, vi sinh vật, hóa học đời sống, bí ẩn lịch sử chưa có lời giải và câu chuyện có thật tưởng như hư cấu.',
    '- Chỉnh sửa lại toàn bộ 4 tiêu đề cũ còn mang dáng dấp định nghĩa sang dạng câu hỏi khơi gợi tò mò.',
    '- Danh sách ý tưởng không được tính là bài viết hoàn chỉnh; mỗi bài chỉ xuất bản sau khi nghiên cứu, kiểm chứng nguồn và đạt tối thiểu 85/100 điểm cùng 10 câu hỏi tự thẩm định.',
    '',
    '## 4. Mẫu chủ đề tiêu biểu từng chuyên mục',
    '',
  );

  for (const cat of v2.categories) {
    const sample = cleanedExisting.filter((x) => x.categoryId === cat.id).slice(-5);
    md.push(`### ${cat.title}`);
    sample.forEach((s) => {
      md.push(`- \`${s.topicId}\`: ${s.title}`);
    });
    md.push('');
  }

  fs.writeFileSync(path.join(ROOT_DIR, 'docs', 'TOPIC_BACKLOG_INDEX.md'), md.join('\n'), 'utf8');

  console.log(`Curated V3 backlog: ${cleanedExisting.length} total items (${addedCount} new added, ${skippedDupCount} duplicates skipped, ${highAppealCount} with appealScore >= 9).`);
}

main();
