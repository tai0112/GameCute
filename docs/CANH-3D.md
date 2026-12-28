# Cảnh 3D: số đo và bảng kiểm

Đo ngày 28/12/2026 trên máy phát triển Linux, GPU AMD Radeon tích hợp, Chromium không cửa sổ, màn hình 60 Hz. Mọi kích thước iPhone và iPad ở đây là **giả lập**. Chưa đo trên iPhone, iPad thật hay Wi-Fi thật, nên đừng dùng bảng này để kết luận về các máy đó.

## Từng cảnh, tối thiểu 60 giây và 100 thao tác

Mục tiêu: khung hình p95 ≤ 20 ms, phản hồi tại máy p95 ≤ 50 ms. 16,7 ms là mức thấp nhất đo được ở 60 Hz.

| Cảnh | Màn hình | CPU | Khung p95 | Khung chậm hơn 34 ms | Phản hồi p95 | Lượt vẽ |
|---|---|---|---|---|---|---|
| Phòng chính | 1024 × 768 @2 | thường | 16,7 ms | 0/3607 | 32,4 ms | 38 |
| Tủ 72 món | 1024 × 768 @2 | thường | 16,7 ms | 2/3702 | 30,6 ms | 48 |
| Tủ 144 món | 1024 × 768 @2 | thường | 16,7 ms | 0/3792 | 31,3 ms | 48 |
| Tủ 144 món | 390 × 844 @3 | thường | 16,7 ms | 0/3823 | 32,0 ms | 48 |
| Tủ 144 món | 1024 × 768 @2 | giả lập chậm 4 lần | 16,7 ms | 1/5936 | 32,0 ms | 48 |
| Màn 20 | 1024 × 768 @2 | thường | 16,7 ms | 1/3608 | 31,7 ms | 44 |
| Góc trang trí | 1024 × 768 @2 | thường | 16,8 ms | 0/3626 | 31,1 ms | 53 |
| Vuốt ve Mochi | 1024 × 768 @2 | thường | 16,8 ms | 0/4681 | 30,1 ms | 19 |
| Vuốt ve Mochi | 390 × 844 @3 | thường | 16,7 ms | 0/4629 | 30,3 ms | 47 |
| Vuốt ve Mochi | 1024 × 768 @2 | giả lập chậm 4 lần | 16,7 ms | 0/6525 | 32,6 ms | 37 |
| Tủ đồ | 1024 × 768 @2 | thường | 16,7 ms | 0/3622 | 30,8 ms | 24 |
| Ảnh mở lại trong album | 1024 × 768 @2 | thường | 16,7 ms | 0/3623 | 31,1 ms | 24 |

## Đi chợ: 4 người đi liên tục, 36 mặt hàng

| Màn hình | CPU | Thời gian | Khung p95 | Khung chậm hơn 34 ms | Lượt vẽ |
|---|---|---|---|---|---|
| 390 × 844 @3 | thường | 63 giây | 16,7 ms | 0/3750 | 36 |
| 1024 × 768 @2 | thường | 63 giây | 16,8 ms | 0/3766 | 36 |
| 390 × 844 @3 | giả lập chậm 4 lần | 62 giây | 16,7 ms | 1/3713 | 36 |

Ba người còn lại chơi ở chế độ Lưới trên cùng máy để không tranh card đồ họa; máy đang đo vẫn vẽ đủ bốn nhân vật. Bàn chân bám đất đứng yên ở ít nhất một nửa số khung và không trượt khi đi thẳng. Còn khoảng 5% khung, ở lúc rẽ và lúc chuyển chân, bàn chân lết theo thân.

## Chơi liên tục 15 phút

41 vòng, mỗi vòng qua bảy màn hình (287 lần đổi cảnh), xoay, kéo đồ và vuốt Mochi, màn hình 1024 × 768 @2:

- Khung p95 mỗi vòng cao nhất 16,8 ms. Tổng cộng 6/54414 khung chậm hơn 34 ms.
- Bộ nhớ 18 MB, 86 hình khối, 3 ảnh, khoảng 254 bộ nghe sự kiện, một khung vẽ: giữ nguyên từ vòng 6 tới vòng cuối.
- Không có lỗi nào trên trang.

Video: [xoay phòng, xếp đồ, vuốt Mochi](anh/phong-xoay-360.webm), [Mây đi chợ](anh/di-cho.webm).

## Bảng kiểm từng cảnh

| Cảnh | Xoay 360° | Đã thử tự động |
|---|---|---|
| Phòng chính | có | Xoay hai vòng, vào bốn nơi bằng nhãn, mất WebGL thì về phòng phẳng |
| Chọn màn, thư mời | có, ở khung xem trước | Xong 20 màn và một thư mời; quà không nhân đôi |
| Tủ Phòng 3D, 110 màn | có | Chạm món ở 0, 45, 89, 90, 135, 180, 270, 359° và sau nhiều vòng; không chạm xuyên lưng; kéo lại 10 lần; ngón thứ hai và hủy chạm; tải lại |
| Màn theo mẫu | có | Kéo thật, đổi chỗ, hoàn tác, gợi ý, đổi qua lại với Lưới |
| Góc trang trí | có | Đặt tự do, xoay món, dán lưng tủ, hoàn tác, tải lại |
| Tủ đồ | có | 53 món và mọi cách ghép tóc, thân, cài đầu đều vẽ đủ khối |
| Mochi | có | Trán, hai má, cằm; bóng; về đúng góc cũ; cùng đường vuốt ở 30, 60, 120 Hz |
| Album | có, với ảnh 3D mới | Ảnh cũ giữ nguyên; ảnh mới mở lại đúng góc; xuất rồi nhập còn ảnh gốc |
| Sảnh | có | Chọn dáng, đồng bộ dáng, máy cũ không gửi dáng |
| Đi chợ, 30 màn | có | Hai máy nhìn hai góc ngược nhau vẫn cùng ván; chọn đúng quầy ở mọi góc; giỏ sai, sửa, thắng |

## Chưa làm hoặc còn hạn chế

- Chưa thử trên iPhone, iPad, Windows và Wi-Fi thật. Danh sách việc cần thử nằm cuối [WIFI.md](WIFI.md).
- WebKit chạy trên Linux vẽ bằng CPU nên chỉ xác nhận chức năng, không dùng để đo tốc độ.
- Bốn bạn cùng dáng đứng sát nhau trên iPhone dọc vẫn che nhau một phần. Vòng màu, ký hiệu giỏ và mũi tên trên đầu mình giúp phân biệt; phóng to hoặc xoay chợ để nhìn rõ hơn.
- Nhìn chợ từ góc mặc định, lúc đi lên phía trên chỉ thấy lưng nhân vật.
- Mochi trong ván chơi chung chỉ phản ứng ngắn. Chuỗi vuốt ve không đồng bộ sang máy khác.
