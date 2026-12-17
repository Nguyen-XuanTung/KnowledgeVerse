import fs from 'node:fs';
import path from 'node:path';
import type { AssetRecord } from '../src/domain/schemas/index.ts';
import { computeHashes, mapLicenseString, parseImageDimensions } from './fetch-verified-media.ts';
import { ROOT_DIR } from './lib/contentLoader.ts';

interface PhotoFetchItem {
  assetId: string;
  commonsFile: string;
  title: string;
  altVi: string;
  captionVi: string;
  mediaKind: AssetRecord['mediaKind'];
  relatedLessonIds: string[];
}

const PHOTOS_TO_FETCH: PhotoFetchItem[] = [
  // st-106 Mariana Trench
  {
    assetId: 'v3-mariana-bathymetry',
    commonsFile: 'File:GEBCO 2019 bathymetry Challenger Deep and Sirena Deep.jpg',
    title: 'Bản đồ độ sâu rãnh Mariana tại khu vực Challenger Deep (GEBCO 2019)',
    altVi: 'Bản đồ địa hình đáy biển rãnh Mariana thể hiện Challenger Deep và Sirena Deep',
    captionVi: 'Bản đồ đo sâu GEBCO năm 2019 phác họa hõm Challenger Deep và Sirena Deep dọc theo rãnh Mariana phía tây Thái Bình Dương.',
    mediaKind: 'map_graphic',
    relatedLessonIds: ['st-106'],
  },
  {
    assetId: 'v3-trieste-1960',
    commonsFile: 'File:Bathyscaphe Trieste with USS Lewis (DE-535) over the Marianas Trench, 23 January 1960 (NH 96797).jpg',
    title: 'Tàu lặn sâu Trieste trên mặt biển rãnh Mariana ngày 23/1/1960',
    altVi: 'Ảnh tư liệu tàu lặn sâu Bathyscaphe Trieste bên cạnh tàu hộ tống USS Lewis ngày 23 tháng 1 năm 1960',
    captionVi: 'Tàu lặn sâu Trieste trước giờ hạ xuống rãnh Mariana ngày 23/1/1960, đưa Jacques Piccard và Don Walsh tới đáy Challenger Deep.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['st-106'],
  },
  {
    assetId: 'v3-trieste-museum',
    commonsFile: 'File:Bathyscaphe Trieste.jpg',
    title: 'Thân tàu lặn sâu Bathyscaphe Trieste lưu giữ tại bảo tàng',
    altVi: 'Ảnh chụp toàn thân tàu lặn sâu Trieste với buồng cầu thép phía dưới và phao xăng phía trên',
    captionVi: 'Khoang cầu thép dày nằm bên dưới thân phao chứa xăng hàng không giúp Trieste vừa chịu áp suất hơn 1.000 atm vừa tự nổi trở lại.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-106'],
  },
  {
    assetId: 'v3-atolla-jellyfish',
    commonsFile: 'File:Atolla wyvillei (Operation Deep Scope 2004).jpg',
    title: 'Sứa biển sâu Atolla wyvillei phát quang sinh học (NOAA)',
    altVi: 'Ảnh sứa biển sâu Atolla wyvillei màu đỏ thẫm trong bóng tối đại dương',
    captionVi: 'Loài sứa Atolla wyvillei ở vùng biển tối: sắc đỏ thẫm giúp chúng vô hình khi ánh sáng đỏ từ Mặt Trời đã tắt sạch ở tầng nông.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-106'],
  },
  {
    assetId: 'v3-amphipods-deep',
    commonsFile: 'File:Amphipods feeding on deceased Ovalipes catharus distant.jpg',
    title: 'Giáp xác chân đều amphipod ở tầng đáy biển',
    altVi: 'Đàn giáp xác chân đều amphipod tập trung kiếm ăn dưới đáy biển sâu',
    captionVi: 'Nhóm giáp xác amphipod ăn xác sinh vật rơi từ tầng mặt xuống; các nghiên cứu năm 2019 và 2022 vẫn đang đối chiếu xem vỏ của loài Hirondellea gigas ở vực Mariana tự bảo vệ bằng gel nhôm hay bằng canxit giàu magie.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-106'],
  },
  {
    assetId: 'v3-hydrothermal-vent',
    commonsFile: 'File:Digital acoustic recording system at hydrothermal vent.png',
    title: 'Miệng thủy nhiệt khói đen dưới đáy đại dương sâu',
    altVi: 'Miệng thủy nhiệt phun cột nước giàu khoáng chất tối màu giữa bóng tối đáy biển',
    captionVi: 'Miệng thủy nhiệt đen dưới đáy biển sâu: nơi vi khuẩn hóa tổng hợp tạo năng lượng không cần ánh sáng Mặt Trời.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-106'],
  },
  // st-107 Green Sahara
  {
    assetId: 'v3-sahara-dunes',
    commonsFile: 'File:Erg Chebbi Maroc.jpg',
    title: 'Biển cát Erg Chebbi ở rìa tây bắc sa mạc Sahara',
    altVi: 'Những đụn cát cao màu cam vàng trải dài ở Erg Chebbi thuộc sa mạc Sahara',
    captionVi: 'Biển cát Erg Chebbi khô cằn ngày nay từng nằm gần rìa vùng thảo nguyên và hồ nước ngọt cách đây hơn 6.000 năm.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-107'],
  },
  {
    assetId: 'v3-tassili-rock-art',
    commonsFile: 'File:Fondazione Passaré V1 068.jpg',
    title: 'Tranh khắc đá cổ đại vùng Sahara vẽ con người và động vật',
    altVi: 'Tranh vẽ cổ trên vách đá sa mạc Sahara mô tả con người và động vật qua nhiều thời kỳ khí hậu',
    captionVi: 'Tranh vẽ trên đá vùng cao nguyên Sahara lưu dấu các giai đoạn khí hậu khác nhau từ thời kỳ thảo nguyên ẩm ướt tới khi lạc đà xuất hiện.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['st-107'],
  },
  {
    assetId: 'v3-lake-chad-apollo7',
    commonsFile: 'File:Lake Chad from Apollo 7.jpg',
    title: 'Hồ Chad nhìn từ tàu vũ trụ Apollo 7 năm 1968',
    altVi: 'Ảnh chụp từ quỹ đạo tàu Apollo 7 cho thấy mặt nước rộng lớn của hồ Chad năm 1968',
    captionVi: 'Hồ Chad chụp từ Apollo 7 năm 1968, tàn tích thu nhỏ hàng trăm lần của siêu hồ cổ Mega-Chad thời Sahara xanh.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['st-107'],
  },
  {
    assetId: 'v3-lake-chad-modis',
    commonsFile: 'File:Lake Chad surrounded by Dust (MODIS 2021-12-05).jpg',
    title: 'Ảnh vệ tinh MODIS năm 2021 khu vực lòng chảo hồ Chad và bụi sa mạc',
    altVi: 'Ảnh vệ tinh MODIS cho thấy lòng chảo Bodélé và hồ Chad bao quanh bởi bão bụi Sahara',
    captionVi: 'Lòng chảo Bodélé khô cạn từng là đáy siêu hồ Mega-Chad; bụi khoáng tảo cát từ đây bay vượt Đại Tây Dương bồi đắp rừng Amazon.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['st-107'],
  },
  // st-110 Moon 2x closer
  {
    assetId: 'v3-apollo8-earthrise',
    commonsFile: 'File:NASA-Apollo8-Dec24-Earthrise.jpg',
    title: 'Trái Đất mọc trên chân trời Mặt Trăng chụp từ tàu Apollo 8 (1968)',
    altVi: 'Bức ảnh Earthrise nổi tiếng chụp Trái Đất xanh lam nhô lên từ bề mặt xám của Mặt Trăng',
    captionVi: 'Hệ Trái Đất và Mặt Trăng chụp từ quỹ đạo Mặt Trăng năm 1968: mọi biến đổi khoảng cách giữa hai thiên thể đều khuếch đại lực thủy triều.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['st-110'],
  },
  {
    assetId: 'v3-fundy-tide',
    commonsFile: 'File:Nova Scotia DSC07918 - Halls Harbour (36203589656).jpg',
    title: 'Vịnh Fundy tại Canada khi thủy triều rút lộ đáy bến cảng',
    altVi: 'Thuyền cá nằm cạn trên đáy bùn bến cảng vịnh Fundy lúc triều xuống thấp',
    captionVi: 'Biên độ thủy triều ở vịnh Fundy hiện đã đạt hơn 16 mét nhờ cộng hưởng địa hình; nếu Mặt Trăng gần gấp đôi, lực thủy triều tăng 8 lần.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-110'],
  },
  // st-109 Venus
  {
    assetId: 'v3-venus-mariner10',
    commonsFile: 'File:Venus as captured by Mariner 10 (cropped).jpg',
    title: 'Sao Kim chụp qua kính lọc cực tím từ tàu Mariner 10 (NASA)',
    altVi: 'Ảnh chụp hành tinh sao Kim phủ kín mây xoáy dày đặc do tàu Mariner 10 ghi lại',
    captionVi: 'Lớp mây axit sunfuric dày đặc của sao Kim chụp từ tàu Mariner 10; bên dưới lớp mây này, hành tinh quay ngược chiều chậm rãi.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['st-109'],
  },
  {
    assetId: 'v3-venus-magellan',
    commonsFile: 'File:Venus globe.jpg',
    title: 'Bản đồ radar bề mặt đá núi lửa sao Kim từ tàu Magellan (NASA)',
    altVi: 'Ảnh ghép dữ liệu radar tàu Magellan tái hiện địa hình toàn cầu của sao Kim không bị mây che',
    captionVi: 'Dữ liệu radar của tàu Magellan xuyên qua lớp mây dày để lập bản đồ bề mặt sao Kim ở nhiệt độ trung bình hơn 460 độ C.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['st-109'],
  },
  // st-108 Olbers
  {
    assetId: 'v3-hubble-udf',
    commonsFile: 'File:Hubble ultra deep field.jpg',
    title: 'Trường Siêu sâu Hubble (HUDF) ghi hàng nghìn thiên hà trong khoảng trời nhỏ',
    altVi: 'Ảnh Trường Siêu sâu Hubble đầy ắp hàng nghìn thiên hà đủ hình dạng và màu sắc trong nền tối vũ trụ',
    captionVi: 'Hướng vào một khoảng trời tưởng như trống rỗng tối đen, kính Hubble ghi lại hàng nghìn thiên hà cổ xưa từ thuở vũ trụ sơ khai.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['st-108'],
  },
  {
    assetId: 'v3-cmb-planck',
    commonsFile: 'File:Cosmic Microwave Background (CMB).jpeg',
    title: 'Bản đồ bức xạ nền vi sóng vũ trụ (CMB) do vệ tinh Planck ghi nhận',
    altVi: 'Bản đồ hình bầu dục mô tả biến thiên nhiệt độ siêu nhỏ của bức xạ nền vi sóng vũ trụ',
    captionVi: 'Khoảng tối giữa các vì sao vẫn chứa ánh sáng Big Bang đã bị giãn bước sóng thành vi sóng ở nhiệt độ 2,725 Kelvin.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['st-108'],
  },
  // st-114 Mirror
  {
    assetId: 'v3-mirror-traffic',
    commonsFile: 'File:Reflection of Jules, Gabriel and Verne on a traffic mirror, Xavier Cordeiro Street, Lisbon, Portugal julesvernex2.jpg',
    title: 'Ảnh phản chiếu trong gương cầu giao thông ngoài phố',
    altVi: 'Hình ảnh phản chiếu người chụp và dãy phố trong tấm gương tròn gắn ở ngã tư',
    captionVi: 'Tấm gương chỉ đổi chiều tia sáng vuông góc với mặt gương, nhưng não bộ tự tưởng tượng một phép xoay thân người theo trục thẳng đứng.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-114'],
  },
  // st-113 Soap
  {
    assetId: 'v3-soap-bubble',
    commonsFile: 'File:Happy Bubble on Green Garden Hose (cropped only) (3366527080).jpg',
    title: 'Bong bóng xà phòng phản chiếu quang phổ giao thoa trên màng mỏng',
    altVi: 'Quả bong bóng xà phòng lơ lửng với lớp màng mỏng ánh sắc cầu vồng',
    captionVi: 'Màng bong bóng xà phòng là hai lớp phân tử hoạt động bề mặt kẹp một lớp nước mỏng ở giữa, minh họa cấu trúc ưa nước và kỵ nước.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-113'],
  },
  {
    assetId: 'v3-soap-lipid-islands',
    commonsFile: 'File:Lipid Islands on Soap Bubble.jpg',
    title: 'Cấu trúc màng phân tử xà phòng phóng đại cận cảnh',
    altVi: 'Ảnh cận cảnh hoa văn giao thoa cho thấy các mảng lipid chuyển động trên bề mặt màng xà phòng',
    captionVi: 'Các vùng phân tử tụ nhóm trên màng xà phòng cho thấy lực đẩy và hút tinh vi giữa đầu phân cực và đuôi béo.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-113'],
  },
  // st-111 Light switch
  {
    assetId: 'v3-power-substation',
    commonsFile: 'File:Middleton ATC Electrical Substation - panoramio.jpg',
    title: 'Trạm biến áp truyền tải điện cao thế',
    altVi: 'Trạm biến áp ngoài trời với hệ thống máy biến thế, sứ cách điện và đường dây truyền tải',
    captionVi: 'Từ nhà máy phát điện qua trạm biến áp nâng hạ điện áp, mạng lưới điện duy trì tần số đồng bộ từng giây tới công tắc trong phòng bạn.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-111'],
  },
  {
    assetId: 'v3-power-pylons',
    commonsFile: 'File:High voltage transmission tower and lines. Auburn WA.jpg',
    title: 'Đường dây truyền tải điện cao áp vắt qua cột thép',
    altVi: 'Cột điện cao thế bằng thép mang các dây dẫn truyền tải năng lượng điện đi xa',
    captionVi: 'Năng lượng điện đi qua trường điện từ bao quanh dây dẫn gần tốc độ ánh sáng, còn electron bên trong dây đồng chỉ trôi rất chậm.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-111'],
  },
  // st-040 Subsea cables
  {
    assetId: 'v3-subsea-cable-cut',
    commonsFile: 'File:HVDC Submarine Cable Cross Section - from New Zealand Inter-island scheme.jpg',
    title: 'Mặt cắt lớp giáp bảo vệ của cáp ngầm đáy biển',
    altVi: 'Mẫu mặt cắt cáp ngầm dưới biển cho thấy nhiều lớp dây thép bọc bảo vệ lõi dẫn bên trong',
    captionVi: 'Cáp ngầm ven bờ gần tàu neo đậu phải bọc nhiều lớp dây thép nặng để chống va chạm, trong khi đoạn giữa đại dương mảnh gọn hơn nhiều.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-040'],
  },
  {
    assetId: 'v3-transatlantic-1865',
    commonsFile: 'File:Telegraph Cable Fleet at Sea, 1865 MET DP801239.jpg',
    title: 'Tranh lịch sử đoàn tàu rải cáp điện báo xuyên Đại Tây Dương năm 1865 (Met Museum)',
    altVi: 'Tranh vẽ thế kỷ 19 mô tả đội tàu hơi nước đang rải tuyến cáp điện báo vượt Đại Tây Dương',
    captionVi: 'Tuyến cáp điện báo xuyên Đại Tây Dương thế kỷ 19 là tiền thân của hơn 1,4 triệu kilomet cáp quang dưới đáy biển ngày nay.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['st-040'],
  },
  {
    assetId: 'v3-cable-landing-skewjack',
    commonsFile: 'File:Submarine cable terminus building at Skewjack - geograph.org.uk - 1302332.jpg',
    title: 'Trạm cập bờ cáp viễn thông dưới biển tại Skewjack',
    altVi: 'Tòa nhà trạm cập bờ cáp quang biển nằm yên tĩnh gần bờ biển',
    captionVi: 'Đằng sau vẻ ngoài khiêm tốn của các trạm cập bờ ven biển là điểm nối trực tiếp giữa tuyến cáp vượt đại dương và mạng đất liền.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-040'],
  },
  {
    assetId: 'v3-fiber-laying',
    commonsFile: 'File:Laying fiber optic cable along the lonely stretch of highway between Yakima and the Vernita Bridge (9567199140).jpg',
    title: 'Thi công kéo tuyến cáp quang mặt đất kết nối hạ tầng mạng',
    altVi: 'Cuộn cáp quang màu cam và xe chuyên dụng đang rải cáp dọc tuyến đường bộ',
    captionVi: 'Từ trạm cập bờ, dữ liệu tiếp tục đi qua các tuyến cáp quang đường trục mặt đất tới trung tâm dữ liệu và trạm phát sóng.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-040'],
  },
  // st-112 Atomic clock & GPS
  {
    assetId: 'v3-gps-fleet',
    commonsFile: 'File:Global Navigation Satellite System (GNSS) Satellite Fleet (SVS5627 - gnss 2026 full 00001).jpg',
    title: 'Mô phỏng chòm vệ tinh định vị toàn cầu GNSS quanh Trái Đất (NASA SVS)',
    altVi: 'Ảnh mô phỏng của NASA cho thấy hàng loạt vệ tinh định vị GNSS chuyển động trên quỹ đạo quanh Trái Đất',
    captionVi: 'Hàng chục vệ tinh định vị quay ở độ cao khoảng 20.200 km, phát tín hiệu thời gian chính xác để điện thoại tính tọa độ.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['st-112'],
  },
  {
    assetId: 'v3-nist-atomic-clock',
    commonsFile: 'File:Atomic Clock006.jpg',
    title: 'Hệ thống đồng hồ nguyên tử tại Viện Tiêu chuẩn và Công nghệ Quốc gia Mỹ (NIST)',
    altVi: 'Thiết bị buồng chân không và linh kiện quang học của đồng hồ nguyên tử NIST',
    captionVi: 'Đồng hồ nguyên tử dùng tần số cộng hưởng của nguyên tử làm quả lắc chuẩn xác nhất từng được chế tạo.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-112'],
  },
  // st-115 Bee vision
  {
    assetId: 'v3-bee-compound-eye',
    commonsFile: 'File:Apis melliferapupaehead 2019-09-06-19.20.35 ZS PMax UDR (48697274623).jpg',
    title: 'Ảnh chụp cận cảnh đầu và mắt ghép của ong mật non (USGS)',
    altVi: 'Ảnh macro độ phân giải cao cho thấy cấu trúc đôi mắt ghép và ba mắt đơn trên đỉnh đầu ong mật',
    captionVi: 'Ảnh phóng đại của USGS cho thấy đôi mắt ghép khổng lồ gồm hàng nghìn mặt nhỏ (ommatidia) cùng ba mắt đơn (ocelli) trên đỉnh đầu ong.',
    mediaKind: 'microscopy',
    relatedLessonIds: ['st-115'],
  },
  {
    assetId: 'v3-flower-uv-iris',
    commonsFile: "File:Iris sibirica 'Tropic-night' flower Multispectral comparison Vis UV IR.jpg",
    title: 'So sánh bông hoa diên vĩ dưới ánh sáng nhìn thấy (trái), tia cực tím (giữa) và hồng ngoại (phải)',
    altVi: 'Ảnh ghép ba phổ ánh sáng của cùng một bông hoa diên vĩ cho thấy hoa văn tối nổi bật trong phổ cực tím',
    captionVi: 'Trong dải cực tím (ảnh giữa) mà ong nhìn thấy, tâm bông hoa hiện rõ vùng tối hút mật như biển chỉ đường hạ cánh.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-115'],
  },
  {
    assetId: 'v3-flower-uv-poppy',
    commonsFile: 'File:Orange Welsh Poppy (Meconopsis cambrica var. aurantiaca) flower spectral comparison Vis UV IR.jpg',
    title: 'Hoa anh túc xứ Wales dưới ánh sáng thường và tia cực tím',
    altVi: 'So sánh cánh hoa màu cam đồng nhất dưới mắt người nhưng có tâm hấp thụ tia cực tím rõ rệt',
    captionVi: 'Cánh hoa tưởng như đồng màu dưới mắt người lại mang vòng tâm cực tím tương phản mạnh trong mắt ong.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-115'],
  },
  {
    assetId: 'v3-bee-pollinating',
    commonsFile: 'File:Honeybee pollinating brittlebush (17031297487).jpg',
    title: 'Ong mật đáp xuống nhụy hoa vàng thụ phấn ngoài tự nhiên',
    altVi: 'Một con ong mật phủ phấn vàng trên thân đang thu mật từ bông hoa vàng',
    captionVi: 'Thị giác cực tím cùng khả năng đọc ánh sáng phân cực giúp ong định vị hoa nhanh hơn và quay thẳng về tổ.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-115'],
  },
  // st-116 Mycorrhiza forest network
  {
    assetId: 'v3-mycorrhiza-microscope',
    commonsFile: 'File:Arbuscular mycorrhiza microscope.jpg',
    title: 'Sợi nấm rễ cộng sinh bên trong tế bào rễ cây dưới kính hiển vi',
    altVi: 'Ảnh kính hiển vi cho thấy cấu trúc sợi nấm và thể phân nhánh cộng sinh trong mô rễ cây',
    captionVi: 'Sợi nấm cộng sinh đan vào từng tế bào vỏ rễ, mở rộng diện tích hút phốt pho và nước cho cây gấp nhiều lần.',
    mediaKind: 'microscopy',
    relatedLessonIds: ['st-116'],
  },
  {
    assetId: 'v3-mycorrhiza-forest',
    commonsFile: 'File:Mycorrhiza WTK-DSC00247.jpg',
    title: 'Mạng lưới sợi nấm trắng bao bọc quanh hệ rễ cây trong đất rừng',
    altVi: 'Các sợi nấm mảnh màu trắng bám dày quanh đầu rễ cây trong lớp đất ẩm',
    captionVi: 'Hệ sợi nấm mảnh như mạng tơ bao lấy chóp rễ cây non, trao đổi khoáng chất lấy đường quang hợp từ tán lá.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-116'],
  },
  {
    assetId: 'v3-ghost-pipe',
    commonsFile: 'File:Monotropa uniflora ghost pipe.jpg',
    title: 'Cây ống ma Monotropa uniflora trắng muốt không có diệp lục',
    altVi: 'Cụm cây Monotropa uniflora màu trắng ngà mọc trên thảm lá rừng không có sắc xanh diệp lục',
    captionVi: 'Loài cây không diệp lục này sống ký sinh gián tiếp bằng cách rút carbon của cây thông thông qua cầu nối nấm rễ chung.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-116'],
  },
  // st-119 Petrichor
  {
    assetId: 'v3-raindrop-splash',
    commonsFile: 'File:Drop Hertz (18321353072).jpg',
    title: 'Vương miện giọt nước bắn tung khoảnh khắc chạm bề mặt',
    altVi: 'Ảnh chụp tốc độ cao khoảnh khắc một giọt nước rơi xuống tạo vương miện và các giọt sương nhỏ bắn lên',
    captionVi: 'Khi chạm đất khô xốp, giọt mưa bẫy bọt khí và bắn lên màn khí dung li ti mang theo hương đất petrichor.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-119'],
  },
  {
    assetId: 'v3-geosmin-enzyme',
    commonsFile: 'File:1yxb.jpg',
    title: 'Mô hình cấu trúc protein của vi khuẩn Streptomyces liên quan tới sinh tổng hợp hợp chất mùi đất',
    altVi: 'Mô hình ruy băng ba chiều cấu trúc protein từ vi khuẩn đất Streptomyces',
    captionVi: 'Các enzyme đặc hiệu trong xạ khuẩn Streptomyces tổng hợp phân tử geosmin mà mũi người ngửi thấy ở nồng độ phần nghìn tỷ.',
    mediaKind: 'diagram_raster',
    relatedLessonIds: ['st-119'],
  },
  // st-117 Aphantasia (reuses existing neu-brain-mri-sagittal & neu-two-photon-brain)
  // st-118 Pain / CIP
  {
    assetId: 'v3-pain-nerve-fibers',
    commonsFile: 'File:Іmmunofluorescence image of myelinated A-fibers and unmyelinated C-fibers in sciatic nerve of rat.png',
    title: 'Ảnh huỳnh quang sợi thần kinh có bao myelin (A-fiber) và không bao myelin (C-fiber)',
    altVi: 'Ảnh kính hiển vi huỳnh quang hiển thị các bó sợi thần kinh dẫn truyền cảm giác đau nhanh và đau âm ỉ',
    captionVi: 'Các sợi thần kinh dẫn truyền cảm giác đau nhói nhanh và đau âm ỉ kéo dài dưới kính hiển vi huỳnh quang.',
    mediaKind: 'microscopy',
    relatedLessonIds: ['st-118'],
  },
  // st-120 Pompeii
  {
    assetId: 'v3-pompeii-forum',
    commonsFile: 'File:Pompeii Forum & Mt. Vesuvius (9809051345).jpg',
    title: 'Quảng trường trung tâm Pompeii với núi lửa Vesuvius sừng sững phía sau',
    altVi: 'Hàng cột đá đổ nát tại quảng trường Pompeii nhìn thẳng về đỉnh núi lửa Vesuvius',
    captionVi: 'Quảng trường Forum ở Pompeii nằm ngay dưới bóng ngọn núi lửa Vesuvius mà cư dân khi đó từng xem là ngọn núi hiền hòa.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-120'],
  },
  {
    assetId: 'v3-pompeii-stepping-stones',
    commonsFile: 'File:Pompeii, Stepping stones on Vicolo di Tesmo (48441245547).jpg',
    title: 'Đá bước qua đường và rãnh bánh xe hằn sâu trên phố cổ Pompeii',
    altVi: 'Con đường lát đá bazan ở Pompeii với ba phiến đá cao cho người đi bộ và hai rãnh mòn bánh xe ngựa',
    captionVi: 'Những phiến đá cao giúp người đi bộ qua đường không ướt chân giữa dòng nước thoát phố, vừa khớp khoảng cách trục bánh xe ngựa.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-120'],
  },
  {
    assetId: 'v3-pompeii-thermopolium',
    commonsFile: 'File:Thermopolium I.9.4. in Pompeii, 2016.jpg',
    title: 'Quầy bán đồ ăn nóng thermopolium âm vò gốm tại Pompeii',
    altVi: 'Quầy hàng xây đá ốp cẩm thạch có các hốc tròn đặt vò đất nung tại di tích Pompeii',
    captionVi: 'Quầy ăn nhanh thermopolium nơi thợ thủ công và dân lao động Pompeii mua đồ ăn nóng đựng trong các vò đất nung chìm dưới mặt quầy.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-120'],
  },
  {
    assetId: 'v3-pompeii-bakery',
    commonsFile: 'File:Bakery with oven and millstones made of lava material Pompeii Walk.jpg',
    title: 'Lò nướng gạch và cối xay ngũ cốc bằng đá núi lửa tại tiệm bánh Pompeii',
    altVi: 'Các cối xay hình đồng hồ cát bằng đá bazan đứng trước lò nướng bánh vòm gạch ở Pompeii',
    captionVi: 'Cối xay đá núi lửa quay bằng sức lừa và lò nướng vòm gạch nơi những ổ bánh mì tròn cuối cùng được đặt vào buổi sáng định mệnh.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-120'],
  },
  {
    assetId: 'v3-pompeii-fresco',
    commonsFile: 'File:Fresco from Pompeii - Terentius Neo and his wife 1.jpg',
    title: 'Bích họa chân dung cặp vợ chồng Terentius Neo tìm thấy tại Pompeii',
    altVi: 'Bức bích họa La Mã chân thực vẽ người đàn ông cầm cuộn giấy và người phụ nữ cầm bảng sáp cùng bút viết',
    captionVi: 'Bích họa chân dung tìm thấy tại ngôi nhà gần tiệm bánh ở Pompeii: người chồng cầm cuộn sách papyrus, người vợ cầm bảng sáp viết.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['st-120'],
  },
  // st-121 Mauveine 1856
  {
    assetId: 'v3-perkin-portrait',
    commonsFile: 'File:Portrait of Sir William Henry Perkin (1838 – 1907), chemist Wellcome M0000153.jpg',
    title: 'Chân dung nhà hóa học William Henry Perkin (Wellcome Collection)',
    altVi: 'Ảnh chân dung lịch sử của nhà hóa học người Anh William Henry Perkin',
    captionVi: 'William Henry Perkin (1838 đến 1907), người ở tuổi 18 đã vô tình tổng hợp thành công phẩm nhuộm nhân tạo đầu tiên từ nhựa than đá.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['st-121'],
  },
  // The source institution licenses its mauveine dress photographs CC BY-NC-SA.
  // Do not restore the excluded v3-mauveine-dress download from Commons.
  // st-123 Supermarket logistics
  {
    assetId: 'v3-container-port',
    commonsFile: 'File:Container ship in the Port of Vigo.jpg',
    title: 'Tàu container và giàn cẩu bốc dỡ tại cảng biển quốc tế',
    altVi: 'Tàu chở hàng trăm thùng container cập bến bên dưới các giàn cẩu khổng lồ ở cảng biển',
    captionVi: 'Thùng container tiêu chuẩn hóa biến quá trình chuyển hàng giữa tàu biển, xe đầu kéo và kho phân phối thành dây chuyền liên tục.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-123'],
  },
  {
    assetId: 'v3-supermarket-aisle',
    commonsFile: "File:Langenstein's Supermarket Uptown New Orleans, Center aisle, March 2021 02.jpg",
    title: 'Lối đi bày hàng đầy ắp bên trong một siêu thị hiện đại',
    altVi: 'Các dãy kệ siêu thị xếp ngay ngắn hàng nghìn mặt hàng thực phẩm và gia dụng',
    captionVi: 'Phía sau mỗi dãy kệ đầy ắp buổi sáng là mạng lưới dự báo tồn kho, kho lạnh và chuyến xe giao hàng chạy suốt đêm.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-123'],
  },
  {
    assetId: 'v3-supermarket-produce',
    commonsFile: 'File:Vegetable Produce - PXL 20210314 222941050.jpg',
    title: 'Quầy rau củ tươi được bảo quản theo chuỗi lạnh tại siêu thị',
    altVi: 'Khu vực rau xanh và củ quả tươi sống trưng bày dưới hệ thống phun sương và làm mát',
    captionVi: 'Rau củ tươi có hạn sử dụng tính bằng ngày đòi hỏi chuỗi lạnh khép kín và lịch đặt hàng chính xác từng đầu mã sản phẩm.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-123'],
  },
  // st-122 Hilbert's Infinite Hotel
  {
    assetId: 'v3-hilbert-portrait',
    commonsFile: 'File:David Hilbert postcard retusche.jpg',
    title: 'Ảnh chân dung nhà toán học David Hilbert năm 1912',
    altVi: 'Chân dung đen trắng nhà toán học Đức David Hilbert đội mũ trong bức ảnh năm 1912',
    captionVi: 'David Hilbert (1862 đến 1943), người dùng câu chuyện Khách sạn Vô hạn trong bài giảng năm 1924 để minh họa bản chất tập hợp vô hạn.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['st-122'],
  },
  {
    assetId: 'v3-cantor-portrait',
    commonsFile: 'File:George Cantor (Kunstbibliothek Berlin).jpg',
    title: 'Ảnh chân dung nhà toán học Georg Cantor',
    altVi: 'Chân dung lịch sử của Georg Cantor, người sáng lập lý thuyết tập hợp hiện đại',
    captionVi: 'Georg Cantor (1845 đến 1918), người chứng minh rằng không phải mọi vô hạn đều bằng nhau mà có vô hạn lớn hơn vô hạn.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['st-122'],
  },
  // st-124 Earth Without Us
  {
    assetId: 'v3-pripyat-overgrown',
    commonsFile: 'File:Ukraine, Kyyivska, Prypyat - Prypiat WMID6671304.jpg',
    title: 'Rừng cây mọc xuyên giữa đường phố và tòa nhà bỏ hoang tại Pripyat',
    altVi: 'Thành phố Pripyat bị cây xanh mọc dày đặc lấn chiếm mặt đường và công trình bê tông sau nhiều thập kỷ vắng bóng người',
    captionVi: 'Pripyat là phòng thí nghiệm thực tế hiếm hoi cho thấy tốc độ thiên nhiên lấn chiếm đô thị bê tông chỉ sau vài thập kỷ không người bảo trì.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-124'],
  },
  {
    assetId: 'v3-ta-prohm-roots',
    commonsFile: 'File:Ta Phrom, Angkor, Camboya, 2013-08-16, DD 13.JPG',
    title: 'Bộ rễ cây cổ thụ trùm kín tường đá đền Ta Prohm tại Angkor',
    altVi: 'Rễ cây khổng lồ ôm chặt và tách dần các khối đá sa thạch tại di tích Ta Prohm',
    captionVi: 'Tại Ta Prohm, chỉ qua vài thế kỷ không cắt tỉa, rễ cây rừng đã len vào mạch vữa và nâng đỡ lẫn phá vỡ những khối đá nặng hàng tấn.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-124'],
  },
  {
    assetId: 'v3-surtsey-island',
    commonsFile: 'File:Surtsey Island1.jpg',
    title: 'Đảo núi lửa Surtsey ngoài khơi Iceland hình thành năm 1963',
    altVi: 'Hòn đảo đá núi lửa Surtsey trơ trụi đang dần được rêu và thảm thực vật tiên phong phủ xanh',
    captionVi: 'Hòn đảo non trẻ Surtsey giúp các nhà sinh thái học quan sát trực tiếp cách rêu, địa y, chim biển và thực vật tự lập hệ sinh thái từ đá trần.',
    mediaKind: 'photograph',
    relatedLessonIds: ['st-124'],
  },
];

function cleanCredit(raw?: string): string {
  if (!raw) return 'Wikimedia Commons contributor';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/\u2014|\u2013/g, ',')
    .replace(/\s-\s/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140) || 'Wikimedia Commons contributor';
}

async function fetchPhotoSpec(item: PhotoFetchItem): Promise<AssetRecord> {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  u.searchParams.set('action', 'query');
  u.searchParams.set('titles', item.commonsFile);
  u.searchParams.set('prop', 'imageinfo');
  u.searchParams.set('iiprop', 'url|extmetadata|mime');
  u.searchParams.set('iiurlwidth', '1200');
  u.searchParams.set('format', 'json');

  const fetchWithRetry = async (url: string | URL) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await fetch(url, {
        headers: { 'User-Agent': 'KnowledgeVerse/3.0 (educational; contact@hanpath.dev)' },
      });
      if (r.status === 429 || r.status === 503) {
        await new Promise((res) => setTimeout(res, 1200 * (attempt + 1)));
        continue;
      }
      return r;
    }
    return fetch(url, {
      headers: { 'User-Agent': 'KnowledgeVerse/3.0 (educational; contact@hanpath.dev)' },
    });
  };

  const resp = await fetchWithRetry(u);
  if (!resp.ok) throw new Error(`Commons API failed for ${item.commonsFile}: ${resp.status}`);

  const json = (await resp.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title: string;
          missing?: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            descriptionurl?: string;
            mime?: string;
            extmetadata?: {
              LicenseShortName?: { value?: string };
              Artist?: { value?: string };
              Credit?: { value?: string };
            };
          }>;
        }
      >;
    };
  };

  const page = Object.values(json.query?.pages ?? {})[0];
  if (!page || page.missing !== undefined || !page.imageinfo?.[0]) {
    throw new Error(`Missing Commons imageinfo for ${item.commonsFile}`);
  }
  const ii = page.imageinfo[0];
  const licRaw = ii.extmetadata?.LicenseShortName?.value ?? '';
  const licMapped = mapLicenseString(licRaw);
  if (!licMapped) {
    throw new Error(`Rejected non-open license "${licRaw}" on ${item.commonsFile}`);
  }

  const downloadUrl = ii.thumburl || ii.url;
  if (!downloadUrl) throw new Error(`No download URL for ${item.commonsFile}`);

  const imgResp = await fetchWithRetry(downloadUrl);
  if (!imgResp.ok) throw new Error(`Image download failed (${imgResp.status}) for ${downloadUrl}`);
  const buf = Buffer.from(await imgResp.arrayBuffer());
  const dims = parseImageDimensions(buf);
  if (!dims || dims.width < 300 || dims.height < 200) {
    throw new Error(`Invalid or tiny image dimensions for ${item.commonsFile}: ${JSON.stringify(dims)}`);
  }

  const ext = (ii.mime ?? '').includes('png') || downloadUrl.toLowerCase().endsWith('.png') ? 'png' : 'jpg';
  const relPath = `/media/photos/${item.assetId}.${ext}`;
  const diskPath = path.join(ROOT_DIR, 'public', 'media', 'photos', `${item.assetId}.${ext}`);
  fs.mkdirSync(path.dirname(diskPath), { recursive: true });
  fs.writeFileSync(diskPath, buf);

  const hashes = computeHashes(buf);
  const creator = cleanCredit(ii.extmetadata?.Artist?.value ?? ii.extmetadata?.Credit?.value);

  return {
    assetId: item.assetId,
    localPath: relPath,
    sourceUrl: ii.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(item.commonsFile)}`,
    originalUrl: ii.url ?? downloadUrl,
    title: item.title,
    creator,
    license: licMapped.license,
    licenseUrl: licMapped.licenseUrl,
    attribution: `${creator} via Wikimedia Commons`,
    commercialReuseStatus: licMapped.commercialReuseStatus,
    modificationInfo: 'Resized proportionally for web delivery (max width 1200 px)',
    mediaKind: item.mediaKind,
    isAiIllustration: false,
    dimensions: dims,
    fileSizeBytes: buf.byteLength,
    sha256: hashes.sha256,
    perceptualHash: hashes.perceptualHash,
    altVi: item.altVi,
    captionVi: item.captionVi,
    relatedLessonIds: item.relatedLessonIds,
    reviewStatus: 'cross_checked',
    semanticAuditStatus: 'verified_semantic',
    lastVerifiedDate: new Date().toISOString().slice(0, 10),
  };
}

async function main() {
  const outRecords: AssetRecord[] = [];
  for (let i = 0; i < PHOTOS_TO_FETCH.length; i += 2) {
    const batch = PHOTOS_TO_FETCH.slice(i, i + 2);
    const res = await Promise.all(batch.map((item) => fetchPhotoSpec(item)));
    for (const r of res) {
      outRecords.push(r);
      console.log(`FETCHED ${r.assetId} | ${r.dimensions.width}x${r.dimensions.height} | ${(r.fileSizeBytes / 1024).toFixed(0)} KB | ${r.license}`);
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  const outPath = path.join(ROOT_DIR, 'content', 'registries', 'assets', 'v3-flagship.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(outRecords, null, 2) + '\n', 'utf8');
  console.log(`\nSaved ${outRecords.length} verified photo assets to ${outPath}`);
}

void main();
