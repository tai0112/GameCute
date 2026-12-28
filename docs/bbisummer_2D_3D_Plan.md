# bbisummer princes · Đổi 2D và 3D ngay trong ván

Kế hoạch bổ sung sau bản [40da9dc trên main](https://github.com/tai0112/GameCute/tree/40da9dccc1920b8a7cda2a246ab19f0c0b349468). Tài liệu để duyệt, chưa thay đổi mã game.

## Trải nghiệm cần đạt

Bạn đang xoay tủ XXL ở khoang Dâu, đã đặt 18 món và ghim mẫu tầng 3. Bấm 2D, tủ hiện chính diện đúng khoang Dâu. Kéo thêm một chai rồi bấm 3D. Camera trở lại góc vừa xem, tủ có 19 món, mẫu vẫn ghim tầng 3. Bấm Hoàn tác thì chai thứ 19 về giỏ. Đổi góc nhìn không chiếm một bước hoàn tác.

**Đề xuất mặc định** giữ 3D cho lần đầu trên máy hỗ trợ. Sau đó mở game theo lựa chọn gần nhất của chính thiết bị. Người chơi có thể dùng 2D trên iPhone và 3D trên PC trong cùng phòng Wi-Fi.

## Hiện trạng và phần cần bổ sung

- src/ui/Stage.tsx đã có nút Lưới/Xem 3D, dùng chung kéo thả. Lưới là phương án hỗ trợ sẵn có. Giữ nó trong menu Trợ năng. Thêm bản 2D minh họa có nền, vật thể và chuyển động riêng.
- Home có RoomContents dạng SVG, Dress có PrincessPicture, Decor có bố cục theo tầng. Tận dụng các phần này, kiểm tra đủ 53 món thời trang, 3 bộ phối sẵn và đồ trang trí tiệc. Bổ sung những phần còn thiếu.
- Play, Studio, Match, Market và các màn khác đang giữ flat cục bộ. Cần một lựa chọn chung, phân biệt lựa chọn người chơi với tình trạng WebGL tạm lỗi. Game đang dùng bản lưu v4. Lưu sở thích hình ảnh cục bộ, không thay tiến độ hay buộc nâng phiên bản chỉ vì đổi chế độ.
- Bản mới đã có mẫu ghim và thay đổi kéo thả. Kiểm thử cả hai khi chuyển qua lại. Không đưa lại lỗi phải bấm chọn món trước khi kéo.

## 1. Nút chuyển và điều khiển

- Công tắc **2D | 3D** ở thanh trên, cạnh tên màn, trạng thái đang dùng có màu nền và chữ rõ ràng. Trong chế độ ẩn thanh, giữ lối đổi qua cụm điều khiển cảnh. Khi màn hình hẹp, rút gọn tên màn trước, giữ vùng chạm từng lựa chọn tối thiểu 44 × 44 CSS px.
- Đổi trực tiếp tại chỗ, không tải lại trang hoặc mở xác nhận. Giữ nguyên hình hiện tại đến khi cảnh mới sẵn sàng. Chuyển mờ khoảng 150 ms khi đủ tài nguyên. Chế độ giảm chuyển động chuyển thẳng.
- 2D nhìn chính diện khi xếp kệ, kéo nền để xem khoang, chụm hai ngón phóng to. Ẩn điều khiển xoay camera 3D. Soi đồ trong 2D bằng ảnh phóng lớn. Nếu câu đố cần mặt sau, có nút Lật mặt với đúng dữ kiện.
- 3D giữ camera xoay 360°, độ nhạy đã chỉnh, zoom, nghiêng và soi món. Lưu vị trí nhìn riêng từng cảnh. Nếu người chơi chuyển khoang ở 2D thì 3D ưu tiên khoang mới, giữ góc và độ phóng phù hợp.
- Trong lúc đang kéo mà đổi chế độ, hủy đường kéo, đưa vật về vị trí hợp lệ trước đó, không tự đặt. Món đã chọn bằng chạm vẫn được chọn nếu còn tồn tại. Nếu đã gửi lệnh lên máy chủ, chờ đối soát đúng một lần.

## 2. Áp dụng cho toàn bộ game

| Khu vực | Hiển thị 2D | Dữ liệu dùng chung với 3D |
|---|---|---|
| Phòng chính, phòng tiệc, sảnh | Phòng búp bê nhiều lớp, có Mây, Mochi, nội thất và điểm chạm rõ | Tủ yêu thích, trang phục, phần thưởng, tiến độ tiệc, ghế và trạng thái sẵn sàng |
| 20 màn theo mẫu | Tủ vẽ chính diện, giữ hình khay và số ô từng tầng, bóng tiếp xúc dưới chai | Mẫu ảnh, bóng hoặc điều kiện vùng, kiểm tra và quà |
| 110 màn Studio, 24–144 ô | Chất liệu theo địa điểm, tab khoang, mẫu ghim theo tầng, ngăn kéo có chuyển động | Mã bản sao, món đã đặt, khoang, chặng, đồ dư, giỏ và hoàn tác |
| Trang trí tự do | Đặt liên tục trên tầng, lật tủ để đặt sticker mặt sau | Tầng, vị trí tương đối, góc món, sticker, đồ mượn và lịch sử |
| 30 màn Đi chợ | Bản đồ nhìn từ trên chéo nhẹ, Mây đi theo đường, biển giá dễ đọc | Vị trí theo thời gian trận, giá, danh sách, ví, giỏ, thời điểm đến, thứ tự thanh toán |
| Thay đồ, 5 thư mời | Mây vẽ theo lớp tóc, quần áo, phụ kiện. Có xem trước, thay đồ và chụp ảnh | ID trang phục, điều kiện thư mời và lựa chọn đang thử |
| Mochi | Tai, mắt, đầu, đuôi và chân chuyển động theo cử chỉ. Chạm má bên nào, mèo nghiêng về bên đó | Số tim, phản ứng vuốt, bóng, chải lông và thức ăn đang dùng |
| Album và chụp ảnh | Xuất ảnh 2D đúng bố cục, không dính nút | Ảnh lịch sử giữ bản gốc. Đổi chế độ xem không ghi đè ảnh cũ |

## 3. Hướng mỹ thuật 2D

Dùng tranh minh họa pastel như sổ dán hình, viền mận mảnh, nền kem dịu, chai có điểm sáng, khay có chiều dày và bóng mềm. Giữ cùng hình dáng nắp và màu nhãn giữa hai chế độ. Tủ chính diện ưu tiên không gian đặt đồ. Giữ cử động nâng, nghiêng, hạ nhẹ và đổi chỗ cả khi kéo lại. Không dùng ảnh chụp cả cảnh 3D làm nền tương tác. Bản 2D phải chơi được khi WebGL không khả dụng.

## 4. Wi-Fi, hiệu năng và an toàn bản lưu

- Một trạng thái ván, hai cách hiển thị. Không tạo ván, kết nối, ghế, danh sách đồ hoặc đồng hồ thứ hai. Đổi trên máy A không làm máy B chuyển theo. Máy chủ vẫn quyết định điểm, tiền và thời điểm thắng.
- Không gửi lại Sẵn sàng, lệnh nhặt, đặt, thanh toán hoặc nhận thưởng chỉ vì giao diện được dựng lại. Nếu kết quả đến khi đang chuyển, kết quả máy chủ được ưu tiên.
- Ở 2D, ngừng vòng vẽ 3D và giải phóng tài nguyên không còn dùng. Tránh tải mô hình nặng khi khởi động thẳng vào 2D. Dùng lại hình thu nhỏ và thành phần mẫu hiện có.
- Nếu WebGL lỗi, giữ trạng thái và tạm về 2D, có nút Thử lại 3D. Không ghi đè sở thích vì lỗi tạm thời. Không tự nhảy về 3D khi người chơi đang thao tác.
- Khi ấn chuyển liên tục, chỉ yêu cầu mới nhất được hiển thị. Không để bộ đếm thời gian hay sự kiện của cảnh cũ ghi đè màn mới.

## 5. Nghiệm thu

1. Kiểm tra đủ 160 ID màn ở cả hai chế độ, cùng dữ liệu phải cho cùng kết quả. Thử thủ công các kiểu khay, bóng, ngăn kéo, chủ đề và hai cỡ tủ lớn.
2. Đổi qua lại 20 lần trên tủ 144 món. Kiểm tra không mất đồ, trùng bản sao, lệch mẫu, nhân listener hoặc tăng bộ nhớ liên tục. Kiểm tra camera khi trở lại.
3. Kéo thẳng từ giỏ thường và giỏ mở không cần chọn trước. Kiểm tra cả iPhone dọc, điện thoại ngang, iPad chia đôi và PC. Thử đổi lúc đang kéo, đang soi, khi mất mạng và khi kết nối lại.
4. Bốn người gồm hai máy 2D và hai máy 3D. Đổi góc nhìn khi đang tới quầy, khi chờ xác nhận đặt đồ và ngay trước khi hết giờ. Không thêm lượt, nhân hàng hoặc lệch kết quả.
5. Kiểm tra tải lại, chế độ mất WebGL, nhập bản lưu v1–v4, chụp ảnh, thay đồ và vuốt Mochi. Đo thời gian chuyển lần đầu và lần sau riêng. Mục tiêu chuyển trong 300 ms khi tài nguyên đã sẵn sàng, phản hồi kéo p95 ≤ 50 ms. Đây là mục tiêu, chưa phải số đo.

Thứ tự đề xuất là hoàn thiện chuyển đổi trong màn xếp đồ, mở rộng các cảnh còn lại, sau đó kiểm thử Wi-Fi và thiết bị thực. Bàn giao ảnh cùng một cảnh ở hai chế độ cùng video chuyển giữa ván.
