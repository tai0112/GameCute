# bbisummer princes · Nâng cấp tủ mỹ phẩm, chơi chung qua Wi-Fi và Đi chợ

Kế hoạch nâng cấp GameCute sau PR #1. Mốc tham chiếu trên main là 38c8ccf. Các số về số người, thời gian và hiệu năng dưới đây là mục tiêu thiết kế, chưa phải kết quả đo.

## 1. Một buổi chơi mẫu

Một người chạy game trên PC Windows trong nhà. Mở trang quản lý trên PC để hiện mã QR có địa chỉ LAN. Bạn A dùng camera iPhone quét mã, chọn **Chơi cùng nhau → Tạo phòng**. Bạn B dùng iPad quét mã phòng trên màn hình A hoặc nhập mã sáu số ở trang game. Hai bạn chọn biệt danh và huy hiệu, chọn cách chơi, bấm Sẵn sàng. Khi cả hai đã tải xong cảnh, Mochi đếm 3–2–1. Sau ván, cả nhóm có thể chơi lại hoặc đổi chủ đề ngay trong phòng.

PC phục vụ trang web và điều phối trận. Một người trên iPhone hoặc iPad vẫn có thể làm chủ phòng. Sau khi cài và build xong, mạng nội bộ hoạt động được khi ngắt Internet, miễn PC vẫn chạy và các thiết bị truy cập được nhau. Không yêu cầu cài app, đăng nhập, tải CDN hay mua máy chủ. Nếu chỉ có hai thiết bị iOS mà không có máy chạy dịch vụ, cần một máy chủ được triển khai sẵn. Đây là phương án mở rộng riêng.

## 2. Bốn kiểu chơi cho 2–4 người

| Kiểu chơi | Người chơi làm gì | Điều kiện kết thúc |
|---|---|---|
| Chung một kệ | Mọi người dùng cùng giỏ và kệ. Mỗi món có mã riêng, kể cả khi trùng mẫu. Dấu chân mèo mang màu và ký hiệu của bạn chơi xuất hiện khi họ đặt đồ. | Xếp đủ mục tiêu, cả nhóm thắng. Không tính giờ. |
| Đua xếp kệ | Mỗi người có bản sao độc lập của cùng đề, cùng giỏ và cùng quyền xem mẫu. Xem thanh tiến độ đối thủ. | Ai hoàn thành hợp lệ trước thắng. Các bạn còn lại có 15 giây hoàn thành để xếp hạng. |
| Đua 90 giây | Cùng chuỗi kệ cho mọi người. Qua kệ thì tự chuyển sang kệ kế tiếp. Tính điểm các kệ đã chốt và số ô đang đúng. | Hết 90 giây, ai có nhiều điểm nhất thắng. |
| Đi chợ | Mỗi người mua theo cùng danh sách và ngân sách | Hóa đơn hợp lệ đầu tiên thắng |

- Đua xếp kệ có giới hạn 5 phút. Kết thúc khi mọi người về đích, hết 15 giây sau người đầu tiên hoặc hết 5 phút, tùy mốc nào đến trước. Người chưa xong xếp theo số món hợp lệ. Cùng số món thì đồng hạng. Người về đích trong cùng một nhịp xử lý 50 ms của máy chủ được đồng hạng. Chế độ 90 giây bằng điểm cũng đồng hạng.
- Trong thi đấu, cho phép đặt sai và sửa lại. Tính điểm theo quy tắc tại mục Ưu tiên 1. Xem mẫu giống nhau, tắt gợi ý tự chỉ ô cho tất cả. Vuốt Mochi, gửi tim và hiệu ứng ăn mừng không ảnh hưởng điểm hay thời gian.
- Chọn trong 100 màn 3D cũ và 10 màn tủ lớn hoặc bốc thăm. Phòng thử thách tự chọn số kệ đủ đề. Với tùy chọn Nhỏ/Vừa/Lớn/XL/XXL, lọc đề theo sức chứa 24/48/72/96/144, không cắt bớt mục tiêu. Chế độ chung một kệ có thêm tùy chọn trang trí tự do không tính điểm, chủ phòng bấm Hoàn tất.
- Giữ nguyên 20 màn 2D, thay đồ công chúa, album và tiến độ cá nhân. Bản đầu gồm phòng 3D và chợ 3D. Không ghi chiến thắng mạng vào sao chơi đơn.

## Ưu tiên 1 · Tủ mỹ phẩm lớn và cảm giác khi di chuyển đồ

Làm phần này trước khi mở rộng chơi mạng. Bàn giao một cảnh chơi được để đánh giá cả hình ảnh tĩnh lẫn chuyển động. Giữ những phần đã có trong kế hoạch Wi-Fi và Đi chợ. Quy tắc dưới đây dành cho xếp mỹ phẩm 2D và 3D, không đổi luật mua hàng.

### Một lượt chơi đạt yêu cầu

Chọn lọ nước hoa nơ. Lọ nhấc lên, bắt sáng ở viền, đổ bóng mềm. Không ô hay kệ nào tự sáng để chỉ đáp án. Rê qua ba tầng, bóng chạy theo ngay dưới đáy chai. Thả xuống tầng hai, chai lún nhẹ rồi đứng yên, có một vệt sáng lướt trên thân. Nhấc lại chính chai đó, kéo qua kệ bên cạnh, đổi chỗ với hộp phấn. Cả hai di chuyển liên tục từ vị trí cũ đến vị trí mới. Làm lại lần thứ mười vẫn có độ nảy và âm thanh như lần đầu. Chỉ khi bấm Kiểm tra mới biết đã xếp đúng mẫu chưa.

### A. Tủ phải là điểm nhìn chính

- Thiết kế như tủ trưng bày mỹ phẩm trong tiệm bánh pastel. Khung kem bo tròn, chỉ vàng mảnh, nơ ở đỉnh, lưng tủ sáng, tầng có độ dày và bóng tiếp xúc. Dùng đèn hắt nhẹ dưới mép tầng. Ưu tiên sản phẩm nhiều màu nổi bật trên nền ít chi tiết. Không để các ô vuông đồng màu chiếm hết sự chú ý. Thay ô không dùng bằng khoang trang trí kín hoặc thu gọn tầng trống.
- Chăm chút ít nhất bốn dáng đồ dễ nhận ra ở kích thước nhỏ gồm son mở nắp, lọ nước hoa thủy tinh có nơ, phấn tròn có gương và bảng mắt nhiều ô. Nhất quán màu, họa tiết và kiểu nắp giữa giỏ, mẫu và mô hình. Dùng điểm sáng giả lập, bóng tiếp xúc và vật liệu dùng chung để nhẹ máy.
- Mặc định mở **Cận cảnh**. Trên iPhone dọc, tủ chiếm khoảng 90–96% bề ngang vùng chơi, ưu tiên dành tối thiểu 70% chiều cao hiển thị cho cảnh khi đủ chỗ. Thu gọn thanh trên, xếp nút phụ vào khay mở rộng, giỏ kéo lên được. Trên iPad và PC, giỏ ở cạnh, tủ tận dụng vùng còn lại. Khi chơi ngang thấp, cho thu giỏ để nhìn trọn tầng.
- Thêm **Toàn màn hình tủ** để ẩn trang trí phòng và thu gọn giao diện ngay trong trang, kể cả khi trình duyệt không hỗ trợ toàn màn hình hệ thống. Chạm hai lần vào nền hoặc dùng nút +/− để phóng từ 1× tới 2,5×, hỗ trợ chụm hai ngón. Kéo nền để di chuyển camera, kéo vật để di chuyển vật. Có nút vừa khung và toàn cảnh. Không tự zoom ra sau khi đặt. Không để mèo chắn hàng dưới.
- Giữ ba cỡ phòng cũ. Thêm hai cỡ tủ lớn trong chế độ tự do và phòng chung. **XL 96 món** gồm 4 khoang, **XXL 144 món** gồm 6 khoang. Mỗi khoang có 4 tầng × 6 vị trí, ghép thành một tủ liền khối. Đặt tên khoang và đánh dấu số món đã xếp, không đánh dấu nơi đúng. Trên điện thoại xem từng khoang lớn, vuốt chuyển hoặc giữ món sát mép khoảng 400 ms để chuyển khoang. iPad có thể hiện hai khoang khi vẫn dễ chạm. Toàn cảnh chỉ để định hướng nếu ô nhỏ hơn 44 CSS px.
- Áp dụng kích thước hiển thị lớn ngay cả ở màn 12 món. Không bắt người chơi mở khóa XL mới được nhìn rõ. Giữ nguyên 100 màn cũ. Bổ sung 10 màn chuyên đề tủ lớn tùy chọn, 5 màn 96 và 5 màn 144, chia checklist theo khoang. Mỗi bản sao có mã riêng. Thu nhỏ rồi mở rộng không mất đồ, kể cả sau tải lại và nhập bản lưu.

### B. Xếp theo mẫu nhưng được tự quyết định

- Khi vào màn, giỏ chưa chọn sẵn món. Chọn món chỉ nhấc món và làm nổi chính nó. Bỏ tô xanh ô đúng ở cả 5 màn đầu, dấu sao trên nút kệ, bóng đáp án cố định, tự chuyển camera đến đáp án và lời nhắc tiết lộ vị trí khi thả. Áp dụng cả lưới dự phòng và màn xếp 2D. Hướng dẫn lần đầu minh họa cử chỉ trên ví dụ riêng.
- Rê lên vị trí nào thì duy nhất vị trí đó có bóng trung tính theo kích thước món, giống nhau dù đúng hay sai mẫu. Phân biệt điều kiện vật lý với đáp án. Chỉ chặn vượt mép, vật không vừa, món không thuộc giỏ hoặc thao tác xung đột. Cho đặt sai mẫu, nhấc lại, đổi hai món, di chuyển qua khoang, trả về giỏ và hoàn tác. Đặt từ giỏ lên ô có đồ thì món cũ về giỏ. Hủy kéo phải khôi phục đúng trạng thái. Khi chơi chung, hoàn tác chỉ được áp dụng nếu không ghi đè thay đổi mới của bạn khác.
- **Xem mẫu** mở ảnh đối chiếu theo yêu cầu. Đóng ảnh là trở về bố cục đang làm, không để lại bóng. **Kiểm tra** trả số món đúng và số còn sai hoặc thiếu, không tự xếp hộ hay chỉ vị trí. Nếu đúng toàn bộ, hoàn thành một lần. **Gợi ý** là lựa chọn riêng, lần đầu chỉ nói quy tắc, lần hai mới chỉ một vị trí trong 2 giây. Tắt gợi ý khi thi đấu.
- Màn đúng mẫu so chính xác theo mã mẫu. Màn phân nhóm chấp nhận mọi hoán vị phù hợp. Tự do vẫn cho đặt theo vị trí trên mặt tầng và tùy chọn căn đều ở trình trang trí cũ.
- Trong đua xếp kệ, máy chủ kiểm tra cả bàn khi bấm Kiểm tra, không khóa món đúng giữa chừng. Trong đua 90 giây, tính mỗi ô đúng hiện tại một điểm cộng điểm kệ đã hoàn tất. Di chuyển sai làm mất điểm tạm của ô đó, đặt lại không cộng lặp. Máy chủ kiểm tra kệ khi bấm Kiểm tra và chốt bàn hiện tại khi hết giờ. Không gửi thông tin đúng/sai từng ô cho đối thủ.

### C. Hoạt ảnh xuyên suốt thao tác

| Thao tác | Hình ảnh và thời gian đề xuất |
|---|---|
| Nhấn hoặc nhấc lại | Trong 90–120 ms nâng nhẹ, phóng khoảng 1,06×, bóng tách khỏi đáy. Phản hồi bắt đầu ngay khi chạm. |
| Kéo, rê qua tầng | Vật thật bám tay, đặt cao hơn ngón tay để dễ nhìn. Nghiêng theo vận tốc tối đa 5°, mềm dần về thẳng khi dừng. Bóng và ánh sáng đổi liên tục. Không phát hạt hoặc âm thanh ở mỗi sự kiện rê. |
| Thả lần đầu hoặc lần sau | Từ đúng điểm thả, trượt về điểm neo trong 140–200 ms, nảy một nhịp nhỏ rồi ổn định trong 100 ms. Quét sáng và vài hạt lấp lánh, một tiếng tách nhỏ. |
| Đổi chỗ, chuyển khoang | Hai món đi theo hai cung ngắn khác nhau trong 220–300 ms. Khi qua khoang giữ món đang cầm ở tiền cảnh. |
| Cất, hoàn tác, hủy | Thu về vị trí thực trong giỏ hoặc trở lại điểm xuất phát trong 160–220 ms. Không biến mất rồi xuất hiện đột ngột. |

- Gắn hoạt ảnh theo mã bản sao và mã thao tác. Không phụ thuộc vào việc món vừa được tạo mới hoặc ô đổi mã mẫu. Nhấc lại ngay giữa hoạt ảnh phải tiếp tục từ vị trí đang hiển thị. Nếu chỉ chạm lại mà không đổi ô, vẫn có phản hồi nhấc và hạ. Không chạy lại hiệu ứng vì render, tải bản lưu, đồng bộ mạng hoặc xác nhận lặp.
- Dùng chung chuyển động cho kéo và chạm chọn rồi chạm đích. Giữ điểm neo giữa đáy, che bản gốc khi nhấc, không vẽ hai bản. Với chế độ giảm chuyển động giữ phản hồi viền và đổi bóng, bỏ nảy, rung và hạt. Tôn trọng cài đặt âm thanh.

### D. Kiểm tra trực tiếp trong mã nguồn

Mốc 38c8ccf là căn cứ rà soát, kiểm tra lại phiên bản hiện tại trước khi sửa.

- src/screens/Studio.tsx đang tính marks cho 5 màn đầu, dùng hint để gắn sao cho kệ, chặn g.fits khi đặt và chặn nhấc lại ở thử thách. Tách thao tác di chuyển khỏi đánh giá đáp án. Hỗ trợ kéo trực tiếp từ mô hình trên kệ, không chỉ kéo từ giỏ.
- src/art/Studio3D.ts đang theo dõi mô hình theo ô và bỏ qua khi cùng tên mẫu. Tách trạng thái chuyển động khỏi dữ liệu ô. Giữ InstancedMesh, chỉ cập nhật phần thay đổi. Chỉnh camera theo kích thước vùng chơi thực tế và giữ phép chọn trúng món khi zoom, xoay hoặc đổi hướng máy.
- src/engine/studio.ts hiện lọc bản nháp theo đáp án. Phải giữ cả món đang xếp sai hợp lệ về vật lý. Kiểm tra lại giới hạn 3 khoang, 72 ô, 100 màn, phân bổ bộ đệm, cân bằng giỏ và danh sách trùng mẫu. Phiên bản hóa bản lưu, bảo toàn sao và màn dở cũ. Kiểm tra cả src/engine/save.ts và logic nhập/xuất.
- src/screens/Play.tsx và trình trang trí 2D cần giữ chuyển động khi kéo lại, tránh tự lộ lời giải. Không phá các luật vùng và bộ dữ liệu cũ. Cập nhật bài kiểm thử bị ảnh hưởng bởi quy tắc mới.

### E. Điều kiện nghiệm thu trước khi bàn giao

1. Quay một đoạn chơi thật trên cùng món từ giỏ lên tủ, nhấc lại 10 lần, di qua nhiều tầng, đổi chỗ với món khác, kéo sang khoang khác và hoàn tác. Không giật về đầu, không mất hiệu ứng, không có bản sao dư. Thử thêm hai bản sao cùng mẫu.
2. Thử màn 1, 5, 6, 100, một màn XL, một màn XXL và một màn 2D. Chạm món không lộ ô, không lộ kệ. Cố tình đặt sai, tải lại, sửa và bấm Kiểm tra. Thử thêm hoán vị hợp lệ, gợi ý hết hạn, đổi cỡ và xuất nhập bản lưu.
3. So sánh ảnh trước và sau cùng kích thước 390 × 844 và 1024 × 768. Chụp cận cảnh và toàn cảnh. Kiểm tra tay chạm đúng vật ở góc, hàng dưới, khi zoom 2,5× và khi xoay màn hình. Không để UI hoặc Mochi che điểm đặt.
4. Đo riêng 72, 96 và 144 món với 4 người, tập trung khung hình lúc kéo liên tục và chuyển khoang. Chỉ vẽ chi tiết khoang nhìn thấy, dùng mức chi tiết thấp cho toàn cảnh. Giữ mục tiêu hiệu năng đã nêu, ghi số đo và thiết bị thật hoặc ghi rõ chưa đo. Không tuyên bố đạt dựa vào ảnh tĩnh.

## Đi chợ cùng Mochi · Ai thanh toán trước?

**Chế độ thứ tư cho 2–4 người.** Áp dụng riêng luật dưới đây cho Đi chợ. Dùng chung sảnh, QR, đồng hồ, kết nối lại và hiệu ứng Mochi. Tách danh mục hàng chợ, bản đồ, giỏ và luật tính tiền khỏi bộ xếp mỹ phẩm. Cho phép chọn chơi lại ngay để đổi vị trí hàng.

### Một ván diễn ra thế nào?

1. Mỗi người nhận cùng danh sách có hình, tên, quy cách, số lượng và cùng ngân sách tiền ảo. Tất cả xuất phát ở cửa vào. Sau đếm ngược, người chơi chạm khu hàng để đi tới, chạm sản phẩm để bỏ một đơn vị vào giỏ. Bấm − để trả từng đơn vị từ bất kỳ đâu trước khi trả tiền. Hàng được giữ riêng cho mỗi người, người đến sau vẫn đủ đồ để mua.
2. Đưa ra quyết định bằng giá niêm yết. Ví dụ danh sách ghi “Sữa dâu 250 ml”, quầy có cả loại 180 ml, 250 ml và 500 ml. Phải nhìn tên và dung tích. Không dùng hai món khác nhau chỉ vì sắc độ nắp chai. Cho phép nhặt nhầm và vượt ngân sách để người chơi tự sửa.
3. Luôn hiển thị ví ban đầu, tạm tính, số còn hoặc số thiếu, tiến độ từng dòng như 1/2. Giỏ hiện đơn giá, số lượng và thành tiền. Dùng chữ và biểu tượng cùng màu sắc. Món sai vẫn tính tiền nhưng không tăng tiến độ. Món thừa hiện “Dư 1”. Khi giỏ đã đủ số lượng mà chưa đúng, Mochi nhắc kiểm tra nhãn, không tự đổi đồ.
4. Chạm biểu tượng quầy thu ngân để di chuyển đến quầy cố định. Chỉ tại quầy mới có nút **Thanh toán**. Không xếp hàng, không va chạm hay chặn đường. Máy chủ kiểm tra ngay. Nếu sai, trả lý do cụ thể, giữ nguyên giỏ và cho sửa. Nếu đúng, khóa hóa đơn và phát kết quả ngay, sau đó mới chạy hiệu ứng in hóa đơn, tung tim và nhảy mừng.
5. **Người đầu tiên có hóa đơn hợp lệ trên máy chủ thắng.** Có mặt ở quầy trước hoặc bấm trả tiền với giỏ sai không giữ chỗ. Sắp thứ tự bằng số thứ tự tăng đơn điệu khi nhận lệnh tại máy chủ, không dùng luật đồng hạng 50 ms của đua xếp kệ. Kết thúc ngay khi có người thắng, không thay kết quả vì gói tin đến muộn. Hết 5 phút chưa ai mua đúng thì không có người thắng. Hiện hóa đơn đối chiếu và nút Chơi lại.

### Luật tiền và ví dụ kiểm thử

Ngân sách bằng tổng giá đúng của danh sách. Mỗi dòng xác định duy nhất một mã hàng gồm cả biến thể và quy cách. Tính bằng số nguyên đồng, hiển thị theo vi-VN. Tạm tính bằng tổng đơn giá nhân số lượng của mọi món trong giỏ. Chênh lệch bằng ngân sách trừ tạm tính. Chỉ thanh toán thành công nếu đúng toàn bộ mã hàng, đúng số lượng, không có hàng ngoài danh sách và chênh lệch bằng 0. Trong lúc đang mua, tiền còn là bình thường.

**Ví dụ** mua 2 hộp sữa dâu 250 ml giá 12.000 đ/hộp, 1 bánh thỏ giá 18.000 đ và 1 túi táo giá 28.000 đ. Ví có 70.000 đ.

| Trường hợp | Tạm tính | Kết quả tại quầy |
|---|---:|---|
| Đúng cả bốn món | 70.000 đ | Chấp nhận nếu trận còn mở |
| Đổi một hộp sữa sang loại 180 ml giá 9.000 đ | 67.000 đ | Thừa 3.000 đ, sai dung tích |
| Đổi một hộp sang loại 500 ml giá 20.000 đ | 78.000 đ | Thiếu 8.000 đ, sai dung tích |
| Thay bánh thỏ bằng bánh gấu cùng giá | 70.000 đ | Vừa tiền nhưng sai món |
| Chỉ lấy một hộp sữa, các món khác đúng | 58.000 đ | Còn 12.000 đ, thiếu một hộp |
| Lấy thêm một túi táo | 98.000 đ | Thiếu 28.000 đ, dư một túi |

### Bản đồ dễ nhìn, đổi mỗi ván

- Chợ 3D pastel góc nhìn cao, camera cố định. Quầy thu ngân ở dưới giữa, lối trung tâm thông thoáng. Các khu có biển hình và chữ như Trái cây, Sữa, Bánh, Nước, Rau củ, Đồ dùng. Giữ vị trí khu và lối đi. Xáo hàng trong đúng nhóm, đổi danh sách và các lựa chọn gây nhầm, không đảo cả kiến trúc chợ.
- Máy chủ chọn seed mới cho mỗi ván, tạo một sơ đồ duy nhất rồi gửi cho mọi máy. So với ván trước, đổi ít nhất một nửa vị trí hàng mục tiêu dùng lại, làm tròn lên. Nếu không có hàng mục tiêu trùng, vẫn yêu cầu bố cục hàng khác. Giữ nguyên khi kết nối lại. Kiểm tra đủ hàng, truy cập được mọi quầy và có ít nhất một cặp thay thế rẻ hơn/đắt hơn cho cùng một mục tiêu. Nếu sinh lỗi, dùng bộ bố trí dự phòng đã kiểm thử và hoán đổi hợp lệ.
- Đề xuất 30 màn đầu với ba mức bên dưới. Thay đổi số lượng và quy cách để tăng thử thách. Không giảm cỡ chữ, giấu món, thêm mê cung hoặc để vật trang trí cản tầm nhìn.

| Màn | Khu | Mã hàng trưng bày | Dòng cần mua | Số lượng mỗi dòng |
|---|---:|---:|---:|---:|
| 1–10 · Chợ nhỏ | 3 | 12 | 4 | 1 |
| 11–20 · Chợ phố | 4 | 24 | 6 | 1–2 |
| 21–30 · Siêu thị | 6 | 36 | 8 | 1–3 |

- iPhone dọc hiển thị sơ đồ các khu, chạm một khu để mở tối đa 6 thẻ sản phẩm lớn có ảnh, giá và quy cách. Luôn thấy ví và đường về quầy. iPad ngang đặt checklist bên cạnh. Mở checklist đầy đủ không tạm dừng trận. Lưới dự phòng có cùng trình tự di chuyển, thời gian và thông tin. Người khác hiển thị bằng biểu tượng nhỏ hoặc thanh tiến độ, không che sản phẩm.

### Công bằng, độ mượt và kiểm thử riêng

- Dùng cùng đồ thị lối đi và tốc độ cho tất cả. Chạm khu để chọn đích, máy chủ tính thời điểm đến theo độ dài đường đi. Nội suy nhân vật trên máy người chơi, không gửi tọa độ mỗi khung. Chỉ được lấy đồ khi đến đúng khu. Bấm quầy không được dịch chuyển tức thời. Giảm chuyển động chỉ thay hiệu ứng, giữ thời gian di chuyển như nhau.
- Máy chủ giữ bảng giá, danh sách, ví, giỏ và phiên bản từng người. Xử lý lệnh theo thứ tự, chống trùng và từ chối lệnh sai khu, sai ván hoặc sau khi trận đóng. Mỗi lần trả tiền gắn phiên bản giỏ đã xác nhận. Nếu còn lệnh đang chờ, đợi xác nhận rồi gửi đúng một lần khi giỏ khớp, nếu bị từ chối thì yêu cầu kiểm tra lại. Kiểm tra giỏ và ghi người thắng trong cùng thao tác nguyên tử. Chỉ gửi tiến độ tổng hợp cho đối thủ. Khi kết nối lại, khôi phục cả hành trình đang đi và trạng thái hóa đơn.
- Tải sẵn tài nguyên trước đếm ngược. Tái sử dụng mô hình, dùng chung texture và vẽ gộp hàng lặp. Chỉ cập nhật dòng giỏ thay đổi. Không dựng lại chợ khi nhận tiến độ. Áp dụng mục tiêu 60 FPS, p95 phản hồi cục bộ ≤ 50 ms và xác nhận LAN ≤ 100 ms như phòng 3D. Đo riêng cảnh 4 người, 36 mặt hàng, 10 lần xáo liên tiếp, xoay màn hình, khóa máy và quay lại.
- Kiểm thử đủ 6 ví dụ tiền ở trên, sinh ít nhất 100 seed mỗi màn, kiểm tra mọi thiết bị cùng sơ đồ, kiểm tra hai người mua món cuối cùng không ảnh hưởng nhau. Thử hai hóa đơn đúng gần đồng thời, giỏ sai đến trước giỏ đúng, nhấn đúp, gửi lại sau mất kết nối và thay đổi giỏ trong lúc chờ. Không được có hai người thắng hoặc trừ tiền hai lần. Bàn giao kèm ảnh iPhone/iPad, hướng dẫn chơi, kết quả test và phần chưa thể đo trên máy thật.

## 3. Giao diện và cảm giác chơi

- Trang chủ thêm **Chơi cùng nhau** cạnh Phòng 3D. Kiểm tra không che điểm chạm trên màn 360 px. Sảnh có Tạo phòng, Vào phòng, biệt danh, huy hiệu thỏ/mèo/dâu/mây và hướng dẫn mở bằng Wi-Fi.
- Phòng chờ có QR tạo ngay trên máy, mã lớn, địa chỉ có thể chọn để sao chép, ghế trống, trạng thái tải và nút Sẵn sàng. Mọi thay đổi luật hủy trạng thái sẵn sàng. Chỉ bắt đầu khi đủ người, tài nguyên đã tải và mọi máy báo sẵn sàng.
- iPhone dọc ưu tiên một kệ, thanh đối thủ gọn phía trên, giỏ cuộn ngang phía dưới. iPad ngang đặt giỏ cạnh kệ và hiển thị thêm tiến độ. Khi chia đôi màn hình, bố cục theo kích thước vùng hiển thị thực tế. Xoay máy giữ nguyên phòng, món đang chọn và camera, hủy an toàn thao tác kéo đang dở.
- Kéo hoặc chạm món rồi chạm ô. Vùng bấm mục tiêu 44 × 44 CSS px, tự phóng gần kệ khi ô quá nhỏ. Tôn trọng vùng tai thỏ, thanh Home, bàn phím ảo và giảm chuyển động. Chỉ chặn cuộn trong vùng thao tác cần thiết.
- Mochi nhìn theo thao tác, chớp mắt, vẫy đuôi, nhảy khi được vuốt. Mỗi người có màu tim riêng. Giới hạn hiệu ứng chung, không để mèo hoặc bong bóng chặn hàng cuối. Khi có xung đột, hiện “Bạn Mây vừa đặt món này rồi” và trả về trạng thái đúng.
- Kết quả hiển thị thứ hạng, số món, thời gian và kỷ lục trong phòng. Có Chơi lại, Đổi màn và Về sảnh. Không có chat tự do.

## 4. Kiến trúc đề xuất

Dùng Node.js + TypeScript và Socket.IO cùng tiến trình phục vụ dist trên một cổng LAN, ví dụ 4319. Tái sử dụng React, Three.js, Vite và IndexedDB hiện tại. Không cần Redis hay cơ sở dữ liệu ở quy mô một nhóm gia đình. Phòng lưu trong RAM, mất khi tắt dịch vụ. Giữ cách phát hành tĩnh cho người chơi đơn.

| Thành phần | Trách nhiệm |
|---|---|
| src/engine/studio.ts | Dùng chung challenge, CAP, MAX, remaining và luật fits giữa máy chủ và trình duyệt. Máy chủ tạo đề, giữ phiên bản dữ liệu. |
| src/screens/Studio.tsx | Tách thao tác kệ khỏi lưu cá nhân. Chế độ mạng nhận trạng thái từ phiên trận, dùng component giỏ, kệ và camera hiện tại. |
| src/art/Studio3D.ts | Duy trì một renderer, tái sử dụng hình học và InstancedMesh. Chỉ cập nhật món thay đổi. Có lưới dự phòng cùng luật chơi. |
| src/main.tsx, src/screens/Home.tsx | Thêm tuyến sảnh và phòng theo hash, tải phần mạng khi cần. Không thay đổi đường dẫn cũ. |
| src/ui/store.ts, src/engine/save.ts | Không ghi con trỏ, hiệu ứng hay trạng thái phòng vào bản lưu đơn. Tách phiên kết nối khỏi dữ liệu xuất/nhập. |
| server/ và shared/ | Dịch vụ LAN, hợp đồng sự kiện, quản lý phòng, đồng hồ, luật trận, đối soát và kiểm thử. |

### Đồng bộ công bằng

1. Máy chủ quản lý vòng đời chờ → tải → đếm ngược → đang chơi → kết quả. Phát mã trận mới mỗi lần chơi lại. Đo độ lệch giờ bằng nhiều mẫu khứ hồi và gửi thời điểm bắt đầu/kết thúc. Máy chủ quyết định lúc nhận thao tác, bỏ thao tác quá sớm, quá hạn hoặc thuộc trận cũ.
2. Mỗi lệnh có mã trận, mã thao tác duy nhất, phiên bản, mã bản sao món và ô đích. Xác định người chơi từ phiên kết nối. Máy chủ kiểm tra quyền, giỏ, ô, luật và trạng thái rồi ghi nguyên tử. Không nhận điểm, thời gian hoàn thành hoặc toàn bộ bàn do máy khách tự khai.
3. Hiện phản hồi tạm ngay trên máy. Khi máy chủ chấp nhận, chuyển thành chính thức, phát phần thay đổi có số thứ tự. Khi từ chối, hoàn tác nhẹ nhàng. Nếu hai người cùng chọn một món hay ô, chỉ một lệnh được nhận. Hai lệnh độc lập vẫn có thể thành công dù xuất phát từ cùng phiên bản.
4. Lưu kết quả theo mã thao tác để gửi lại không tăng điểm. Phát hiện thiếu phiên bản thì xin ảnh chụp trạng thái đầy đủ. Không gửi toàn cảnh mỗi khung hình. Chế độ đua chỉ truyền tiến độ đối thủ.
5. Khi đổi ứng dụng hoặc khóa máy, dừng vẽ và âm thanh nền. Khi quay lại xin trạng thái chuẩn, đồng bộ giờ, bỏ hiệu ứng hết hạn. Giữ ghế 30 giây bằng khóa phiên ngẫu nhiên riêng, không đưa khóa vào QR. Đồng hồ thi đấu vẫn chạy. Mất kết nối lâu hơn thì đánh dấu rời trận, trao quyền chủ phòng cho người còn kết nối lâu nhất. Dọn phòng trống sau 5 phút.
6. Mã sáu số có hạn và chỉ dùng để vào phòng chờ. Giới hạn thử mã, số sự kiện, kích thước dữ liệu và độ dài biệt danh. Không hiển thị HTML từ người chơi. QR chỉ chứa địa chỉ và mã phòng. LAN dùng trong Wi-Fi riêng tin cậy, không tự mở cổng router. Máy có VPN hoặc nhiều card mạng cho phép chọn địa chỉ Wi-Fi đúng.

## 5. Mục tiêu độ mượt và cách đo

| Chỉ số | Mục tiêu thử nghiệm trên thiết bị thực |
|---|---|
| Vẽ cảnh | Hướng tới 60 FPS. Ở màn hình 60 Hz, p95 khoảng cách hai khung ≤ 20 ms khi kéo liên tục. Máy yếu có chế độ nhẹ 30 FPS ổn định. |
| Thao tác | p95 từ nhận sự kiện đến khung phản hồi cục bộ ≤ 50 ms. Đo riêng thời gian máy chủ xác nhận. |
| Wi-Fi cùng mạng | p95 từ gửi lệnh tới nhận xác nhận ≤ 100 ms khi mạng tốt. Báo số thực đo và điều kiện mạng. |
| Độ bền | Chạy 15 phút ở 72 ô với 4 người, đổi kệ, vuốt mèo, chơi lại 10 ván. Không nhân bản sự kiện, không tăng liên tục số renderer, texture hay kết nối. |

- Dùng thời gian thực giữa các khung để nội suy. Tách vòng vẽ khỏi React, hạn chế cấp phát và raycast khi rê ngón tay. Không tạo lại cảnh khi có người đặt đồ. Giảm mật độ điểm ảnh và hạt trang trí theo tải với ngưỡng phục hồi riêng. Tải trước tài nguyên trong sảnh.
- Chỉ gửi thao tác có ý nghĩa. Nếu có con trỏ đồng đội, giới hạn 10 lần/giây, bỏ bản tin cũ khi nghẽn. Phản hồi kéo cục bộ không phụ thuộc tần số mạng. Gom cập nhật thanh tiến độ và tránh ghi IndexedDB theo khung hình.
- Đo bằng cửa sổ thống kê sau khi tải xong, tách rõ thời gian vẽ, độ trễ xác nhận và số lần đồng bộ lại. Ghi model máy, iOS/iPadOS, trình duyệt, chế độ tiết kiệm pin, số người, số món. Không suy kết quả Safari thật từ mô phỏng.

## 6. Lộ trình nghiệm thu

1. **Mạng LAN** — một lệnh chạy trên Windows, hiển thị IP và QR. Hai thiết bị tạo, vào, rời và vào lại phòng khi Internet bị ngắt. Hướng dẫn xử lý sai IP, Wi-Fi khách cách ly và tường lửa mạng riêng.
2. **Chơi chung** — kiểm thử 2–4 người, tranh món, tranh ô, đổi kệ, mất gói và gửi lặp. Mọi máy hội tụ về cùng trạng thái.
3. **Thi đấu** — kiểm thử hai thể thức, hòa, hết giờ, khóa màn hình, chủ phòng thoát, kết nối lại và chơi lại không còn dữ liệu ván trước.
4. **Safari và hiệu năng** — chạy Playwright nhiều phiên độc lập trên Chromium và WebKit, thử iPhone và iPad thật dọc/ngang. Bổ sung kiểm tra lưới khi WebGL không hoạt động. Ghi rõ phần chưa thể chạy.
5. **Bàn giao** — build, kiểm thử cũ và mới, hướng dẫn LAN bằng tiếng Việt, báo cáo đo, danh sách hạn chế và PR riêng. Không tự gộp hay triển khai công khai.

### Tài liệu kỹ thuật tham khảo

- [WebKit – Pointer Events](https://webkit.org/blog/10247/new-webkit-features-in-safari-13-1/)
- [MDN – WebSocket và giới hạn bộ đệm](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)
- [MDN – requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)
- [MDN – visibilitychange](https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event)
