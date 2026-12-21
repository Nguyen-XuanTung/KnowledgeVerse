# Kho ý tưởng tuyển chọn KnowledgeVerse

Cập nhật 2026-12-22. Đây là danh sách ý tưởng đã chọn lọc bằng tay cho các đợt viết tiếp theo. Mỗi dòng có một câu hỏi, điều khiến người đọc thấy "à, ra vậy", nguồn nên đọc trước và gợi ý hình.

Tệp này bổ sung cho hai tài liệu khác:

- [CONTENT_CATALOG.md](CONTENT_CATALOG.md): danh mục 124 bài đã xuất bản và nhãn kiểm duyệt của từng bài.
- [TOPIC_BACKLOG_INDEX.md](TOPIC_BACKLOG_INDEX.md): chỉ mục 1.619 chủ đề trong `content/v2/topic-backlog.json`. Kho này có trường `sourceLead` cụ thể, nhưng các trường "kiến thức thu được" và "tiềm năng hình ảnh" phần lớn là câu mẫu lặp lại, nên chưa dùng thẳng để viết được.

## Cách dùng danh sách này

- Nguồn trong bảng là đầu mối để đọc, chưa phải trích dẫn. Trước khi viết phải mở bản gốc, đối chiếu số liệu, rồi mới đưa vào `sources` của bài.
- Gợi ý hình chỉ ra kho ảnh nên tìm. Giấy phép phải kiểm từng tệp bằng `scripts/fetch-commons-media.ts` hoặc ghi tay vào registry; không dùng ảnh khi chưa rõ giấy phép.
- Điều bất ngờ trong cột thứ ba là lý do chọn đề tài. Nếu nguồn gốc nói khác, bài viết theo nguồn gốc và sửa dòng ở đây.
- Đề tài sức khỏe, hóa chất, bức xạ hay tiền bạc cần `epistemicNote` và không được biến thành lời khuyên hoặc hướng dẫn làm theo.
- Đề tài "Nếu như" phải ghi rõ giả định và phân biệt số liệu đo được với phép ước tính.
- Khi một ý tưởng đã thành bài, chuyển dòng đó xuống mục "Đã viết" kèm ID bài.

## Kho ảnh thường dùng

| Kho | Giấy phép thường gặp | Ghi chú |
|---|---|---|
| NASA, NOAA, USGS, CDC PHIL, Bộ Năng lượng Mỹ | Phạm vi công cộng | Một số ảnh của đối tác có bản quyền riêng; đọc dòng credit. |
| ESO, NOIRLab, ESA/Hubble, ESA/Webb | CC BY 4.0 | Ghi đúng tên tổ chức trong credit. |
| ESA (ảnh khác) | Thường là CC BY-SA 3.0 IGO | Kiểm từng ảnh. |
| Smithsonian Open Access, Rijksmuseum | CC0 | Chỉ các mục có nhãn CC0. |
| Wellcome Collection | CC BY | Nhiều ảnh lịch sử y học. |
| Library of Congress, Biodiversity Heritage Library | Thường không còn bản quyền | Kiểm trường quyền sử dụng của từng mục. |
| Wikimedia Commons | Tùy tệp | Dùng `scripts/fetch-commons-media.ts`, công cụ từ chối giấy phép không phù hợp. |
| Sơ đồ tự vẽ | CC BY 4.0, Ban biên tập KnowledgeVerse | Vẽ theo số liệu nguồn, ghi cơ sở trong `scripts/data/renaissance-diagrams.json`. |

## Đợt kế tiếp

Những ý tưởng đã có nguồn chính và hướng hình rõ, nên viết trước.

| Ý tưởng | Chuyên mục | Trạng thái |
|---|---|---|
| Bê tông La Mã tự vá vết nứt nhờ những cục vôi sống | Thế giới đã từng | Đã xác định nguồn chính, chưa viết |
| Tám cánh tay của bạch tuộc tự nghĩ | Những sinh vật kỳ lạ | Đã xác định nguồn chính, chưa viết |
| Hồ Whillans dưới băng Nam Cực và vi khuẩn sống trong bóng tối | Vũ trụ và sự tồn tại | Đã xác định nguồn chính, chưa viết |
| Nếu mọi vệ tinh nhân tạo ngừng hoạt động cùng lúc | Nếu như? | Cần lập bảng giả định trước khi viết |
| Viết lại st-093 về chim choắt mỏ thẳng bay 11 ngày | Những sinh vật kỳ lạ | Cần tìm video nhúng được |
| Viết lại st-027 về tôm tít | Những sinh vật kỳ lạ | Đã có video đăng ký, cần ảnh có giấy phép |

## Nếu như?

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Nếu mọi vệ tinh nhân tạo ngừng hoạt động cùng lúc | GPS không chỉ để dẫn đường: mạng điện thoại và hệ thống tài chính dùng nó để đồng bộ thời gian | GPS.gov (mục Timing); NOAA NESDIS; Văn phòng Rác vũ trụ của ESA | Ảnh vệ tinh NOAA; sơ đồ các tầng quỹ đạo tự vẽ | Câu chuyện |
| 2 | Nếu Mặt Trăng biến mất | Thủy triều không mất hẳn: Mặt Trời vẫn tạo triều, lực triều của nó chừng một nửa của Mặt Trăng | NOAA Tides and Currents, bài giảng Tides and Water Levels | Ảnh triều cường và triều kiệt của NOAA; sơ đồ lực triều tự vẽ | Đọc nhanh |
| 3 | Nếu cả nhân loại cùng nhảy lên một lúc | Trái Đất dịch chuyển chưa bằng bề rộng một nguyên tử | NASA Earth Fact Sheet; tự tính bảo toàn động lượng | Sơ đồ tỷ lệ tự vẽ | Đọc nhanh |
| 4 | Nếu băng Greenland tan hết | Mực nước biển dâng khoảng 7 m, nhưng quá trình kéo dài hàng thế kỷ | NSIDC, trang Greenland Ice Sheet; IPCC AR6 WG1 chương 9 | Ảnh NASA Operation IceBridge | Câu chuyện |
| 5 | Nếu một ngày dài thêm một giờ | Ngày vốn đang dài ra chừng 1,8 mili giây mỗi thế kỷ | Stephenson và cộng sự 2016, Proceedings of the Royal Society A; IERS | Đồ thị độ dài ngày tự vẽ | Câu chuyện |
| 6 | Nếu Betelgeuse nổ siêu tân tinh tối nay | Theo một số ước tính nó có thể sáng cỡ Mặt Trăng bán nguyệt mà không gây hại vì ở quá xa | Thông cáo của NASA và ESO về đợt mờ đi năm 2019 đến 2020 | Ảnh ESO VLT về Betelgeuse | Đọc nhanh |
| 7 | Nếu một tiểu hành tinh đang lao về Trái Đất | Tàu DART năm 2022 đã rút ngắn chu kỳ quỹ đạo của Dimorphos khoảng 32 phút | Trang sứ mệnh DART của NASA; Thomas và cộng sự 2023, Nature | Ảnh NASA và JHUAPL từ DART | Câu chuyện |
| 8 | Nếu nước không nở ra khi đóng băng | Hồ sẽ đóng băng từ đáy lên, cá khó sống qua mùa đông | USGS Water Science School | Sơ đồ khối lượng riêng của nước theo nhiệt độ tự vẽ | Đọc nhanh |
| 9 | Nếu mọi thành phố tắt đèn một đêm | Hơn một phần ba nhân loại hiện không nhìn thấy Dải Ngân Hà từ nơi mình sống | Falchi và cộng sự 2016, Science Advances | Ảnh Trái Đất ban đêm Black Marble của NASA | Câu chuyện |
| 10 | Nếu tốc độ ánh sáng chỉ bằng tốc độ xe đạp | Thế giới chậm lại kiểu này từng là truyện khoa học của George Gamow | George Gamow, Mr Tompkins in Wonderland (1940) | Minh họa tự vẽ, ghi rõ là minh họa | Câu chuyện |
| 11 | Nếu bạn sống một năm trên bề mặt Sao Hỏa | Máy đo RAD trên xe Curiosity đã đo liều bức xạ thật ở đó; bài không phải hướng dẫn an toàn | Hassler và cộng sự 2014, Science; trang RAD của NASA | Ảnh NASA và JPL từ Curiosity | Câu chuyện |
| 12 | Nếu một hành tinh có hai Mặt Trời | Kepler-16b là hành tinh thật quay quanh hai ngôi sao | Doyle và cộng sự 2011, Science; trang Kepler của NASA | Hình minh họa của NASA, ghi rõ là tranh vẽ | Đọc nhanh |
| 13 | Nếu cả thế giới chỉ trồng một giống chuối | Giống Gros Michel từng bị bệnh héo Panama đẩy khỏi thương mại, nhường chỗ cho Cavendish | FAO về bệnh Fusarium; Ploetz 2015, các bài tổng quan về bệnh héo chuối | Ảnh Commons về chuối và vườn bị bệnh | Câu chuyện |

## Tại sao lại thế?

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Vì sao cắt hành làm ta chảy nước mắt | Khí cay chỉ sinh ra khi tế bào vỡ, nhờ một enzyme riêng | Imai và cộng sự 2002, Nature | Ảnh hiển vi tế bào hành trên Commons; sơ đồ phản ứng tự vẽ | Đọc nhanh |
| 2 | Vì sao ngón tay nhăn khi ngâm nước lâu | Đây là phản ứng thần kinh: ngón tay bị tổn thương dây thần kinh thì không nhăn | Wilder-Smith và Chow 2003; Kareklas và cộng sự 2013, Biology Letters | Ảnh Commons; sơ đồ mạch máu co lại tự vẽ | Đọc nhanh |
| 3 | Vì sao tai ù khi máy bay hạ cánh | Một ống nhỏ nối tai giữa với họng phải mở ra để cân bằng áp suất | FAA, Medical Facts for Pilots: Ears | Sơ đồ tai tự vẽ | Đọc nhanh |
| 4 | Vì sao có người hắt hơi khi bước ra nắng | Phản xạ này gặp ở khoảng một phần năm đến một phần ba số người và có tính di truyền | MedlinePlus Genetics, mục photic sneeze reflex | Sơ đồ dây thần kinh tự vẽ | Đọc nhanh |
| 5 | Vì sao nước biển mặn còn nước sông thì không | Sông vẫn chở muối ra biển; nước bốc hơi đi, muối ở lại | USGS Water Science School, Why is the ocean salty | Bản đồ độ mặn từ vệ tinh Aquarius của NASA | Đọc nhanh |
| 6 | Vì sao thìa kim loại sờ lạnh hơn thìa gỗ cùng nhiệt độ | Tay cảm nhận tốc độ mất nhiệt, không phải nhiệt độ của vật | Tài liệu IOP Spark của Viện Vật lý Anh | Sơ đồ dòng nhiệt tự vẽ | Đọc nhanh |
| 7 | Vì sao tiếng sấm ầm ì kéo dài | Âm thanh từ các đoạn khác nhau của tia sét đến tai ở những thời điểm khác nhau | NOAA National Weather Service, trang về sấm sét | Ảnh sét của NOAA | Đọc nhanh |
| 8 | Vì sao bông tuyết có sáu cạnh | Mạng tinh thể của băng có đối xứng sáu | Kenneth Libbrecht, Caltech | Ảnh bông tuyết của Wilson Bentley cuối thế kỷ 19 | Câu chuyện |
| 9 | Vì sao sa mạc nóng ban ngày mà lạnh buốt ban đêm | Không khí khô và trời quang để nhiệt thoát đi rất nhanh | NOAA JetStream | Ảnh vệ tinh NASA; đồ thị nhiệt độ ngày đêm tự vẽ | Đọc nhanh |
| 10 | Vì sao sô-cô-la để lâu nổi lớp trắng | Bơ ca cao chảy ra rồi kết tinh lại trên bề mặt | Lonchampt và Hartel 2004, European Journal of Lipid Science and Technology | Ảnh hiển vi trên Commons | Đọc nhanh |
| 11 | Vì sao chim đậu trên dây điện không bị giật | Hai chân chim gần như không có hiệu điện thế; bài không hướng dẫn chạm vào dây điện | Tài liệu giáo dục của IEEE và các công ty điện lực | Sơ đồ mạch tự vẽ | Đọc nhanh |
| 12 | Vì sao Mặt Trăng gần chân trời trông to hơn | Ảnh chụp cho thấy kích thước gần như không đổi; đây là ảo giác | NASA Science, Moon illusion; Kaufman và Rock 1962, Science | Ảnh ghép của NASA | Đọc nhanh |
| 13 | Vì sao lá cây đổi màu vào mùa thu | Màu vàng có sẵn từ trước, chỉ lộ ra khi diệp lục phân hủy | USDA Forest Service, Why leaves change color | Ảnh Commons | Đọc nhanh |

## Thế giới vận hành thế nào?

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Một lá thư đi từ Việt Nam sang Pháp qua những tay nào | Liên minh Bưu chính Quốc tế ra đời năm 1874 để các nước khỏi phải tính cước với từng nước một | Lịch sử của UPU; Hiệp ước Bern 1874 | Ảnh tem và bưu phẩm lịch sử trên Commons | Câu chuyện |
| 2 | Lưới điện giữ tần số 50 Hz bằng cách nào | Khi phụ tải tăng, máy phát quay chậm đi một chút và tần số tụt là tín hiệu cho cả lưới | ENTSO-E; báo cáo đáp ứng tần số của NERC | Đồ thị tần số tự vẽ | Câu chuyện |
| 3 | Hành trình của một container từ cảng Cái Mép sang châu Âu | Chiếc hộp tiêu chuẩn từ năm 1956 đã làm chi phí vận tải biển giảm mạnh | UNCTAD Review of Maritime Transport; Marc Levinson, The Box | Ảnh cảng container trên Commons | Khám phá sâu |
| 4 | Hàng nghìn chuyến bay chia bầu trời thế nào | Máy bay được tách theo độ cao và khoảng cách tối thiểu | FAA; ICAO Doc 4444 | Ảnh FAA; sơ đồ tầng bay tự vẽ | Câu chuyện |
| 5 | Nước máy được làm sạch qua những bước nào | Keo tụ, lắng, lọc rồi khử trùng | US EPA, trang về xử lý nước; CDC | Sơ đồ nhà máy nước tự vẽ | Câu chuyện |
| 6 | Mã QR vẫn đọc được khi bị rách một góc | Mã sửa lỗi cho phép khôi phục tới khoảng 30% dữ liệu ở mức cao nhất | Denso Wave, lịch sử mã QR; ISO/IEC 18004 | Sơ đồ cấu trúc mã QR tự vẽ | Đọc nhanh |
| 7 | Đèn giao thông biết có xe đang chờ | Vòng cảm ứng chôn dưới mặt đường nhận ra khối kim loại | FHWA, Traffic Signal Timing Manual | Ảnh FHWA; sơ đồ tự vẽ | Đọc nhanh |
| 8 | Vaccine được giữ lạnh từ nhà máy tới trạm y tế xã thế nào | Cả chuỗi phải giữ vaccine trong khoảng từ 2 đến 8 độ C; bài mô tả hệ thống, không đưa lời khuyên y tế | WHO, tài liệu chuỗi lạnh của Chương trình Tiêm chủng Mở rộng; UNICEF Supply Division | Sơ đồ chuỗi lạnh tự vẽ | Câu chuyện |
| 9 | Vì sao tàu biển bằng thép vẫn nổi | Vạch Plimsoll trên mạn tàu cho biết tàu được chở tới đâu | NOAA Ocean Service; tài liệu IMO về mạn khô | Ảnh vạch Plimsoll trên Commons | Đọc nhanh |
| 10 | Cuộc gọi di động tìm thấy bạn bằng cách nào | Mạng đã biết bạn đang ở vùng nào trước khi chuông reo | Tài liệu 3GPP; ITU | Sơ đồ mạng tế bào tự vẽ | Câu chuyện |
| 11 | Ngân hàng máu ghép đúng nhóm máu ra sao | Hệ nhóm máu ABO được Karl Landsteiner phát hiện năm 1901 | Thông tin giải Nobel Y học 1930; Hội Chữ thập đỏ | Ảnh lịch sử trên Commons | Câu chuyện |
| 12 | Cầu dây văng giữ mặt cầu bằng những sợi cáp | Lực kéo truyền từ mặt cầu lên tháp rồi xuống móng | FHWA, tài liệu cầu dây văng | Ảnh cầu trên Commons; sơ đồ lực tự vẽ | Đọc nhanh |
| 13 | Bản tin thời tiết mỗi sáng được tính ra thế nào | Dự báo số đầu tiên chạy trên máy ENIAC năm 1950 và mất gần 24 giờ để tính dự báo cho 24 giờ | Charney, Fjørtoft và von Neumann 1950, Tellus; NOAA; ECMWF | Ảnh ENIAC của Quân đội Mỹ; ảnh vệ tinh NOAA | Câu chuyện |

## Thế giới đã từng

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Bê tông La Mã tự vá vết nứt | Những cục vôi trắng trong vữa từng bị coi là lỗi trộn, hóa ra giúp vết nứt tự lấp | Seymour và cộng sự 2023, Science Advances; Jackson và cộng sự 2017, American Mineralogist | Ảnh Pantheon và đê chắn sóng La Mã trên Commons | Câu chuyện |
| 2 | Người Ai Cập kéo khối đá trên cát ướt | Tranh mộ Djehutihotep vẽ một người tưới nước trước xe trượt | Fall và cộng sự 2014, Physical Review Letters | Bản vẽ tranh tường Djehutihotep trên Commons | Đọc nhanh |
| 3 | Thư viện Alexandria không cháy trong một đêm | Thư viện suy tàn dần qua nhiều thế kỷ | Roger Bagnall 2002, Alexandria: Library of Dreams | Tranh khắc thế kỷ 19 trên Commons | Câu chuyện |
| 4 | Cỗ máy Antikythera | Hơn 2.000 năm trước, bánh răng đồng đã tính được chu kỳ nhật thực | Freeth và cộng sự 2006, Nature; Freeth và cộng sự 2021, Scientific Reports | Ảnh bảo tàng trên Commons | Câu chuyện |
| 5 | Người Viking định hướng bằng "đá Mặt Trời" | Tinh thể canxit có thể chỉ hướng Mặt Trời khi trời mây; bằng chứng khảo cổ còn tranh luận | Ropars và cộng sự 2011, Proceedings of the Royal Society A | Ảnh tinh thể canxit trên Commons | Câu chuyện |
| 6 | Năm không có mùa hè 1816 | Một núi lửa ở Indonesia làm mất mùa tận châu Âu và Bắc Mỹ | Oppenheimer 2003, Progress in Physical Geography; NOAA | Ảnh vệ tinh núi Tambora của NASA | Câu chuyện |
| 7 | Đường hầm Eupalinos đào từ hai đầu gặp nhau | Thế kỷ 6 trước Công nguyên, hai đội đào gặp nhau giữa lòng núi | Herodotus, Sử ký quyển 3; Tom Apostol 2004, Engineering and Science | Ảnh đường hầm trên Commons | Câu chuyện |
| 8 | Bản đồ dịch tả của John Snow năm 1854 | Một bản đồ chấm ca bệnh chỉ ra chiếc vòi nước công cộng | John Snow 1855, On the Mode of Communication of Cholera | Bản đồ gốc trên Commons | Câu chuyện |
| 9 | Eratosthenes đo Trái Đất bằng bóng nắng | So bóng nắng ở hai thành phố là đủ để ước tính chu vi hành tinh | Bản tường thuật của Cleomedes; tài liệu giáo dục của NASA | Sơ đồ hình học tự vẽ | Đọc nhanh |
| 10 | Trống đồng Đông Sơn kể chuyện gì | Mặt trống khắc nhà sàn, thuyền và người hóa trang lông chim | Bảo tàng Lịch sử Quốc gia Việt Nam; công trình khảo cổ về văn hóa Đông Sơn | Ảnh trống đồng trên Commons, kiểm giấy phép từng ảnh | Câu chuyện |
| 11 | Thành nhà Hồ ghép từ những khối đá nặng hàng chục tấn | Tường thành dựng bằng đá xếp khít, được UNESCO công nhận năm 2011 | Hồ sơ Di sản Thế giới UNESCO, Citadel of the Ho Dynasty | Ảnh Commons có giấy phép CC | Câu chuyện |
| 12 | Vì sao tháng Hai chỉ có 28 ngày | Dấu vết của lịch La Mã và cải cách năm 46 trước Công nguyên | Royal Museums Greenwich, các bài về lịch | Ảnh lịch cổ trên Commons | Đọc nhanh |
| 13 | Tháp đồng hồ thiên văn của Tô Tụng năm 1092 | Một tháp đồng hồ chạy bằng nước có cơ cấu thoát rất sớm | Joseph Needham, Heavenly Clockwork | Hình vẽ trong sách Tân nghi tượng pháp yếu trên Commons | Câu chuyện |

## Bộ não kỳ lạ

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Vì sao ta quên tên người vừa gặp | Cùng một từ, nhớ là nghề dễ hơn nhớ là tên riêng | McWeeny và cộng sự 1987, British Journal of Psychology | Sơ đồ tự vẽ | Đọc nhanh |
| 2 | Chiếc váy xanh đen hay trắng vàng năm 2015 | Não tự đoán ánh sáng đang chiếu vào chiếc váy, và mỗi người đoán một kiểu | Lafer-Sousa, Hermann và Conway 2015, Current Biology | Sơ đồ ánh sáng tự vẽ; không dùng ảnh gốc nếu chưa rõ giấy phép | Câu chuyện |
| 3 | Bệnh nhân H.M. và hai loại trí nhớ | Ông không nhớ được chuyện mới nhưng vẫn giỏi dần một kỹ năng vẽ qua gương | Scoville và Milner 1957; Suzanne Corkin 2013, Permanent Present Tense | Sơ đồ vùng hồi hải mã tự vẽ | Câu chuyện |
| 4 | Vì sao ta không thấy điểm mù của mắt | Não tự lấp chỗ trống bằng những gì xung quanh | National Eye Institute | Hình thử điểm mù tự vẽ | Đọc nhanh |
| 5 | Ảo giác bàn tay cao su | Vài phút vuốt đồng bộ đủ để não nhận bàn tay giả là của mình | Botvinick và Cohen 1998, Nature | Sơ đồ thí nghiệm tự vẽ | Đọc nhanh |
| 6 | Mù khuôn mặt bẩm sinh | Khoảng 2% người gặp khó khăn rõ rệt khi nhận ra khuôn mặt | Kennerknecht và cộng sự 2006 | Sơ đồ tự vẽ | Câu chuyện |
| 7 | Con khỉ đột vô hình | Khoảng một nửa số người đang đếm đường chuyền không thấy con khỉ đột đi ngang | Simons và Chabris 1999, Perception | Sơ đồ thí nghiệm tự vẽ | Đọc nhanh |
| 8 | Vì sao tiếng móng tay cào bảng khó chịu | Dải tần khó chịu nhất nằm quanh vùng tai người nhạy nhất | Kumar và cộng sự 2012, Journal of Neuroscience | Sơ đồ phổ âm tự vẽ | Đọc nhanh |
| 9 | Hiệu ứng McGurk | Nhìn môi người nói có thể làm tai nghe ra một âm khác | McGurk và MacDonald 1976, Nature | Sơ đồ tự vẽ | Đọc nhanh |
| 10 | Người nhìn thấy màu của con số | Hiện tượng cảm giác kèm gặp ở vài phần trăm dân số | Simner và cộng sự 2006, Perception | Minh họa tự vẽ, ghi rõ là minh họa | Câu chuyện |
| 11 | Ta có nhớ việc dang dở lâu hơn không | Hiệu ứng Zeigarnik nổi tiếng nhưng kết quả tái lập không đồng nhất | Zeigarnik 1927; cần tìm phân tích tổng hợp gần đây | Sơ đồ tự vẽ | Đọc nhanh |
| 12 | Bóng đè khi ngủ | Cơ thể vẫn bị khóa vận động của giấc ngủ REM khi đầu óc đã tỉnh | Sharpless và Barber 2011, Sleep Medicine Reviews | Tranh The Nightmare của Füssli trên Commons | Câu chuyện |
| 13 | Vì sao tiếng ồn đều đặn che được tiếng người nói | Âm này lấp vùng tần số mà tai cần để tách tiếng nói | Hiệp hội Âm học Hoa Kỳ, tài liệu về che lấp âm | Sơ đồ phổ tự vẽ | Đọc nhanh |

## Nghe vô lý nhưng có thật

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Gấu nước sống sót ngoài không gian | Năm 2007 gấu nước được đưa ra chân không vũ trụ và một phần vẫn sống | Jönsson và cộng sự 2008, Current Biology | Ảnh hiển vi điện tử gấu nước trên Commons | Đọc nhanh |
| 2 | Nước có thể vừa sôi vừa đóng băng | Ở điểm ba, nước đá, nước lỏng và hơi nước cùng tồn tại | NIST; tài liệu của BIPM về thang nhiệt độ | Sơ đồ pha tự vẽ | Đọc nhanh |
| 3 | Vi khuẩn chịu được phóng xạ gấp hàng nghìn lần liều gây chết người | Deinococcus radiodurans vá lại bộ gen bị cắt vụn; bài không bàn chuyện an toàn phóng xạ cho người | Daly 2009, Nature Reviews Microbiology | Ảnh hiển vi trên Commons, kiểm giấy phép | Đọc nhanh |
| 4 | Loài sứa có thể quay ngược vòng đời | Turritopsis dohrnii trở lại giai đoạn polyp khi gặp bất lợi | Piraino và cộng sự 1996, Biological Bulletin | Ảnh Commons | Đọc nhanh |
| 5 | Trên Sao Hải Vương có thể mưa kim cương | Thí nghiệm laser đã tạo ra kim cương nano từ hydrocarbon ở áp suất cực lớn | Kraus và cộng sự 2017, Nature Astronomy | Ảnh Sao Hải Vương của Voyager 2 | Đọc nhanh |
| 6 | Tiếng nổ Krakatoa năm 1883 | Tiếng nổ nghe thấy ở nơi cách hàng nghìn km, sóng áp suất đi vòng quanh Trái Đất nhiều lần | Báo cáo của Ủy ban Krakatoa, Hội Hoàng gia Anh, 1888 | Hình vẽ trong báo cáo 1888 trên Commons | Câu chuyện |
| 7 | Ếch gỗ đông cứng cả mùa đông rồi sống lại | Gan bơm đường vào máu làm chất chống đông | Larson và cộng sự 2014, Journal of Experimental Biology | Ảnh của Cơ quan Cá và Động vật hoang dã Mỹ | Đọc nhanh |
| 8 | Cá mập Greenland sống hàng trăm năm | Tuổi được xác định bằng carbon phóng xạ trong thủy tinh thể mắt, ít nhất khoảng 270 năm | Nielsen và cộng sự 2016, Science | Ảnh NOAA | Đọc nhanh |
| 9 | Kim loại nhớ hình dạng | Uốn cong rồi hơ nóng, sợi dây tự thẳng lại | NASA Glenn, tài liệu về hợp kim nhớ hình | Ảnh NASA | Đọc nhanh |
| 10 | Thời gian trôi nhanh hơn khi bạn đứng cao hơn 33 cm | Đồng hồ quang học đã đo được chênh lệch ấy | Chou và cộng sự 2010, Science; NIST | Ảnh NIST; viết sao cho không lặp st-112 và st-096 | Đọc nhanh |
| 11 | Cây phản ứng với tiếng sâu nhai lá | Cây nghe lại tiếng nhai đã tăng chất tự vệ | Appel và Cocroft 2014, Oecologia | Ảnh Commons | Đọc nhanh |
| 12 | Hồ nước nằm dưới gần 4 km băng Nam Cực | Hồ Vostok bị băng phủ kín hàng triệu năm | Siegert và cộng sự; Ủy ban Khoa học về Nghiên cứu Nam Cực (SCAR) | Ảnh radar băng của NASA; sơ đồ mặt cắt tự vẽ | Câu chuyện |
| 13 | Một vụ nổ hạt nhân từng tạo cực quang nhân tạo | Vụ thử Starfish Prime năm 1962 làm hỏng vệ tinh và tạo cực quang | Báo cáo của Cơ quan Hạt nhân Quốc phòng Mỹ | Ảnh lịch sử của Bộ Năng lượng Mỹ | Câu chuyện |

## Những điều chúng ta hiểu sai

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Vạn Lý Trường Thành có thấy được từ Mặt Trăng | Không; ngay từ quỹ đạo thấp cũng rất khó nhận ra bằng mắt thường | NASA Earth Observatory, các bài về Vạn Lý Trường Thành nhìn từ ISS | Ảnh ISS của NASA | Đọc nhanh |
| 2 | Sét không đánh hai lần vào một chỗ | Tòa Empire State bị sét đánh khoảng 20 đến 25 lần mỗi năm | NOAA National Weather Service, trang an toàn sét | Ảnh sét của NOAA | Đọc nhanh |
| 3 | Người Trung cổ tin Trái Đất phẳng | Phần lớn học giả Trung cổ biết Trái Đất tròn | Jeffrey Burton Russell 1991, Inventing the Flat Earth | Hình quả cầu trong sách của Sacrobosco trên Commons | Câu chuyện |
| 4 | Đường làm trẻ tăng động | Các thử nghiệm mù đôi không thấy hiệu ứng | Wolraich và cộng sự 1995, JAMA | Sơ đồ thử nghiệm mù đôi tự vẽ | Đọc nhanh |
| 5 | Cá vàng chỉ nhớ được 3 giây | Cá vàng học được tín hiệu và nhớ trong thời gian dài hơn nhiều | Các thí nghiệm huấn luyện cá, cần tìm bài gốc trên tạp chí | Ảnh Commons | Đọc nhanh |
| 6 | Nuốt kẹo cao su nằm trong bụng 7 năm | Kẹo đi qua đường tiêu hóa như chất xơ không tiêu | Tài liệu của các bệnh viện đại học; Scientific American | Sơ đồ ống tiêu hóa tự vẽ | Đọc nhanh |
| 7 | Lưỡi có bản đồ vị giác | Mọi vùng lưỡi đều nhận được các vị cơ bản | Chandrashekar và cộng sự 2006, Nature; Collings 1974 | Sơ đồ tự vẽ | Đọc nhanh |
| 8 | Napoleon thấp bé | Ông cao khoảng 1,69 m, ngang mức trung bình thời đó; tin đồn đến từ đơn vị đo Pháp và tranh biếm họa | Các tiểu sử học thuật về Napoleon | Tranh biếm họa của James Gillray trên Commons | Đọc nhanh |
| 9 | Con người chỉ có năm giác quan | Còn cảm nhận thăng bằng, vị trí cơ thể, nhiệt và đau | Tài liệu của NIH về hệ cảm giác | Sơ đồ tự vẽ | Câu chuyện |
| 10 | Ánh sáng xanh từ điện thoại làm hỏng mắt | Hội Nhãn khoa Mỹ cho biết chưa có bằng chứng ánh sáng màn hình gây hại võng mạc | American Academy of Ophthalmology, khuyến cáo về ánh sáng xanh | Sơ đồ phổ ánh sáng tự vẽ | Đọc nhanh |
| 11 | Kim cương tồn tại mãi mãi | Ở áp suất thường kim cương biến dần thành than chì, chỉ là quá chậm để thấy | Royal Society of Chemistry; Smithsonian | Ảnh kim cương Hope của Smithsonian | Đọc nhanh |
| 12 | Đà điểu vùi đầu vào cát | Chúng cúi sát đất để trở trứng hoặc nằm rạp để ẩn | San Diego Zoo Wildlife Alliance | Ảnh Commons | Đọc nhanh |
| 13 | Chó chỉ thấy đen trắng | Chó có hai loại tế bào nón, thấy được xanh lam và vàng | Neitz, Geist và Jacobs 1989, Visual Neuroscience | Sơ đồ phổ màu tự vẽ | Đọc nhanh |

## Những câu hỏi chưa có lời giải

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Mèo kêu gừ gừ để làm gì | Cơ chế phát âm đã rõ hơn nhưng mục đích vẫn còn tranh luận | Herbst và cộng sự 2023, Current Biology | Ảnh Commons | Đọc nhanh |
| 2 | Bản thảo Voynich | 600 năm chưa ai đọc nổi một trang | Thư viện Beinecke, Đại học Yale, bản số hóa | Ảnh trang bản thảo của Beinecke | Câu chuyện |
| 3 | Vì sao chúng ta ngáp | Có nhiều giả thuyết, chưa giả thuyết nào giải thích hết | Gallup 2011; Provine 2005, American Scientist | Ảnh động vật ngáp trên Commons | Đọc nhanh |
| 4 | Năng lượng tối là gì | Vũ trụ giãn nở ngày càng nhanh mà chưa ai biết vì sao | Thông tin giải Nobel Vật lý 2011; kết quả DESI | Ảnh NASA | Câu chuyện |
| 5 | Tín hiệu "Wow!" năm 1977 | Một tín hiệu vô tuyến mạnh bất thường chưa bao giờ lặp lại | Lưu trữ kính thiên văn Big Ear, Đại học bang Ohio | Sơ đồ tự vẽ | Đọc nhanh |
| 6 | Những tảng đá tự trượt ở Thung lũng Chết | Từng là bí ẩn, năm 2014 mới được quay lại cảnh băng mỏng và gió đẩy đá | Norris và cộng sự 2014, PLOS ONE | Ảnh Cơ quan Công viên Quốc gia Mỹ | Câu chuyện |
| 7 | Vì sao lực hấp dẫn yếu đến vậy | Một nam châm nhỏ thắng cả lực hút của Trái Đất | Tài liệu giáo dục của CERN và Fermilab | Sơ đồ so sánh các lực tự vẽ | Câu chuyện |
| 8 | Vì sao vành nhật hoa nóng hơn bề mặt Mặt Trời | Lớp khí ngoài cùng nóng hơn bề mặt hàng trăm lần | NASA Parker Solar Probe; ESA Solar Orbiter | Ảnh của đài quan sát SDO thuộc NASA | Câu chuyện |
| 9 | Cá hồi tìm về đúng dòng sông nơi nó nở | Từ trường và khứu giác đều góp phần, cơ chế chưa trọn | Putman và cộng sự 2013, Current Biology | Ảnh của Cơ quan Cá và Động vật hoang dã Mỹ | Câu chuyện |
| 10 | Vì sao con người có nhiều nhóm máu | Chọn lọc do bệnh tật là giả thuyết mạnh nhưng chưa đủ | Laura Dean, Blood Groups and Red Cell Antigens, NCBI Bookshelf | Sơ đồ kháng nguyên tự vẽ | Câu chuyện |
| 11 | Mặt Trăng ra đời thế nào | Giả thuyết va chạm lớn vẫn còn nhiều biến thể | Canup 2012, Science; NASA | Ảnh Apollo của NASA | Câu chuyện |
| 12 | Vì sao hố đen siêu khối lượng xuất hiện sớm vậy | Kính James Webb thấy hố đen lớn khi vũ trụ mới vài trăm triệu năm tuổi | Thông cáo của NASA về UHZ1 năm 2023 | Ảnh ESA/Webb | Câu chuyện |
| 13 | Động vật có biết trước động đất | Bằng chứng còn rời rạc, chưa dùng để dự báo được | USGS, Animals and Earthquake Prediction | Ảnh USGS | Đọc nhanh |

## Những phát minh tình cờ

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Teflon và bình khí rỗng năm 1938 | Bình khí tưởng đã hết lại chứa một lớp bột trắng trơn | Science History Institute, hồ sơ về Roy Plunkett | Ảnh lưu trữ, kiểm giấy phép | Câu chuyện |
| 2 | Phóng xạ và tấm phim trong ngăn kéo năm 1896 | Becquerel cất muối urani cạnh phim ảnh vì trời nhiều mây | Thông tin giải Nobel Vật lý 1903 | Ảnh tấm phim gốc của Becquerel trên Commons | Câu chuyện |
| 3 | Máy tạo nhịp tim và chiếc điện trở lắp nhầm | Năm 1956, Wilson Greatbatch lắp sai linh kiện và nghe thấy nhịp đều | Lemelson MIT; IEEE | Ảnh máy tạo nhịp của Smithsonian | Câu chuyện |
| 4 | Giấy gói bong bóng vốn định làm giấy dán tường | Năm 1957, hai kỹ sư định bán giấy dán tường có vân nổi | Smithsonian Magazine; lịch sử của Sealed Air | Ảnh Commons | Đọc nhanh |
| 5 | Herschel đặt nhiệt kế ra ngoài vùng ánh sáng đỏ | Năm 1800, chỗ nóng nhất lại nằm ở nơi mắt không thấy gì | NASA, bài về thí nghiệm của Herschel | Sơ đồ thí nghiệm tự vẽ | Câu chuyện |
| 6 | Sợi nylon kéo dài trong hành lang DuPont | Các nhà hóa học kéo polymer thành sợi khi đùa nhau | Science History Institute, hồ sơ Wallace Carothers | Ảnh lưu trữ, kiểm giấy phép | Câu chuyện |
| 7 | Que diêm ma sát năm 1826 | John Walker quệt que khuấy dính hóa chất và nó bốc cháy; cần đối chiếu giai thoại | Royal Society of Chemistry | Ảnh Commons | Đọc nhanh |
| 8 | Xương bám chặt vào titan | Năm 1952, Per Ingvar Brånemark không gỡ được buồng quan sát bằng titan khỏi xương thỏ | Các bài tổng quan về tích hợp xương | Ảnh minh họa cấy ghép trên Commons | Câu chuyện |
| 9 | Keo dán siêu tốc bị bỏ qua hai lần | Harry Coover gặp chất này năm 1942 và năm 1951 trước khi nhận ra công dụng | National Inventors Hall of Fame | Ảnh Commons | Đọc nhanh |
| 10 | Hạt phấn hoa nhảy múa dưới kính hiển vi | Robert Brown thấy năm 1827, Einstein giải thích năm 1905 | Brown 1828; Einstein 1905 | Mô phỏng chuyển động Brown tự làm | Câu chuyện |
| 11 | Chân ếch co giật và chiếc pin đầu tiên | Tranh luận giữa Galvani và Volta dẫn tới pin Volta năm 1800 | Royal Institution; Smithsonian | Hình khắc trong sách Galvani 1791 trên Commons | Câu chuyện |
| 12 | Kính an toàn từ chiếc bình rơi không vỡ vụn | Lớp màng trong bình giữ các mảnh vỡ lại; cần đối chiếu giai thoại | Corning Museum of Glass | Ảnh Commons | Đọc nhanh |
| 13 | Saccharin và bàn tay quên rửa | Năm 1879 một nhà hóa học thấy bánh mì có vị ngọt lạ; cần đối chiếu giai thoại | Science History Institute; American Chemical Society | Ảnh lưu trữ trên Commons | Đọc nhanh |

## Những nghịch lý kỳ lạ

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Asin không đuổi kịp con rùa | Tổng của vô số khoảng nhỏ vẫn có thể là một số hữu hạn | Stanford Encyclopedia of Philosophy, Zeno's Paradoxes | Sơ đồ tự vẽ | Đọc nhanh |
| 2 | Dây quanh xích đạo dài thêm 1 mét | Dây hở khỏi mặt đất khoảng 16 cm ở mọi điểm | Tự tính, chia 1 mét cho 2π | Sơ đồ tự vẽ | Đọc nhanh |
| 3 | Bờ biển dài bao nhiêu | Đo bằng thước càng ngắn, bờ biển càng dài | Mandelbrot 1967, Science | Bản đồ đo bằng các thước khác nhau tự vẽ | Câu chuyện |
| 4 | Hai trò chơi thua gộp lại thành thắng | Nghịch lý Parrondo | Harmer và Abbott 1999, Nature | Sơ đồ và mô phỏng tự làm | Đọc nhanh |
| 5 | Bạn bè của bạn có nhiều bạn hơn bạn | Người nhiều bạn xuất hiện trong danh sách bạn bè của nhiều người hơn | Feld 1991, American Journal of Sociology | Sơ đồ mạng tự vẽ | Đọc nhanh |
| 6 | Máy hơi nước tiết kiệm than làm nước Anh đốt nhiều than hơn | Nghịch lý Jevons | William Stanley Jevons 1865, The Coal Question | Ảnh trang sách trên Commons | Câu chuyện |
| 7 | Con mèo của Schrödinger | Thí nghiệm tưởng tượng này vốn để chê một cách hiểu cơ học lượng tử | Schrödinger 1935; Stanford Encyclopedia of Philosophy | Sơ đồ tự vẽ | Câu chuyện |
| 8 | Ném que diêm để tính số pi | Bài toán cây kim của Buffon | Buffon 1777 | Mô phỏng tự làm | Đọc nhanh |
| 9 | Câu "câu này sai" và định lý bất toàn | Gödel biến nghịch lý kẻ nói dối thành một định lý toán học | Stanford Encyclopedia of Philosophy, Gödel's Incompleteness Theorems | Sơ đồ tự vẽ | Câu chuyện |
| 10 | Trò chơi có kỳ vọng vô hạn mà không ai chịu trả nhiều | Nghịch lý St. Petersburg | Daniel Bernoulli 1738; Stanford Encyclopedia of Philosophy | Sơ đồ tự vẽ | Đọc nhanh |
| 11 | Người đẹp ngủ trong rừng tung đồng xu | Hai câu trả lời 1/2 và 1/3 đều có người bênh | Elga 2000, Analysis | Sơ đồ tự vẽ | Đọc nhanh |
| 12 | Đồng hồ đứng đúng giờ nhiều hơn đồng hồ chạy chậm | Lewis Carroll chỉ ra đồng hồ hỏng đúng hai lần mỗi ngày | Lewis Carroll, The Two Clocks | Minh họa tự vẽ | Đọc nhanh |
| 13 | Người càng biết ít càng tự tin | Hiệu ứng Dunning Kruger nổi tiếng nhưng một phần có thể do cách xử lý thống kê | Kruger và Dunning 1999; Nuhfer và cộng sự 2016 | Đồ thị tự vẽ | Câu chuyện |

## Tiền bạc và cuộc sống

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Đồng tiền đá ở đảo Yap | Có đồng tiền nằm dưới đáy biển mà vẫn đổi chủ được | Milton Friedman 1991, The Island of Stone Money; Furness 1910 | Ảnh tiền đá trên Commons | Câu chuyện |
| 2 | Tờ 100 nghìn tỷ đô la Zimbabwe | Lạm phát cao tới mức giá cả tăng gấp đôi chỉ trong vài ngày | Hanke và Kwok 2009, Cato Journal | Ảnh tờ tiền trên Commons | Câu chuyện |
| 3 | Vì sao giá bán hay tận cùng bằng số 9 | Người mua đọc chữ số đầu tiên rồi dừng | Thomas và Morwitz 2005, Journal of Consumer Research | Sơ đồ tự vẽ | Đọc nhanh |
| 4 | Cơn sốt hoa tulip năm 1637 có điên như lời kể | Nghiên cứu lưu trữ cho thấy câu chuyện bị phóng đại nhiều | Anne Goldgar 2007, Tulipmania | Tranh hoa tulip thế kỷ 17 trên Commons | Câu chuyện |
| 5 | Chữ số cuối trên thẻ ngân hàng để làm gì | Thuật toán Luhn bắt được phần lớn lỗi gõ nhầm một chữ số | ISO/IEC 7812; bằng sáng chế của Hans Peter Luhn 1960 | Sơ đồ phép tính tự vẽ | Đọc nhanh |
| 6 | Vì sao đồ của mình có vẻ đáng giá hơn | Hiệu ứng sở hữu trong thí nghiệm cốc cà phê | Kahneman, Knetsch và Thaler 1990, Journal of Political Economy | Sơ đồ tự vẽ | Đọc nhanh |
| 7 | Vì sao mục tiêu lạm phát hay là 2% chứ không phải 0% | New Zealand là nước đầu tiên đặt mục tiêu lạm phát chính thức | Ngân hàng Dự trữ New Zealand; Cục Dự trữ Liên bang Mỹ | Đồ thị tự vẽ | Câu chuyện |
| 8 | Tiền giấy nhà Tống | Trung Hoa dùng tiền giấy do nhà nước phát hành từ rất sớm | Richard von Glahn 1996, Fountain of Fortune | Ảnh tiền giấy cổ, kiểm giấy phép từng ảnh | Câu chuyện |
| 9 | Vì sao cùng chuyến bay mà mỗi vé một giá | Các hãng bay dùng mô hình quản trị doanh thu từ thập niên 1980 | Smith, Leimkuhler và Darrow 1992, Interfaces | Sơ đồ tự vẽ | Câu chuyện |
| 10 | Gửi tiền mà bị trừ tiền | Ngân hàng Trung ương châu Âu áp lãi suất âm từ năm 2014 | ECB; Ngân hàng Nhật Bản | Đồ thị lãi suất tự vẽ | Câu chuyện |
| 11 | Lời nguyền của người thắng đấu giá | Người trả giá cao nhất thường là người ước tính quá tay nhất | Capen, Clapp và Campbell 1971, Journal of Petroleum Technology | Sơ đồ tự vẽ | Đọc nhanh |
| 12 | Đúc đồng xu tốn hơn mệnh giá của nó | Mỹ quyết định ngừng đúc đồng một xu vì chi phí; cần đối chiếu mốc thời gian | Báo cáo thường niên của US Mint; Bộ Tài chính Mỹ | Ảnh của US Mint | Đọc nhanh |
| 13 | Vì sao quỹ chỉ số thường thắng nhà quản lý quỹ | Báo cáo SPIVA đo điều này nhiều năm; bài không đưa lời khuyên đầu tư | S&P Dow Jones Indices, báo cáo SPIVA | Đồ thị tự vẽ | Câu chuyện |

## Tương lai của chúng ta

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Bao giờ Voyager im lặng hẳn | Nguồn điện hạt nhân của tàu yếu dần mỗi năm nên các thiết bị lần lượt bị tắt | NASA JPL, trang trạng thái sứ mệnh Voyager; liên kết với st-098 | Ảnh NASA | Câu chuyện |
| 2 | Giây sắp được định nghĩa lại | Đồng hồ quang học chính xác hơn đồng hồ cesium đang dùng để định nghĩa giây | BIPM, lộ trình định nghĩa lại giây; NIST | Ảnh NIST | Câu chuyện |
| 3 | Kho hạt giống ở Svalbard | Hạt giống được cất trong núi đá ở vùng đất đóng băng vĩnh cửu | Crop Trust; NordGen | Ảnh Commons có giấy phép CC | Câu chuyện |
| 4 | Thang máy không gian khả thi tới đâu | Vấn đề chính là vật liệu chưa đủ bền | NASA NIAC; Bradley Edwards 2000 | Sơ đồ tỷ lệ tự vẽ | Câu chuyện |
| 5 | Nhà máy điện mặt trời trên quỹ đạo | Năm 2023 Caltech thử truyền năng lượng không dây từ quỹ đạo | Thông cáo của Caltech năm 2023 | Sơ đồ tự vẽ | Đọc nhanh |
| 6 | Đồng bằng sông Cửu Long đang lún | Sụt lún do hút nước ngầm có thể nhanh hơn nước biển dâng | Minderhoud và cộng sự 2017 và 2019 | Ảnh vệ tinh Copernicus Sentinel | Khám phá sâu |
| 7 | Máy tính lượng tử và mật mã ngân hàng | NIST đã ban hành các chuẩn mật mã hậu lượng tử đầu tiên năm 2024 | NIST, dự án Post-Quantum Cryptography | Sơ đồ tự vẽ | Câu chuyện |
| 8 | Lúa chịu mặn | Các giống lúa chịu ngập và chịu mặn đã được lai tạo cho vùng ven biển | Viện Nghiên cứu Lúa Quốc tế (IRRI) | Ảnh IRRI, kiểm giấy phép | Câu chuyện |
| 9 | Rác vũ trụ và hội chứng Kessler | Va chạm có thể sinh mảnh vỡ gây thêm va chạm | Kessler và Cour-Palais 1978, Journal of Geophysical Research; Văn phòng Rác vũ trụ của ESA | Ảnh ESA, kiểm giấy phép | Câu chuyện |
| 10 | Thịt nuôi cấy | Singapore là nơi đầu tiên cho phép bán thịt gà nuôi cấy năm 2020 | Cơ quan Thực phẩm Singapore | Sơ đồ quy trình tự vẽ | Câu chuyện |
| 11 | Kính thiên văn Vera Rubin chụp cả bầu trời nhiều lần | Một cuộc khảo sát kéo dài 10 năm như một bộ phim về bầu trời | Đài quan sát Rubin, NSF NOIRLab | Ảnh NOIRLab | Câu chuyện |
| 12 | Pin natri | Natri rẻ và nhiều hơn liti, đổi lại năng lượng trên mỗi kg thấp hơn | IEA Global EV Outlook | Sơ đồ so sánh tự vẽ | Đọc nhanh |
| 13 | Đảo nhiệt đô thị | Mái nhà và mặt đường làm thành phố nóng hơn vùng quanh nó | US EPA, trang Heat Islands | Ảnh nhiệt từ vệ tinh Landsat | Câu chuyện |

## Thế giới vô hình

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Vết cà phê khô thành vòng tròn | Nước bốc hơi ở mép nhanh hơn và kéo các hạt ra ngoài | Deegan và cộng sự 1997, Nature | Ảnh tự chụp hoặc Commons | Đọc nhanh |
| 2 | Muỗi tìm ra bạn thế nào | Muỗi kết hợp hơi thở, mùi da và hơi ấm | McMeniman và cộng sự 2014, Cell | Ảnh muỗi của CDC PHIL | Câu chuyện |
| 3 | Bụi Sahara bón phân cho rừng Amazon | Vệ tinh CALIPSO ước tính lượng phốt pho bụi mang tới mỗi năm | Yu và cộng sự 2015, Geophysical Research Letters; thông cáo của NASA | Ảnh bụi Sahara của NASA | Câu chuyện |
| 4 | Từ trường Trái Đất từng đảo chiều | Lần đảo cực gần nhất cách nay khoảng 780.000 năm | USGS Geomagnetism Program; Cơ quan Khảo sát Địa chất Anh | Sơ đồ đảo cực tự vẽ | Câu chuyện |
| 5 | Vi khuẩn giúp mây tạo mưa | Một số vi khuẩn làm nước đóng băng ở nhiệt độ cao hơn bình thường | Christner và cộng sự 2008, Science | Ảnh hiển vi của CDC PHIL | Đọc nhanh |
| 6 | Hạt muon từ vũ trụ đi qua người bạn | Ở mặt đất, khoảng một hạt muon đi qua mỗi cm² mỗi phút | Particle Data Group, bài tổng quan về tia vũ trụ | Sơ đồ mưa hạt tự vẽ | Đọc nhanh |
| 7 | Chụp kim tự tháp bằng hạt muon | Năm 2017 phương pháp này tìm ra một khoảng trống lớn trong Đại kim tự tháp | Morishima và cộng sự 2017, Nature | Sơ đồ tự vẽ | Câu chuyện |
| 8 | Voi nói chuyện bằng âm thanh ta không nghe được | Âm hạ âm đi được nhiều km | Payne, Langbauer và Thomas 1986, Behavioral Ecology and Sociobiology | Ảnh Commons | Đọc nhanh |
| 9 | Màng vi sinh trong đường ống | Vi khuẩn sống thành lớp màng bám chặt vào thành ống | CDC; Trung tâm Kỹ thuật Màng sinh học, Đại học bang Montana | Ảnh hiển vi điện tử của CDC PHIL | Đọc nhanh |
| 10 | Sóng hấp dẫn đầu tiên năm 2015 | Cánh tay 4 km của LIGO co giãn nhỏ hơn bề rộng một proton | Abbott và cộng sự 2016, Physical Review Letters; LIGO Caltech | Ảnh LIGO, kiểm giấy phép | Câu chuyện |
| 11 | Hạt nhựa siêu nhỏ trong nước đóng chai | Kỹ thuật đo mới đếm được nhiều hạt nano nhựa hơn trước; tác động sức khỏe chưa rõ | Qian và cộng sự 2024, PNAS | Sơ đồ kích thước tự vẽ | Câu chuyện |
| 12 | Tín hiệu GPS yếu cỡ nào khi tới mặt đất | Tín hiệu yếu hơn cả nhiễu nền, máy thu tách nó ra nhờ mã | GPS.gov; tài liệu kỹ thuật về GPS | Sơ đồ tự vẽ; liên kết với st-112 | Câu chuyện |
| 13 | Một thìa đất chứa bao nhiêu sự sống | Số vi sinh vật trong một thìa đất có thể nhiều hơn số người trên Trái Đất | USDA NRCS, Soil Biology Primer | Ảnh hiển vi trên Commons | Đọc nhanh |

## Những sinh vật kỳ lạ

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Tám cánh tay của bạch tuộc tự nghĩ | Phần lớn nơ-ron của bạch tuộc nằm ở các cánh tay | Hochner 2012, Current Biology; Smithsonian Ocean | Ảnh bạch tuộc của NOAA | Câu chuyện |
| 2 | Cá ngựa đực mang thai | Con đực có túi ấp và nuôi phôi | Stölting và Wilson 2007, BioEssays | Ảnh Commons | Đọc nhanh |
| 3 | Nhện sống trong chuông khí dưới nước | Chuông khí còn hút thêm oxy từ nước như một lá mang | Seymour và Hetz 2011, Journal of Experimental Biology | Ảnh Commons | Đọc nhanh |
| 4 | Cá cần câu đực hòa vào thân con cái | Hệ miễn dịch của loài này khác thường để không đào thải bạn đời | Swann và cộng sự 2020, Science | Ảnh mẫu vật bảo tàng trên Commons | Câu chuyện |
| 5 | Chim cánh cụt hoàng đế lặn sâu hơn 500 m | Chúng nín thở lâu hơn nhiều so với dự đoán từ kích thước | Các nghiên cứu của Gerald Kooyman | Ảnh Commons | Đọc nhanh |
| 6 | Cây bẫy ruồi biết đếm | Bẫy chỉ khép khi lông cảm giác bị chạm hai lần | Böhm và cộng sự 2016, Current Biology | Ảnh Commons | Đọc nhanh |
| 7 | Lần đầu chụp được mực ống khổng lồ còn sống ngoài biển | Năm 2004 một nhóm Nhật Bản chụp được nó ở độ sâu gần 900 m | Kubodera và Mori 2005, Proceedings of the Royal Society B | Ảnh Commons, kiểm giấy phép | Câu chuyện |
| 8 | Lươn điện nhảy lên khỏi mặt nước để chích | Nhảy lên giúp dòng điện đi thẳng vào kẻ đe dọa | Catania 2016, PNAS | Ảnh Commons | Đọc nhanh |
| 9 | Sóc đất Bắc Cực ngủ đông dưới 0 độ C | Thân nhiệt hạ xuống khoảng âm 3 độ C mà máu không đóng băng | Barnes 1989, Science | Ảnh của Cơ quan Cá và Động vật hoang dã Mỹ | Đọc nhanh |
| 10 | Đàn chim sáo bay như một đám mây | Mỗi con chỉ theo dõi khoảng bảy con gần nhất | Ballerini và cộng sự 2008, PNAS | Ảnh Commons có giấy phép CC | Câu chuyện |
| 11 | Cá chình châu Âu bơi tới biển Sargasso để đẻ | Năm 2022 lần đầu có cá chình được theo dõi tới tận vùng đẻ | Wright và cộng sự 2022, Scientific Reports | Bản đồ hành trình tự vẽ | Câu chuyện |
| 12 | Ốc chân vảy sắt ở miệng phun thủy nhiệt | Chân ốc phủ vảy sắt sunfua | Chen và cộng sự 2015, Journal of Molluscan Studies | Ảnh Commons có giấy phép CC | Đọc nhanh |
| 13 | Rùa biển định hướng nhờ từ trường | Rùa con đọc được "bản đồ từ" để tìm đường | Các nghiên cứu của Lohmann, Đại học North Carolina | Ảnh NOAA | Câu chuyện |

## Vũ trụ và sự tồn tại

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Sự sống trong hồ nước dưới băng Nam Cực | Vi khuẩn ở hồ Whillans sống không cần ánh sáng | Christner và cộng sự 2014, Nature | Ảnh dự án WISSARD, kiểm giấy phép; sơ đồ mặt cắt tự vẽ | Câu chuyện |
| 2 | Europa có đại dương dưới lớp băng | Tàu Galileo phát hiện qua từ trường cảm ứng | Kivelson và cộng sự 2000, Science; NASA Europa Clipper | Ảnh Europa của tàu Galileo | Câu chuyện |
| 3 | Vì sao các hành tinh nằm gần như trên một mặt phẳng | Ảnh ALMA chụp đĩa bụi quanh sao HL Tau có những rãnh nơi hành tinh đang hình thành | ESO, thông cáo về HL Tau năm 2014 | Ảnh ALMA của ESO | Đọc nhanh |
| 4 | Ánh sáng mất bao lâu để thoát khỏi lõi Mặt Trời | Các ước tính đi từ hàng chục nghìn đến hàng trăm nghìn năm | Mitalas và Sills 1992, Astrophysical Journal; NASA | Sơ đồ tự vẽ; liên kết với st-087 | Đọc nhanh |
| 5 | Các nguyên tố trong cơ thể bạn đến từ đâu | Phần lớn nguyên tố nặng hơn heli được tạo trong các vì sao | Johnson 2019, Science, bảng tuần hoàn nguồn gốc nguyên tố | Sơ đồ bảng tuần hoàn tự vẽ | Câu chuyện |
| 6 | Mặt Trăng mỗi năm lùi xa thêm 3,8 cm | Đo bằng tia laser bắn tới gương phản xạ do tàu Apollo để lại | NASA; các bài về đo khoảng cách Mặt Trăng bằng laser | Ảnh gương phản xạ Apollo 11 của NASA | Đọc nhanh |
| 7 | Một thìa sao neutron nặng bao nhiêu | Vật chất ở đó đặc tới mức một thìa nặng hàng tỷ tấn | NASA, trang về sao neutron | Ảnh NASA | Đọc nhanh |
| 8 | Bụi vũ trụ rơi xuống Trái Đất mỗi năm | Bụi vi thiên thạch thu ở Nam Cực cho ước tính hàng nghìn tấn mỗi năm | Rojas và cộng sự 2021, Earth and Planetary Science Letters | Ảnh hiển vi vi thiên thạch trên Commons | Đọc nhanh |
| 9 | Vì sao Diêm Vương thành hành tinh lùn | Định nghĩa hành tinh của IAU năm 2006 | IAU, Nghị quyết B5 năm 2006 | Ảnh Diêm Vương của tàu New Horizons | Câu chuyện |
| 10 | Bức ảnh hố đen đầu tiên | Hố đen M87* nặng khoảng 6,5 tỷ lần Mặt Trời | Hợp tác EHT 2019; ESO | Ảnh EHT | Câu chuyện |
| 11 | Bầu trời trông thế nào nếu mắt thấy sóng vô tuyến | Dải Ngân Hà sáng rực và có những nguồn không thấy bằng mắt | NRAO | Ảnh NRAO, kiểm giấy phép | Đọc nhanh |
| 12 | Sao chổi Halley và lời tiên đoán | Halley đoán sao chổi quay lại năm 1758 nhưng không sống tới lúc đó | Royal Society; Royal Museums Greenwich | Tranh cổ trên Commons | Câu chuyện |
| 13 | Thiên thạch đến từ Sao Hỏa | Có những hòn đá nhặt ở Nam Cực vốn bị bắn ra từ Sao Hỏa | NASA, trang về thiên thạch Sao Hỏa | Ảnh thiên thạch ALH84001 của NASA | Câu chuyện |

## Những thứ bình thường không hề bình thường

| # | Ý tưởng | Điều bất ngờ | Nguồn nên đọc trước | Gợi ý hình | Định dạng |
|---:|---|---|---|---|---|
| 1 | Vì sao lon nước ngọt có đáy lõm | Đáy vòm chịu áp suất tốt hơn mà tốn ít nhôm hơn | Tài liệu kỹ thuật của các hãng sản xuất lon | Sơ đồ mặt cắt tự vẽ | Đọc nhanh |
| 2 | Bàn phím điện thoại và máy tính bỏ túi xếp số ngược nhau | Bell Labs đã thử nhiều cách xếp phím trước khi chọn | Deininger 1960, Bell System Technical Journal | Sơ đồ hai bàn phím tự vẽ | Đọc nhanh |
| 3 | Chiếc kẹp giấy | Mẫu kẹp giấy quen thuộc không rõ ai phát minh | Henry Petroski, The Evolution of Useful Things | Hình bằng sáng chế cũ trên Commons | Đọc nhanh |
| 4 | Ổ cắm điện mỗi nước một kiểu | Thế giới có hơn chục kiểu phích cắm còn đang dùng | IEC, trang World Plugs | Ảnh Commons | Câu chuyện |
| 5 | Bút chì không có chì | Lõi bút là than chì, từng bị nhầm là chì | Henry Petroski, The Pencil | Ảnh Commons | Đọc nhanh |
| 6 | Quả bóng đá có 12 mảnh năm cạnh | Ghép 12 ngũ giác với 20 lục giác ra gần đúng một mặt cầu | Tài liệu về khối Archimedes; FIFA | Sơ đồ tự vẽ | Đọc nhanh |
| 7 | Cửa máy bay mở vào trong | Áp suất trong cabin ép cửa chặt vào khung | FAA; tài liệu kỹ thuật của hãng máy bay | Sơ đồ tự vẽ | Đọc nhanh |
| 8 | Chiếc khóa kéo | Gideon Sundback hoàn thiện mẫu khóa kéo hiện đại năm 1913 | Smithsonian; hồ sơ bằng sáng chế | Hình bằng sáng chế trên Commons | Câu chuyện |
| 9 | Vạch sơn đường sáng lên dưới đèn xe | Hạt thủy tinh nhỏ phản xạ ánh sáng ngược về phía người lái | FHWA, tài liệu về độ phản quang | Ảnh hiển vi trên Commons | Đọc nhanh |
| 10 | Vì sao lốp xe màu đen | Muội than làm lốp bền hơn; lốp đời đầu có màu sáng | American Chemical Society; Science History Institute | Ảnh lịch sử trên Commons; nối với st-069 | Đọc nhanh |
| 11 | Mã vạch đầu tiên quét một gói kẹo cao su | Năm 1974 ở một siêu thị tại Ohio | Smithsonian National Museum of American History | Ảnh Smithsonian, kiểm giấy phép | Đọc nhanh |
| 12 | Ổ khóa chốt của Yale | Hàng chốt so le chỉ thẳng hàng với đúng chiếc chìa | Bằng sáng chế của Linus Yale Jr. 1861 | Sơ đồ mặt cắt tự vẽ | Đọc nhanh |
| 13 | Đèn LED trắng cần đèn xanh lam | Thiếu LED xanh lam, đèn LED trắng không thể ra đời | Thông tin giải Nobel Vật lý 2014 | Ảnh Commons; sơ đồ phổ tự vẽ | Câu chuyện |

## Đã viết

| Ý tưởng | ID bài | Ngày |
|---|---|---|
| Nắp cống tròn | st-029 | 2026-12-22 |
| Bàn tay đeo nhẫn và cơn sốt tia X năm 1896 | st-068 | 2026-12-22 |
| Tấm ảnh Trái Đất xin tới lần thứ sáu mới được chụp | st-098 | 2026-12-22 |
| Tiếng ồn mà lau sạch phân chim cũng không hết | st-070 | 2026-12-22 |
| Bồn chất tẩy rửa dưới mỏ vàng và neutrino Mặt Trời | st-087 | 2026-12-22 |
| Ngày nước Mỹ có hai buổi trưa | st-009 | 2026-12-22 |
