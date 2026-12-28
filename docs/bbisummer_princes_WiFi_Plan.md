# bbisummer princes · Chơi chung qua Wi-Fi

Kế hoạch nâng cấp GameCute sau PR #1. Mốc tham chiếu trên main là 38c8ccf. Các số về số người, thời gian và hiệu năng dưới đây là mục tiêu thiết kế, chưa phải kết quả đo.

## 1. Một buổi chơi mẫu

Một người chạy game trên PC Windows trong nhà. Mở trang quản lý trên PC để hiện mã QR có địa chỉ LAN. Bạn A dùng camera iPhone quét mã, chọn **Chơi cùng nhau → Tạo phòng**. Bạn B dùng iPad quét mã phòng trên màn hình A hoặc nhập mã sáu số ở trang game. Hai bạn chọn biệt danh và huy hiệu, chọn cách chơi, bấm Sẵn sàng. Khi cả hai đã tải xong cảnh, Mochi đếm 3–2–1. Sau ván, cả nhóm có thể chơi lại hoặc đổi chủ đề ngay trong phòng.

PC phục vụ trang web và điều phối trận. Một người trên iPhone hoặc iPad vẫn có thể làm chủ phòng. Sau khi cài và build xong, mạng nội bộ hoạt động được khi ngắt Internet, miễn PC vẫn chạy và các thiết bị truy cập được nhau. Không yêu cầu cài app, đăng nhập, tải CDN hay mua máy chủ. Nếu chỉ có hai thiết bị iOS mà không có máy chạy dịch vụ, cần một máy chủ được triển khai sẵn. Đây là phương án mở rộng riêng.

## 2. Ba kiểu chơi cho 2–4 người

| Kiểu chơi | Người chơi làm gì | Điều kiện kết thúc |
|---|---|---|
| Chung một kệ | Mọi người dùng cùng giỏ và kệ. Mỗi món có mã riêng, kể cả khi trùng mẫu. Dấu chân mèo mang màu và ký hiệu của bạn chơi xuất hiện khi họ đặt đồ. | Xếp đủ mục tiêu, cả nhóm thắng. Không tính giờ. |
| Đua xếp kệ | Mỗi người có bản sao độc lập của cùng đề, cùng giỏ và cùng quyền xem mẫu. Xem thanh tiến độ đối thủ. | Ai hoàn thành hợp lệ trước thắng. Các bạn còn lại có 15 giây hoàn thành để xếp hạng. |
| Đua 90 giây | Cùng chuỗi kệ cho mọi người. Qua kệ thì tự chuyển sang kệ kế tiếp. Tính một điểm mỗi món đặt đúng lần đầu. | Hết 90 giây, ai có nhiều điểm nhất thắng. |

- Đua xếp kệ có giới hạn 5 phút. Kết thúc khi mọi người về đích, hết 15 giây sau người đầu tiên hoặc hết 5 phút, tùy mốc nào đến trước. Người chưa xong xếp theo số món hợp lệ. Cùng số món thì đồng hạng. Người về đích trong cùng một nhịp xử lý 50 ms của máy chủ được đồng hạng. Chế độ 90 giây bằng điểm cũng đồng hạng.
- Trong thi đấu, món đúng được khóa và không thể rút ra để tính điểm lại. Sai vị trí thì trả về giỏ, không trừ điểm. Xem mẫu giống nhau, tắt gợi ý tự chỉ ô cho tất cả. Vuốt Mochi, gửi tim và hiệu ứng ăn mừng không ảnh hưởng điểm hay thời gian.
- Chọn một trong 100 màn 3D hiện có hoặc bốc thăm. Phòng thử thách tự chọn số kệ đủ đề. Với tùy chọn Nhỏ/Vừa/Lớn, lọc đề theo sức chứa 24/48/72, không cắt bớt mục tiêu. Chế độ chung một kệ có thêm tùy chọn trang trí tự do không tính điểm, chủ phòng bấm Hoàn tất.
- Giữ nguyên 20 màn 2D, thay đồ công chúa, album và tiến độ cá nhân. Bản đầu tập trung chơi mạng ở phòng 3D. Không ghi chiến thắng mạng vào sao chơi đơn.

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
