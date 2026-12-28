# bbisummer princes · Tạo hình nhân vật điều khiển

Bổ sung cho kế hoạch 3D và Mochi. Phạm vi ưu tiên là nhân vật người chơi trong Đi chợ. Tên Mây dùng chung với công chúa trong phòng thay đồ. Ba mẫu A/B/C trong ảnh concept là lựa chọn tạo hình, chưa phải mô hình sẵn chạy.

## Hiện trạng và mục tiêu

Ở main 0cdc105 của tai0112/GameCute, src/art/Market3D.ts dòng 91–100 ghép thân nón, đầu tròn, tai, mắt chấm và trái tim. Khi đi, cả nhân vật nảy theo thời gian. Góc chợ mặc định cao khoảng 53°, nên phần đỉnh đầu và dáng tóc quyết định khả năng nhận diện. src/art/Princess.tsx lại thể hiện Mây bằng các lớp SVG. Mục tiêu là nhận ra cùng một nhân vật khi chuyển giữa hai cảnh và khi xoay camera.

## Chọn phong cách

| Mẫu | Dấu hiệu từ xa | Chi tiết khi nhìn gần |
|---|---|---|
| A · Dâu sữa | Nơ đỏ trên đỉnh đầu, hai lọn tóc nâu, váy hồng | Kẹp dâu, tạp dề kem, túi trái tim và giày đỏ |
| B · Thỏ bạc hà | Mũ xanh có hai tai rủ, tóc vàng ngắn | Hoa cúc nhỏ, túi vàng và ủng xanh |
| C · Công chúa sao | Hai búi tóc tím, vương miện vàng | Trăng khuyết, sao nhỏ và váy nhiều tầng |

Đề xuất dựng A trước nếu chưa có lựa chọn khác. Dùng một cơ thể, một bộ xương, thay tóc và quần áo để tạo các diện mạo. B và C là phương án lựa chọn, chưa bắt buộc làm cả ba. Bốn người được phép mặc trùng mẫu. Giữ vòng màu dưới chân, thêm ký hiệu riêng trên quai giỏ và dấu nhỏ ở người điều khiển. Không đổi toàn bộ màu da, tóc hoặc váy theo màu ghế.

## Tạo hình và chuyển động

- Tỉ lệ khoảng 2,4 đầu, má đầy, mắt nâu có hai điểm phản sáng, lông mày mảnh, miệng nhỏ có khóe, má ửng. Đặt mắt trên bề mặt cong để không nổi ra khi nhìn nghiêng. Tạo đủ mặt sau tóc, nơ, váy, giày. Giữ chất liệu da mềm, mắt bóng, vải mờ.
- Dùng lọn tóc lớn, giữ nơ không che mắt. Khi thu nhỏ, ưu tiên nơ, đường tóc, mảng váy và giày. Chi tiết caro và ren chuyển thành mảng đơn giản tránh nhấp nháy. Hình concept mô tả phong cách. Bản trong game phải được đánh giá bằng ảnh đúng kích thước chơi.
- Đứng chờ thở nhẹ, chớp mắt lệch nhịp, nhìn về quầy. Khởi hành nghiêng thân một chút, quay đầu theo đường rồi xoay vai và hông. Hai chân bước luân phiên theo quãng đường. Tay rảnh đánh nhịp, tay kia giữ giỏ. Tóc và nơ theo sau chuyển động rồi dừng mềm.
- Chạm món thì đưa tay lấy, chỉ cho món vào giỏ sau khi máy chủ xác nhận. Giỏ rỗng khi xuất phát, đầy dần theo số món thực. Nếu giỏ giảm, hình ảnh cũng giảm. Khi thanh toán sai thì nghiêng đầu nhìn hóa đơn. Khi thắng thì cười và vẫy tay. Không khóa thao tác hoặc trì hoãn kết quả.
- Trong phòng thay đồ có thể xoay Mây riêng, xem tóc và nơ từ sau. Khi đi chợ, giỏ là phụ kiện hoạt động, không ghi đè túi đã lưu. Khi xếp kệ, Mây xuất hiện cạnh tủ ở toàn cảnh, tránh che đồ ở cận cảnh.

## Bàn giao

1. Dựng bản thử A hoặc mẫu người dùng chọn, xuất ảnh trước, nghiêng, sau, từ trên cao và video đi qua hai khúc cua. So sánh với mẫu cũ cùng góc, cùng tỉ lệ.
2. Gắn vào Đi chợ, kiểm tra 4 người cùng quầy, kết nối lại và tải lại. Giữ chính xác đường đi, thời gian tới, ví, thứ tự thanh toán và kết quả. Đồng bộ mã ngoại hình đã kiểm tra, không gửi dữ liệu xương theo từng khung.
3. Dùng chung nhân vật ở phòng chính, thay đồ và sảnh theo tiến độ chuyển sang 3D. Không bỏ 40 món hoặc làm mất bản lưu cũ. Nếu chưa có dữ liệu 3D của một món, ghi rõ phạm vi còn thiếu.
4. Kiểm tra iPhone dọc 390 × 844 và iPad ngang 1024 × 768, cả 4 người và 36 mặt hàng. Đánh giá cả hình nhỏ của đối thủ. Quay lại khi chạy, quay đầu, dừng, nhặt đồ và vẫy tay. Không trượt chân, xuyên giỏ, nhấp nháy hoặc che bảng giá. Tôn trọng giảm chuyển động. Báo số đo thiết bị thật riêng với giả lập.
