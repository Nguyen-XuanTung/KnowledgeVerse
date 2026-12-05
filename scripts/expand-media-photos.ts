import fs from 'node:fs';
import path from 'node:path';
import { fetchWikimediaImage, type MediaFetchSpec } from './fetch-verified-media.ts';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

const PHOTO_SPECS: MediaFetchSpec[] = [
  // Astronomy & Physics
  {
    assetId: 'ast-saturn-cassini',
    commonsTitle: 'File:Saturn during Equinox.jpg',
    titleVi: 'Sao Thổ và hệ thống vành đai chụp từ tàu Cassini',
    altVi: 'Hành tinh Sao Thổ với vành đai băng đá sắc nét nhìn từ tàu vũ trụ Cassini',
    captionVi: 'Vành đai Sao Thổ cấu tạo từ hàng tỷ mảnh băng và đá quay theo định luật hấp dẫn Kepler (NASA/JPL, Phạm vi công cộng).',
    mediaKind: 'astronomical',
    relatedLessonIds: ['les-01-11', 'les-01-17'],
  },
  {
    assetId: 'ast-einstein-cross',
    commonsTitle: 'File:Einstein cross.jpg',
    titleVi: 'Thấu kính hấp dẫn Chữ thập Einstein (Q2237+030)',
    altVi: 'Bốn ảnh của cùng một chuẩn tinh xa xôi bị bẻ cong quanh thiên hà trung tâm',
    captionVi: 'Ánh sáng từ chuẩn tinh ở xa bị trường hấp dẫn của thiên hà phía trước uốn cong tạo thành bốn ảnh đối xứng (ESA/NASA).',
    mediaKind: 'astronomical',
    relatedLessonIds: ['les-01-13'],
  },
  {
    assetId: 'ast-crab-nebula-pulsar',
    commonsTitle: 'File:Crab Nebula.jpg',
    titleVi: 'Tinh vân Con Cua tàn dư siêu tân tinh và sao xung trung tâm',
    altVi: 'Tinh vân sợi khí phát sáng nhiều màu sắc tàn tích vụ nổ sao năm 1054',
    captionVi: 'Tinh vân Con Cua hình thành từ vụ nổ siêu tân tinh năm 1054, chứa sao neutron quay nhanh ở tâm (NASA/ESA/Hubble).',
    mediaKind: 'astronomical',
    relatedLessonIds: ['les-01-14'],
  },
  {
    assetId: 'ast-solar-flare-sdo',
    commonsTitle: 'File:Magnificent CME Erupts on the Sun - August 31.jpg',
    titleVi: 'Vụ phun trào nhật hoa Mặt Trời quan sát bởi tàu SDO',
    altVi: 'Vòng cung plasma khổng lồ bùng phát khỏi bề mặt Mặt Trời trên nền đen vũ trụ',
    captionVi: 'Giải phóng vật chất nhật hoa (CME) phóng hạt tích điện vào không gian gây bão từ và cực quang khi tới Trái Đất (NASA SDO).',
    mediaKind: 'astronomical',
    relatedLessonIds: ['les-01-19'],
  },
  {
    assetId: 'phy-superconductor-levitation',
    commonsTitle: 'File:Meissner effect.jpg',
    titleVi: 'Hiệu ứng Meissner: nam châm lơ lửng trên vật liệu siêu dẫn',
    altVi: 'Khối nam châm nhỏ lơ lửng ổn định phía trên đĩa gốm siêu dẫn làm lạnh bằng nitơ lỏng',
    captionVi: 'Chất siêu dẫn ở dưới nhiệt độ tới hạn đẩy toàn bộ từ trường ra ngoài khiến nam châm vĩnh cửu lơ lửng ổn định.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-02-16', 'les-02-20'],
  },
  {
    assetId: 'phy-aurora-borealis',
    commonsTitle: 'File:Aurora Borealis over Fairbanks, Alaska.jpg',
    titleVi: 'Cực quang phát sáng trong tầng khí quyển vùng cực',
    altVi: 'Những dải ánh sáng xanh lục và tím uốn lượn trên bầu trời đêm vùng cực',
    captionVi: 'Các hạt gió Mặt Trời đi theo đường sức từ trường Trái Đất kích thích nguyên tử oxy và nitơ phát quang ở tầng điện ly.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-01-19', 'les-10-11'],
  },
  {
    assetId: 'phy-coriolis-cyclone',
    commonsTitle: 'File:Hurricane Isabel from ISS.jpg',
    titleVi: 'Xoáy thuận nhiệt đới nhìn từ Trạm Vũ trụ Quốc tế ISS',
    altVi: 'Cấu trúc xoắn ốc khổng lồ của bão nhiệt đới trên đại dương chụp từ quỹ đạo',
    captionVi: 'Lực quán tính Coriolis trên Trái Đất đang quay làm dòng khí áp thấp xoáy ngược chiều kim đồng hồ ở Bắc bán cầu (NASA ISS).',
    mediaKind: 'astronomical',
    relatedLessonIds: ['les-02-12', 'les-dd-02-03'],
  },
  // Chemistry
  {
    assetId: 'che-diamond-graphite',
    commonsSearch: 'Diamond and graphite crystal structure',
    titleVi: 'Cấu trúc tinh thể mạng carbon của kim cương và than chì',
    altVi: 'Mô hình ba chiều so sánh liên kết tứ diện của kim cương với cấu trúc lớp của than chì',
    captionVi: 'Cùng cấu tạo từ nguyên tử carbon nhưng khác cách liên kết khiến than chì mềm dẫn điện còn kim cương cực cứng.',
    mediaKind: 'diagram_raster',
    relatedLessonIds: ['les-03-13'],
  },
  {
    assetId: 'che-quartz-crystal',
    commonsTitle: 'File:Quartz_Brésil.jpg',
    titleVi: 'Tinh thể thạch anh tự nhiên với các mặt phẳng đối xứng',
    altVi: 'Cụm tinh thể thạch anh lục giác trong suốt hình thành tự nhiên',
    captionVi: 'Cấu trúc mạng tinh thể tuần hoàn tạo nên các mặt phẳng sắc nét đặc trưng và hiệu ứng áp điện của thạch anh.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-03-18', 'les-22-19'],
  },
  {
    assetId: 'che-catalytic-converter',
    commonsSearch: 'Catalytic converter ceramic honeycomb',
    titleVi: 'Lõi gốm tổ ong bên trong bộ chuyển đổi xúc tác khí thải',
    altVi: 'Cấu trúc tổ ong mật độ lỗ siêu nhỏ phủ kim loại quý bên trong bộ lọc khí thải động cơ',
    captionVi: 'Bề mặt tổ ong tăng tối đa diện tích tiếp xúc giúp kim loại platin, paladi biến đổi khí CO và NOx thành khí ít độc hại hơn.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-03-17'],
  },
  // Biology, Medicine, Brain, Nature
  {
    assetId: 'bio-mitochondria-tem',
    commonsTitle: 'File:Mitochondria, mammalian lung - TEM.jpg',
    titleVi: 'Ảnh hiển vi điện tử truyền qua (TEM) của ty thể tế bào động vật',
    altVi: 'Ty thể hình bầu dục với hệ thống màng trong gấp nếp dày đặc quan sát dưới TEM',
    captionVi: 'Màng trong ty thể gấp nếp thành các mào (cristae) nhằm mở rộng diện tích gắn kết phức hợp tổng hợp ATP.',
    mediaKind: 'microscopy',
    relatedLessonIds: ['les-05-11', 'les-05-12', 'les-dd-05-02'],
  },
  {
    assetId: 'bio-leaf-stomata',
    commonsTitle: 'File:Tomato_leaf_stomate_1-color.jpg',
    titleVi: 'Lỗ khí khổng trên biểu bì lá cây dưới kính hiển vi điện tử',
    altVi: 'Cấu trúc lỗ khí khổng kẹp giữa hai tế bào bảo vệ trên bề mặt lá thực vật',
    captionVi: 'Khí khổng đóng mở để cân bằng giữa việc thu nhận CO2 cho quang hợp và hạn chế mất nước thoát hơi.',
    mediaKind: 'microscopy',
    relatedLessonIds: ['les-05-19', 'les-09-19'],
  },
  {
    assetId: 'med-ecg-sinus-rhythm',
    commonsTitle: 'File:Normal Sinus Rhythm Unlabeled.jpg',
    titleVi: 'Dạng sóng điện tâm đồ (ECG) nhịp xoang bình thường',
    altVi: 'Đường biểu diễn sóng P, phức hợp QRS và sóng T đều đặn của một nhịp xoang bình thường',
    captionVi: 'Điện tâm đồ ghi lại làn sóng khử cực và tái cực lan từ nút xoang nhĩ qua nút nhĩ thất xuống cơ tâm thất với nhịp đều đặn.',
    mediaKind: 'diagram_raster',
    relatedLessonIds: ['les-06-11', 'les-dd-06-02'],
  },
  {
    assetId: 'neu-brain-mri-sagittal',
    commonsTitle: 'File:MRI brain sagittal section.jpg',
    titleVi: 'Ảnh cộng hưởng từ (MRI) mặt cắt dọc giữa não người',
    altVi: 'Ảnh chụp MRI đen trắng rõ nét thể hiện vỏ não, thể chai, thân não và tiểu não',
    captionVi: 'Kỹ thuật MRI giúp quan sát cấu trúc giải phẫu mô mềm của não sống mà không sử dụng tia X ion hóa.',
    mediaKind: 'anatomical',
    relatedLessonIds: ['les-07-12', 'les-07-15'],
  },
  {
    assetId: 'nat-octopus-camouflage',
    commonsSearch: 'Octopus vulgaris camouflage underwater',
    titleVi: 'Bạch tuộc ngụy trang nhờ tế bào sắc tố da (chromatophore)',
    altVi: 'Cá thể bạch tuộc hòa lẫn màu sắc và kết cấu da vào nền đá san hô đáy biển',
    captionVi: 'Các túi sắc tố điều khiển trực tiếp bởi hệ thần kinh giúp bạch tuộc đổi màu và hoa văn chỉ trong vài phần giây.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-09-16'],
  },
  {
    assetId: 'nat-honeybee-pollinating',
    commonsSearch: 'Apis mellifera pollination flower',
    titleVi: 'Ong mật thụ phấn và thu thập phấn hoa trong tự nhiên',
    altVi: 'Con ong mật bám trên nhị hoa vàng với các hạt phấn dính quanh chân',
    captionVi: 'Mối quan hệ cộng sinh tiến hóa giữa thực vật có hoa và côn trùng thụ phấn duy trì phần lớn hệ sinh thái trên cạn.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-09-15', 'les-09-18'],
  },
  {
    assetId: 'nat-mangrove-vietnam',
    commonsSearch: 'Mangrove roots tidal water',
    titleVi: 'Hệ rễ chống chịu ngập mặn của rừng ngập mặn ven biển',
    altVi: 'Rừng đước ngập mặn với mạng lưới rễ chùm đan dày giữ phù sa trước sóng biển',
    captionVi: 'Rừng ngập mặn đóng vai trò lá chắn giảm năng lượng sóng bão và là bể tích lũy carbon xanh hiệu quả cao.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-11-13', 'les-11-15'],
  },
  // Earth & Environment
  {
    assetId: 'geo-son-doong-karst',
    commonsSearch: 'Son Doong cave Vietnam karst',
    titleVi: 'Địa hình hang động karst đá vôi tại Quảng Bình, Việt Nam',
    altVi: 'Vòm hang đá vôi khổng lồ với giếng trời đón ánh sáng tự nhiên rọi xuống thảm thực vật bên trong',
    captionVi: 'Nước ngầm chứa axit cacbonic yếu hòa tan đá vôi suốt hàng triệu năm kiến tạo hệ thống hang động karst kỳ vĩ.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-10-17'],
  },
  {
    assetId: 'geo-mekong-delta-satellite',
    commonsSearch: 'Mekong River Delta Vietnam NASA satellite',
    titleVi: 'Ảnh vệ tinh Đồng bằng sông Cửu Long đổ ra Biển Đông',
    altVi: 'Ảnh chụp từ quỹ đạo thể hiện mạng lưới sông Tiền, sông Hậu bồi đắp phù sa ven Biển Đông',
    captionVi: 'Châu thổ sông Cửu Long là vùng đất thấp hình thành từ trầm tích phù sa trẻ, chịu tác động kép của nước biển dâng và sụt lún.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['les-11-13', 'les-14-13', 'les-14-15'],
  },
  {
    assetId: 'cli-arctic-sea-ice-nasa',
    commonsSearch: 'Arctic sea ice minimum NASA',
    titleVi: 'Băng biển Bắc Cực và hiệu ứng phản chiếu bức xạ Mặt Trời',
    altVi: 'Lớp băng trắng sáng tương phản rõ với mặt đại dương xanh thẫm nhìn từ không gian',
    captionVi: 'Băng trắng phản xạ phần lớn ánh sáng tới (albedo cao), khi tan để lộ mặt biển tối khiến đại dương hấp thụ nhiệt mạnh hơn.',
    mediaKind: 'astronomical',
    relatedLessonIds: ['les-11-12', 'les-dd-11-03'],
  },
  // History, Vietnam & Culture
  {
    assetId: 'his-cuneiform-tablet',
    commonsSearch: 'Cuneiform clay tablet Mesopotamia',
    titleVi: 'Bảng đất sét khắc chữ hình nêm vùng Lưỡng Hà cổ đại',
    altVi: 'Phiến đất sét nung cổ đại in chìm các ký tự hình nêm dùng ghi chép kế toán và hành chính',
    captionVi: 'Chữ hình nêm (Cuneiform) khởi nguồn từ nhu cầu ghi sổ kiểm kê ngũ cốc và giao dịch tại các đô thị Sumer.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['les-dd-12-03'],
  },
  {
    assetId: 'his-roman-aqueduct',
    commonsTitle: 'File:Pont du Gard BLS.jpg',
    titleVi: 'Cầu dẫn nước La Mã cổ đại Pont du Gard dẫn nước theo trọng lực',
    altVi: 'Cầu đá ba tầng vòm cuốn La Mã bắc qua thung lũng sông cổ đại',
    captionVi: 'Kỹ sư La Mã dùng độ dốc cực nhỏ ổn định xuyên hàng chục kilômét để dẫn nước sạch vào đô thị chỉ nhờ trọng lực.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-12-14'],
  },
  {
    assetId: 'vn-dong-son-bronze-drum',
    commonsSearch: 'Dong Son bronze drum Ngoc Lu',
    titleVi: 'Trống đồng Đông Sơn, đỉnh cao kỹ nghệ đúc đồng Việt cổ',
    altVi: 'Mặt trống đồng Đông Sơn chạm khắc hoa văn mặt trời, chim Lạc và sinh hoạt cư dân cổ',
    captionVi: 'Kỹ thuật đúc đồng hợp kim thiếc chì thời Đông Sơn lưu giữ tư liệu quý về đời sống nông nghiệp và cộng đồng Việt cổ.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['les-13-12', 'les-dd-13-03'],
  },
  {
    assetId: 'vn-van-mieu-hanoi',
    commonsSearch: 'Temple of Literature Hanoi Khue Van Cac',
    titleVi: 'Khuê Văn Các tại Văn Miếu Quốc Tử Giám, Thăng Long',
    altVi: 'Kiến trúc gác gỗ hai tầng sơn son nổi bật với cửa tròn tỏa tia tại Văn Miếu Hà Nội',
    captionVi: 'Văn Miếu Quốc Tử Giám được lập từ thời Lý (1070, 1076) là trung tâm giáo dục Nho học và bia tiến sĩ lịch sử Đại Việt.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-13-18'],
  },
  {
    assetId: 'cul-angkor-wat',
    commonsSearch: 'Angkor Wat reflection Cambodia',
    titleVi: 'Quần thể kiến trúc đá Angkor Wat ở Đông Nam Á',
    altVi: 'Ngôi đền tháp bằng đá sa thạch soi bóng xuống hồ nước rộng lớn tại Campuchia',
    captionVi: 'Angkor là minh chứng cho quy mô thủy lợi và giao thoa văn hóa Ấn Độ giáo, Phật giáo trong lịch sử Đông Nam Á.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-15-20'],
  },
  // Economy, Tech, Engineering & Arts
  {
    assetId: 'eco-cargo-container-ship',
    commonsTitle: 'File:Container ship entering the new Cocoli locks of the Panama Canal.jpg',
    titleVi: 'Tàu container qua tuyến hàng hải huyết mạch toàn cầu',
    altVi: 'Tàu chở hàng nghìn container tiêu chuẩn tiến vào âu tàu Cocoli tại kênh đào Panama',
    captionVi: 'Tiêu chuẩn hóa container và các eo biển, kênh đào huyết mạch giảm mạnh chi phí vận tải, định hình chuỗi cung ứng toàn cầu.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-14-20', 'les-16-20', 'les-18-16'],
  },
  {
    assetId: 'tech-silicon-wafer',
    commonsTitle: 'File:Multicrystalline silicon wafer with thin film iridescence.jpg',
    titleVi: 'Đĩa bán dẫn silicon dùng trong công nghệ vi mạch và năng lượng mặt trời',
    altVi: 'Tấm bán dẫn silicon tinh thể phản chiếu sắc cầu vồng màng mỏng dưới ánh sáng phòng thí nghiệm',
    captionVi: 'Kỹ thuật tinh chế đơn tinh thể và quang khắc tạo nên nền tảng bán dẫn silicon cho hàng tỷ bóng bán dẫn kích thước nanomet.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-02-17', 'les-18-16', 'les-20-12'],
  },
  {
    assetId: 'tech-lhc-cern-tunnel',
    commonsSearch: 'Large Hadron Collider tunnel CERN',
    titleVi: 'Đường hầm nam châm siêu dẫn tại Máy gia tốc hạt lớn LHC',
    altVi: 'Ống nam châm siêu dẫn màu xanh dài hun hút trong đường hầm vòng tròn dưới lòng đất tại CERN',
    captionVi: 'LHC dùng hàng nghìn nam châm siêu dẫn làm lạnh bằng heli lỏng để bẻ cong chùm proton gần bằng tốc độ ánh sáng.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-02-20'],
  },
  {
    assetId: 'eng-hydroelectric-dam',
    commonsSearch: 'Hoover Dam concrete arch-gravity',
    titleVi: 'Đập thủy điện vòm trọng lực tích trữ thế năng dòng chảy',
    altVi: 'Thân đập bê tông uốn cong khổng lồ giữ mực nước hồ chứa cao trên hẻm núi sông',
    captionVi: 'Đập thủy điện chuyển hóa thế năng cột nước qua tuabin thành điện năng điều độ cho lưới điện.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-11-20', 'les-22-12'],
  },
  {
    assetId: 'eng-steam-turbine-rotor',
    commonsSearch: 'Steam turbine rotor blades',
    titleVi: 'Cánh quạt tuabin hơi nước trong nhà máy phát điện',
    altVi: 'Trục rotor gắn hàng chục tầng cánh kim loại xoắn đón dòng hơi áp suất cao',
    captionVi: 'Dòng hơi áp suất cao giãn nở qua nhiều tầng cánh chuyển nhiệt năng thành mô-men quay chạy máy phát điện.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-02-16', 'les-22-12'],
  },
  {
    assetId: 'art-notre-dame-buttress',
    commonsSearch: 'Flying buttress Notre-Dame Paris',
    titleVi: 'Hệ thống vòm bay (flying buttress) trong kiến trúc Gothic',
    altVi: 'Các thanh vòm đá vươn ra ngoài đỡ lực đẩy ngang của mái vòm cao nhà thờ Gothic',
    captionVi: 'Vòm bay dẫn tải trọng xiên của mái vòm cao ra cột trụ ngoài, cho phép mở rộng cửa sổ kính màu trên tường.',
    mediaKind: 'photograph',
    relatedLessonIds: ['les-23-13'],
  },
  {
    assetId: 'art-gutenberg-press',
    commonsSearch: 'Gutenberg press printing replica',
    titleVi: 'Máy in chữ rời cơ khí kiểu Gutenberg',
    altVi: 'Khung ép trục vít bằng gỗ tái hiện máy in chữ rời châu Âu thế kỷ 15',
    captionVi: 'Kỹ thuật đúc chữ kim loại rời và máy ép vít giảm mạnh chi phí sao chép sách, thúc đẩy phổ cập tri thức và khoa học.',
    mediaKind: 'historical_artifact',
    relatedLessonIds: ['les-12-18', 'les-dd-12-04'],
  },
];

async function main() {
  const outDir = path.join(ROOT_DIR, 'public', 'media', 'photos');
  const regPath = path.join(ROOT_DIR, 'content', 'registries', 'assets', 'v11-photos.json');
  fs.mkdirSync(path.dirname(regPath), { recursive: true });

  const corpus = loadCorpus();
  const knownLessonIds = new Set(corpus.lessons.map((l) => l.id));
  const seenHashes = new Set(
    corpus.assets.filter((a) => !a.localPath.endsWith('.svg')).map((a) => a.perceptualHash),
  );
  const existingNew = fs.existsSync(regPath) ? JSON.parse(fs.readFileSync(regPath, 'utf8')) : [];
  const byId = new Map<string, (typeof corpus.assets)[number]>(existingNew.map((a: { assetId: string }) => [a.assetId, a]));

  let fetched = 0;
  let skipped = 0;

  for (const spec of PHOTO_SPECS) {
    if (byId.has(spec.assetId)) {
      fetched++;
      continue;
    }
    const cleanRel = spec.relatedLessonIds.filter((id) => knownLessonIds.has(id));
    const fixedSpec: MediaFetchSpec = {
      ...spec,
      relatedLessonIds: cleanRel.length > 0 ? cleanRel : ['les-01-01'],
    };
    try {
      const rec = await fetchWikimediaImage(fixedSpec, outDir);
      if (!rec) {
        console.warn(`Skipped (license/missing): ${spec.assetId}`);
        skipped++;
        continue;
      }
      if (seenHashes.has(rec.perceptualHash)) {
        console.warn(`Skipped (duplicate perceptual hash): ${spec.assetId}`);
        skipped++;
        continue;
      }
      seenHashes.add(rec.perceptualHash);
      byId.set(rec.assetId, rec);
      fetched++;
      console.log(`Fetched ${rec.assetId} -> ${rec.localPath} (${rec.dimensions.width}x${rec.dimensions.height}, ${rec.license})`);
      await new Promise((r) => setTimeout(r, 250));
    } catch (err) {
      console.warn(`Error fetching ${spec.assetId}:`, err);
      skipped++;
    }
  }

  const outList = Array.from(byId.values());
  fs.writeFileSync(regPath, JSON.stringify(outList, null, 2) + '\n', 'utf8');
  console.log(`M53 photo pass complete: ${outList.length} registered in v11-photos.json (${fetched} ok, ${skipped} skipped).`);
}

main();
