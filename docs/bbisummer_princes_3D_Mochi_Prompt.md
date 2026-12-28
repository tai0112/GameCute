# Prompt cho Claude Code hoặc Antigravity · GameCute 3D và Mochi

Hãy trực tiếp nâng cấp https://github.com/tai0112/GameCute theo file bbisummer_princes_3D_Mochi_Plan.md đi kèm. Triển khai, chạy thử và bàn giao bản chơi được. Mục tiêu là mọi cảnh chơi chính có mô hình thật, xoay ngang đủ 360° và tương tác với Mochi bằng cử chỉ trên cơ thể mèo. Giữ phong cách phòng búp bê pastel, chữ tiếng Việt và phản hồi khi kéo thả. Không sao chép tài sản của game tham khảo.

## 1. Xác định đúng phiên bản

Đọc hướng dẫn trong kho, kiểm tra thay đổi chưa commit, lấy main mới nhất và tạo nhánh feat/rotatable-world-mochi. Bảo toàn công việc của người dùng. Mốc kiểm tra 0cdc105 đã merge PR #2. Đối chiếu khác biệt trước khi sửa. Không dùng bản trước PR #2 làm nền.

Đọc README, docs/WIFI.md, package.json, src/main.tsx, src/screens, src/ui/Stage.tsx, src/art/Cabinet3D.ts, Market3D.ts, mochi.ts, models.ts, three.ts, src/engine, shared, server và bài kiểm thử. Chạy build và test cơ sở. Chụp ảnh cùng một số cảnh trước khi thay đổi. Tận dụng React, TypeScript, Three.js, cơ chế vẽ gộp, âm thanh, luật chơi, IndexedDB và máy chủ LAN có sẵn. Đừng dựng máy chủ thứ hai.

## 2. Làm trước một cảnh có thể kiểm chứng

Dựng phòng chính 3D mở mái có tủ, gương, ghế và thảm. Mây ở trước gương, Mochi nằm trên ghế. Kéo nền xoay qua 360°, chạm tủ để tới gần, kéo một chai từ giỏ lên kệ, nhấc lại, xoay chai rồi đổi chỗ. Chạm Mochi để vào góc nhìn gần. Vuốt trán, má trái, má phải, cằm, thử bóng. Quay về tủ đúng khoang và góc trước đó. Quay video thật của luồng này. Sau khi tự kiểm tra và sửa lỗi, tiếp tục các phần còn lại.

## 3. Camera dùng chung và thao tác chính xác

- Tách bộ điều khiển camera khỏi từng cảnh. Dùng mục tiêu, góc ngang không bị chặn, góc dọc có giới hạn, khoảng cách hoặc tỉ lệ trực giao. Không để nội suy quay ngược một vòng khi chuyển 359° sang 0°. Hỗ trợ quay ngang liên tục, nghiêng dọc, pan, zoom quanh ngón tay, vừa khung, chính diện và trở về góc trước. Không bắt buộc đổi toàn bộ sang phối cảnh.
- Stage.tsx hiện chặn ±0,42 rad. Cabinet3D.ts tính giao với mặt phẳng Z qua D.z, xét ô trước mèo và lọc khoang theo X. Thay đồng bộ các phần này. Raycast từ camera hiện hành tới đối tượng tương tác có thể nhìn thấy. Xét khoảng cách, mặt chắn, instanceId và biến đổi cục bộ. Tránh chia gần 0 khi nhìn cạnh. Nếu nhìn mặt lưng kín, cho xem lưng và cung cấp nút về mặt xếp, không thả xuyên tủ. Giữ món đang cầm. Lọc khoang theo vùng nhìn thực và kích thước chiếu. Bổ sung lưng, cạnh, đáy, chân tủ, nắp và mặt sau nhãn sản phẩm. Tường bị hạ để tránh che người chơi phải được loại khỏi phép chọn.
- Phân xử cử chỉ ngay khi bắt đầu. Kéo nền xoay, kéo đồ di chuyển vật, chạm giữ mở chế độ soi vật 360°, vuốt trên mèo là vuốt mèo, kéo trên Mây xoay người, hai ngón pan/zoom. Giữ pointer capture, xử lý pointercancel, mất focus, ngón thứ hai, cuộn giỏ, xoay máy và bàn phím. Không chạy hai hành động cho một cử chỉ. Cung cấp nút thay thế cho người dùng bàn phím và chế độ giảm chuyển động.
- Giữ UI chữ, QR, thanh công cụ và checklist dễ đọc bằng DOM. Không dùng ảnh phẳng xoay quanh trục để giả làm cảnh 3D. Dùng một renderer hoạt động tại một thời điểm, tái sử dụng tài nguyên, chuyển cảnh mềm, giải phóng listener và bộ nhớ. Khi mất WebGL, giữ trạng thái, báo rõ và cho dùng lưới hoặc khôi phục cảnh.

## 4. Mochi phải có hành vi trực tiếp

Thay mô hình phản hồi “chạm → onPet → nhảy 560 ms” hiện có bằng điều khiển liên tục. Tận dụng chớp mắt, đuôi và hướng nhìn đã có. Tách phần cảm nhận cử chỉ, trạng thái hành vi và hoạt ảnh. Dùng mô hình có xương hoặc hệ khớp phân cấp thật cho cổ, tai, mí mắt, thân, bàn chân và đuôi. Giữ chân tiếp xúc mặt sàn, tránh xoay toàn thân như một khối.

- Dùng vùng chọn bám theo đầu, má trái/phải, cằm, lưng. Tính điểm chạm trong hệ cục bộ của mèo, chiều vuốt, tốc độ, quãng đường và thời gian tiếp xúc. Làm mượt theo thời gian, độc lập FPS. Nhận biết ngón tay dừng, rời vùng và hủy thao tác. Không đếm số pointermove làm độ yêu thích.
- Chạm nhanh thì quay tai, nhìn tay. Vuốt trán chậm thì khép mắt, đón tay. Gãi má nào thì nghiêng về bên đó. Gãi cằm thì ngẩng lên, vuốt lưng thì lưng cong nhẹ theo tay và đuôi vẫy. Bắt đầu phản hồi ngay, tăng dần khi vuốt đều, thả lỏng khi buông. Rừ nhẹ nếu bật âm. Chạm giữ bất động không tự tích tim. Nhảy chỉ dùng đúng tình huống vồ hoặc ăn mừng.
- Chơi cần câu và bóng bằng kéo trực tiếp. Mèo dõi theo, rón rén, hạ thân, vồ trong tầm, chân đẩy bóng, bóng lăn chậm và va vào biên. Chải lông theo vùng. Kéo bánh thưởng đến gần miệng mới cho ăn. Khi rảnh, Mochi đi giữa ghế, ổ và thảm, không xuyên đồ hay chặn kệ. Đừng ép người chơi chăm theo lịch.
- Nút tim ở sảnh dành cho gửi cảm xúc. Trong trận chỉ cho phản ứng ngắn, không làm dịch camera người khác, không thay đổi điểm, đồng hồ hay hàng hóa. Giữ tương thích giao thức tim hiện có. Nếu thêm đồng bộ hành vi, giới hạn tần suất, kiểm tra phiên và chỉ gửi sự kiện có nghĩa, không truyền từng tọa độ chạm.

## 5. Chuyển toàn bộ cảnh còn lại

1. Home và RoomScene chuyển từ SVG sang phòng 3D. Sảnh, chọn màn và thư mời có mô hình xem trước dùng chung. Các tuyến hash cũ và nút truy cập nhanh vẫn chạy. Tủ yêu thích và bộ đồ đang mặc cập nhật trên phòng chính.
2. Play và Decor dùng cảnh tủ 3D. Giữ 20 màn cũ có số ô mỗi hàng khác nhau, luật nhóm nhiều đáp án, đồ mượn, sticker, tọa độ u/tier, hoàn tác và bố cục đã lưu. Giữ đủ 110 màn Studio, 48 mỹ phẩm và 6 khoang tối đa 144 món. Không lộ đáp án khi chọn. Cho đặt sai rồi sửa. Hiệu ứng nhấc, nghiêng, bóng, hạ và đổi chỗ hoạt động cả lần thứ mười. Tách mã bản sao khỏi mã mẫu.
3. Dress và thư mời dùng công chúa Mây nguyên bản có hình khối, tư thế nghỉ và xương chung. Ánh xạ đủ 40 món với ID hiện có thành mô hình hoặc phụ kiện 3D đúng vị trí. Có mặt sau tóc, nơ, váy, giày, túi. Xử lý giao nhau bằng quy tắc lớp và che phần cơ thể bị phủ. Không để mất đồ nền. Giữ 5 thư mời, phần thưởng và bộ đã lưu. Xoay riêng nhân vật hoặc camera.
4. Market3D và Market chuyển từ góc cố định sang xoay được. Chiếu lại nhãn khi camera di chuyển, gộp nhãn chồng nhau. Chọn đúng mô hình hàng tại quầy và đưa vào giỏ, giữ phương án thẻ lớn cho màn nhỏ. Không thay đổi 30 đề, seed, tuyến đi, thời gian tới nơi, giá, quy cách, ngân sách hay luật hóa đơn hợp lệ đầu tiên thắng. Kiểm tra ở góc đối diện trên hai thiết bị.
5. Album giữ ảnh lịch sử và xuất PNG. Ảnh 3D mới lưu góc chụp, cảnh, tư thế, phiên bản tài sản và trạng thái tại lúc chụp. Có thể mở lại để xoay, vẫn giữ ảnh gốc. Tránh đọc canvas mỗi frame. Nếu đổi định dạng src/engine/save.ts, di chuyển tuần tự từ v1 và v2, kiểm thử nhập/xuất, không làm mất sao, tim, bố cục hay tiến độ.
6. Đưa tài sản mới vào kho có nguồn gốc và quyền sử dụng rõ ràng. Tải cục bộ để npm run lan vẫn chơi được khi mất Internet. Ưu tiên mô hình nguyên bản, dùng chung vật liệu. Không thay các vật phẩm chưa hoàn thiện bằng hình giả rồi báo xong.

## 6. Xác minh và bàn giao

- Kiểm thử tự động chọn vật ở 0°, 45°, 89°, 90°, 135°, 180°, 270°, 359° và sau nhiều vòng. Không chọn xuyên mặt lưng, không rơi món khi thêm ngón, không lẫn chạm mèo với xoay camera. Kiểm tra đổi hướng máy, zoom, di chuyển khoang và tải lại.
- Kiểm thử đường vuốt giống nhau ở 30/60/120 Hz, đảo góc camera, phân biệt má trái/phải, giữ yên, hủy giữa chừng và lặp sự kiện mạng. Kiểm tra hai món cùng mẫu, bản lưu cũ, trang phục, ảnh PNG và toàn bộ luồng LAN.
- Chạy build, unit test, integration, Playwright Chromium và WebKit. Thử iPhone dọc/ngang, iPad chia đôi, máy tính và 2–4 người Wi-Fi thật nếu có. Ghi riêng kết quả mô phỏng và máy thật. Đo 60 giây mỗi cảnh, ít nhất 100 thao tác, thử 144 món, 36 hàng chợ, đổi cảnh 10 lần và chơi 15 phút. Mục tiêu 60 FPS trên máy phù hợp, p95 khung ≤ 20 ms ở 60 Hz, phản hồi tại máy ≤ 50 ms và xác nhận mạng tốt ≤ 100 ms. Theo dõi draw calls, texture, geometry và listener. Máy yếu giảm DPR, bóng, hạt và độ chi tiết trước khi hạ mục tiêu xuống 30 FPS. Không tuyên bố đạt nếu chưa đo.
- Bàn giao ảnh cùng góc trước và sau, video xoay 360° và tương tác, kết quả đo, hướng dẫn chạy, bảng kiểm theo từng cảnh, lỗi còn lại. Nêu rõ phần không chạy được và nguyên nhân. Nếu được phép đẩy mã thì tạo PR riêng, không tự gộp hoặc triển khai lên trang công khai.
