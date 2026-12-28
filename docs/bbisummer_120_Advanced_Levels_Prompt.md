# Prompt triển khai 120 bàn xếp nâng cao cho bbisummer princes

Bạn là agent phụ trách thiết kế nội dung và triển khai trong kho https://github.com/tai0112/GameCute. Đọc **bbisummer_120_Advanced_Levels_Plan.md** đính kèm. Mục 2 của plan là danh mục bàn bắt buộc. Hãy triển khai đủ 120 bàn Studio mới, ID 111–230, theo chủ đề và cách chơi đã nêu. Một bàn dùng chung luật và tiến độ ở 2D và 3D. Mở được cả hai cách hiển thị trong cùng ván.

## 1. Đọc source và lập bản đồ thay đổi

- Lấy main mới nhất, lấy commit 4b1bfe6 làm mốc tham chiếu. Kiểm tra hướng dẫn trong kho và giữ thay đổi đang làm của người dùng. Đọc stages.ts, design.ts, studio.ts, plan.ts, feast.ts, save.ts, Studio.tsx, Match.tsx, Pinned.tsx, guide.tsx, shared/protocol.ts và các bài kiểm thử hiện có.
- Chạy build và test nền. Xác định chỗ đang giới hạn ở LAST 110 và cách xử lý bàn XL, XXL. Dùng danh mục chương có dải ID để điều khiển chọn chương, nhãn, màn tiếp theo và thông tin màn. Đảm bảo tiếp cận được 111 ngay sau nhóm cũ. Kiểm tra giới hạn số ô, độ dài hàng và các ngưỡng camera.
- Giữ 110 màn Studio hiện tại và các bản nháp cũ, 20 bàn Xếp theo mẫu, 30 bàn Đi chợ. Tạo 120 bàn mới có ID ổn định. Giữ dải mã đề lịch sử OLD chỉ cho các đề đã tồn tại. Đảm bảo render và chấm dùng cùng phiên bản, dataVersion thay đổi khi dữ liệu đề thực sự đổi.

## 2. Thiết kế nội dung

1. Triển khai 12 chương × 10 bàn từ bảng thiết kế. Dùng bố cục đích riêng, tên riêng và bài toán riêng cho từng ID. Bắt đầu bằng 6 bàn đại diện 111, 126, 138, 152, 161, 230 để kiểm chứng. Sau khi kiểm chứng tiếp tục hoàn thiện đủ 120 bàn.
2. Độ khó tăng bằng ràng buộc, giỏ có đồ dư, manh mối liên khoang và thứ tự cần suy luận. Bàn đầu một chương giới thiệu luật bằng bố cục nhỏ. Bàn cuối kết hợp 3–4 nhóm điều kiện. Dùng tối đa 6 khoang và dành 144 vị trí cho tủ XXL. Nếu hình dung trong plan cần tính năng mới, triển khai đầy đủ hoặc điều chỉnh bố cục bằng luật hiện có và ghi rõ phương án tương đương. Cùng lúc sửa mặt mẫu, ghi chú và bộ chấm theo đề thực tế.
3. Rà soát cú pháp hiện có trong design.ts trước khi ghi dữ liệu. Ví dụ tham chiếu tầng trong DSL bắt đầu từ 0, còn hướng dẫn cho người chơi bắt đầu từ 1. Các liên kết sao chép và soi gương chỉ trỏ về tầng nguồn đã được tạo. Phiếu dùng chung có phạm vi đúng. Tạo đủ bản sao cho giỏ và dùng cùng cách chấm khi có nhiều đáp án. Với ghi chú “thấp đến cao”, các món cùng cỡ được đứng cạnh nhau nếu các luật khác cho phép.
4. Dùng hình tủ, màu, vật liệu và đạo cụ riêng cho từng chương. 2D và 3D cung cấp cùng tập manh mối. Không có luật bắt buộc chỉ nhìn thấy khi xoay 3D. Giữ nút 2D | 3D, mẫu ghim, tên món, vuốt ngang giỏ và kéo thẳng. Điện thoại xem cận từng khoang. Giữ lớp giao diện nhẹ, không dựng thêm WebGL cho bảng mẫu.
5. Mỗi ID cần có một ghi chú mục tiêu, một bước bắt đầu, ghi chú ở từng khoang và từng tầng liên quan, ví dụ ngắn và tiêu chí hoàn thành. Thêm dữ liệu ghi chú có cấu trúc vào đề nếu cần, dùng chung ở Studio và Match. Nút Luật và Gợi ý mở đúng khoang người chơi đang xem. Ghi rõ trái sang phải, tầng trên xuống dưới, ô nào đối chiếu với ô nào, đặc điểm nào được tự chọn và món dư xử lý ra sao. Ví dụ không lộ cả lời giải hoặc tên món trong đề bóng. Giữ hướng dẫn đọc mẫu cho tất cả người chơi, gợi ý tiết lộ vị trí chỉ trong chế độ được phép.
6. Rà soát mã thưởng phòng tiệc. Công thức Studio 100 + ID sẽ trùng mã Đi chợ khi ID Studio lên 201–230. Dùng dải mã riêng cho phần mới, giữ mã hiện có và kiểm tra không phát thưởng hai lần khi đổi 2D/3D, tải lại hoặc chơi lại. Giữ tiến độ và album cũ.

## 3. Kiểm chứng và bàn giao

- Thêm kiểm thử bao phủ đủ ID 111–230. Kiểm tra dữ liệu hợp lệ, từng đề có đáp án, ít nhất một bài sai bị từ chối, hoán đổi được ở đề nhiều đáp án và phần dư không cản hoàn thành. Kiểm tra biểu diễn mẫu, nhóm số, hướng đảo và tổng phiếu đúng với luật thật. Phát hiện bố cục trùng nếu chỉ đổi màu nền.
- Chạy build, unit test và kiểm thử trình duyệt hiện có. Kiểm tra chuyển 110 → 111, 220 → 221 và bàn 230. Thử lưu đang dở, đổi khoang và 2D/3D, chơi lại, bản lưu cũ, thưởng cũ, thưởng mới và lọc phòng theo sức chứa. Thử cử chỉ trên iPhone/iPad hoặc báo rõ nếu chỉ mô phỏng. Nhóm 144 vị trí cần kiểm tra độ dễ nhìn, quy mô từng khoang và hiệu năng.
- Bàn giao danh sách đủ 120 ID với tên, chương, số món, độ khó, mô tả luật và kết quả kiểm thử. Kèm ảnh cùng một bàn ở 2D/3D, ảnh Luật ở hai khoang khác nhau và video ngắn chuyển giữa ván. Nêu các quyết định điều chỉnh và phần chưa xác minh.
- Thực hiện theo quyền GitHub của phiên làm việc. Khi đã được chủ dự án giao quyền đưa bản đã kiểm tra lên main, đưa thay đổi lên main và gửi commit. Nếu quyền chưa có, bàn giao nhánh/PR với kết quả kiểm tra.
