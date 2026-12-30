# BBiSummer Princess · Căn phòng nhỏ của công chúa

Web game 3D tiếng Việt: xếp kệ mỹ phẩm theo mẫu, tự trang trí và thay đồ cho công chúa Mây. Chạy trên trình duyệt điện thoại và máy tính, không cần đăng nhập.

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

20 màn xếp theo mẫu (2 chương), 230 thử thách phòng 3D, 30 màn đi chợ, 48 mẫu mỹ phẩm, 53 món thời trang, 3 bộ dáng phối sẵn cho Mây, 5 thư mời, 4 kiểu kệ và 2 chủ đề phòng. Kế hoạch đầy đủ ở `docs/ke-hoach.md`.

Danh sách màn và ảnh thu nhỏ: [160 màn đầu](docs/160-MAN.md) và [120 màn nâng cao, 111–230](docs/120-MAN-NANG-CAO.md).

Mọi màn chơi được bằng tranh 2D hoặc cảnh 3D, đổi ngay giữa ván bằng nút `2D | 3D`: [docs/2D-3D.md](docs/2D-3D.md).

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `src/data` | Mỹ phẩm, kệ, màn, thời trang, thư mời, phần thưởng |
| `src/engine` | Luật xếp, gợi ý, vị trí trên kệ, trang phục, định dạng bản lưu. Không phụ thuộc giao diện |
| `src/art` | Mô hình và cảnh 3D dựng bằng mã; tranh SVG cho ảnh cũ và máy không có WebGL |
| `src/net` | Kết nối phòng chơi, đối soát thao tác chờ xác nhận |
| `shared` | Sự kiện, luật bàn chơi và luật đi chợ dùng chung cho trình duyệt và máy chủ |
| `server` | Dịch vụ LAN: phòng, trận đấu, tệp tĩnh, chọn địa chỉ |
| `src/screens`, `src/ui` | Màn hình, kéo thả, âm thanh, lưu trữ, xuất ảnh |

## Thêm một màn

Thêm một mục vào `src/data/levels.ts` và phần quà vào `src/data/rewards.ts`, rồi chạy `npm test`.

- `rule: 'exact'`: đúng từng vị trí theo `solution`. `guide` chọn kiểu ảnh mẫu: ảnh thật hoặc ảnh bóng.
- `rule: 'zones'`: mỗi vùng ô nhận món theo loại, bộ hoặc kiểu nắp. Chấp nhận mọi cách xếp thỏa điều kiện.

Bài kiểm tra sẽ báo ID không tồn tại, lời giải sai, món quá to, quà trùng và thư mời không thể hoàn thành.

Màn Phòng 3D nằm ở `src/data/stages.ts`, mỗi màn vài dòng mô tả tầng; cách viết ghi ở đầu `src/engine/design.ts`. Màn đi chợ nằm ở `shared/fairs.ts`.

## Bản lưu

Tiến độ nằm trong IndexedDB của trình duyệt, không đồng bộ giữa các máy và mất khi xóa dữ liệu trang. Vào Cài đặt để xuất hoặc nhập bản lưu JSON. Kho đồ được tính từ các màn đã qua nên chơi lại không nhân đôi quà.

## Cảnh 3D xoay 360°

Mọi cảnh chơi dùng chung một bộ vẽ Three.js, một bộ camera và một bộ cử chỉ. Mô hình đều được dựng bằng mã trong kho, không tải tài sản ngoài, nên chơi được khi mất Internet.

| Thao tác | Kết quả |
|---|---|
| Kéo nền | Xoay quanh cảnh, không giới hạn vòng |
| Hai ngón, chuột phải, lăn chuột | Dời và phóng quanh điểm đang chạm |
| Kéo món, hướng nào cũng được, không cần chọn trước | Nhấc, dời, đổi chỗ hoặc cất món |
| Chạm món rồi bấm 🔍 | Soi món, xoay xem mọi mặt |
| Vuốt dải “Trang” của giỏ | Ngang để đổi trang, dọc để mở hoặc thu giỏ |
| Vuốt trên bảng Mẫu | Đổi tầng đang xem; bấm số tầng để ghim |
| Kéo trên Mây | Xoay riêng Mây |
| Chạm Mochi hoặc nút 🐱 | Tới gần Mochi: vuốt trán, má, cằm, lưng; chải lông, cần câu, bánh, bóng |
| Phím mũi tên, `+`, `-`, `0`, `Home` | Xoay, phóng, vừa khung, chính diện |

Nút ⤢ có đủ các lệnh trên cho người không dùng cử chỉ, kèm **Trợ năng → Lưới** cho bàn phím và trình đọc màn hình. Máy thiếu WebGL thì tự dùng tranh 2D. Nhìn từ sau lưng tủ thì có nút **Về mặt xếp**; không đặt đồ xuyên lưng tủ được.

- `src/engine/orbit.ts`: camera, tia nhìn, giới hạn góc. `src/ui/Scene.tsx` và `src/ui/hands.ts`: cử chỉ.
- `src/art/world.ts`: phòng, tủ, đồ, Mochi và Mây trong một cảnh. `src/art/Market3D.ts`: chợ. `src/art/party.ts`: nhóm ở sảnh.
- `src/engine/cat.ts`: hành vi của Mochi, tính theo thời gian và quãng đường vuốt nên không phụ thuộc tốc độ khung hình. `src/art/mochi.ts`: khớp cổ, tai, mí mắt, thân, chân, đuôi.
- `src/art/doll.ts`: Mây chibi có khớp vai, khuỷu, cổ, hông, gối, bàn chân và tóc. Bước chân tính theo quãng đường đã đi. Trang phục nằm ở `src/data/fashion.ts`, hình khối ở `src/art/chibi.ts`.

## Phòng 2D và Phòng 3D

Ảnh trước và sau: [phòng, tủ và tủ đồ](docs/anh/canh-truoc-sau.jpg), [đi chợ](docs/anh/cho-truoc-sau.jpg), [Mây nhìn bốn phía](docs/anh/may-bon-phia.jpg). Số đo và bảng kiểm từng cảnh ở [docs/CANH-3D.md](docs/CANH-3D.md), kéo thả và mẫu ghim ở [docs/KEO-VA-MAU.md](docs/KEO-VA-MAU.md).

Mở **Phòng 2D** hoặc **Phòng 3D** từ trang chủ hoặc danh sách màn. Hai phòng có cùng các màn và dùng chung tiến độ; vào rồi vẫn đổi được bằng nút 2D | 3D. Có 100 thử thách từ 12 đến 72 món, thêm 10 màn tủ lớn tùy chọn: 101–105 có 96 món, 106–110 có 144 món. Sau đó là 120 màn nâng cao, 111–230, chia 12 chương từ Khó tới Chuyên gia.

**Chơi thế nào**

- Kéo món từ giỏ lên tủ, hoặc chạm món rồi chạm vị trí. Món trên tủ cũng nhấc, đổi chỗ, kéo về giỏ được.
- Đặt sai vẫn được. **Kiểm tra** báo số món đúng và số còn sai hoặc thiếu. Bảng **Mẫu** ghim sẵn cạnh tủ, thu gọn hoặc phóng to được, và không chấm đúng sai. **Gợi ý** lần đầu chỉ nói quy tắc, lần sau chỉ một vị trí trong hai giây.
- Phóng từ 1× tới 2,5× bằng hai ngón, lăn chuột hoặc chạm hai lần. Nút ⤢ có Vừa khung, Toàn cảnh, Xoay, Toàn màn hình tủ và Trợ năng → Lưới.
- Tủ nhiều khoang: chạm tên khoang, hoặc giữ món sát mép khoảng 400 ms để sang khoang bên.

Chế độ Tự do có năm cỡ: 24, 48, 72, 96 (4 khoang) và 144 ô (6 khoang). Thu nhỏ chỉ ẩn khoang thừa, đồ vẫn còn khi mở rộng lại.

**Trong mã nguồn**

- `src/engine/plan.ts` mô tả tủ, `src/art/world.ts` dựng tủ và chuyển động. Mỗi món có mã bản sao riêng; vị trí hiển thị tách khỏi dữ liệu ô. `src/art/models.ts` là hình dáng từng món, dùng chung cho tủ, giỏ và ảnh mẫu.
- `src/ui/Stage.tsx` là bộ kéo thả dùng chung cho chơi đơn và chơi mạng, cho cả cảnh 3D, tranh 2D (`src/ui/Plane.tsx`) và lưới trợ năng.
- `shared/table.ts` chỉ xét điều kiện vật lý. Đúng hay sai mẫu chỉ được tính trong `grade()` khi bấm Kiểm tra.
- Màn được sinh cố định trong `src/engine/studio.ts`. Đổi thứ tự danh mục mỹ phẩm hoặc thuật toán sẽ làm hỏng màn dở của người chơi.

Bản lưu ở phiên bản 3: thêm góc xoay của món, hình dán ở lưng tủ và góc máy của ảnh 3D. Bản 1 và 2 được chuyển tự động, giữ nguyên sao, tim, bố cục, ảnh và màn dở. Bản game cũ không đọc được bản lưu mới. Ảnh gốc 3D nằm trong IndexedDB và đi kèm tệp xuất.
