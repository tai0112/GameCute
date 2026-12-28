# Kéo thẳng một ngón và mẫu ghim

Đợt 1 của [kế hoạch thiết kế màn](bbisummer_Level_Design_Review.md): mục 0 và mục 4. Mục 5 và 6 (thiết kế lại 160 màn, mỹ thuật từng chương) chưa làm.

## Đo trước và sau

Cùng một bộ cử chỉ chạm qua Chromium, khung 390 × 844, 20 lượt mỗi dòng: thẳng, chéo, nhanh, chậm, giữ 0,6 giây rồi kéo. Món nào cũng chưa được chọn trước. Bản trước là `6128204`.

| Màn, giỏ | Trước: vào kệ | Trước: bị hủy | Sau: vào kệ | Sau: bị hủy |
|---|---|---|---|---|
| 12 món, giỏ thường | 12/20 | 4 | 20/20 | 0 |
| 12 món, giỏ mở | 4/20 | 16 | 20/20 | 0 |
| 144 món, giỏ thường | 12/20 | 4 | 20/20 | 0 |
| 144 món, giỏ mở | 0/20 | 16 | 20/20 | 0 |

- Khung p95 khi kéo: 16,8 ms khi ghim mẫu, 16,7 ms khi thu gọn mẫu.
- Từ sự kiện chạm tới hai khung vẽ sau: p95 khoảng 65 ms, bằng bản trước. Mục tiêu 50 ms trong kế hoạch **chưa đạt** theo cách đo này.
- `e2e/keo.spec.ts` lặp lại phép thử ở khung 360 × 640, thêm Tự do, và kiểm tra cả ô nhận.

![Đang kéo, phóng to mẫu, toàn cảnh sáu khoang](anh/mau-ghim.jpg)

## Quy tắc

- Thẻ trong giỏ chỉ có kéo và chạm (`touch-action: none` ngay từ đầu). Đổi trang, mở và thu giỏ nằm ở dải riêng.
- Lấy một món thì các món khác đứng yên. Trang chỉ tự đổi khi trống hẳn (`src/engine/pages.ts`).
- Ngón thứ hai, xoay máy, đổi ứng dụng hoặc mất con trỏ thì món về chỗ cũ.
- Mẫu chỉ hiện điều luật đòi hỏi: màu kèm ký hiệu, loại không kèm màu, bóng không kèm tên. Mẫu không đổi theo món đang cầm (`src/ui/Pinned.tsx`).
- Điện thoại thấp: ô trên tủ bốn tầng được thu xuống tới 35 px bề ngang để thấy đủ các tầng.

## Chưa kiểm tra

Chưa thử trên iPhone, iPad hay Android thật. Mục tiêu 19/20 trên từng máy thật và mức giảm 80% số lần mở ảnh lớn còn chờ người chơi thử.
