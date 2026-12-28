# Chơi chung qua Wi-Fi

Một máy tính trong nhà chạy game. iPhone, iPad cùng Wi-Fi quét mã QR là chơi được, không cần cài app hay đăng nhập. Mỗi phòng có 2 đến 4 bạn.

## Chủ nhà: máy Windows 11

**Chỉ làm lần đầu, cần Internet**

1. Cài Node.js bản LTS từ [nodejs.org](https://nodejs.org), từ phiên bản 22 trở lên.
2. Mở thư mục game trong File Explorer, bấm chuột phải vào chỗ trống, chọn **Open in Terminal**.
3. Chạy `npm install`.

**Mỗi lần chơi**

1. Chạy:

   ```
   npm run lan
   ```

2. Nếu Windows hỏi về tường lửa, chỉ tích **Private networks** (mạng riêng) rồi bấm **Allow**.
3. Trình duyệt mở trang **Mời cả nhà cùng chơi** có mã QR. Cửa sổ lệnh cũng in mã và địa chỉ.
4. Giữ cửa sổ lệnh mở trong lúc chơi. Nhấn `Ctrl+C` để dừng.

Đã chạy `npm run lan` một lần thì lần sau có thể dùng `npm run lan:start` để mở nhanh, không build lại. Sau khi cài xong, cả hai lệnh đều chạy được khi ngắt Internet, miễn là Wi-Fi trong nhà vẫn bật.

## Khách: iPhone và iPad

1. Vào cùng Wi-Fi với máy tính.
2. Mở ứng dụng **Camera**, đưa vào mã QR, chạm đường dẫn hiện ra để mở Safari. Trang game không xin quyền camera.
3. Chọn **Chơi cùng nhau**. Một bạn bấm **Tạo phòng**; bạn này có thể dùng iPhone hoặc iPad.
4. Các bạn khác quét mã trên màn hình của bạn đó, hoặc nhập mã sáu số.
5. Mọi người bấm **Sẵn sàng**. Các máy tải xong thì đếm 3, 2, 1.

Không quét được thì gõ địa chỉ in dưới mã QR vào Safari, gồm cả `http://` và số cổng, ví dụ `http://192.168.1.20:4319/`.

## Cách chơi

| Kiểu | Luật |
|---|---|
| Chung một kệ | Chung giỏ, chung tủ, không tính giờ. Ai cũng bấm Kiểm tra được. Đúng hết là cả nhóm thắng. |
| Trang trí tự do | Chung một tủ 24, 48, 72, 96 hoặc 144 ô. Đặt, đổi chỗ, cất đồ. Chủ phòng bấm Hoàn tất. |
| Đua xếp kệ | Mỗi người một tủ, cùng đề. Xếp xong thì bấm Kiểm tra; đúng hết mới về đích. Người đầu tiên mở 15 giây cuối. Tối đa 5 phút. |
| Đua 90 giây | Cùng chuỗi kệ. Mỗi ô đang đúng được một điểm, cộng điểm các kệ đã chốt. Kiểm tra đúng thì sang kệ mới. |
| Đi chợ | Mua đúng danh sách, vừa đủ tiền. Ai có hóa đơn đúng đầu tiên thì thắng. Tối đa 5 phút. |

Ở sảnh, mỗi bạn chọn một dáng cho Mây: Dâu sữa, Thỏ bạc hà, Công chúa sao hoặc bộ đang mặc. Chọn trùng nhau vẫn phân biệt được nhờ màu vòng dưới chân và ký hiệu trên giỏ. Mỗi người tự xoay góc nhìn của mình, không ảnh hưởng máy khác.

Xếp sai vẫn đặt được và sửa được. **Kiểm tra** chỉ báo tổng số đúng và số còn sai hoặc thiếu, không chỉ vị trí. Khi đua, mọi người xem được mẫu nhưng không có Gợi ý; thanh tiến độ chỉ đếm số món đã đặt, không nói đúng hay sai. Hoàn tác không đè lên thay đổi mới của bạn khác. Kết quả chỉ giữ trong phòng, không ghi vào tiến độ cá nhân.

### Đi chợ cùng Mochi

1. Mọi người nhận cùng danh sách và cùng số tiền, xuất phát ở cửa.
2. Chạm một khu hoặc chính quầy trong chợ để đi tới. Kéo nền để xoay chợ. Tới nơi thì quầy hàng mở ra, tối đa 6 món.
3. Chạm món để lấy một đơn vị. Bấm **−** để trả lại, ở đâu cũng trả được. Hàng của ai người nấy lấy, không sợ hết.
4. Đọc kỹ tên và quy cách: sữa dâu 180 ml khác sữa dâu 250 ml. Lấy sai vẫn bị tính tiền nhưng không tăng tiến độ.
5. Bấm **Về quầy**, đi tới nơi rồi bấm **Thanh toán**. Sai thì game nói lý do và giữ nguyên giỏ để sửa.

Tới quầy trước mà giỏ chưa đúng thì không giữ được chỗ. Mỗi ván hàng được xáo lại trong từng khu. Có 30 màn: 1–10 Chợ nhỏ, 11–20 Chợ phố, 21–30 Siêu thị. Nút **2D | 3D** đổi giữa bản đồ vẽ và cảnh 3D của riêng máy đó; **Trợ năng → Lưới** chỉ còn các nút chọn khu, thời gian đi vẫn như nhau.

Mất mạng hoặc khóa máy thì ghế được giữ 30 giây, còn đồng hồ thi đấu vẫn chạy. Quá 30 giây là rời ván; nếu đó là chủ phòng thì quyền chuyển cho bạn đã kết nối lâu nhất.

## Khi không vào được

**Máy khác báo không mở được trang**

- Kiểm tra hai máy cùng tên Wi-Fi. Wi-Fi khách (Guest) thường chặn các máy thấy nhau, nên hãy dùng Wi-Fi chính. Một số Wi-Fi quán, trường học hoặc công ty cũng chặn như vậy.
- Thử mở địa chỉ đó ngay trên máy tính. Mở được trên máy tính mà không mở được trên điện thoại thì thường do tường lửa hoặc Wi-Fi.

**Tường lửa Windows**

- Vào **Settings → Network & internet → Wi-Fi → tên mạng**, chọn **Private network** nếu đây là Wi-Fi nhà bạn.
- Vào **Windows Security → Firewall & network protection → Allow an app through firewall**, tìm **Node.js JavaScript Runtime** và tích cột **Private**.
- Không cần tắt tường lửa, cũng không cần mở cổng trên router.

**Mã QR có địa chỉ sai**

Máy có VPN, WSL, Docker hoặc máy ảo sẽ có nhiều địa chỉ. Game xếp Wi-Fi lên đầu, VPN và mạng ảo xuống cuối. Nếu vẫn sai, chọn địa chỉ khác ở trang **Mời cả nhà cùng chơi**, hoặc chỉ định luôn:

```
npm run lan:start -- --ip 192.168.1.20
```

Xem địa chỉ Wi-Fi bằng lệnh `ipconfig`, ở mục **Wireless LAN adapter Wi-Fi**, dòng **IPv4 Address**.

**VPN**: tắt VPN và iCloud Private Relay trên điện thoại nếu trang không mở. VPN trên máy tính đôi khi cũng chặn máy trong nhà.

**Cổng bị chiếm**: game dùng cổng 4319. Cổng này bận thì game tự thử các cổng kế tiếp và in đúng địa chỉ mới. Muốn tự chọn: `npm run lan:start -- --port 5000`.

**Đang chơi thì mất hết**: máy tính có thể đã ngủ. Vào **Settings → System → Power** và để máy không ngủ trong lúc chơi. Phòng nằm trong bộ nhớ của máy tính, nên tắt cửa sổ lệnh là mất phòng.

**Báo khác phiên bản**: tải lại trang trên máy đó.

## An toàn

Chỉ dùng trong Wi-Fi nhà mà bạn tin tưởng. Kết nối trong nhà dùng `http`, không mã hóa. Dịch vụ chỉ phục vụ tệp của game, không tự mở ra Internet. Mã QR chỉ chứa địa chỉ và mã phòng, không chứa khóa ghế của ai.

Tiến độ chơi đơn gắn với từng địa chỉ trang. Tiến độ ở trang bạn chơi trước đây không tự hiện ở địa chỉ Wi-Fi; dùng **Cài đặt → Xuất bản lưu** và **Nhập bản lưu** để chuyển.

## Số đo

Hai bảng dưới đo trên bản trước khi có cảnh 3D xoay 360°. Số đo khung hình mới nằm ở [CANH-3D.md](CANH-3D.md); thời gian máy chủ xác nhận chưa đo lại.

Đo ngày 28/12/2026 trên máy phát triển Linux, GPU AMD Radeon tích hợp, Chromium. Một trình duyệt chơi thật, ba kết nối khác thao tác cùng lúc. Máy chủ và trình duyệt ở cùng một máy nên thời gian xác nhận **chưa gồm độ trễ Wi-Fi**.

| 4 người | Màn hình | CPU | Khung p95 khi kéo liên tục | Khung p95 khi chuyển khoang | Khung chậm hơn 34 ms | Phản hồi trên máy p95 | Máy chủ xác nhận p95 |
|---|---|---|---|---|---|---|---|
| Mục tiêu | | | ≤ 20 ms | ≤ 20 ms | | ≤ 50 ms | ≤ 100 ms |
| 72 món | 1180 × 746 @2 | thường | 16,8 ms | 16,7 ms | 0 | 31 ms | 18 ms |
| 96 món | 1180 × 746 @2 | thường | 16,7 ms | 16,7 ms | 0 | 31 ms | 17 ms |
| 144 món | 1180 × 746 @2 | thường | 16,8 ms | 16,8 ms | 0 | 31 ms | 19 ms |
| 144 món | 1180 × 746 @2 | giả lập chậm 4 lần | 16,8 ms | 16,7 ms | 0 | 27 ms | 78 ms |
| 144 món | 390 × 664 @3 | thường | 16,8 ms | 16,7 ms | 0 | 31 ms | 18 ms |

Phản hồi và xác nhận ở bảng trên chỉ có 4 lần đo mỗi dòng. Màn hình thử chạy 60 Hz nên 16,7 ms là mức thấp nhất đo được.

Đi chợ, 4 người, 36 mặt hàng, 390 × 664 @3, có xoay màn hình giữa ván:

| | 10 ván liền, CPU thường | 2 ván, CPU giả lập chậm 4 lần |
|---|---|---|
| Khung p95 | 16,7 ms | 16,8 ms |
| Khung chậm hơn 34 ms | 0/6184 | 0/1223 |
| Phản hồi p95 | 31 ms (120 lần) | 29 ms (24 lần) |
| Máy chủ xác nhận p95 | 16 ms | 18 ms |
| Sơ đồ khác nhau | 10/10 | 2/2 |

Qua 10 ván, số hình học (17), texture (0) và lượt vẽ (36) không tăng. Không có lần đồng bộ lại nào. Phòng chợ có kiểm thử riêng cho việc mất kết nối rồi quay lại giữa đường.

**Chưa đo trên iPhone, iPad thật, trên Wi-Fi thật hay trên Windows.** Không dùng bảng trên để kết luận về các máy đó.

## Checklist thử trên máy thật

Trong ván, bấm **⋯** để xem số đo và sao chép. Ghi lại cho từng máy:

- Model, phiên bản iOS hoặc iPadOS, chế độ tiết kiệm pin bật hay tắt, số người, số món.
- p50 và p95 khung hình, phản hồi, xác nhận; số khung chậm; số lần đồng bộ lại.

Các bước:

- [ ] Quét QR bằng Camera, mở được bằng Safari trên iPhone và iPad.
- [ ] Rút Internet khỏi router, giữ Wi-Fi: tạo phòng, vào phòng và chơi bình thường.
- [ ] Kéo đồ và chạm để đặt trên iPhone dọc, iPad ngang. Cuộn giỏ không làm trang trượt.
- [ ] Kéo nền để xoay đủ vòng, hai ngón để dời và phóng, chạm hai lần để phóng nhanh. Vuốt trán, hai má và cằm Mochi. Xoay máy giữa lúc kéo: món về chỗ cũ, không kẹt.
- [ ] Giữ món sát mép tủ khoảng nửa giây: sang khoang bên cạnh, thả đúng chỗ.
- [ ] Đi chợ: khóa máy giữa đường rồi mở lại, giỏ và hành trình còn nguyên.
- [ ] iPad Split View một nửa và một phần ba.
- [ ] Gõ biệt danh và mã phòng: trang không tự phóng to, bàn phím không che nút.
- [ ] Khóa máy 10 giây rồi mở: vào lại đúng ván. Khóa 40 giây: báo đã rời ván.
- [ ] Có nhạc và tiếng sau lần chạm đầu tiên, kể cả sau khi khóa máy.
- [ ] Chơi liền 15 phút, 10 ván, tủ 144 ô, 4 người: không nóng bất thường, không giật dần.
- [ ] `npm run lan` trên Windows 11, kể cả khi bật WSL hoặc VPN.
