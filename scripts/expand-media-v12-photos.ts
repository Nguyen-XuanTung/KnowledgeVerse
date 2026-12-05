import fs from 'node:fs';
import path from 'node:path';
import type { AssetRecord } from '../src/domain/schemas/index.ts';
import { fetchWikimediaImage, type MediaFetchSpec } from './fetch-verified-media.ts';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const PHOTO_SPECS: MediaFetchSpec[] = [
  // Engineering, Automotive, Energy, Bridges
  {
    assetId: 'eng-four-cylinder-cutaway',
    commonsTitle: 'File:Moskvitch-408 engine cutaway Moscow museum of transport.jpg',
    titleVi: 'Mặt cắt động cơ đốt trong bốn xi lanh tại bảo tàng kỹ thuật',
    altVi: 'Mô hình mặt cắt thực tế của động cơ bốn xi lanh để lộ piston, thanh truyền, trục khuỷu và xupáp',
    captionVi: 'Mặt cắt động cơ ô tô bốn xi lanh thẳng hàng cho thấy vị trí buồng đốt, xupáp nạp xả, piston và trục khuỷu truyền lực.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-22-03', 'les-dd-22-04', 'les-22-01'],
  },
  {
    assetId: 'eng-piston-conrod',
    commonsTitle: 'File:Piston and connecting rod.jpg',
    titleVi: 'Cụm piston và thanh truyền trong động cơ đốt trong',
    altVi: 'Piston kim loại gắn vòng xéc măng nối với thanh truyền thép của động cơ đốt trong',
    captionVi: 'Piston chịu áp suất khí cháy giãn nở và truyền lực qua thanh truyền để làm quay trục khuỷu.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-22-03', 'les-dd-22-04'],
  },
  {
    assetId: 'eng-crankshaft-machining',
    commonsTitle: 'File:Machining crankshaft.jpg',
    titleVi: 'Trục khuỷu kim loại gia công chính xác',
    altVi: 'Trục khuỷu thép với các cổ trục lệch tâm đang được gia công cơ khí',
    captionVi: 'Các cổ khuỷu lệch tâm biến chuyển động tịnh tiến lên xuống của piston thành chuyển động quay liên tục truyền tới hộp số.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-22-03', 'les-dd-22-04'],
  },
  {
    assetId: 'eng-fordson-engine-cutaway',
    commonsTitle: 'File:Manly 1919 Fig 127 Fordson engine cutaway.png',
    titleVi: 'Bản vẽ cắt lớp cấu tạo động cơ bốn kỳ và hộp số cổ điển',
    altVi: 'Hình cắt dọc kỹ thuật động cơ đốt trong cổ điển thể hiện xi lanh, trục cam, bánh đà và bộ truyền động',
    captionVi: 'Hình vẽ kỹ thuật cắt lớp thể hiện sự liên kết cơ khí giữa xi lanh, trục khuỷu, bánh đà và trục truyền động.',
    mediaKind: 'diagram_raster',
    relatedLessonIds: ['les-22-03', 'les-22-01'],
  },
  {
    assetId: 'eng-turbofan-cutaway',
    commonsTitle: 'File:CF6-6 engine cutaway.jpg',
    titleVi: 'Mặt cắt động cơ phản lực cánh quạt đẩy (Turbofan) CF6',
    altVi: 'Động cơ phản lực máy bay được cắt dọc phơi bày quạt hút trước, máy nén nhiều tầng và buồng đốt tuabin',
    captionVi: 'Động cơ turbofan tạo lực đẩy lớn nhờ luồng khí lạnh từ quạt lớn phía trước kết hợp luồng khí nóng qua tuabin lõi.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-22-04', 'les-dd-22-02'],
  },
  {
    assetId: 'eng-steam-locomotive-cutaway',
    commonsTitle: 'File:Cutaway steam locomotive.jpg',
    titleVi: 'Mặt cắt đầu máy xe lửa hơi nước cho thấy lò đốt và ống sinh hơi',
    altVi: 'Đầu máy hơi nước cắt lớp lộ buồng đốt than, nồi hơi ống lửa và xi lanh đẩy bánh xe',
    captionVi: 'Nhiệt từ buồng đốt đun sôi nước thành hơi áp suất cao đẩy piston chuyển động qua lại trong chu trình nhiệt lực.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-22-01', 'les-02-03', 'les-12-03'],
  },
  {
    assetId: 'eng-archimedes-screw',
    commonsTitle: 'File:An Archimedes Screw, Pumping Station, Allington - geograph.org.uk - 1510634.jpg',
    titleVi: 'Trục vít Archimedes ứng dụng trong trạm bơm thủy lực hiện đại',
    altVi: 'Trục xoắn kim loại lớn đặt nghiêng nâng dòng nước từ mức thấp lên mức cao tại trạm bơm',
    captionVi: 'Nguyên lý mặt phẳng nghiêng cuốn quanh trục giúp nâng khối lượng nước lớn với độ tin cậy cơ học cao.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-22-02', 'les-dd-02-02'],
  },
  {
    assetId: 'eng-cable-stayed-bridge',
    commonsTitle: 'File:Kampen, Molenbrug. 28-02-2022. (actm.) 01.jpg',
    titleVi: 'Cầu dây văng với hệ cáp xiên neo trực tiếp từ tháp trụ tới mặt cầu',
    altVi: 'Cây cầu dây văng có tháp trụ cao và các bó cáp thép căng hình quạt nâng đỡ dầm cầu',
    captionVi: 'Trong cầu dây văng, từng bó cáp chịu kéo truyền thẳng tải trọng dầm cầu lên đỉnh tháp chịu nén và xuống móng.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-22-05', 'les-22-06'],
  },
  {
    assetId: 'eng-wind-turbine-nacelle',
    commonsTitle: 'File:Nacelle of Turbine Tower No 26 - geograph.org.uk - 824692.jpg',
    titleVi: 'Khoang máy phát (nacelle) của tua bin điện gió',
    altVi: 'Vỏ khoang máy phát điện gió nặng nhiều tấn nằm phía sau trục cánh quạt trên trụ tháp cao',
    captionVi: 'Bên trong nacelle đặt hộp số tăng tốc, trục quay và máy phát điện biến đổi động năng gió thành điện năng xoay chiều.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-22-01', 'les-02-06'],
  },
  {
    assetId: 'eng-solar-pv-plant',
    commonsTitle: 'File:Nueziders-Alte Landstrasse-photovoltaic roof power plant-07ASD.jpg',
    titleVi: 'Nhà máy điện mặt trời quang điện (PV) quy mô công nghiệp',
    altVi: 'Cánh đồng hàng nghìn tấm pin quang điện hấp thụ bức xạ Mặt Trời cạnh sân bay',
    captionVi: 'Hiệu ứng quang điện trong lớp bán dẫn p-n chuyển đổi trực tiếp photon ánh sáng Mặt Trời thành dòng điện một chiều.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-22-01', 'les-02-17'],
  },
  {
    assetId: 'eng-hoover-generators',
    commonsTitle: 'File:Hoover Dam Generators.jpg',
    titleVi: 'Dãy máy phát điện tua bin công suất lớn tại đập thủy điện Hoover',
    altVi: 'Hành lang nhà máy thủy điện với các tổ máy phát điện hình trụ đặt thẳng hàng',
    captionVi: 'Dòng nước áp suất cao làm quay roto nam châm điện bên trong stato cuộn đồng, tạo ra điện áp nhờ cảm ứng Faraday.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-02-06', 'les-22-01'],
  },
  // Computing & Semiconductors
  {
    assetId: 'com-mosfet-early-oxide',
    commonsTitle: 'File:1957(Figure 9)-Gate oxide transistor by Frosch and Derrick.png',
    titleVi: 'Cấu trúc transistor lớp oxit cổng đầu tiên (Frosch và Derrick, 1957)',
    altVi: 'Ảnh tư liệu cấu trúc bán dẫn tạo tiền đề cho công nghệ MOSFET trong mọi vi mạch hiện đại',
    captionVi: 'Lớp cách điện silicon dioxide trên bề mặt bán dẫn là bước ngoặt mở đường cho vi mạch tích hợp mật độ tỷ transistor.',
    mediaKind: 'diagram_raster',
    relatedLessonIds: ['les-dd-22', 'les-20-03'],
  },
  {
    assetId: 'com-silicon-die-microscope',
    commonsTitle: 'File:Silicon chip from a computer laser mouse under a microscope 50х.jpg',
    titleVi: 'Bề mặt vi mạch tích hợp (IC die) phóng đại 50 lần dưới kính hiển vi',
    altVi: 'Mạch điện tử siêu nhỏ nhiều màu ánh kim với các đường dây dẫn vi mô trên tấm silicon',
    captionVi: 'Trên diện tích vài milimet vuông silicon tập trung hàng trăm nghìn tới hàng tỷ transistor nối bằng nhiều lớp dây kim loại.',
    mediaKind: 'microscopy',
    relatedLessonIds: ['les-20-01', 'les-dd-22'],
  },
  {
    assetId: 'com-cleanroom-wafer',
    commonsTitle: 'File:Precision Wafer Processing in a Cleanroom.png',
    titleVi: 'Xử lý tấm bán dẫn silicon trong phòng sạch chế tạo vi mạch',
    altVi: 'Kỹ sư mặc đồ phòng sạch kiểm tra đĩa bán dẫn trong dây chuyền sản xuất chip điện tử',
    captionVi: 'Chỉ một hạt bụi nhỏ hơn micromet cũng có thể làm hỏng hàng trăm mạch vi xử lý trong quá trình quang khắc bán dẫn.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-dd-22', 'les-03-18'],
  },
  {
    assetId: 'com-eniac-programmers',
    commonsTitle: 'File:Two women operating ENIAC (full resolution).jpg',
    titleVi: 'Hai nữ kỹ sư lập trình máy tính điện tử đa năng ENIAC năm 1946',
    altVi: 'Hai nữ kỹ sư điều chỉnh bảng cáp cắm và công tắc trên hệ thống máy tính ống chân không ENIAC',
    captionVi: 'Thế hệ máy tính điện tử đầu tiên lập trình bằng dây cắm vật lý trước khi kiến trúc chương trình lưu trữ ra đời.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['les-20-01', 'les-12-11'],
  },
  // Astronomy & Space
  {
    assetId: 'ast-solar-eclipse-2017',
    commonsTitle: 'File:2017 Total Solar Eclipse (AFRC2017-0233-008).jpg',
    titleVi: 'Nhật thực toàn phần làm lộ vành nhật hoa Mặt Trời (NASA)',
    altVi: 'Đĩa Mặt Trăng che kín Mặt Trời trên nền trời tối, để lộ quầng sáng trắng vươn xa quanh viền',
    captionVi: 'Khi Mặt Trăng che khuất quang cầu chói lòa, lớp khí quyển nhật hoa nóng hàng triệu độ hiện rõ cho các quan sát khoa học.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['les-01-13', 'les-01-01'],
  },
  {
    assetId: 'ast-jwst-cluster',
    commonsTitle: 'File:Webb opens a Treasure Chest filled with stars ESA524464.jpg',
    titleVi: 'Cụm sao và tinh vân trẻ quan sát bằng hồng ngoại qua kính Webb',
    altVi: 'Hàng nghìn ngôi sao xanh và cam rực rỡ xuyên qua màn bụi vũ trụ trong ảnh hồng ngoại ESA Webb',
    captionVi: 'Quan sát hồng ngoại của kính JWST xuyên qua lớp bụi dày đặc giúp nhìn thấy những ngôi sao mới đang hình thành.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['les-01-03', 'les-01-06'],
  },
  {
    assetId: 'ast-apollo11-launch',
    commonsTitle: 'File:Apollo 11 Launch - GPN-2000-000630.jpg',
    titleVi: 'Tên lửa đẩy Saturn V phóng tàu Apollo 11 rời bệ phóng năm 1969',
    altVi: 'Tên lửa khổng lồ Saturn V bốc lên trong cột khói lửa rực sáng từ bệ phóng 39A',
    captionVi: 'Định luật bảo toàn động lượng và phương trình tên lửa Tsiolkovsky cho phép tầng đẩy nhiều cấp đạt vận tốc vũ trụ.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-01-07', 'les-01-11'],
  },
  {
    assetId: 'ast-ssme-test-fire',
    commonsTitle: 'File:Space Shuttle Main Engine (SSME) Test Firing - GPN-2000-000055.jpg',
    titleVi: 'Thử nghiệm động cơ tên lửa nhiên liệu lỏng hydro và oxy (NASA)',
    altVi: 'Ngọn lửa phản lực xanh lam rực rỡ phun từ miệng loa động cơ tên lửa trên giàn thử tĩnh',
    captionVi: 'Loa phun hình chuông tăng tốc luồng khí xả siêu thanh giúp tối đa hóa xung lực đẩy riêng trong chân không.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-01-07', 'les-02-03'],
  },
  {
    assetId: 'ast-apollo12-craters',
    commonsTitle: 'File:Apollo 12 Mission image - Lunar surface (AS12-47-6938).jpg',
    titleVi: 'Bề mặt đầy hố va chạm thiên thạch của Mặt Trăng chụp từ Apollo 12',
    altVi: 'Bề mặt xám khô cằn của Mặt Trăng với các miệng hố tròn sắc nét vì không có khí quyển xói mòn',
    captionVi: 'Thiếu khí quyển và kiến tạo mảng giúp các hố va chạm hàng tỷ năm trước vẫn được bảo tồn nguyên vẹn trên Mặt Trăng.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['les-01-12', 'les-dd-01-03'],
  },
  // Physics
  {
    assetId: 'phy-foucault-pendulum',
    commonsTitle: 'File:Foucault pendulum pantheon paris 2006.jpg',
    titleVi: 'Con lắc Foucault tại điện Pantheon, Paris chứng minh Trái Đất tự quay',
    altVi: 'Quả cầu kim loại nặng treo trên dây cáp dài phía dưới mái vòm cao kèm vòng chia độ',
    captionVi: 'Mặt phẳng dao động của con lắc giữ nguyên hướng trong không gian quán tính khiến người đứng trên Trái Đất thấy quỹ đạo quay chậm.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-dd-02-03', 'les-02-12'],
  },
  {
    assetId: 'phy-magnet-iron-filings',
    commonsTitle: 'File:Bar-magnet-iron-filings max.jpg',
    titleVi: 'Đường sức từ hiện hình qua mạt sắt quanh thanh nam châm thẳng',
    altVi: 'Các hạt mạt sắt xếp thành đường cong nối từ cực Bắc sang cực Nam của thanh nam châm',
    captionVi: 'Mạt sắt bị từ hóa cục bộ và xoay dọc theo hướng từ trường, phác họa trực quan hình dạng đường sức từ.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-02-06', 'les-02-16'],
  },
  {
    assetId: 'phy-wave-interference-tank',
    commonsTitle: 'File:Rippletanksource1plus2superpositionBnW.png',
    titleVi: 'Giao thoa hai nguồn sóng kết hợp trên mặt nước trong bể gợn sóng',
    altVi: 'Ảnh chụp giao thoa sóng đồng tâm tạo thành các dải cực đại sáng và cực tiểu triệt tiêu xen kẽ',
    captionVi: 'Khi hai sóng cùng tần số gặp nhau, biên độ cộng hưởng tại nơi cùng pha và triệt tiêu nhau tại nơi ngược pha.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-02-04', 'les-02-05'],
  },
  {
    assetId: 'phy-van-de-graaff',
    commonsTitle: 'File:Van de Graaff (25112074267).jpg',
    titleVi: 'Máy phát tĩnh điện Van de Graaff tích tụ điện áp cao',
    altVi: 'Trụ cách điện đỡ quả cầu kim loại sáng bóng phát tia lửa phóng tĩnh điện khi trình diễn vật lý',
    captionVi: 'Đai cao su chuyển động mang điện tích lên bề mặt cầu rỗng tạo hiệu điện thế hàng trăm nghìn vôn.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-02-06', 'les-02-19'],
  },
  {
    assetId: 'phy-prism-wall-spectrum',
    commonsTitle: 'File:Light spectrum on a wall caused by sunlight going through prism and then through handmade glass.jpg',
    titleVi: 'Quang phổ liên tục của ánh sáng trắng tán sắc qua lăng kính thủy tinh',
    altVi: 'Dải màu cầu vồng từ đỏ đến tím hắt lên tường từ chùm tia nắng xuyên qua lăng kính',
    captionVi: 'Chiết suất thủy tinh phụ thuộc bước sóng làm ánh sáng tím bị lệch góc lớn hơn ánh sáng đỏ khi đi qua lăng kính.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-02-01', 'les-02-05'],
  },
  // Biology, Neuroscience, Medicine, Earth
  {
    assetId: 'bio-chloroplast-stomata',
    commonsTitle: 'File:Leaf epithelium, guard cells, stomatal pore and peripheral chloroplasts.jpg',
    titleVi: 'Lục lạp xanh và tế bào khí khổng trên biểu bì lá cây dưới kính hiển vi',
    altVi: 'Ảnh hiển vi quang học màu xanh lá cho thấy các hạt lục lạp xếp quanh tế bào bảo vệ khí khổng',
    captionVi: 'Diệp lục bên trong lục lạp hấp thụ photon đỏ và lam để chuyển hóa CO2 và nước thành đường hữu cơ và oxy.',
    mediaKind: 'microscopy',
    relatedLessonIds: ['les-05-02', 'les-05-01'],
  },
  {
    assetId: 'bio-dna-cpk-model',
    commonsTitle: 'File:DNA Helix CPK.jpg',
    titleVi: 'Mô hình phân tử không gian ba chiều của chuỗi xoắn kép DNA',
    altVi: 'Mô hình cầu nối các nguyên tử carbon, nitơ, oxy và photpho tạo hai mạch xoắn kép DNA',
    captionVi: 'Khung đường photphat ưa nước nằm bên ngoài còn các cặp bazơ nitơ A-T và G-C liên kết hydro ở lõi xoắn.',
    mediaKind: 'diagram_raster',
    relatedLessonIds: ['les-05-04', 'les-05-01'],
  },
  {
    assetId: 'bio-mitosis-fluorescence',
    commonsTitle: 'File:208031 EPFL David Suter Sox2.jpg',
    titleVi: 'Phân bào nguyên nhiễm quan sát bằng huỳnh quang tại phòng thí nghiệm',
    altVi: 'Tế bào phát huỳnh quang xanh lam và xanh lục đang tách nhiễm sắc thể trong giai đoạn phân chia',
    captionVi: 'Các nhiễm sắc thể nhân đôi được thoi phân bào kéo tách đều về hai cực trước khi tế bào tách làm đôi.',
    mediaKind: 'microscopy',
    relatedLessonIds: ['les-05-06', 'les-05-04'],
  },
  {
    assetId: 'med-vaccine-clinic',
    commonsTitle: 'File:Smallpox vaccine in the Pentagon\'s health care clinic.jpg',
    titleVi: 'Chuẩn bị lọ vắc xin và kim tiêm chủng phòng bệnh truyền nhiễm',
    altVi: 'Nhân viên y tế chuẩn bị lọ vắc xin và kim tiêm bảo hộ trong phòng tiêm chủng',
    captionVi: 'Vắc xin đưa kháng nguyên an toàn vào cơ thể để tế bào B và T tạo trí nhớ miễn dịch lâu dài trước khi gặp mầm bệnh thật.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-06-05', 'les-06-06'],
  },
  {
    assetId: 'med-capillary-rbc-tem',
    commonsTitle: 'File:A red blood cell in a capillary, pancreatic tissue - TEM.jpg',
    titleVi: 'Hồng cầu đi xuyên qua thành mao mạch hẹp dưới kính hiển vi TEM',
    altVi: 'Ảnh hiển vi điện tử cắt lớp tế bào hồng cầu dẻo dai uốn lượn bên trong lòng mao mạch siêu nhỏ',
    captionVi: 'Độ đàn hồi cao giúp hồng cầu lách qua các mao mạch đường kính nhỏ hơn chính nó để trao đổi oxy với mô.',
    mediaKind: 'microscopy',
    relatedLessonIds: ['les-06-02', 'les-06-01'],
  },
  {
    assetId: 'neu-two-photon-brain',
    commonsTitle: 'File:Two-photon microscopy of in vivo brain function.jpg',
    titleVi: 'Ghi hình mạng lưới tế bào thần kinh sống bằng kính hiển vi hai photon',
    altVi: 'Mạng lưới nơ ron phát huỳnh quang với hàng loạt nhánh sợi trục và gai khớp nối chằng chịt',
    captionVi: 'Kính hiển vi hai photon cho phép quan sát xung canxi hoạt động bên trong vỏ não sống ở độ phân giải tế bào.',
    mediaKind: 'microscopy',
    relatedLessonIds: ['les-07-01', 'les-07-02'],
  },
  {
    assetId: 'nat-heart-reef-aerial',
    commonsTitle: 'File:Heart Reef and Lagoon Great Barrier Reef.jpg',
    titleVi: 'Hệ sinh thái rạn san hô và đầm phá ở Rạn san hô Great Barrier',
    altVi: 'Ảnh chụp từ trên cao khối rạn san hô tự nhiên nổi bật giữa làn nước biển xanh ngọc',
    captionVi: 'Rạn san hô nước nông chỉ chiếm dưới 1% diện tích đại dương nhưng là nơi sinh sống của khoảng 25% loài sinh vật biển.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-09-02', 'les-11-05'],
  },
  {
    assetId: 'geo-glacier-retreat',
    commonsTitle: 'File:Grinnell Glacier 2019.jpg',
    titleVi: 'Sông băng núi Grinnell đang thu hẹp diện tích theo biến đổi khí hậu (USGS)',
    altVi: 'Khối sông băng trắng nằm cạnh hồ băng tan dưới thung lũng núi đá dựng đứng',
    captionVi: 'Hồ nước tan chảy ở chân sông băng cho thấy sự sụt giảm khối lượng băng núi suốt thế kỷ qua do nhiệt độ tăng.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-11-01', 'les-11-02'],
  },
  {
    assetId: 'geo-rock-strata',
    commonsTitle: 'File:Grand Staircase-big.jpg',
    titleVi: 'Các tầng đá trầm tích xếp lớp hàng trăm triệu năm tại Grand Staircase',
    altVi: 'Vách núi lộ nhiều lớp đá màu đỏ, vàng và trắng xếp chồng theo thứ tự địa tầng rõ rệt',
    captionVi: 'Theo nguyên lý chồng lớp địa chất, các tầng trầm tích phía dưới thường cổ hơn các tầng tích tụ phía trên.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-10-03', 'les-10-02'],
  },
  {
    assetId: 'cli-supercell-tornado',
    commonsTitle: 'File:Supercell with Tornado.jpg',
    titleVi: 'Cụm mây giông siêu ổ (Supercell) hình thành phễu lốc xoáy trên đồng bằng',
    altVi: 'Khối mây giông khổng lồ xoáy tròn sẫm màu với cột vòi rồng nối từ đáy mây xuống mặt đất',
    captionVi: 'Độ đứt gió theo phương thẳng đứng làm cột khí đối lưu bốc lên xoay mạnh tạo cấu trúc bão giông siêu ổ.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-11-03', 'les-10-12'],
  },
  // History, Vietnam, Architecture, Economy, Art
  {
    assetId: 'his-terracotta-army',
    commonsTitle: 'File:Xian China Terracotta-Army-Museum-04.jpg',
    titleVi: 'Cỗ xe ngựa đồng phục dựng tại Bảo tàng Binh mã dũng Tần Thủy Hoàng, Tây An',
    altVi: 'Tượng bốn con ngựa và người đánh xe bằng đồng tinh xảo dưới lọng che tại Bảo tàng Lăng mộ Tần Thủy Hoàng',
    captionVi: 'Kỹ thuật đúc đồng ghép nhiều chi tiết chuẩn xác thời Tần thế kỷ 3 TCN phản ánh trình độ luyện kim và tổ chức sản xuất quy mô lớn.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['les-12-02', 'les-12-01'],
  },
  {
    assetId: 'his-machu-picchu',
    commonsTitle: 'File:Machu Picchu, Perú, 2015-07-30, DD 47.JPG',
    titleVi: 'Thành cổ Inca Machu Picchu với kỹ thuật ruộng bậc thang chống sạt lở',
    altVi: 'Quần thể kiến trúc đá xám trên đỉnh núi cao Andes bao quanh bởi ruộng bậc thang xanh mướt',
    captionVi: 'Người Inca xây dựng hệ thống thoát nước ngầm dưới ruộng bậc thang giúp nông nghiệp bền vững trên sườn dốc núi Andes.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-12-06', 'les-14-05'],
  },
  {
    assetId: 'vn-thang-long-citadel',
    commonsTitle: 'File:Central Sector of the Imperial Citadel of Thang Long - Hanoi.jpg',
    titleVi: 'Đoan Môn trong Khu di tích Trung tâm Hoàng thành Thăng Long, Hà Nội',
    altVi: 'Cổng thành gạch cổ kính với năm vòm cuốn và gác lầu mái ngói tại Hoàng thành Thăng Long',
    captionVi: 'Di sản Hoàng thành Thăng Long bảo tồn các tầng văn hóa nối tiếp từ thời Đại La đến các triều đại Lý, Trần, Lê, Nguyễn.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-13-02', 'les-13-01'],
  },
  {
    assetId: 'vn-one-pillar-pagoda',
    commonsTitle: 'File:One Pillar Pagoda, Hanoi (1345321938).jpg',
    titleVi: 'Chùa Một Cột với kết cấu đài sen gỗ vươn lên trên một trụ đá',
    altVi: 'Ngôi chùa mái cong truyền thống dựng trên cột trụ đơn giữa hồ nước hình vuông nhỏ',
    captionVi: 'Hệ thống kèo xiên đỡ sàn chùa phân tán đều tải trọng về trục trụ chính biểu trưng cho đóa sen nở trên mặt nước.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-13-02', 'les-23-04'],
  },
  {
    assetId: 'vn-chua-cau-hoian',
    commonsTitle: 'File:Hội An, Chùa Cầu, 2020-01 CN-02.jpg',
    titleVi: 'Chùa Cầu Hội An, dấu ấn giao lưu văn hóa thương cảng quốc tế thế kỷ 17',
    altVi: 'Cây cầu gỗ có mái che lợp ngói âm dương bắc qua lạch nước tại phố cổ Hội An',
    captionVi: 'Công trình kết hợp kiến trúc cầu mái che truyền thống và dấu ấn giao thương Nhật, Hoa, Việt tại đô thị cảng cổ Hội An.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-13-04', 'les-23-04'],
  },
  {
    assetId: 'vn-my-son-sanctuary',
    commonsTitle: 'File:My Son Sanctuary - MySon10256.jpg',
    titleVi: 'Khu đền tháp Chăm Pa tại Thánh địa Mỹ Sơn, Quảng Nam',
    altVi: 'Các ngọn tháp gạch nung màu đỏ nâu đứng hài hòa trong thung lũng núi rừng miền Trung',
    captionVi: 'Kỹ thuật xây gạch Chăm không lộ mạch vữa giúp nhiều cụm tháp đền tại Mỹ Sơn đứng vững suốt hàng thế kỷ.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-13-03', 'les-23-03'],
  },
  {
    assetId: 'art-sistine-chapel',
    commonsTitle: "File:'Adam's Creation Sistine Chapel ceiling' by Michelangelo JBU33.jpg",
    titleVi: 'Bích họa trần nhà nguyện Sistine của Michelangelo thời Phục Hưng',
    altVi: 'Tác phẩm hội họa Phục Hưng miêu tả bàn tay sắp chạm nhau với giải phẫu cơ thể sống động',
    captionVi: 'Hội họa Phục Hưng đỉnh cao kết hợp hiểu biết giải phẫu học người, ánh sáng khối và bố cục hình học cân đối.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['les-23-02', 'les-12-04'],
  },
  {
    assetId: 'eco-suez-canal-iss',
    commonsTitle: 'File:Ever Given in Suez Canal viewed from ISS.jpg',
    titleVi: 'Kênh đào Suez và nút thắt chuỗi cung ứng toàn cầu nhìn từ vệ tinh',
    altVi: 'Ảnh vệ tinh tuyến kênh hẹp Suez nối Biển Đỏ và Địa Trung Hải với dòng tàu hàng chờ thông thương',
    captionVi: 'Sự cố tắc nghẽn một tàu siêu trọng tại kênh đào Suez năm 2021 làm gián đoạn hàng tỷ USD hàng hóa toàn cầu mỗi ngày.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['les-17-04', 'les-16-05'],
  },
];

async function main() {
  const outDir = path.join(ROOT_DIR, 'public', 'media', 'photos');
  const regPath = path.join(ROOT_DIR, 'content', 'registries', 'assets', 'v12-photos.json');
  const corpus = loadCorpus();

  const seenSha = new Set(corpus.assets.map((a) => a.sha256));
  const seenPhash = new Set(corpus.assets.map((a) => a.perceptualHash));

  let existing: AssetRecord[] = [];
  if (fs.existsSync(regPath)) {
    existing = JSON.parse(fs.readFileSync(regPath, 'utf8')) as AssetRecord[];
  }
  const byId = new Map(existing.map((a) => [a.assetId, a]));

  const results: AssetRecord[] = [];
  const failed: string[] = [];

  for (const spec of PHOTO_SPECS) {
    const prev = byId.get(spec.assetId);
    if (prev && fs.existsSync(path.join(ROOT_DIR, 'public', prev.localPath.replace(/^\//, '')))) {
      results.push({ ...prev, relatedLessonIds: spec.relatedLessonIds });
      continue;
    }

    let asset: AssetRecord | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      asset = await fetchWikimediaImage(spec, outDir);
      if (asset) break;
      await sleep(3500);
    }

    if (!asset) {
      failed.push(spec.assetId);
      console.warn(`FAILED: ${spec.assetId}`);
      await sleep(700);
      continue;
    }

    if (seenSha.has(asset.sha256) || seenPhash.has(asset.perceptualHash)) {
      failed.push(`${spec.assetId}(duplicate)`);
      console.warn(`DUPLICATE HASH SKIPPED: ${spec.assetId}`);
      await sleep(700);
      continue;
    }

    seenSha.add(asset.sha256);
    seenPhash.add(asset.perceptualHash);
    results.push(asset);
    console.log(`Fetched ${spec.assetId} -> ${asset.localPath} (${asset.dimensions.width}x${asset.dimensions.height}, ${asset.license})`);
    await sleep(700);
  }

  fs.mkdirSync(path.dirname(regPath), { recursive: true });
  fs.writeFileSync(regPath, JSON.stringify(results, null, 2) + '\n', 'utf8');
  console.log(`Total v12-photos saved: ${results.length}/${PHOTO_SPECS.length}. Failed: ${failed.length} [${failed.join(', ')}]`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
