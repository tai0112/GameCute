# bbisummer princes · Căn phòng xoay 360° và Mochi

**Kế hoạch nâng cấp sau PR #2** · 28/12/2026 · [GameCute tại 0cdc105](https://github.com/tai0112/GameCute/tree/0cdc105782b421256487a38218c98531bcbe3b5c)

## 1. Trải nghiệm nên làm trước

Mở game, người chơi nhìn thấy Mây đang thử nơ trước gương và Mochi nằm trên ghế. Kéo nền để xoay căn phòng. Bức tường gần mắt tự hạ xuống, để lộ chiếc tủ đầy son. Chạm tủ, camera tiến gần đúng khoang vừa dùng. Nhấc lọ nước hoa, xoay xem mặt sau rồi thả lên kệ. Khi đặt xong, Mochi ngẩng đầu nhìn theo tiếng “tách”.

Chạm Mochi để nhìn gần. Vuốt từ trán ra sau tai, tai mèo khẽ cụp, mắt lim dim, đầu nghiêng vào tay. Dừng tay, mèo mở mắt nhìn theo. Kéo quả bóng nhỏ qua thảm, mèo hạ thấp thân, dõi theo, vồ rồi dùng chân đẩy bóng lại. Người chơi có thể quay về kệ ngay, vẫn thấy đúng góc và món vừa đặt.

**Đề xuất ưu tiên cảnh này trước khi làm hàng loạt tài sản.** Nó kiểm chứng cùng lúc ba việc khó nhất là xoay mà không bị che, chọn đúng đồ khi đổi góc và tương tác với mèo bằng tay. Cảnh đầu tiên là mốc kiểm tra, toàn bộ phạm vi ở mục 4 vẫn phải hoàn tất.

## 2. Kết quả kiểm tra mã nguồn

Đã đọc mã và ảnh minh họa trong kho tại commit trên. Không chạy bản triển khai công khai hoặc đo trên thiết bị thật trong lần rà soát này. Các đường dẫn dưới đây tính từ gốc kho.

| Bằng chứng | Hiện trạng | Quyết định |
|---|---|---|
| src/main.tsx, src/screens/Home.tsx:28–30, RoomScene.tsx:55 | Phòng chính ghép SVG, mèo ngủ trên ghế. Studio 3D mở riêng. | Dùng phòng 3D làm điểm xuất phát cho các hoạt động. Giữ đường dẫn cũ. |
| src/screens/Play.tsx:148, Decor.tsx:105, Dress.tsx:38 | Màn cũ, trang trí và công chúa dùng SVG hoặc PrincessPicture. | Dựng lại phần hiển thị, giữ luật, dữ liệu, quyền sở hữu và bản nháp. |
| src/ui/Stage.tsx:271–272, src/art/Cabinet3D.ts:9,185–186 | Camera trực giao, góc nghiêng cố định, góc ngang bị giới hạn ±0,42 rad, xấp xỉ ±24°. | Dùng bộ điều khiển xoay chung. Camera trực giao vẫn có thể xoay đủ vòng. |
| Cabinet3D.ts:196–218,292–296 | Tìm ô bằng giao với mặt phẳng Z, chia cho D.z, kiểm tra ô trước mèo. Phạm vi khoang vẽ dựa vào trục X. | Nếu chỉ mở giới hạn xoay, góc cạnh tủ có thể chọn sai hoặc mất vật. Thay đồng thời cách chọn, che khuất và lọc khoang. |
| src/art/mochi.ts:30–35, Stage.tsx:109, Studio.tsx:47–49 | Đã có chớp mắt, nhìn ngang, đuôi chuyển động. Chạm gọi một callback, cú nhảy kéo dài 560 ms. | Giữ chuyển động chờ. Phân biệt chạm, vuốt, chải và chơi bằng đường đi của tay. |
| src/art/Market3D.ts:70–72,114, src/screens/Market.tsx:39,97,113 | Chợ là 3D góc cao cố định, biển vị trí chiếu lên màn hình, mua hàng qua thẻ. | Cho xoay, cập nhật biển trong lúc camera chuyển động, chọn trực tiếp sản phẩm 3D tại quầy. |
| src/engine/save.ts:11–29,82–83, src/ui/files.ts, Album.tsx | Bản lưu v2 đọc cả v1. Ảnh cũ lưu mô tả cảnh, có luồng SVG sang PNG. | Tách ảnh cũ và ảnh chụp 3D. Kiểm thử nhập cả hai phiên bản trước khi phát hành. |
| shared/protocol.ts:84,98, docs/WIFI.md:100–125 | Đã có sự kiện tim. Số đo cũ trên Linux/Chromium, máy chủ cùng máy, mẫu phản hồi nhỏ. | Giữ chức năng LAN. Đo lại bản mới trên Wi-Fi thật, ghi rõ phần chưa đo. |

Ảnh [tủ iPhone](https://github.com/tai0112/GameCute/blob/0cdc105782b421256487a38218c98531bcbe3b5c/docs/anh/tu-iphone-truoc-sau.jpg) cho thấy 6 khoang dàn ngang thành một dải rất nhỏ ở toàn cảnh. Ảnh [chợ iPhone](https://github.com/tai0112/GameCute/blob/0cdc105782b421256487a38218c98531bcbe3b5c/docs/anh/cho-iphone.jpg) cho thấy bảng hàng chiếm nhiều không gian khi mở. Vì vậy, tách toàn cảnh để định hướng khỏi cận cảnh để thao tác, ưu tiên giữ món đồ đang cầm trong tầm nhìn.

## 3. Đối chiếu game cùng thể loại

Dựa trên hướng dẫn của nhà phát hành và mô tả tính năng trên Steam. Cột cuối là phương án riêng cho GameCute. Không sao chép nhân vật, hình ảnh, nhạc hay bố cục của game tham khảo.

| Nguồn | Cơ chế đáng học | Áp dụng cho bbisummer princes |
|---|---|---|
| [Nintendogs + Cats – Nintendo, mục Interacting With Your Pet](https://www.nintendo.com/eu/media/downloads/games_8/quick_start_guide/QuickStartGuide_3DS_NintendogsAndCats_EN.pdf#page=12) | Dùng đường vuốt để âu yếm, dùng bàn chải và đồ ăn để chăm thú cưng. | Vuốt đúng vùng trên mô hình Mochi, nhìn phản ứng trong khi tay đang di chuyển. |
| [Cybersim: Noetic City – Steam](https://store.steampowered.com/app/3461600/Cybersim_Noetic_City/) | Xoay góc quan sát và ẩn tường để tiếp cận góc khuất. | Hạ riêng bức tường chắn camera, giữ tường xa, bảo vệ vùng thao tác quanh tủ. |
| [MakeRoom – Steam](https://store.steampowered.com/app/2212670/MakeRoom/) | Di chuyển, xoay, thay kích thước và đổi màu nội thất. | Trang trí tự do cho xoay từng món, thử màu kệ và căn hàng tùy chọn. Giới hạn kích cỡ để giữ luật vật lý. |
| [Fashion Dreamer – hướng dẫn điều khiển](https://na.fashion-dreamer.com/manuals/switch/01/) | Có điều khiển riêng cho xoay nhân vật, xoay camera và đặt lại góc. | Kéo trên váy để xoay Mây, kéo nền để xoay phòng. Có góc sau lưng để xem tóc, nơ và khóa váy. |
| [A Little to the Left – Steam](https://store.steampowered.com/app/1629520/) | Một số câu đố có nhiều lời giải và mèo là một phần của trải nghiệm sắp đồ. | Chấp nhận nhiều cách xếp theo nhóm. Mochi tò mò nhìn đồ, không phá bài hay làm mất điểm. |

## 4. Phạm vi chuyển đổi 3D

Tất cả cảnh chơi chính phải có chiều sâu và mặt sau thực. Chữ, menu, checklist, QR và nút điều khiển vẫn là lớp giao diện dễ đọc. Danh sách màn và sảnh hiển thị mô hình xem trước xoay được trong một vùng dùng chung. Ảnh thu nhỏ tĩnh được phép trong danh sách. Giữ lưới hỗ trợ khi mất WebGL hoặc người chơi chủ động chọn.

| Cảnh | Cách chơi sau nâng cấp | Chi tiết phải giữ |
|---|---|---|
| Phòng chính, sảnh và chọn màn | Phòng búp bê mở mái, xoay liên tục, chạm đồ nội thất để đi tới hoạt động. Sảnh dùng cùng cảnh và vị trí bạn bè. | Nút rõ ràng để vào thẳng từng chế độ, chơi tiếp, QR và cài đặt. |
| 20 màn theo mẫu cũ | Tái sử dụng cảnh tủ, ánh xạ chính xác từng hàng có số ô khác nhau. | Luật đúng mẫu, phân vùng, gợi ý chủ động, phần thưởng một lần, chuyển sang trang trí. Không ép tất cả vào 6 cột. |
| Trang trí | Kéo đặt theo vị trí liên tục trên tầng, xoay món riêng, đổi giấy nền, dán sticker lên bề mặt. | Tọa độ u, tier, đồ mượn, bố cục yêu thích, chia đều, hoàn tác và làm lại. |
| 110 thử thách 3D và tủ tự do | Tủ có lưng hoàn thiện, cạnh, chân và độ dày. Xoay cả cảnh hoặc soi riêng từng chai. XXL xem từng khoang lớn trên điện thoại. | 48 mẫu, sức chứa 24/48/72/96/144, kéo lại nhiều lần, không tự chỉ đáp án. |
| Thay đồ và 5 thư mời | Mây có bộ xương và tư thế nghỉ. Tóc, váy, túi và giày có hình khối đủ mặt. Chạm để mặc và xem cận cảnh. | 40 món thời trang, kiểu phối hợp lệ, đồ nền, bộ đã lưu và điều kiện thư mời. |
| Đi chợ và thi đấu | Xoay bản đồ, chạm quầy để tới, chọn sản phẩm trên kệ thật, nút xem nhãn lớn và về quầy. | 30 màn, cùng sơ đồ cho cả phòng, ngân sách, checklist và máy chủ xác nhận người thắng. Không để camera làm thay đổi quãng đường. |
| Album | Chụp đúng góc hiện tại không kèm nút. Ảnh mới có thể mở lại mô hình để xoay, xem bản gốc hoặc xuất PNG. | Ảnh cũ vẫn xem và tải được. Không tự thay ảnh lịch sử bằng trang phục đang mặc. |

## 5. Camera và thao tác

- Xoay ngang liên tục 360° qua nhiều vòng. Giới hạn góc dọc theo cảnh để không lật máy. Đề xuất phòng 10–75°, chợ 25–80°, tủ 5–65°. Zoom quanh điểm chạm. Có Về chính diện, Vừa khung, Theo Mochi và quay về góc trước. Không tự đổi hướng khi đặt đồ.
- Một ngón trên nền xoay cảnh. Hai ngón di chuyển và thu phóng. Kéo món để xếp, giữ để mở chế độ soi 360°. Trên máy tính có chuột, con lăn và phím thay thế. Khi thao tác đã nhận đối tượng, khóa đối tượng đến khi kết thúc. Ngón thứ hai phải hủy an toàn hoặc chuyển chế độ rõ ràng, không làm rơi món.
- Dùng tia chọn theo camera hiện tại, lấy vùng tương tác nhìn thấy gần nhất. Chuyển tọa độ sang hệ cục bộ của vật. Nếu nhìn sát cạnh, tia gần song song hoặc mặt lưng chắn ô, không xuyên tủ. Cho xem mặt sau và chạm nút quay về mặt thao tác. Vật trong tay vẫn được giữ. Khi xoay quanh phòng, tường che phải ngừng nhận chạm tương ứng.
- Mọi nhãn chợ tính theo góc hiện tại. Ưu tiên nhãn gần, gộp nhãn trùng, luôn giữ nút về quầy. Tách hiển thị khỏi quyết định tới nơi của máy chủ. Camera mỗi người độc lập.

## 6. Mochi có phản ứng theo cử chỉ

| Người chơi làm gì | Phản ứng có thể nhìn thấy | Khi ngừng |
|---|---|---|
| Chạm hoặc gọi | Quay tai trước, mắt và đầu tìm tay, tiến lại nếu đường trống. | Ngồi gần, không tự nhảy. |
| Vuốt trán về sau tai | Mắt khép dần, đầu đón tay, tai nghiêng nhẹ. Tích lũy đường vuốt hợp lệ, không đếm số sự kiện. | Mở mắt chậm, nhìn theo tay. |
| Gãi má trái hoặc phải | Nghiêng về bên tương ứng theo hệ tọa độ đầu mèo. | Dụi thêm một nhịp rồi thả lỏng. |
| Gãi cằm | Nâng cằm, nheo mắt, có thể phát tiếng rừ nhẹ theo cài đặt. | Hạ đầu tự nhiên. |
| Vuốt hoặc chải dọc lưng | Lưng cong nhẹ theo vị trí bàn chải, đuôi cong, từng vùng lông gọn dần. | Giữ kết quả, không phạt người chơi nếu bỏ dở. |
| Rê cần câu hoặc lăn bóng | Nhìn theo, xoay mình, hạ thân, tiến gần, vồ, chạm bằng chân rồi đẩy bóng. | Bóng lăn chậm dần. Chân chạm sàn, không xuyên tủ. |
| Kéo bánh thưởng đến gần | Ngửi, bước tới, ăn khi đủ gần. Chỉ tiêu thụ một lần khi hoàn tất. | Không tự ăn nếu thả ngoài tầm. |

**Phản hồi liên tục.** Cử chỉ ngắn chỉ làm tai giật và mắt nhìn. Vuốt đều trong khoảng 0,4–0,8 giây mới bắt đầu dụi. Vuốt nhanh liên tục khiến mèo quay đầu hoặc đổi tư thế. Chạm giữ bất động không tự sinh tim. Nhả tay giữa chừng thì phản ứng giảm dần. Các mốc này là tham số thử nghiệm. Nút tim riêng chỉ dùng gửi cảm xúc cho bạn chơi.

**Mèo có nơi ở.** Góc nắng, ghế, thảm và ổ là các điểm nghỉ có đường đi. Tránh lối đặt đồ và quầy thanh toán. Trong lúc thi, chỉ chạy phản ứng nhẹ tại chỗ, không chiếm camera, không đổi điểm và không ảnh hưởng thời gian. Mỗi người có camera riêng. Chơi mạng chỉ đồng bộ hành động có nghĩa, không gửi quỹ đạo ngón tay mỗi khung.

## 7. Các mốc bàn giao

1. **Bản thử có thể chơi** gồm phòng chính, một tủ, Mochi, một chai có nhãn trước sau. Video liền mạch xoay qua lưng tủ, về chính diện, đặt lại chai và vuốt hai bên má. Kiểm tra ngay camera có giành cử chỉ hay không.
2. **Tủ và trang trí** chuyển 20 màn và bố cục cũ, xác nhận 110 thử thách cùng hoạt ảnh có sẵn, kiểm tra vật ở khoang xa nhất. Thêm đồ chơi và chải lông cho Mochi.
3. **Mây và album** hoàn chỉnh 40 món, xử lý tóc dài xuyên váy, túi xuyên tay, áo nền và góc sau. Kiểm tra lưu, tải, ảnh cũ và xuất ảnh mới.
4. **Chợ, sảnh và Wi-Fi** bảo toàn 2–4 người, cùng ván trên thiết bị có góc nhìn khác nhau, kiểm tra kết nối lại và trận đang chạy.
5. **Đo và hoàn thiện** so sánh trước/sau trên cùng máy và cùng kịch bản. Không tuyên bố đạt mục tiêu nếu chưa có số liệu.

### Tiêu chí nghiệm thu

- Xoay 0°, 45°, 89°, 90°, 135°, 180°, 270°, 359° và qua hai vòng liên tục. Không nhảy camera, biến mất mặt sau, chọn nhầm vật bị khuất hoặc làm mất món. Xoay thiết bị và thử iPad chia đôi màn hình.
- Vuốt má trái và phải ở ba góc nhìn, chạm nhanh, giữ yên, nhả giữa chừng, chải lông và lăn bóng. Cần phản ứng khác nhau, không phụ thuộc tốc độ khung hình. Không tạo tim vô hạn.
- Đo sau khi tải xong trong tối thiểu 60 giây mỗi cảnh, ít nhất 100 thao tác cho số đo phản hồi. Mục tiêu 60 FPS trên máy phù hợp, p95 khoảng cách khung ≤ 20 ms ở 60 Hz, p95 phản hồi cục bộ ≤ 50 ms. Chế độ nhẹ nhắm 30 FPS ổn định. Đo riêng p95 xác nhận Wi-Fi ≤ 100 ms trong điều kiện tốt.
- Chạy 15 phút, 4 người, 144 món và 36 mặt hàng, chuyển qua lại các cảnh 10 lần. Theo dõi geometry, texture, draw calls và listener. Thử WebGL mất ngữ cảnh và về từ nền. Báo riêng máy thật, giả lập và phần chưa thử.
