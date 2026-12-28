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
| Chung một kệ | Chung giỏ, chung kệ, không tính giờ. Xếp đủ là cả nhóm thắng. |
| Trang trí tự do | Chung một phòng 24, 48 hoặc 72 ô. Đặt, đổi chỗ, cất đồ. Chủ phòng bấm Hoàn tất. |
| Đua xếp kệ | Mỗi người một bàn, cùng đề. Người đầu về đích mở 15 giây cuối cho các bạn còn lại. Tối đa 5 phút. |
| Đua 90 giây | Cùng chuỗi kệ, mỗi món đúng được một điểm. Đầy kệ thì sang kệ mới. |

Khi đua, xếp sai thì món về giỏ và không trừ điểm. Mọi người đều xem được mẫu, không ai có gợi ý tự chỉ ô. Kết quả chỉ giữ trong phòng, không ghi vào tiến độ cá nhân.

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

Đo ngày 28/12/2026 trên máy phát triển Linux, GPU AMD Radeon tích hợp, Chromium, màn hình 1180 × 746 @2. Một người kéo đồ liên tục ở 72 ô, ba kết nối khác đổi chỗ đồ cùng lúc. Máy chủ và trình duyệt ở cùng một máy nên thời gian xác nhận **chưa gồm độ trễ Wi-Fi**.

| | Mục tiêu | CPU bình thường | CPU giả lập chậm 4 lần |
|---|---|---|---|
| Khoảng cách khung, p95 | ≤ 20 ms | 16,8 ms | 16,8 ms |
| Khung chậm hơn 34 ms | | 0/1509 | 9/2043 |
| Phản hồi trên máy, p95 | ≤ 50 ms | 31 ms | 35 ms |
| Máy chủ xác nhận, p95 | ≤ 100 ms | 20 ms | 91 ms |

Phản hồi và xác nhận chỉ có 12 lần đo mỗi cột. Chạy 10 ván liền với 4 trình duyệt: số hình học, texture và ngữ cảnh WebGL không tăng, không có lần đồng bộ lại nào.

**Chưa đo trên iPhone, iPad thật, trên Wi-Fi thật hay trên Windows.** Không dùng bảng trên để kết luận về các máy đó.

## Checklist thử trên máy thật

Trong ván, bấm **⋯** để xem số đo và sao chép. Ghi lại cho từng máy:

- Model, phiên bản iOS hoặc iPadOS, chế độ tiết kiệm pin bật hay tắt, số người, số món.
- p50 và p95 khung hình, phản hồi, xác nhận; số khung chậm; số lần đồng bộ lại.

Các bước:

- [ ] Quét QR bằng Camera, mở được bằng Safari trên iPhone và iPad.
- [ ] Rút Internet khỏi router, giữ Wi-Fi: tạo phòng, vào phòng và chơi bình thường.
- [ ] Kéo đồ và chạm để đặt trên iPhone dọc, iPad ngang. Cuộn giỏ không làm trang trượt.
- [ ] Đặt hai ngón tay lên màn hình, xoay máy giữa lúc kéo: món về giỏ, không kẹt.
- [ ] iPad Split View một nửa và một phần ba.
- [ ] Gõ biệt danh và mã phòng: trang không tự phóng to, bàn phím không che nút.
- [ ] Khóa máy 10 giây rồi mở: vào lại đúng ván. Khóa 40 giây: báo đã rời ván.
- [ ] Có nhạc và tiếng sau lần chạm đầu tiên, kể cả sau khi khóa máy.
- [ ] Chơi liền 15 phút, 10 ván, phòng 72 ô, 4 người: không nóng bất thường, không giật dần.
- [ ] `npm run lan` trên Windows 11, kể cả khi bật WSL hoặc VPN.
