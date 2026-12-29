# 120 màn nâng cao, 111–230

Phòng 3D có 230 màn, chia thành 23 chương; cả game có 280 màn. Dữ liệu ở [advanced.ts](../src/data/advanced.ts), danh sách chương ở [chapters.ts](../src/data/chapters.ts). Đáp án mẫu từng màn: [120-DAP-AN.md](120-DAP-AN.md).

![Màn 111 đến 150, xếp theo đáp án mẫu](anh/man-111-150.jpg)
![Màn 151 đến 190](anh/man-151-190.jpg)
![Màn 191 đến 230](anh/man-191-230.jpg)

## Cùng một màn ở 2D và 3D

![Màn 220 đang xếp dở, 2D bên trái và 3D bên phải](anh/man-220-2d-3d.jpg)

Bảng Luật mở đúng khoang đang xem. Dưới đây là khoang Nơ và khoang Thỏ của màn 220 trên khung 390 × 664.

![Luật ở hai khoang](anh/man-220-luat-hai-khoang.jpg)

Phim đổi 2D và 3D giữa ván: [doi-2d-3d-man-220.webm](anh/doi-2d-3d-man-220.webm).

## Cách chơi

- **Vào màn:** mở menu ⋯ rồi bấm **Chọn chương**, hoặc chọn thẳng ở danh sách màn. Màn nào cũng vào được ngay.
- **Luật:** mỗi màn ghi mục tiêu, bắt đầu từ đâu, ví dụ, luật từng khoang và từng tầng, và khi nào thắng. Tủ từ 3 khoang có thêm tóm tắt và nút tới thẳng từng khoang.
- **Tủ nhiều khoang:** khoang đã kiểm tra đúng ghi “✓ xong”. Tủ từ 4 khoang có nút **Chưa xong**, đưa tới khoang và tầng còn thiếu.
- **Máy thấp:** bấm số tầng trên bảng Mẫu thì cảnh đưa tầng đó vào khung, ở cả 2D và 3D.

## Phần thưởng

Xong đủ 10 màn của một chương mới thì kệ trong phòng của Mây có thêm một kỷ vật, mã 401–412. Phòng đầy đủ có 172 món: 160 món cũ và 12 kỷ vật. Kỷ vật tính lại từ danh sách sao, nên chơi lại hay tải lại không nhận thêm. Mã đi chợ 301–330 và mọi quà cũ giữ nguyên.

## Quyết định đã chọn

- Kỷ vật theo chương, không phải mỗi màn một món, vì phòng không đủ chỗ cho thêm 120 món.
- Hai màn 229 và 230 dùng đủ 144 ô, trong đó 3 ô bày sẵn. Các màn khác nằm trong khoảng số món của kế hoạch; màn mở chương được nhỏ hơn.
- Màn 179 dùng vài món bày sẵn làm mốc, thay cho kiểu “sửa bố cục có sẵn”.
- Màn 210 và 228 dùng gần hết 48 mẫu, nên một phần món dư là bản sao của món đã có trong tủ.
- Bốc thăm ngẫu nhiên trong phòng chơi chung chỉ lấy màn 1–110. Muốn chơi màn nâng cao thì chủ phòng tự chọn. Đua 90 giây bắt đầu từ màn nâng cao thì các kệ sau cũng là màn nâng cao.
- Mã đề cũ vẫn là 1001–1110. 110 đề đang có không đổi món nào; [advanced.test.ts](../tests/advanced.test.ts) so từng đề với dấu đã lưu.

## Kết quả kiểm tra

**Từng màn, đủ 120 màn:** có lời giải; ít nhất một bàn sai bị từ chối; đổi chỗ hai món cùng phiếu được chấp nhận; món dư không cản thắng; lời luật, mặt mẫu, chiều soi và tổng phiếu khớp luật chấm; không trùng bố cục với màn khác, kể cả khi chỉ đổi màu, loại hoặc nắp. Trên trình duyệt, cả 120 màn mở được ở 2D, và mẫu không tràn khung ở cỡ máy tính và điện thoại.

**Chơi thử tự động trên trình duyệt:** 110 → 111, 220 → 221, đặt món cuối màn 230, tải lại giữa ván, đổi khoang và đổi 2D/3D, chơi lại, bản lưu cũ, quà cũ và mới, lọc màn theo cỡ phòng, hai máy khác chế độ cùng chơi màn 126.

**144 món trên tủ,** đo khi chuyển lần lượt qua sáu khoang:

| Máy | Hình | Mở màn 230 | Mỗi khung hình: giữa / 95% / lâu nhất |
|---|---|---|---|
| Máy tính, card đồ họa thật | 2D | 0,9 giây | 16,7 / 16,8 / 17 ms |
| Máy tính, card đồ họa thật | 3D | 0,8 giây | 16,7 / 16,7 / 17 ms |
| Điện thoại mô phỏng, CPU chậm 4 lần | 2D | 0,8 giây | 16,7 / 33,3 / 67 ms |
| Điện thoại mô phỏng, CPU chậm 4 lần | 3D | 1,0 giây | 16,7 / 16,7 / 17 ms |

**Chưa kiểm chứng:** chưa thử trên iPhone, iPad hay Android thật. Cử chỉ chạm là mô phỏng trong Chromium; phần chơi mạng chạy thêm trên WebKit. Chưa có người chơi tay đủ 120 màn để đánh giá độ khó.

## Danh sách

### 111–120 · Tiệm Nơ Đôi · Khó

Khách của tiệm lúc nào cũng đi hai người. Mỗi món phải tìm được bạn của mình. Đủ 10 màn thì có thêm **chiếc nơ đôi**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 111 | Hai chiếc nơ đầu tiên | 1 | 8 | 8 | 0 | 8 | 0 | Hai ô cùng chữ đội cùng kiểu nắp. Màu và loại tùy bạn. |
| 112 | Đôi nào cũng hợp màu | 1 | 14 | 14 | 0 | 14 | 0 | Hai ô cùng chữ thì cùng màu. Có cặp nằm ở hai tầng khác nhau. |
| 113 | Hai đầu khay gặp nhau | 1 | 18 | 18 | 0 | 18 | 0 | Hai ô ngoài cùng của mỗi tầng là một cặp cùng loại. Bốn ô giữa theo màu trên mẫu. |
| 114 | Nửa bên kia của chiếc nơ | 1 | 18 | 12 | 6 | 12 | 0 | Hai tầng đầu có món bày sẵn làm mẫu nắp. Tầng cuối dùng lại các chữ đó. |
| 115 | Cặp nơ hai màu | 1 | 14 | 14 | 0 | 14 | 0 | Ô ghi chữ và màu. Hai món cùng chữ thì cùng nắp, còn màu theo từng ô. |
| 116 | Cùng bộ, khác tầng | 1 | 12 | 12 | 0 | 12 | 0 | Các ô cùng chữ thì cùng bộ. Hai tầng đầu không trùng loại, tầng cuối không trùng màu. |
| 117 | Đường chéo của đôi nơ | 1 | 16 | 16 | 0 | 16 | 0 | Các ô cùng chữ cùng loại, nằm chéo nhau giữa các tầng. |
| 118 | Đôi y hệt | 1 | 10 | 10 | 0 | 14 | 4 | Hai món cùng chữ phải giống nhau cả loại lẫn màu. Món lẻ đôi để lại giỏ. |
| 119 | Ảnh trên, nơ dưới | 1 | 15 | 15 | 0 | 15 | 0 | Tầng 1 đúng từng món như ảnh. Tầng 2 và 3 dùng chung các chữ. |
| 120 | Hai cánh, hai luật | 2 | 24 | 24 | 0 | 24 | 0 | **Nơ:** Chữ ở khoang này nói về nắp. **Tim:** Chữ ở khoang này nói về loại. Tầng cuối chọn một màu cho cả tầng. |

### 121–130 · Hồ Gương · Khó

Mặt hồ lặng như gương. Trên bờ có gì, dưới nước có nấy. Đủ 10 màn thì có thêm **chiếc gương hồ**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 121 | Mặt hồ soi màu | 1 | 10 | 10 | 0 | 10 | 0 | Tầng 2 đảo trái phải so với tầng 1. Chỉ cần cùng màu. |
| 122 | Nước đứng yên | 1 | 12 | 12 | 0 | 12 | 0 | Ô nào thẳng ô nấy. Tầng 2 còn cần hai món cạnh nhau khác màu. |
| 123 | Gợn sóng hai lần | 1 | 15 | 15 | 0 | 15 | 0 | Tầng 2 chép màu, tầng 3 soi gương màu. |
| 124 | Bóng nắp dưới nước | 1 | 15 | 15 | 0 | 15 | 0 | Đọc kỹ: tầng 2 chỉ nhìn nắp, tầng 3 chỉ nhìn màu. |
| 125 | Tầng giữa là chìa khóa | 1 | 15 | 15 | 0 | 15 | 0 | Tầng 1 theo màu. Tầng 3 soi gương tầng 2, không liên quan tới tầng 1. |
| 126 | Hai bờ soi nhau | 2 | 16 | 16 | 0 | 16 | 0 | **Nơ:** Mỗi ô một màu, loại nào cũng được. **Tim:** Mỗi tầng soi tầng cùng số bên khoang Nơ, so từ ngoài vào trong. |
| 127 | Chép sang bờ bên kia | 3 | 24 | 24 | 0 | 24 | 0 | **Nơ:** Tầng 1 ghép cặp nắp, tầng 2 theo màu. **Tim:** Mỗi ô một loại, màu nào cũng được. **Thỏ:** Ô nào chép ô mang cùng số bên khoang Tim, không đảo chiều. |
| 128 | Cùng nhịp, thêm màu | 2 | 16 | 16 | 0 | 16 | 0 | **Nơ:** Mỗi ô một loại. **Tim:** Chép loại theo số ô. Ô có thêm ký hiệu màu thì phải đúng cả hai. |
| 129 | Nguồn nước ba tầng | 1 | 15 | 15 | 0 | 15 | 0 | Tầng 1 không trùng màu. Tầng 2 chép màu, tầng 3 soi gương màu. |
| 130 | Hồ Gương đêm rằm | 3 | 32 | 32 | 0 | 32 | 0 | **Nơ:** Đúng từng món như ảnh. **Tim:** Tầng 1 chép màu, tầng 2 chép nắp, tầng 3 ghép cặp loại. **Thỏ:** Tầng 1 soi màu khoang Tim, tầng 2 soi loại khoang Nơ, tầng 3 thấp tới cao. |

### 131–140 · Tháp Men · Khó

Tháp men xây từng bậc. Món thấp đứng trước, món cao đứng sau. Đủ 10 màn thì có thêm **ngọn tháp men**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 131 | Bậc thang sứ | 1 | 9 | 9 | 0 | 9 | 0 | Đi từ trái sang phải thì không được thấp xuống. |
| 132 | Đi xuống bậc thang | 1 | 9 | 9 | 0 | 9 | 0 | Đi từ trái sang phải thì không được cao lên. |
| 133 | Lên rồi xuống | 1 | 14 | 14 | 0 | 14 | 0 | Mỗi tầng một chiều, luôn đọc từ trái sang phải. |
| 134 | Hai đầu đã biết | 1 | 14 | 14 | 0 | 14 | 0 | Ô có hình loại thì phải đúng loại. Ô còn lại chỉ cần giữ thứ tự cao thấp. |
| 135 | Đôi bạn cùng cỡ | 1 | 12 | 12 | 0 | 12 | 0 | Chữ nói về cỡ thấp, vừa, cao. Tầng cuối xếp thấp đến cao. |
| 136 | Khay giữa vừa vặn | 1 | 10 | 10 | 0 | 14 | 4 | Tầng 1 toàn món cao, tầng 2 cỡ vừa, tầng 3 thấp. |
| 137 | Mốc trên bậc thang | 1 | 15 | 9 | 6 | 9 | 0 | Tầng 1 và 2 đi lên, tầng 3 đi xuống. Món mốc giữ nguyên chỗ. |
| 138 | Bậc thang so màu | 1 | 15 | 15 | 0 | 15 | 0 | Từ trái sang phải: thấp → vừa → cao, và cạnh nhau khác màu. |
| 139 | Một tầng leo, một tầng bằng | 1 | 12 | 12 | 0 | 12 | 0 | Tầng bằng: cả tầng cùng cỡ, không món nào trùng loại. |
| 140 | Đỉnh Tháp Men | 1 | 18 | 15 | 3 | 15 | 0 | Tầng 1 đi lên quanh ba mốc. Tầng 2 đi xuống, cạnh nhau khác màu. Tầng 3 ghép cặp nắp. |

### 141–150 · Tủ Ánh Sắc · Khó

Đèn bật lên là cả tủ đổi màu. Mình xếp màu cho thật khéo nhé. Đủ 10 màn thì có thêm **chiếc đèn ánh sắc**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 141 | Mỗi tầng một ánh đèn | 1 | 9 | 9 | 0 | 9 | 0 | Màu nào cũng được, miễn cả tầng giống nhau. |
| 142 | Cầu vồng đủ màu | 1 | 11 | 11 | 0 | 11 | 0 | So một món với mọi món cùng tầng. |
| 143 | Đèn nháy không liền màu | 1 | 14 | 14 | 0 | 14 | 0 | Món cách nhau một ô được trùng màu. |
| 144 | Ba khối ánh sáng | 1 | 12 | 12 | 0 | 12 | 0 | Mỗi nhãn phủ hai ô. Đúng món trong nhãn, thứ tự tùy bạn. |
| 145 | Hồng kem đan nhau | 1 | 12 | 12 | 0 | 12 | 0 | Mỗi ô có cả hình loại và màu. |
| 146 | Cùng màu, khác mũ | 1 | 12 | 12 | 0 | 12 | 0 | Tầng 2 soi gương màu, tầng 3 chép thẳng màu. Ô có nhãn nắp phải đúng thêm nắp đó. |
| 147 | Màu đầu gọi màu cuối | 1 | 15 | 15 | 0 | 15 | 0 | Tầng 2 là việc riêng, có hình loại ở hai đầu. |
| 148 | Khác loại mà chẳng đụng màu | 1 | 14 | 14 | 0 | 14 | 0 | Loại thì so cả tầng, màu thì chỉ so hai món sát nhau. Tầng 3 so cả tầng cho cả hai. |
| 149 | Mật mã ký hiệu | 1 | 12 | 12 | 0 | 12 | 0 | ♥ hồng, ● đỏ dâu, ★ tím, ◆ kem, ▲ bạc hà, ■ nâu bánh. |
| 150 | Tủ Ánh Sắc bừng sáng | 2 | 29 | 29 | 0 | 29 | 0 | **Nơ:** Hai tầng đầu đúng màu từng ô, tầng 3 đúng ảnh. **Tim:** Hai tầng đầu lấy đủ màu trên phiếu. Tầng 2 còn phải tách màu, tầng 3 không trùng màu. |

### 151–160 · Quầy Phiếu Đặt Hàng · Rất khó

Phiếu đặt hàng gửi về tới tấp. Đếm đủ từng dòng rồi hãy giao. Đủ 10 màn thì có thêm **chiếc chuông quầy**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 151 | Phiếu đầu tiên | 1 | 10 | 10 | 0 | 10 | 0 | Đếm đủ từng dòng của phiếu. |
| 152 | Một phiếu, hai tầng | 1 | 18 | 18 | 0 | 18 | 0 | Tầng 1 và 2 cộng lại mới đủ phiếu. Món ở trên hay ở dưới đều được. |
| 153 | Hai khách, hai phiếu | 2 | 18 | 18 | 0 | 18 | 0 | **Nơ:** Tầng 1 theo phiếu, tầng 2 theo màu. **Tim:** Tầng 1 theo phiếu khác, tầng 2 theo màu. |
| 154 | Đúng loại, đúng màu | 1 | 18 | 18 | 0 | 18 | 0 | Mỗi tầng một phiếu riêng. Trong tầng, thứ tự tùy bạn. |
| 155 | Một món hợp nhiều dòng | 1 | 18 | 18 | 0 | 18 | 0 | Mỗi món chỉ lấp một dòng. Mỗi tầng một phiếu riêng. |
| 156 | Hai phiếu cùng cần son | 2 | 18 | 18 | 0 | 18 | 0 | **Nơ:** Hai tầng chung một phiếu. **Tim:** Hai tầng chung một phiếu. |
| 157 | Phiếu đã có người đặt | 2 | 30 | 23 | 7 | 23 | 0 | **Nơ:** Tầng 1 và 2 chung một phiếu. Tầng 3 có phiếu riêng, đã có hai món. **Tim:** Tầng 1 theo phiếu, tầng 2 ghép cặp màu. |
| 158 | Ảnh trên, phiếu dưới | 1 | 18 | 18 | 0 | 18 | 0 | Tầng 2 và 3 cộng lại mới đủ phiếu. |
| 159 | Đủ phiếu thì dừng | 2 | 23 | 23 | 0 | 29 | 6 | **Nơ:** Tầng 1 và 2 chung phiếu. Tầng 3 không trùng màu. **Tim:** Tầng 1 một phiếu, tầng 2 ghép cặp nắp. |
| 160 | Ba phiếu giờ cao điểm | 3 | 40 | 40 | 0 | 44 | 4 | **Nơ:** Tầng 1 và 2 chung phiếu. Tầng 3 theo màu. **Tim:** Tầng 1 theo phiếu. Tầng 2 soi màu tầng 3 khoang Nơ. **Thỏ:** Tầng 1 đúng cả loại và màu. Tầng 2 ghép cặp nắp, tầng 3 thấp đến cao. |

### 161–170 · Vali Bí Mật · Rất khó

Vali có hạn mà đồ thì nhiều. Chỉ mang món khớp với dấu hiệu thôi. Đủ 10 màn thì có thêm **chiếc khóa vali**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 161 | Tám món cho chuyến đi | 1 | 8 | 8 | 0 | 12 | 4 | Tầng 1 đúng loại và màu, tầng 2 đúng nắp. |
| 162 | Cùng màu mà không phải | 1 | 18 | 18 | 0 | 24 | 6 | Mỗi ô hai dấu hiệu. Món chỉ đúng màu là món gây nhầm. |
| 163 | Đúng mũ mới cho vào | 1 | 18 | 18 | 0 | 24 | 6 | Mỗi ô cần đúng kiểu nắp và đúng màu. |
| 164 | Bóng nào của vali nào | 2 | 18 | 18 | 0 | 23 | 5 | **Nơ:** So dáng thân và nắp. Không cần đoán màu. **Tim:** So dáng thân và nắp như bên kia. |
| 165 | Vừa loại vừa cỡ | 1 | 18 | 18 | 0 | 23 | 5 | Đọc hình loại rồi đọc vạch cỡ. |
| 166 | Một bên kỹ, một bên thoải mái | 2 | 18 | 18 | 0 | 22 | 4 | **Nơ:** Đúng từng món. **Tim:** Tầng 1 đủ loại, tầng 2 đủ màu. Thứ tự tùy bạn. |
| 167 | Hai phiếu một vali | 2 | 18 | 18 | 0 | 24 | 6 | **Nơ:** Hai tầng chung một phiếu. **Tim:** Hai tầng chung một phiếu. |
| 168 | Để dành món quý | 1 | 18 | 18 | 0 | 21 | 3 | Ô có hai dấu hiệu kén hơn ô một dấu hiệu. |
| 169 | Đồ mượn, đồ của mình | 2 | 18 | 18 | 0 | 23 | 5 | **Nơ:** Mỗi ô đúng loại và đúng màu. **Tim:** Mỗi ô chỉ có một tiêu chí: cỡ hoặc bộ. |
| 170 | Khóa vali Bí Mật | 3 | 30 | 30 | 0 | 38 | 8 | **Nơ:** Tầng 1 đoán theo bóng, tầng 2 chép nắp. **Tim:** Hai tầng chung một phiếu. **Thỏ:** Tầng 1 loại và màu, tầng 2 thấp đến cao, tầng 3 cặp màu. |

### 171–180 · Vườn Ngăn Kéo · Rất khó

Mỗi ngăn kéo là một luống vườn nhỏ, có tấm nhãn riêng. Đủ 10 màn thì có thêm **chậu hoa ngăn kéo**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 171 | Mỗi ngăn một bộ sưu tập | 1 | 10 | 10 | 0 | 10 | 0 | Đúng bộ, và không trùng loại trong ngăn. |
| 172 | Chai cao, hộp thấp | 2 | 18 | 18 | 0 | 18 | 0 | **Nơ:** Tầng 1 chai cao đúng màu. Tầng 2 hộp thấp, năm màu khác nhau. **Tim:** Tầng 1 hộp thấp đúng màu. Tầng 2 chai cao, năm loại khác nhau. |
| 173 | Gương bày sẵn, ngăn còn trống | 1 | 24 | 18 | 6 | 18 | 0 | Tầng 2 chép loại, tầng 3 soi gương loại, tầng 4 đủ sáu màu. |
| 174 | Khay nào nhóm nấy | 1 | 18 | 18 | 0 | 18 | 0 | Không đem món của khay này sang khay khác. |
| 175 | Chìa khóa ở ngăn đầu | 1 | 19 | 19 | 0 | 19 | 0 | Tầng 2 chép màu tầng 1, thêm loại ở ô có hình. Tầng 3 soi loại tầng 2. |
| 176 | Chung màu, khác cách chọn | 2 | 18 | 18 | 0 | 18 | 0 | **Nơ:** Mỗi tầng một màu, không trùng loại. **Tim:** Hai ô cùng chữ thì cùng loại, màu theo từng ô. |
| 177 | Nhóm trước, cao sau | 1 | 18 | 18 | 0 | 18 | 0 | Cả ba tầng đều thấp đến cao từ trái sang phải. |
| 178 | Ngăn nắp và ngăn phiếu | 2 | 18 | 18 | 0 | 18 | 0 | **Nơ:** Mỗi ô một kiểu nắp. **Tim:** Hai tầng chung một phiếu. |
| 179 | Vài món làm mốc | 2 | 24 | 20 | 4 | 20 | 0 | **Nơ:** Tầng 1 không trùng loại, tầng 2 không trùng màu. **Tim:** Tầng 1 soi loại khoang Nơ. Tầng 2 chép màu khoang Nơ. |
| 180 | Bàn gương ba ngăn | 3 | 36 | 34 | 2 | 34 | 0 | **Nơ:** Bộ Sữa dâu khác loại, một phiếu nhỏ, rồi hai kiểu nắp. **Tim:** Tầng 1 đi xuống giữa hai mốc. Tầng 2 cùng màu khác loại. Tầng 3 theo màu. **Thỏ:** Tầng 1 soi màu tầng 3 khoang Tim, tầng 2 soi loại khoang Nơ, tầng 3 cặp nắp. |

### 181–190 · Cửa Hàng Hai Mặt · Rất khó

Cửa hàng có hai mặt đón khách, hai mặt phải ăn ý với nhau. Đủ 10 màn thì có thêm **cánh cửa hai mặt**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 181 | Nhãn gặp nhau ở giữa | 1 | 12 | 12 | 0 | 12 | 0 | Cùng chữ thì cùng nắp, qua đường giữa. |
| 182 | Hai dãy đối chiếu | 2 | 20 | 20 | 0 | 20 | 0 | **Nơ:** Mỗi ô một loại. **Tim:** Soi gương loại, cạnh nhau khác màu. |
| 183 | Dãy trong một bộ | 1 | 18 | 18 | 0 | 18 | 0 | Tầng 1 và 3 là dãy ngoài: không trùng loại. Tầng 2 là dãy trong: cùng một bộ, cạnh nhau khác màu. |
| 184 | So vai hai phía | 2 | 20 | 20 | 0 | 20 | 0 | **Nơ:** Mỗi ô một cỡ. **Tim:** Tầng 1 soi gương cỡ, tầng 2 chép thẳng cỡ. Ô có nhãn nắp phải đúng thêm nắp. |
| 185 | Mặt tiền có mẫu | 1 | 22 | 18 | 4 | 18 | 0 | Mỗi tầng giống món đầu ở một đặc điểm: màu, loại, nắp, rồi bộ. |
| 186 | Vùng nào phiếu nấy | 1 | 18 | 18 | 0 | 18 | 0 | Nhìn chữ P1, P2, P3 trên nhãn để biết ô thuộc phiếu nào. |
| 187 | Chọn trước, soi sau | 2 | 20 | 20 | 0 | 20 | 0 | **Nơ:** Mỗi tầng một phiếu riêng. **Tim:** Soi gương màu từng tầng. |
| 188 | Bên bóng, bên bậc | 2 | 20 | 20 | 0 | 23 | 3 | **Nơ:** So dáng thân và nắp. **Tim:** Tầng 1 đi lên, tầng 2 đi xuống. |
| 189 | Hai cánh, một món thừa | 2 | 20 | 20 | 0 | 21 | 1 | **Nơ:** Cùng chữ thì cùng nắp. **Tim:** Tầng 1 không trùng màu. Tầng 2 cùng bộ mà không trùng loại. |
| 190 | Sơ đồ hai cánh | 2 | 30 | 30 | 0 | 30 | 0 | **Nơ:** Tầng 1 loại và màu, tầng 2 soi màu, tầng 3 thấp đến cao. **Tim:** Tầng 1 chép loại tầng 2 khoang Nơ, tầng 2 soi màu tầng 1, tầng 3 theo phiếu. |

### 191–200 · Kho Pha Lê · Chuyên gia

Kho pha lê cất những món rất giống nhau. Nhìn đủ dấu hiệu mới lấy đúng. Đủ 10 màn thì có thêm **viên pha lê lớn**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 191 | Mỗi ô hai mặt cắt | 1 | 18 | 18 | 0 | 18 | 0 | Đọc hình loại, rồi đọc màu nền. |
| 192 | Bộ nào, mũ nào | 2 | 30 | 30 | 0 | 30 | 0 | **Nơ:** Hai tầng đầu đúng bộ và đúng nắp. Tầng 3 cùng bộ, không trùng nắp. **Tim:** Tầng 1 soi nắp, tầng 2 chép bộ, tầng 3 đúng bộ và nắp. |
| 193 | Ba dấu hiệu, một món | 2 | 30 | 30 | 0 | 30 | 0 | **Nơ:** Ô ba dấu hiệu trước, ô một dấu hiệu sau. **Tim:** Cùng cách làm, nhưng món khác. |
| 194 | Hai mốc trên vách pha lê | 2 | 36 | 30 | 6 | 30 | 0 | **Nơ:** Tầng 1 đi lên, tầng 2 đi xuống, tầng 3 đi lên và khác màu cạnh nhau. **Tim:** Tầng 1 đi lên và khác màu cạnh nhau. Tầng 2 đi xuống cùng bộ. Tầng 3 ghép cặp cỡ. |
| 195 | Cùng cỡ, khác dấu | 2 | 30 | 30 | 0 | 30 | 0 | **Nơ:** Chữ nói về cỡ, màu theo từng ô. **Tim:** Chữ nói về cỡ, nắp theo từng ô. |
| 196 | Một phiếu, hai tầng, không đụng loại | 2 | 32 | 32 | 0 | 32 | 0 | **Nơ:** Tầng 1 và 2 chung phiếu, cạnh nhau khác loại. Tầng 3 không trùng màu. **Tim:** Tầng 1 và 2 chung phiếu, cạnh nhau khác loại. Tầng 3 soi màu khoang Nơ. |
| 197 | Soi loại, giữ màu | 2 | 30 | 30 | 0 | 30 | 0 | **Nơ:** Hai tầng đầu theo loại, tầng 3 cạnh nhau khác màu. **Tim:** Tầng 1 soi loại, tầng 2 chép loại, đều có thêm màu. Tầng 3 soi màu. |
| 198 | Dòng nước Nơ, Tim, Thỏ | 3 | 36 | 36 | 0 | 36 | 0 | **Nơ:** Màu, cặp loại, rồi bốn màu khác nhau. **Tim:** Ba tầng đều lấy dữ kiện từ khoang Nơ. **Thỏ:** Ba tầng đều lấy dữ kiện từ khoang Tim. Tầng 1 có thêm loại. |
| 199 | Gần giống mà không phải | 2 | 30 | 30 | 0 | 38 | 8 | **Nơ:** Tầng 1 và 2 chai cao đúng màu. Tầng 3 cỡ vừa. **Tim:** Tầng 1 và 2 hộp thấp đúng màu. Tầng 3 cỡ vừa. |
| 200 | Kho Pha Lê mở khóa | 3 | 45 | 45 | 0 | 51 | 6 | **Nơ:** Tầng 1 và 2 chung phiếu. Tầng 3 thấp đến cao. **Tim:** Tầng 1 đoán bóng, tầng 2 chép nắp, tầng 3 đi xuống và khác màu cạnh nhau. **Thỏ:** Tầng 1 soi màu khoang Tim, tầng 2 chép loại khoang Nơ, tầng 3 loại và màu. |

### 201–210 · Lễ Hội Ba Quầy · Chuyên gia

Ba quầy chung một giỏ hàng. Quầy nào cũng đang chờ bạn. Đủ 10 màn thì có thêm **chong chóng lễ hội**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 201 | Quầy son, quầy phấn, quầy thơm | 3 | 30 | 30 | 0 | 30 | 0 | **Nơ:** Toàn son, mỗi tầng năm màu. **Tim:** Toàn phấn má, mỗi tầng năm màu. **Thỏ:** Toàn nước hoa, mỗi tầng năm màu. |
| 202 | Cùng loại, khác bảng màu | 3 | 36 | 36 | 0 | 36 | 0 | **Nơ:** Chỉ dùng màu hồng và đỏ dâu. **Tim:** Chỉ dùng màu kem và nâu bánh. **Thỏ:** Chỉ dùng màu bạc hà và tím. |
| 203 | Phiếu quầy đầu, màu quầy bên | 3 | 36 | 36 | 0 | 36 | 0 | **Nơ:** Tầng 1 và 2 chung phiếu, tầng 3 phiếu riêng. **Tim:** Chép màu quầy Nơ theo số ô. **Thỏ:** Tầng 1 soi màu quầy Tim, tầng 2 đúng nắp, tầng 3 thấp đến cao. |
| 204 | Món hiếm đi trước | 3 | 30 | 30 | 0 | 34 | 4 | **Nơ:** Mỗi tầng có một ô hiếm. **Tim:** Mỗi tầng có một ô hiếm, đứng chỗ khác. **Thỏ:** Ô hiếm nằm gần cuối. |
| 205 | Ba vạch xuất phát | 3 | 30 | 30 | 0 | 30 | 0 | **Nơ:** Tầng 1 đúng ảnh, tầng 2 chép loại. **Tim:** Tầng 1 đoán bóng, tầng 2 soi nắp. **Thỏ:** Cùng chữ thì cùng loại. |
| 206 | Phiếu liền tầng, phiếu đứng riêng | 3 | 30 | 30 | 0 | 30 | 0 | **Nơ:** Đếm tổng trên cả hai tầng. **Tim:** Tầng 1 theo phiếu, tầng 2 cạnh nhau khác màu. **Thỏ:** Cùng chữ thì cùng màu. |
| 207 | Từ mốc sang gương | 3 | 45 | 40 | 5 | 40 | 0 | **Nơ:** Tầng 1 không trùng màu, tầng 2 không trùng loại, tầng 3 thấp đến cao. **Tim:** Soi quầy Nơ: tầng 1 theo màu, tầng 2 theo loại. Tầng 3 đi xuống. **Thỏ:** Tầng 1 chép màu quầy Tim, tầng 2 soi loại quầy Tim, tầng 3 cặp nắp. |
| 208 | Đồ dư cứ để yên | 3 | 36 | 36 | 0 | 46 | 10 | **Nơ:** Loại kèm màu, rồi cỡ, rồi phiếu. **Tim:** Nắp, rồi cả tầng một bộ, rồi phiếu màu. **Thỏ:** Loại kèm màu, rồi khác loại, rồi cỡ. |
| 209 | Bao nhiêu cách cũng được | 3 | 30 | 30 | 0 | 36 | 6 | **Nơ:** Tầng 1 không trùng màu và loại. Tầng 2 cùng một nắp. **Tim:** Tầng 1 cùng bộ khác loại. Tầng 2 cạnh nhau khác cả màu và loại. **Thỏ:** Tầng 1 cùng màu khác loại. Tầng 2 thấp đến cao, không trùng màu. |
| 210 | Chốt lễ hội | 3 | 53 | 53 | 0 | 59 | 6 | **Nơ:** Tầng 1 và 2 chung phiếu, tầng 3 đúng ảnh, tầng 4 thấp đến cao. **Tim:** Màu, soi màu, soi nắp quầy Nơ, rồi cặp loại. **Thỏ:** Tầng 1 chép màu tầng 2 quầy Tim, có thêm loại. Tầng 2 khác loại. Tầng 3 đúng nắp. |

### 211–220 · Nhà Kính XL · Chuyên gia

Nhà kính có bốn luống. Làm xong luống nào, chốt luống đó. Đủ 10 màn thì có thêm **ngôi nhà kính nhỏ**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 211 | Bốn luống hoa | 4 | 32 | 32 | 0 | 32 | 0 | **Nơ:** Mỗi ô một màu. **Tim:** Mỗi ô một loại. **Thỏ:** Cùng chữ thì cùng nắp. **Dâu:** Tầng 1 đi lên, tầng 2 đi xuống. |
| 212 | Hai luống loại, hai luống màu | 4 | 40 | 40 | 0 | 40 | 0 | **Nơ:** Mỗi ô một loại. **Tim:** Tầng 1 soi gương, tầng 2 chép thẳng. **Thỏ:** Mỗi ô một màu. **Dâu:** Tầng 1 chép thẳng, tầng 2 soi gương. |
| 213 | Bốn khay bốn phiếu | 4 | 40 | 40 | 0 | 40 | 0 | **Nơ:** Đếm tổng cả hai tầng. **Tim:** Mỗi tầng một phiếu, đúng cả loại và màu. **Thỏ:** Hai tầng chung một phiếu. **Dâu:** Mỗi tầng một phiếu về nắp. |
| 214 | Hái trước, xếp cao thấp sau | 4 | 40 | 40 | 0 | 40 | 0 | **Nơ:** Mỗi tầng một màu, thấp đến cao. **Tim:** Mỗi tầng một bộ, cao xuống thấp. **Thỏ:** Đủ phiếu, tầng 1 đi lên, tầng 2 đi xuống. **Dâu:** Tầng 1 cùng bộ, tầng 2 khác màu cạnh nhau. Cả hai đi lên. |
| 215 | Đi rồi quay lại | 4 | 48 | 48 | 0 | 48 | 0 | **Nơ:** Màu, loại, rồi thấp đến cao. **Tim:** Tầng 1 soi loại tầng 2 luống Nơ. Tầng 2 đúng ảnh. Tầng 3 khác màu. **Thỏ:** Tầng 1 chép màu luống Nơ, tầng 2 soi nắp luống Tim, tầng 3 cặp loại. **Dâu:** Tầng 1 soi màu luống Thỏ, tầng 2 chép loại luống Tim, tầng 3 chép cỡ luống Nơ. |
| 216 | Hai cặp luống soi nhau | 4 | 40 | 40 | 0 | 40 | 0 | **Nơ:** Tầng 1 theo màu, tầng 2 đúng ảnh. **Tim:** Tầng 1 soi màu, tầng 2 soi nắp. **Thỏ:** Tầng 1 theo loại, tầng 2 ghép cặp màu. **Dâu:** Tầng 1 soi loại, tầng 2 soi màu. |
| 217 | Mốc trong mỗi luống | 4 | 40 | 31 | 9 | 31 | 0 | **Nơ:** Tầng 1 không trùng màu, tầng 2 soi màu tầng 1. **Tim:** Tầng 1 không trùng loại, tầng 2 chép loại tầng 1. **Thỏ:** Tầng 1 đi lên quanh ba mốc. Tầng 2 đi xuống, cạnh nhau khác màu. **Dâu:** Tầng 1 cùng nắp với mốc. Tầng 2 cùng bộ với mốc, không trùng loại. |
| 218 | Một giỏ cho cả nhà kính | 4 | 36 | 36 | 0 | 44 | 8 | **Nơ:** Tầng 1 góp vào phiếu lớn. Tầng 2 theo màu. **Tim:** Tầng 1 góp vào phiếu lớn. Tầng 2 thấp đến cao. **Thỏ:** Tầng 1 góp vào phiếu lớn. Tầng 2 cặp màu. **Dâu:** Tầng 1 góp vào phiếu lớn. Tầng 2 đúng nắp. |
| 219 | Luật chồng luật | 4 | 60 | 60 | 0 | 60 | 0 | **Nơ:** Cùng màu khác loại, rồi cạnh nhau khác màu, rồi đúng nắp. **Tim:** Cùng màu, rồi nắp kèm tách màu, rồi cùng bộ kèm tách màu. **Thỏ:** Soi nắp luống Nơ, rồi hồng kem xen kẽ khác loại, rồi cùng màu. **Dâu:** Chép nắp luống Tim, rồi cạnh nhau khác màu mà cả tầng khác loại. |
| 220 | Nhà Kính bốn chặng | 4 | 96 | 93 | 3 | 93 | 0 | **Luống Ảnh:** Tầng 1 đúng ảnh, tầng 2 chép màu, tầng 3 cặp nắp, tầng 4 theo màu. **Luống Phiếu:** Tầng 1 và 2 chung phiếu, tầng 3 phiếu hai dấu hiệu, tầng 4 soi màu tầng 4 luống Nơ. **Luống Bậc Thang:** Đi lên, đi xuống, đi lên quanh mốc, rồi cả tầng cùng cỡ mà cạnh nhau khác loại. **Luống Gương:** Tầng 1 soi loại luống Nơ, tầng 2 chép màu tầng 4 luống Tim có thêm loại, tầng 3 đủ sáu màu, tầng 4 đúng nắp. |

### 221–230 · Dạ Hội XXL · Chuyên gia

Đêm dạ hội lớn nhất của Mây có sáu gian. Đi từng gian một nhé. Đủ 10 màn thì có thêm **vương miện dạ hội**.

| Màn | Tên | Khoang | Ô | Phải đặt | Bày sẵn | Giỏ lúc đầu | Món dư | Luật từng khoang và tầng |
|---|---|---|---|---|---|---|---|---|
| 221 | Bản đồ sáu gian | 6 | 48 | 48 | 0 | 48 | 0 | **Nơ:** Đúng từng món. **Tim:** Tầng 1 chép màu gian Nơ, tầng 2 theo màu. **Thỏ:** Tầng 1 đúng loại, tầng 2 theo phiếu. **Dâu:** Tầng 1 cặp nắp, tầng 2 cùng màu. **Sao:** Tầng 1 thấp đến cao, tầng 2 cao thấp xen kẽ. **Mây:** Tầng 1 đúng nắp, tầng 2 không trùng màu. |
| 222 | Ba cặp gương | 6 | 48 | 48 | 0 | 48 | 0 | **Nơ:** Mỗi ô một màu. **Tim:** Cả hai tầng soi gương màu gian Nơ. **Thỏ:** Mỗi ô một loại. **Dâu:** Tầng 1 soi gương, tầng 2 chép thẳng loại gian Thỏ. **Sao:** Mỗi ô một kiểu nắp. **Mây:** Tầng 1 chép thẳng, tầng 2 soi gương nắp gian Sao. |
| 223 | Phiếu của từng cụm | 6 | 48 | 48 | 0 | 48 | 0 | **Nơ:** Tầng 1 góp phiếu với gian Tim. Tầng 2 theo màu. **Tim:** Tầng 1 góp phiếu với gian Nơ. Tầng 2 theo màu. **Thỏ:** Tầng 1 góp phiếu với gian Dâu. Tầng 2 đi lên. **Dâu:** Tầng 1 góp phiếu với gian Thỏ. Tầng 2 đi xuống. **Sao:** Tầng 1 góp phiếu với gian Mây. Tầng 2 cặp nắp. **Mây:** Tầng 1 góp phiếu với gian Sao. Tầng 2 cặp màu. |
| 224 | Sợi chỉ qua sáu gian | 6 | 60 | 60 | 0 | 60 | 0 | **Nơ:** Tầng 1 theo màu, tầng 2 theo loại. **Tim:** Tầng 1 soi màu, tầng 2 chép loại gian Nơ. **Thỏ:** Tầng 1 chép màu gian Tim, có thêm loại. Tầng 2 soi loại. **Dâu:** Tầng 1 soi màu, tầng 2 chép loại gian Thỏ. **Sao:** Tầng 1 chép màu gian Dâu, có thêm nắp. Tầng 2 soi loại. **Mây:** Tầng 1 soi màu, tầng 2 chép loại gian Sao. |
| 225 | Bóng, mũ và cỡ | 6 | 60 | 60 | 0 | 60 | 0 | **Nơ:** Tầng 1 đoán bóng, tầng 2 chép nắp. **Tim:** Tầng 1 đúng nắp và cỡ, tầng 2 không trùng nắp. **Thỏ:** Tầng 1 đoán bóng, tầng 2 soi loại. **Dâu:** Tầng 1 đúng nắp và cỡ, tầng 2 thấp đến cao. **Sao:** Tầng 1 soi cỡ gian Tim, tầng 2 soi nắp gian Nơ. **Mây:** Tầng 1 không trùng nắp và cạnh nhau khác cỡ. Tầng 2 soi nắp gian Thỏ. |
| 226 | Gian cố định, gian tự do | 6 | 48 | 48 | 0 | 48 | 0 | **Nơ:** Đúng từng món. **Tim:** Tầng 1 cùng màu, tầng 2 cùng loại. **Thỏ:** Đúng loại và màu. **Dâu:** Tầng 1 không trùng màu, tầng 2 không trùng loại. **Sao:** Tầng 1 đúng ảnh, tầng 2 đúng màu. **Mây:** Tầng 1 cạnh nhau khác màu, tầng 2 cùng bộ. |
| 227 | Ba thứ ký hiệu | 6 | 60 | 60 | 0 | 60 | 0 | **Nơ:** ♥ hồng, ● đỏ dâu, ★ tím, ◆ kem, ▲ bạc hà, ■ nâu bánh. **Tim:** Hình nhỏ là kiểu nắp. Tầng 2 soi nắp tầng 1. **Thỏ:** Vạch thấp, vừa, cao là cỡ. Quả dâu và mặt thỏ là bộ. **Dâu:** Tầng 1 chép màu, tầng 2 soi màu gian Nơ. **Sao:** Tầng 1 chép nắp gian Tim, tầng 2 thấp đến cao. **Mây:** Tầng 1 soi cỡ, tầng 2 soi bộ gian Thỏ. |
| 228 | Sáu giỏ quà, một giỏ chung | 6 | 72 | 72 | 0 | 84 | 12 | **Nơ:** Loại và màu, phiếu, rồi cùng màu. **Tim:** Đúng nắp, cặp nắp, rồi không trùng nắp. **Thỏ:** Đi lên, đi xuống, rồi đúng cỡ. **Dâu:** Sữa dâu, Bánh thỏ, rồi tự chọn một bộ. **Sao:** Tầng 1 và 2 chung phiếu, tầng 3 phiếu màu. **Mây:** Cạnh nhau khác màu, khác loại, rồi khác cả hai. |
| 229 | Tổng duyệt trước dạ hội | 6 | 144 | 141 | 3 | 141 | 0 | **Duyệt cặp:** Cặp nắp, phiếu chung hai tầng, rồi thấp đến cao. **Duyệt màu:** Sáu màu, soi gương, cạnh nhau khác màu, rồi hồng kem kèm loại. **Duyệt ảnh:** Hai tầng đúng ảnh, chép nắp, rồi soi loại. **Duyệt gương:** Soi màu gian Tim, chép loại gian Thỏ, soi nắp gian Nơ, rồi cùng bộ khác loại. **Duyệt cao thấp:** Mốc đi lên, đi xuống cùng bộ, đúng cỡ, rồi chép cỡ gian Nơ. **Duyệt hai dấu:** Loại và màu, nắp và cỡ, ba vùng phiếu nhỏ, rồi soi màu gian Tim. |
| 230 | Đại tiệc của Mây | 6 | 144 | 141 | 3 | 141 | 0 | **Thảm Đỏ:** Tầng 1 đúng ảnh, tầng 2 theo màu, tầng 3 soi màu tầng 2, tầng 4 cặp nắp. **Quầy Phiếu:** Tầng 1 và 2 chung phiếu, tầng 3 loại và màu, tầng 4 phiếu nắp. **Cầu Thang:** Đi lên, đi xuống, đi lên quanh ba mốc, rồi đi lên mà khác màu cạnh nhau. **Phòng Gương:** Soi màu Thảm Đỏ, chép loại Thảm Đỏ, soi loại Quầy Phiếu, rồi đủ sáu màu. **Kho Bóng:** Tầng 1 đoán bóng, tầng 2 chép nắp, tầng 3 soi loại, tầng 4 ghi rõ dấu hiệu. **Bàn Của Mây:** Chép màu Phòng Gương, soi nắp Kho Bóng, cùng bộ khác loại, rồi đúng nắp. |
