# bbisummer princes · Kế hoạch nâng cấp toàn bộ 160 màn

**Bản đề xuất để duyệt trước khi triển khai** · 28/12/2026  
Phạm vi gồm 20 màn Xếp theo mẫu, 110 màn Studio và 30 màn Đi chợ. Áp dụng cho cả chơi đơn và Wi-Fi ở nơi có hỗ trợ. Ngoài 160 màn, 5 thư mời phối đồ cũng có bảng yêu cầu ghim. Chưa thay đổi mã nguồn. Các thông số giao diện và mục tiêu kiểm thử dưới đây là đề xuất.

## 0. Ưu tiên cao nhất · Kéo trực tiếp bằng một ngón

**Quyết định đề xuất:** người chơi đặt ngón tay lên chai, kéo thẳng hoặc chéo lên kệ rồi thả. Không cần chạm chọn trước, không cần chờ. Chạm món rồi chạm ô vẫn là cách chơi thứ hai. Sửa phần này trước khi thay mỹ thuật hàng loạt.

### Những gì đã kiểm tra

Đối chiếu nhánh main tại 6128204 và dùng bản build cục bộ để phát cử chỉ cảm ứng trong Chromium, khung dọc 390 × 844, bật giảm chuyển động. Chưa thử trên Safari hoặc điện thoại thật. Các lần thử dưới đây cho thấy lỗi có thể tái hiện, chưa phải thống kê tỉ lệ lỗi.

| Thử nghiệm | Quan sát | Nhận định |
|---|---|---|
| Studio, màn 1, giỏ một hàng | Kéo từ thẻ thứ hai lên tầng trên, không chọn trước. Nhận pointerdown rồi pointerup, số món tăng 0/12 → 1/12. | Game đã có đường xử lý kéo trực tiếp. |
| Cùng màn, bấm Mở rồi kéo thẳng lên từ hàng đầu | Nhận pointercancel, số món vẫn là 1/12. Nội dung và vùng hiện giỏ cùng cao 250 px. | Có thể bị hủy ngay cả khi giỏ không cần cuộn thêm. |
| Tự do, giỏ mở có nhiều hàng | Nhận pointercancel, kệ vẫn là 0/24. Lần thử này cũng thấy trạng thái soi món. | Cần tách rõ ý định kéo, cuộn và soi. Không quy tất cả trường hợp cho một nguyên nhân duy nhất. |

**Nguyên nhân trong mã.** [Stage.tsx](https://github.com/tai0112/GameCute/blob/6128204/src/ui/Stage.tsx#L111-L169) đọc trục cuộn từ CSS của thẻ. [studio.css](https://github.com/tai0112/GameCute/blob/6128204/src/screens/studio.css#L29-L34) cho giỏ thường cuộn ngang, giỏ mở cuộn dọc. Trong giỏ mở, game đợi tay lệch ngang đủ 8 px mới bắt đầu kéo, trong khi trình duyệt được phép cuộn dọc. Vì vậy đường đi tự nhiên nhất từ giỏ lên tủ lại dễ bị hủy. Giữ yên 450 ms còn có thể vào chế độ soi. Chỉ giảm ngưỡng 8 px hoặc yêu cầu giữ lâu không giải quyết được xung đột trục.

### Phương án thao tác nên duyệt

| Bắt đầu ở đâu | Cử chỉ | Kết quả |
|---|---|---|
| Trên hình món hoặc phần chính của thẻ | Kéo bất kỳ hướng nào qua ngưỡng nhỏ, đề xuất 6–8 CSS px | Nhấc ngay món đó, kể cả khi chưa chọn hoặc đã chọn món khác. Được phép kéo chéo qua thẻ bên cạnh. |
| Trên thẻ | Chạm rồi nhả tại chỗ | Chọn món. Chạm ô để đặt. Không ép dùng cách này. |
| Trên nút kính lúp của món đã chọn | Chạm | Mở soi 360°. Trên cảm ứng, giữ yên rồi kéo vẫn là kéo. Không chuyển sang soi giữa thao tác. |
| Trên tay nắm hoặc mép trống của giỏ | Vuốt hoặc bấm | Mở, thu giỏ. Tách vùng tay nắm khỏi thẻ sản phẩm. |
| Trên dải phân trang riêng | Vuốt hoặc bấm mũi tên | Đổi nhóm đồ trong giỏ. Không cần tìm khe hẹp giữa hai món để cuộn. |
| Trên nền phòng | Vuốt, chụm hai ngón | Xoay, thu phóng như hiện tại. Khi đang cầm đồ, camera không giành ngón tay. |

**Giỏ đề xuất cho điện thoại.** Bình thường hiện một hàng 4–5 món đủ lớn. Mở rộng hiện 2 hàng, phân trang ngang bằng dải riêng có nút trước/sau, nhãn trang và lọc loại. Giữ thứ tự, trang đang xem và vị trí còn lại sau khi thả. Chỉ chuyển trang khi người chơi yêu cầu hoặc trang trống hoàn toàn. Giữ nguyên kích thước giỏ trong lúc kéo để kệ không chạy khỏi ngón tay. Với iPad ngang, giỏ bên cạnh cũng tách vùng kéo món và vùng duyệt. Không bắt cuộn dọc ngay trên thẻ cần kéo.

**Ràng buộc kỹ thuật để tránh tái phát**

- Khai báo touch-action phù hợp ngay từ đầu ở vùng cầm món, ưu tiên none trên vùng đó. Giữ cuộn gốc trên khu vực duyệt riêng. Không khóa cuộn toàn trang và không chờ đến pointermove mới đổi CSS. Duy trì theo dõi con trỏ khi ra khỏi thẻ. Pointer capture không tự ngăn trình duyệt nhận quyền cuộn.
- Một thao tác chỉ thuộc một đối tượng. Khi đã kéo thì không phát thêm click chọn sau thả. Nếu ngón thứ hai xuất hiện, xoay máy, đổi ứng dụng hoặc mất con trỏ, trả món về giỏ hoặc vị trí gốc, xóa trạng thái kéo, soi và bộ đếm đổi khoang. Không xóa món khỏi dữ liệu thật trước khi có đích hợp lệ.
- [world.ts](https://github.com/tai0112/GameCute/blob/6128204/src/art/world.ts#L211-L242) và Stage dùng độ nâng 46 px cho cảm ứng và có các phép kiểm tra biên khác nhau. Kiểm tra lại hàng đầu, hàng cuối và bốn góc. Hiển thị bóng ở chân chai và viền trung tính duy nhất tại ô sắp nhận. Lúc nhả, tính đích theo tọa độ cuối và cùng điểm neo với hình xem trước. Không tô đáp án. Nếu trượt mép nhẹ, chỉ hút vào ô gần nhất nằm trong ngưỡng thử nghiệm, không xuyên thành hoặc mặt sau.
- Khi đang kéo, thu mờ nút phụ, giữ dải mẫu và đường đến kệ thông thoáng. Nếu chưa đủ điều kiện thả, chỉ ra vật cản hoặc trạng thái toàn cảnh bằng phản hồi ngắn. Không bắt người chơi đoán vì sao món trở về giỏ.

### Review hình ảnh ở màn 1 trên điện thoại

| Quan sát trên khung 390 × 844 | Chỉnh đề xuất |
|---|---|
| Hai tầng nhận đồ nằm ở phần trên. Nửa dưới tủ là ba hàng ngăn kéo trang trí. Bên dưới thảm còn một dải nền hồng trống. | Căn camera theo các tầng nhận đồ. Thu gọn chân tủ ở màn ít món, kéo vùng xếp xuống gần ngón cái. Dùng khoảng trống cho mẫu ghim hoặc tăng diện tích sản phẩm. |
| Một phần tóc và người của Mây bị cắt ở mép trái. | Khi xếp cận cảnh, đưa Mây hẳn ra ngoài hoặc đặt đầy đủ ở góc nghỉ. Toàn cảnh mới hiện đủ bàn, Mây và Mochi. |
| Phần trên có nhiều nút bo góc, viền hồng và bóng gần giống nhau. Nút mở rộng nằm sát mép tủ. | Một thanh gọn gồm Về, tên màn, tiến độ và menu. Đưa đổi chế độ, số tim và chức năng phụ vào menu. Giữ nút gọi Mochi nhỏ ngoài ô đặt. |
| Hồng nhạt phủ cả tủ, sàn, khay và nút. Món màu nhạt khó nổi bật. | Nền kem dịu, mặt kệ ít họa tiết, viền gỗ sáng, bóng tiếp xúc rõ dưới chai. Dùng hồng đậm cho hành động chính và chi tiết nơ. |
| “Chọn một món để bắt đầu” khiến người mới nghĩ phải bấm trước. | Lần đầu hiện “Kéo thẳng món lên kệ”. Sau lần đặt thành công, bỏ nhắc và trả chỗ cho tên đồ. Khi chạm chọn, đổi thành “Chạm ô để đặt”. |

**Bố cục từ trên xuống.** Thanh tiêu đề gọn → mẫu ghim một tầng → tủ 3D ở giữa → hàng Hoàn tác, Gợi ý và Kiểm tra → giỏ đồ. Chuyển số lượng lên thanh tiêu đề. Không thêm thanh riêng cho mọi chức năng. Giữ nút thao tác tối thiểu 44 × 44 CSS px. Nếu chiều cao thiếu, thu trang trí trước khi giảm cỡ vật phẩm. Các bố cục ở mục 4 dùng chung quy tắc này.

### Điều kiện nghiệm thu trước khi nhân rộng

1. Trên iPhone Safari, Android Chrome và iPad Safari, mỗi trạng thái giỏ thử ít nhất 20 lượt kéo trực tiếp từ món chưa chọn, gồm kéo thẳng, chéo, nhanh, chậm và giữ khoảng 0,6 giây rồi kéo. Mục tiêu ít nhất 19/20 lượt vào đúng ô định trước ở từng trạng thái. Không chấp nhận lỗi lặp lại theo một hướng kéo cụ thể.
2. Thử ở Xếp theo mẫu, Studio thử thách, Tự do, Trang trí, lưới dự phòng và Wi-Fi. Kiểm tra các cỡ 360 × 640, 390 × 844, điện thoại ngang, iPad chia đôi và 1024 × 768. Ghi rõ thiết bị thật hay mô phỏng.
3. Thử 20 lượt đổi trang hoặc cuộn ở vùng duyệt, không nhấc nhầm món. Thử nhấc lại cùng món 10 lần, đổi chỗ, trả giỏ, phân biệt hai bản sao, hủy giữa chừng, bạn khác vừa lấy món. Không mất, nhân đôi hay tự chọn lại đồ.
4. Dùng sự kiện cảm ứng thật hoặc mô phỏng qua trình duyệt, không chỉ kiểm tra bằng chuột. Ghi riêng pointercancel, số lần kéo lại, ô được báo trước và ô nhận thực tế. Quay video cùng màn trước/sau với giỏ thường và mở rộng. Đo p95 từ thao tác đến phản hồi cục bộ, mục tiêu ≤ 50 ms.
5. Đi chợ và thay đồ giữ thao tác riêng của từng chế độ. Không buộc mua hàng hoặc mặc đồ bằng kéo nếu chạm đang tiện hơn.

## 1. Ba quyết định đề nghị duyệt

| Quyết định | Đề xuất | Người chơi được gì |
|---|---|---|
| Xem mẫu | Ghim sẵn một bản mẫu nhỏ bên cạnh khu vực chơi. Người chơi có thể thu lại, phóng to hoặc tắt. | Nhìn và xếp cùng lúc, không phải nhớ cả kệ. |
| Thiết kế màn | Thiết kế lại toàn bộ 160 màn theo từng chủ đề, giữ tiến độ cũ. | Có lúc đối chiếu, lúc suy luận, lúc tự thiết kế. |
| Mỹ thuật | Mỗi địa điểm có kiểu tủ, vật liệu, ánh sáng và vật phẩm đặc trưng. | Nhìn ảnh thu nhỏ đã phân biệt được các màn. |

Ưu tiên duyệt trải nghiệm trên điện thoại với hai tình huống đối lập là kệ 12 món và tủ 144 món. Hai tình huống này là mốc kiểm tra giao diện chung cho toàn bộ đợt nâng cấp. Chưa cần mở rộng số lượng màn, thêm tiền tệ hoặc viết lại phần 3D.

## 2. Vì sao chơi lâu dễ mệt?

Đối chiếu [main tại 6128204](https://github.com/tai0112/GameCute/tree/6128204aa4432eb3617ef907fcd9e8ce1ead5090). Đây là review mã nguồn và dữ liệu màn, kết hợp mô tả trải nghiệm của người chơi. Đã thử thao tác tại mục 0 bằng Chromium mô phỏng. Chưa có quan sát người dùng trên iPhone/iPad thật.

| Phát hiện | Hệ quả có thể thấy khi chơi |
|---|---|
| [Play.tsx](https://github.com/tai0112/GameCute/blob/6128204/src/screens/Play.tsx) mở ảnh hoặc bóng mẫu qua Dialog. [Studio.tsx](https://github.com/tai0112/GameCute/blob/6128204/src/screens/Studio.tsx) và [Match.tsx](https://github.com/tai0112/GameCute/blob/6128204/src/screens/Match.tsx) dùng [Sample trong guide.tsx](https://github.com/tai0112/GameCute/blob/6128204/src/ui/guide.tsx). | Muốn đối chiếu lần nữa phải rời thao tác đang làm. Ở trận tính giờ, thao tác này còn lấy mất thời gian xếp. |
| Sample liệt kê toàn bộ khoang. Tủ XXL có 6 khoang, mỗi khoang 24 món. Dấu chọn xuất hiện khi khoang đầy, kể cả khi xếp sai. | Người chơi phải tìm lại phần đang làm và có thể hiểu nhầm đã xếp đúng. |
| [studio.ts](https://github.com/tai0112/GameCute/blob/6128204/src/engine/studio.ts) chọn luật bằng số màn chia dư cho 5, trộn danh mục rồi lấy dãy mục tiêu. Trong 110 màn, mỗi luật xuất hiện 22 lần. 56 màn có từ 48 món trở lên. | Khối lượng tăng nhưng nhiệm vụ quen thuộc quay lại rất nhanh. Tên chương đẹp chưa đảm bảo người chơi nhìn ra quy luật đẹp trên tủ. |
| Chạy lại cách trộn từ mã nguồn với [48 mẫu hiện tại](https://github.com/tai0112/GameCute/blob/6128204/src/data/cosmetics.ts), màn 1 có hàng đầu là bạc hà, tím, hồng, bạc hà, nâu, kem. Trong 177 hàng 6 ô của 22 màn Theo màu, không hàng nào chỉ gồm một màu. | Đề Theo màu có thể giống bài nhớ vị trí ngẫu nhiên. Không bắt buộc mọi hàng phải đơn sắc. Điều cần thêm là cấu trúc dễ nhận ra như nhóm, nhịp lặp hay đối xứng. |

Số liệu 110 màn chỉ áp dụng cho Studio. [20 màn theo mẫu cũ](https://github.com/tai0112/GameCute/blob/6128204/src/data/levels.ts) đã có luật vùng và ảnh bóng đáng giữ. Nên tận dụng lại các ý tưởng đó.

## 3. Học gì từ các game khác?

| Game và nguồn | Cơ chế được mô tả | Đề xuất riêng cho GameCute |
|---|---|---|
| [Jigsaw Planet – Game Help](https://www.jigsawplanet.com/?rc=gamehelp) | Tách xem ảnh tham chiếu và hiển thị ảnh bóng thành hai điều khiển. | Ghim hình đối chiếu thành mặc định. Bóng đặt đúng ô chỉ xuất hiện khi người chơi chủ động xin gợi ý. |
| [A Little to the Left – Cupboards & Drawers](https://store.steampowered.com/app/2343790/A_Little_to_the_Left_Cupboards_Drawers/) | Một màn có thể mở và đóng nhiều ngăn, chuyển vật giữa các ngăn. | Làm tủ có trục xoay, khay tháo rời, ngăn kéo và hộp chia ô. Thay cách cầm và đặt đồ theo từng màn. |
| [Unpacking – trang chính thức](https://www.unpackinggame.com/) | Đồ vật và nơi ở kể câu chuyện qua các lần chuyển nhà. | Dùng chiếc nơ dâu hoặc hộp phấn cũ của Mây làm vật gợi nhớ xuyên chương. Thấy căn phòng thay đổi sau khi hoàn thành. |
| [Assemble with Care – Steam](https://store.steampowered.com/app/1202900/assemble_with_care/) | Thao tác phục hồi vật kỷ niệm gắn với câu chuyện của chủ nhân. | Xen một bước ngắn như ghép nắp, lắp khay hay thắt nơ hộp quà. Không lặp bước phụ cho từng món. |

Đây là đối chiếu tài liệu và mô tả game công khai. Bảng mẫu ghim, các màn và quy tắc dưới đây là đề xuất thiết kế riêng.

## 4. Thiết kế lại Xem mẫu

### Luồng mặc định

Mở màn → thấy tủ thật và mẫu của khoang hiện tại cùng lúc → kéo đồ → nhìn lại mẫu ngay → đặt tiếp → bấm Kiểm tra khi sẵn sàng. Không cần mở hộp thoại nào trong luồng này.

| Thiết bị | Mẫu nằm ở đâu? | Thao tác |
|---|---|---|
| iPhone dọc | Một dải ngay dưới tên màn, mặc định hiện một tầng, tối đa 6 hình. Ghi rõ “Mẫu · Nơ · Tầng 2/4”. | Vuốt trên dải để đổi tầng. Chạm số tầng để ghim tầng đó. Chạm biểu tượng mở rộng để xem trọn khoang, tủ vẫn thao tác được. |
| iPad ngang và PC | Một bảng cạnh tủ, rộng dự kiến 24–28% màn hình, hiện trọn khoang. | Phóng to, đổi bên trái/phải và thu gọn. Khi thu gọn, còn một tab Mẫu. |
| Điện thoại ngang hoặc iPad chia đôi | Chọn bố cục theo khoảng trống thực. Nếu thiếu chiều cao, dùng dải dọc cạnh tủ. | Ưu tiên vùng đặt đồ. Giữ tầng, khoang, món đang cầm và góc nhìn khi xoay thiết bị. |

**Cách bám theo tủ**

- Tự theo khoang đang xem sau khi camera dừng. Trên iPhone, theo tầng người chơi vừa thao tác, hoặc tầng đã ghim thủ công. Khi đang kéo, giữ nguyên mẫu để không nhảy dòng giữa chừng. Không tự đổi tầng dựa vào đáp án của món đang cầm.
- Trên tủ đôi iPad, dùng khoang vừa chạm làm khoang chính và cho đổi bằng tab. Ở toàn cảnh XXL, hiện 6 hình khoang nhỏ có tên, chạm khoang nào thì tủ và mẫu cùng chuyển đến đó. Không ép người chơi đọc 144 biểu tượng một lúc.
- Ghi nhớ tùy chọn ghim, thu gọn và vị trí theo thiết bị. Khi đổi màn, đặt lại tầng và khoang về vị trí hợp lệ. Có nút xem ảnh lớn theo yêu cầu, thả giữ hoặc đóng để trở về đúng góc và món đang chọn.
- Tách rõ **Mẫu**, **Gợi ý**, **Kiểm tra**. Mẫu không đánh dấu ô đáp án trên tủ, không tự nhảy theo món và không tự chấm. Hiển thị “Đã đặt 18/24” thay dấu tích khi đầy. Chỉ báo đúng sau khi kiểm tra. Trong trận, mọi người có quyền xem mẫu ngang nhau, mỗi máy tự điều khiển bảng của mình.
- Dùng hình thu nhỏ có sẵn, không dựng thêm cảnh WebGL chạy liên tục. Cử chỉ trong bảng không được xoay tủ, kéo đồ hoặc làm mất thao tác của người khác.

### Mỗi loại đề cần một mẫu khác nhau

| Luật | Hiển thị mặc định |
|---|---|
| Đúng mẫu | Chai, nắp và hướng xếp thật. Chạm hình để đọc tên và phóng to chi tiết. |
| Ảnh bóng | Giữ đúng bóng đen và đường viền. Không vô tình lộ sản phẩm khi phóng to. |
| Theo màu | Mảng màu, tên và ký hiệu để người khó phân biệt màu vẫn chơi được. |
| Theo loại | Biểu tượng loại có nhãn, không bắt chước màu của chai minh họa. |
| Theo bộ | Huy hiệu bộ dâu hoặc thỏ, kèm hình nhận diện. |
| Loại và màu | Biểu tượng loại đặt trên mảng màu có tên. |
| Theo vùng hoặc nhiều đáp án | Sơ đồ vùng và điều kiện. Nếu có ảnh ví dụ thì ghi “Một cách xếp”, không chấm theo ảnh duy nhất. |

## 5. Phân bổ thiết kế cho toàn bộ màn hiện có

**Quy ước** X là Xếp theo mẫu, S là Studio, C là Đi chợ. Đây là ký hiệu trong tài liệu. Không đổi mã màn đã lưu. Thay đổi bao gồm cả giao diện đối chiếu, cách giải và mỹ thuật.

### 20 màn Xếp theo mẫu

| Màn | Nâng cấp gameplay và bối cảnh | Bảng ghim |
|---|---|---|
| X01–02 | Khay sứ hình hoa, sau đó tủ hai tầng. Học nhấc và đổi vị trí. | Ảnh theo tầng |
| X03 | Giỏ đồ của Mây, phân nhóm vào hai khay có huy hiệu. | Luật từng vùng |
| X04–05 | Quầy dâu chuyển từ buổi sớm sang lúc mở cửa, tập nhận nắp và dáng chai. | Ảnh cận cảnh |
| X06, X08 | Hộp nhạc có đèn sau, nhận diện đồ qua bóng. | Chỉ bóng, kể cả khi phóng to |
| X07, X09–10 | Bàn gương, tủ ba tầng, hoàn thiện góc phòng. Kết màn bằng ảnh thành quả. | Ảnh khoang hiện tại |
| X11–13 | Tiệm bánh, phân theo bộ rồi chia khay có vách tháo được. | Nhãn và đường viền vùng |
| X14–16 | Kệ tai thỏ, khay nơ và tim, quầy mở cửa. Nhận diện nắp theo cụm. | Biểu tượng và số lượng |
| X17–20 | Phối hợp hai điều kiện, phân khu mắt và da, xếp theo cột, khai trương tiệm. | Từng điều kiện độc lập, không lộ đáp án |

### 110 màn Studio

| Màn | Chủ đề | Cấu trúc và thử thách chính |
|---|---|---|
| S01–10 | Kem đào | Khay men theo dải hai màu, nhóm chai thành cặp, phản chiếu hàng trên xuống dưới. |
| S11–20 | Kẹo bông | Hộp quà mở hai cánh. Ghép nắp, tìm cặp đối diện, hoàn thiện nửa còn lại. |
| S21–30 | Trà sữa | Quầy nhiều cỡ ly. Chia tầng theo chiều cao, nhóm đủ bộ theo phiếu gọi món. |
| S31–40 | Mưa hoa | Hộp hoa có khay kéo. Chia nhóm theo cánh hoa, lắp đúng nắp ở màn cuối. |
| S41–50 | Biển ngọc | Tủ vỏ sò. Xếp dải sắc độ có ký hiệu và cặp trái phải theo đường cong. |
| S51–60 | Vườn hồng | Bàn trang điểm có gương. Chai cao ở tầng mở, phấn trong ngăn, nhiều cách xếp hợp lệ. |
| S61–70 | Hồ thiên nga | Tủ đôi. Đọc bóng và dùng một khoang làm mẫu cho khoang bên cạnh. |
| S71–80 | Trăng mật | Vali có ngăn riêng. Chọn đồ theo thư, được phép để lại món dư trong giỏ. |
| S81–90 | Pha lê | Tủ kính viền vàng. Suy luận từ hai dấu hiệu, kết hợp chiều cao và vị trí tương đối. |
| S91–100 | Dạ hội | Chuẩn bị từng bàn cho bữa tiệc, ghép nhiều luật, chụp thành quả cùng Mây và Mochi. |
| S101–105 | XL · 96 món | Bốn khoang có bốn nhiệm vụ riêng. Đổi thứ tự giải tùy ý, lưu tiến độ từng khoang. |
| S106–110 | XXL · 144 món | Sáu khoang thành cửa tiệm. Có bản đồ khoang, phóng gần từng phần, hoàn thành theo chặng. |

**Để mỗi màn có khác biệt.** Trong mỗi nhóm 10 màn, dùng 2 màn giới thiệu, 3 biến thể, 2 màn có nhiều lời giải, 1 màn thư giãn, 1 màn kết hợp và 1 màn hoàn thiện địa điểm. Không ép lặp thứ tự này giữa các chương. Với mỗi nhóm XL/XXL, 5 màn lần lượt chú trọng phân nhóm, ghép cặp, suy luận, tự chọn thứ tự và tổng hợp. Không dùng xáo vị trí hoặc đổi màu nền làm thay đổi duy nhất giữa hai màn liên tiếp. Mọi màn có bố cục đích được thiết kế trước, chỉ xáo giỏ và những phần được phép thay đổi.

### 30 màn Đi chợ và các chế độ liên quan

| Màn | Nâng cấp |
|---|---|
| C01–10 · Chợ nhỏ | 3 khu, 4 dòng cần mua. Bảng ghim hiện hình, quy cách và số lượng. Biển quầy thấp, màu tươi, lối đi rộng. |
| C11–20 · Chợ phố | 4 khu, 6 dòng. Phân biệt dung tích, mua nhiều đơn vị, nhóm các dòng theo khu đang đứng. |
| C21–30 · Siêu thị | 6 khu, 8 dòng. Kiểm tra món cùng giá khác loại, dư thiếu số lượng và ngân sách. Lối chính rõ, quầy thanh toán cố định. |

- Ghim ví, tạm tính và tiền còn hoặc thiếu suốt ván. Điện thoại cho cuộn danh sách nhỏ độc lập, giữ nút Về quầy. Không tự chọn món hoặc chỉ đường đến đáp án. Giữ xáo hàng cùng seed cho mọi người trong một ván và luật hóa đơn hợp lệ đầu tiên thắng.
- Cả 5 thư mời thay đồ ghim điều kiện bên cạnh Mây. Tự do thuần túy không có đáp án, chỉ ghim ảnh tham khảo khi người chơi muốn.
- Trong phòng chung và thi đấu, ghim mẫu riêng từng máy. Chuyển tầng, phóng ảnh hoặc thu gọn không ảnh hưởng người khác và không dừng đồng hồ.

### Sáu ví dụ áp dụng trong các chương trên

Sáu ý tưởng sau minh họa cách thiết kế, không cộng thêm màn vào tổng 160 và không thay các màn cũ bằng một chương thử nghiệm riêng.

Có thể nối các nhiệm vụ bằng câu chuyện Buổi tiệc đầu tiên của Mây. Mochi mang đến một lá thư mời. Mây chuẩn bị bàn trang điểm, gói quà rồi mang đến buổi tiệc. Mỗi màn hoàn thành bổ sung một vật thật vào phòng chính. Không phạt thời gian trong chơi đơn.

| Ví dụ | Bối cảnh và bố cục | Việc người chơi thực sự làm | Điều kiện hoàn thành |
|---|---|---|---|
| 1 · Khay sữa dâu | Khay sứ hình hoa, hai hàng 3 món. | Xem ảnh ghim và xếp 6 món. Làm quen với nhấc lại hoặc đổi chỗ. | Đúng 6 vị trí. Không bắt mở hướng dẫn. |
| 2 · Nơ nào đi đôi? | Hộp quà mở hai cánh, mỗi bên 4 chỗ. | Ghép 4 cặp nắp giống nhau qua trục giữa. | Đúng từng cặp đối diện, tự chọn thứ tự 4 cặp. |
| 3 · Quầy kem ba vị | Ba khay cong, mỗi khay có 3 chỗ và một huy hiệu màu. | Chia 9 món theo màu dâu, kem và bạc hà. | Đúng nhóm, mọi hoán vị trong từng khay đều hợp lệ. |
| 4 · Bàn gương của Mây | Gương ở giữa, hai kệ ba ô mỗi bên và một ngăn kéo 4 ô. | Xếp 6 chai cao lên hai kệ, cất 4 hộp phấn vào ngăn kéo. | Kiểm tra nhóm và kích thước. Có thể mở lại ngăn để sửa. |
| 5 · Vali đi dự tiệc | Vali lót nhung gồm hai phần. Có 8 món cần mang và 4 món để lại. | Đọc thư mời, chọn đúng đồ và xếp theo hình khoang. | Đúng 8 món cần mang. Không yêu cầu giỏ trống. |
| 6 · Bữa tiệc dưới trăng | Tủ ba cánh gồm 6, 8 và 4 ô. Ánh trăng tím, viền vàng ấm. | Một cánh đối chiếu mẫu, một cánh ghép cặp, một cánh chia nhóm. | Đạt cả 3 luật. Chốt từng phần, cho phép mở lại. Cuối màn Mây đặt quà, Mochi kéo nơ và người chơi chụp ảnh. |

### Cùng là 12 món, trước và sau khác nhau thế nào?

Ví dụ thay cho một dãy màu xáo trộn, tạo hai tầng của quầy bánh. Mỗi ký hiệu bên dưới là một tiêu chí màu, không khóa loại mỹ phẩm.

| Tầng | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Trên | Hồng | Hồng | Kem | Kem | Bạc hà | Bạc hà |
| Dưới | Bạc hà | Bạc hà | Kem | Kem | Hồng | Hồng |

Người chơi nhận ra hai hàng soi gương và có thể tự chọn chai nào nằm trong mỗi cặp. Khi triển khai, chuẩn bị đúng 4 món mỗi màu và thử nhiều lời giải. Đây là ví dụ so sánh, không thay dữ liệu màn 1 hiện tại.

## 6. Làm đẹp bằng bố cục và chuyển động

- Khu sữa dâu dùng sứ men kem, cạnh lượn và nơ vải. Khu bàn gương dùng gỗ sáng, tay nắm đồng và nền ít họa tiết. Khu dạ hội dùng nhung tím, đèn hắt vàng và điểm sáng dịu. Mỗi nơi có hình dáng khác nhau ngay khi bỏ màu.
- Chai lọ có bóng tiếp xúc, điểm sáng theo vật liệu và tem đủ tương phản. Khi thu nhỏ giữ hình nắp, thân, nhãn chính. Bỏ chi tiết nhỏ dễ nhấp nháy. Không dùng cảnh nền sáng ngang vật phẩm.
- Dành vùng trung tâm cho tủ. Thu các nút hiếm dùng vào một menu, giữ Mẫu và Kiểm tra dễ chạm. Mỗi màn có một chuyển động đáng nhớ như mở hai cánh hộp, đẩy ngăn hoặc khóa vali. Không ép xem lại cảnh dài khi chơi lại.
- Giữ chuyển động nhấc, nghiêng, bóng và hạ ở mọi lần đặt. Mochi nhìn theo tay hoặc ngửi nơ sau khi hoàn thành. Không làm dịch đồ, che mục tiêu hoặc lộ lời giải.
- Với tủ 96/144 món, chia thành đơn hàng 12–24 món theo khoang và lưu dở từng chặng. Giữ nút xem toàn cảnh thành quả. Tủ lớn vẫn dành cho người thích xếp lâu.

## 7. Triển khai theo đợt, nghiệm thu đủ 160 màn

1. **Sửa kéo trực tiếp trước, sau đó hoàn thiện giao diện dùng chung.** Nghiệm thu mục 0 trên giỏ thường và mở rộng. Dùng một thành phần xem mẫu cho Play, Studio, Match, có biến thể checklist cho Đi chợ và thư mời. Xác nhận thao tác với 12 món và 144 món trước khi phủ toàn bộ.
2. **Thiết kế nội dung.** Lập danh sách từng ID với tên, bối cảnh, loại tủ, việc mới so với màn trước, luật thắng, đáp án kiểm thử, hình mẫu và thiết bị đã thử. Kiểm tra đủ 20 + 110 + 30 ID không trùng hoặc thiếu. Đối chiếu từng nhóm ở mục 5.
3. **Bảo toàn tiến độ.** Giữ ID, sao, quà, album và đồ đã mở khóa. Gắn phiên bản cho đề và bản lưu. Ván dở tiếp tục với đề cũ và bảng ghim mới. Khi chơi lại dùng đề mới, không phát lại quà. Tuyệt đối không diễn giải vị trí cũ bằng sơ đồ mới.
4. **Kiểm tra luật.** Mỗi ID phải có ít nhất một lời giải xác nhận được và một trường hợp sai bị từ chối. Thử thêm nhiều hoán vị hợp lệ cho màn phân nhóm. Màn có đồ dư chấm theo mục tiêu đã định, không buộc giỏ rỗng. Kiểm tra chấm điểm Wi-Fi theo cùng phiên bản luật trên máy chủ và thiết bị.
5. **Kiểm tra hình ảnh và hiệu năng.** Xuất bảng ảnh thu nhỏ toàn bộ 160 màn để phát hiện các cặp giống hệt nhau. Kiểm tra từng kiểu giao diện trên iPhone dọc, iPad ngang và máy tính. Thử 2–4 người, 144 món, 36 mặt hàng, chuyển khoang và quay lại sau khi khóa màn hình.

### Tiêu chí duyệt

- Có thể đặt liên tiếp 6 món ở màn có đủ đồ mà không phải mở rồi đóng hộp thoại. Người chơi vẫn có thể ẩn mẫu để tự thử trí nhớ.
- Bảng ghim không che ô, không làm giảm kích thước tủ đến mức khó chạm, không chỉ sẵn đáp án khi chọn món. Không làm mất vật khi xoay màn hình.
- So với bản cũ, mục tiêu giảm ít nhất 80% số lần phải mở lại ảnh lớn mà không tăng lỗi đặt nhầm. Đo p95 khoảng cách khung khi kéo với bảng ghim bật và tắt, mục tiêu ≤ 20 ms trên thiết bị 60 Hz phù hợp. Chưa có số đo thực tế.
- Chỉ kết thúc khi đủ 160 màn qua kiểm tra và cả 5 thư mời hiển thị đúng yêu cầu. Đây là bản kế hoạch để duyệt, chưa triển khai mã nguồn.
