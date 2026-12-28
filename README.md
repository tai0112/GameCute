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

Để phát hành, chép `dist/` lên máy chủ tĩnh. Cấu hình Nginx mẫu nằm ở `deploy/nginx.conf`.

## Chơi chung qua Wi-Fi

`npm run lan` chạy dịch vụ ở cổng 4319 cho 2 đến 4 bạn trong cùng Wi-Fi. Hướng dẫn cho chủ nhà và khách, cách xử lý sự cố, số đo và checklist nằm ở [docs/WIFI.md](docs/WIFI.md). Bản tĩnh trong `dist/` vẫn phát hành như cũ, chỉ không có chơi mạng.

Khi phát triển, chạy `npm run build:server && npm run lan:start` ở một cửa sổ và `npm run dev` ở cửa sổ khác; Vite chuyển tiếp phần mạng tới cổng 4319.

## Nội dung hiện có

20 màn xếp 2D (2 chương) và 100 thử thách 3D, 48 mẫu mỹ phẩm, 40 món thời trang, 5 thư mời, 4 kiểu kệ và 2 chủ đề phòng. Kế hoạch đầy đủ ở `docs/ke-hoach.md`.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `src/data` | Mỹ phẩm, kệ, màn, thời trang, thư mời, phần thưởng |
| `src/engine` | Luật xếp, gợi ý, vị trí trên kệ, trang phục, định dạng bản lưu. Không phụ thuộc giao diện |
| `src/art` | Tranh SVG vẽ bằng mã, cảnh 3D |
| `src/net` | Kết nối phòng chơi, đối soát thao tác chờ xác nhận |
| `shared` | Sự kiện và luật bàn chơi dùng chung cho trình duyệt và máy chủ |
| `server` | Dịch vụ LAN: phòng, trận đấu, tệp tĩnh, chọn địa chỉ |
| `src/screens`, `src/ui` | Màn hình, kéo thả, âm thanh, lưu trữ, xuất ảnh |

## Thêm một màn

Thêm một mục vào `src/data/levels.ts` và phần quà vào `src/data/rewards.ts`, rồi chạy `npm test`.

- `rule: 'exact'`: đúng từng vị trí theo `solution`. `guide` chọn cách gợi ý: bóng trên kệ, ảnh mẫu hoặc ảnh bóng.
- `rule: 'zones'`: mỗi vùng ô nhận món theo loại, bộ hoặc kiểu nắp. Chấp nhận mọi cách xếp thỏa điều kiện.

Bài kiểm tra sẽ báo ID không tồn tại, lời giải sai, món quá to, quà trùng và thư mời không thể hoàn thành.

## Bản lưu

Tiến độ nằm trong IndexedDB của trình duyệt, không đồng bộ giữa các máy và mất khi xóa dữ liệu trang. Vào Cài đặt để xuất hoặc nhập bản lưu JSON. Kho đồ được tính từ các màn đã qua nên chơi lại không nhân đôi quà.

## Khác với kế hoạch

Kế hoạch đề xuất PixiJS. Bản này dùng SVG trong React vì số hình trên màn hình ít, nét sắc ở mọi kích thước và xuất PNG trực tiếp được.

## Phòng 3D

Mở Phòng 3D từ trang chủ hoặc danh sách màn. 100 thử thách độc lập có từ 12 đến 72 món, thuộc 10 chương. Chọn màn bất kỳ. Xem mẫu để đọc yêu cầu theo từng ô. Năm màn đầu tự bật hướng dẫn, từ màn 6 dùng Gợi ý. Chạm hoặc kéo món từ giỏ. Đổi kệ bằng các nút số. Chạm Mochi để vuốt ve.

Ở chế độ Tự do, chọn cỡ phòng 24, 48 hoặc 72 ô. Chạm đồ trên kệ rồi chọn ô khác để đổi chỗ hoặc bấm Cất đi. Thu nhỏ phòng chỉ ẩn kệ thừa. Bản lưu bao gồm đồ đã xếp, số tim, các màn đang làm và sao. Khi thiếu WebGL, game chuyển sang lưới.

Kệ và giỏ nằm ở src/ui/Stage.tsx, dùng chung cho chơi đơn và chơi mạng. Màn được sinh cố định trong src/engine/studio.ts. Giữ nguyên thứ tự danh mục mỹ phẩm và thuật toán khi bổ sung nội dung hoặc di chuyển dữ liệu màn dở sang phiên bản mới.
