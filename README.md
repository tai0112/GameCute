# bbisummer princes · Căn phòng nhỏ của công chúa

Web game 2D và 3D tiếng Việt: xếp kệ mỹ phẩm theo mẫu, tự trang trí và thay đồ cho công chúa Mây. Chạy trên trình duyệt điện thoại và máy tính, không cần đăng nhập.

## Chạy

Cần Node.js 22 trở lên.

```bash
npm install
npm run dev       # chạy khi phát triển
npm run build     # kiểm tra kiểu và tạo thư mục dist/
npm test          # kiểm tra dữ liệu, luật chơi, bản lưu
npm run lan       # mở phòng chơi chung qua Wi-Fi, in địa chỉ và mã QR
npx playwright install chromium webkit && npm run e2e   # chơi thử tự động trên trình duyệt
```

Trên Linux có card đồ họa, `GPU=1 npm run e2e` chạy nhanh hơn nhiều vì phần 3D không phải vẽ bằng CPU.

Để phát hành, chép `dist/` lên máy chủ tĩnh. Cấu hình Nginx mẫu nằm ở `deploy/nginx.conf`.

## Chơi chung qua Wi-Fi

`npm run lan` chạy dịch vụ ở cổng 4319 cho 2 đến 4 bạn trong cùng Wi-Fi. Hướng dẫn cho chủ nhà và khách, cách xử lý sự cố, số đo và checklist nằm ở [docs/WIFI.md](docs/WIFI.md). Bản tĩnh trong `dist/` vẫn phát hành như cũ, chỉ không có chơi mạng.

Khi phát triển, chạy `npm run build:server && npm run lan:start` ở một cửa sổ và `npm run dev` ở cửa sổ khác; Vite chuyển tiếp phần mạng tới cổng 4319.

## Nội dung hiện có

20 màn xếp 2D (2 chương), 110 thử thách 3D, 30 màn đi chợ, 48 mẫu mỹ phẩm, 40 món thời trang, 5 thư mời, 4 kiểu kệ và 2 chủ đề phòng. Kế hoạch đầy đủ ở `docs/ke-hoach.md`.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `src/data` | Mỹ phẩm, kệ, màn, thời trang, thư mời, phần thưởng |
| `src/engine` | Luật xếp, gợi ý, vị trí trên kệ, trang phục, định dạng bản lưu. Không phụ thuộc giao diện |
| `src/art` | Tranh SVG vẽ bằng mã, cảnh 3D |
| `src/net` | Kết nối phòng chơi, đối soát thao tác chờ xác nhận |
| `shared` | Sự kiện, luật bàn chơi và luật đi chợ dùng chung cho trình duyệt và máy chủ |
| `server` | Dịch vụ LAN: phòng, trận đấu, tệp tĩnh, chọn địa chỉ |
| `src/screens`, `src/ui` | Màn hình, kéo thả, âm thanh, lưu trữ, xuất ảnh |

## Thêm một màn

Thêm một mục vào `src/data/levels.ts` và phần quà vào `src/data/rewards.ts`, rồi chạy `npm test`.

- `rule: 'exact'`: đúng từng vị trí theo `solution`. `guide` chọn kiểu ảnh mẫu: ảnh thật hoặc ảnh bóng.
- `rule: 'zones'`: mỗi vùng ô nhận món theo loại, bộ hoặc kiểu nắp. Chấp nhận mọi cách xếp thỏa điều kiện.

Bài kiểm tra sẽ báo ID không tồn tại, lời giải sai, món quá to, quà trùng và thư mời không thể hoàn thành.

## Bản lưu

Tiến độ nằm trong IndexedDB của trình duyệt, không đồng bộ giữa các máy và mất khi xóa dữ liệu trang. Vào Cài đặt để xuất hoặc nhập bản lưu JSON. Kho đồ được tính từ các màn đã qua nên chơi lại không nhân đôi quà.

## Khác với kế hoạch

Kế hoạch đề xuất PixiJS. Bản này dùng SVG trong React vì số hình trên màn hình ít, nét sắc ở mọi kích thước và xuất PNG trực tiếp được.

## Phòng 3D

Ảnh trước và sau khi nâng cấp tủ: [iPhone](docs/anh/tu-iphone-truoc-sau.jpg), [iPad](docs/anh/tu-ipad-truoc-sau.jpg). Phòng chợ: [iPhone](docs/anh/cho-iphone.jpg), [iPhone ngang](docs/anh/cho-iphone-ngang.jpg), [iPad](docs/anh/cho-ipad.jpg).

Mở Phòng 3D từ trang chủ hoặc danh sách màn. Có 100 thử thách từ 12 đến 72 món, thêm 10 màn tủ lớn tùy chọn: 101–105 có 96 món, 106–110 có 144 món.

**Chơi thế nào**

- Kéo món từ giỏ lên tủ, hoặc chạm món rồi chạm vị trí. Món trên tủ cũng nhấc, đổi chỗ, kéo về giỏ được.
- Đặt sai vẫn được. **Kiểm tra** báo số món đúng và số còn sai hoặc thiếu. **Xem mẫu** mở ảnh đối chiếu. **Gợi ý** lần đầu chỉ nói quy tắc, lần sau chỉ một vị trí trong hai giây.
- Kéo nền để dời khung nhìn, chụm hai ngón, lăn chuột hoặc chạm hai lần để phóng từ 1× tới 2,5×. Nút ⤢ có thêm Vừa khung, Toàn cảnh, Xoay, Toàn màn hình tủ và Lưới.
- Tủ nhiều khoang: chạm tên khoang, vuốt nền, hoặc giữ món sát mép khoảng 400 ms để sang khoang bên.

Chế độ Tự do có năm cỡ: 24, 48, 72, 96 (4 khoang) và 144 ô (6 khoang). Thu nhỏ chỉ ẩn khoang thừa, đồ vẫn còn khi mở rộng lại.

**Trong mã nguồn**

- `src/art/Cabinet3D.ts` dựng tủ và chuyển động. Mỗi món có mã bản sao riêng; vị trí hiển thị tách khỏi dữ liệu ô. `src/art/models.ts` là hình dáng từng món, dùng chung cho tủ, giỏ và ảnh mẫu.
- `src/ui/Stage.tsx` là bộ kéo thả dùng chung cho chơi đơn và chơi mạng, kể cả lưới dự phòng khi thiếu WebGL.
- `shared/table.ts` chỉ xét điều kiện vật lý. Đúng hay sai mẫu chỉ được tính trong `grade()` khi bấm Kiểm tra.
- Màn được sinh cố định trong `src/engine/studio.ts`. Đổi thứ tự danh mục mỹ phẩm hoặc thuật toán sẽ làm hỏng màn dở của người chơi.

Bản lưu giờ ở phiên bản 2 và ghi mã bản sao. Bản lưu cũ được chuyển tự động, giữ nguyên sao và màn dở. Bản game cũ không đọc được bản lưu mới.
