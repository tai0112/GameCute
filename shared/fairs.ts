/** Kịch bản của 30 màn Đi chợ. Món bắt buộc và luật chọn cỡ là cố định; cỡ cụ thể và chỗ bày vẫn xáo theo ván. */
export interface FairDesign {
  title: string; note: string
  /** Nhóm hàng chắc chắn có trong danh sách. Thêm :0, :1, :2 là khóa cỡ nhỏ, vừa, lớn. */
  must?: string[]
  /** Cỡ của các món còn lại: toàn nhỏ, toàn lớn, hoặc xen kẽ nhỏ và lớn. */
  size?: 'nho' | 'lon' | 'xen'
  /** Số lượng tối đa mỗi dòng, và có bắt mọi dòng đều lấy nhiều không. */
  max?: number; bulk?: boolean
  /** Bày thêm món khác loại nhưng cùng giá với món cần mua. */
  same?: boolean
  /** Món chủ đề dựng thành tượng lớn, để nhìn ảnh nhỏ cũng biết phiên chợ nào. */
  hero: string
  /** Màu cờ và đồ trang trí của phiên chợ. */
  flag: [string, string]; deco: 'bong' | 'sao' | 'hoa' | 'long' | 'tim'
}
export const FAIRS: FairDesign[] = [
  // C01–10 · Chợ nhỏ: ba khu, bốn dòng
  { title: 'Chợ sớm', note: 'Bốn món, mỗi món một phần. Nhìn hình rồi nhìn quy cách nhé.', must: ['tao', 'suadau', 'banhquy'], flag: ['#ff9dbb', '#fff6e8'], deco: 'bong', hero: 'tao:2' },
  { title: 'Bữa sáng của Mây', note: 'Bánh, sữa và trái cây cho bữa sáng.', must: ['chuoi', 'suachuoi', 'bonglan', 'suachua'], flag: ['#ffd666', '#fff6e8'], deco: 'hoa', hero: 'chuoi:1 suachuoi:1' },
  { title: 'Toàn món bé xíu', note: 'Hầu hết là cỡ nhỏ nhất. Đừng lấy nhầm gói lớn.', size: 'nho', flag: ['#9fc8f5', '#fffaf4'], deco: 'tim', hero: 'suachua:0 suachua:0 suachua:0' },
  { title: 'Hai loại sữa', note: 'Sữa dâu và sữa chuối trông gần giống nhau, nhìn kỹ hộp nhé.', must: ['suadau', 'suachuoi', 'dautay'], flag: ['#ffb3c8', '#ffe59a'], deco: 'bong', hero: 'suadau:1 suachuoi:1' },
  { title: 'Bánh thỏ, bánh gấu', note: 'Hai loại bánh cùng giá. Mua đúng loại ghi trong danh sách.', must: ['banhtho'], same: true, flag: ['#e8b878', '#fffaf4'], deco: 'tim', hero: 'banhtho:1 banhgau:1' },
  { title: 'Túi lớn cho cả nhà', note: 'Hôm nay mua cỡ lớn.', size: 'lon', flag: ['#8fdccb', '#fffaf4'], deco: 'long', hero: 'phomai:2' },
  { title: 'Cùng món, hai cỡ', note: 'Có một món cần cả cỡ nhỏ lẫn cỡ lớn.', must: ['suadau:0', 'suadau:2'], flag: ['#c9b3f5', '#fffaf4'], deco: 'sao', hero: 'suadau:0 suadau:2' },
  { title: 'Giỏ trái cây', note: 'Ba loại trái cây và một món sữa.', must: ['tao', 'cam', 'dautay', 'suachua'], flag: ['#ff9d9d', '#c8efc4'], deco: 'hoa', hero: 'tao:0 cam:0 dautay:0' },
  { title: 'Một nhỏ, một lớn', note: 'Cỡ nhỏ và cỡ lớn xen kẽ, đọc từng dòng nhé.', size: 'xen', flag: ['#ffc77a', '#c9b3f5'], deco: 'sao', hero: 'banhquy:0 banhquy:2' },
  { title: 'Chợ phiên cuối tuần', note: 'Có món cần lấy hai phần. Đếm số lượng trước khi về quầy.', must: ['cam', 'phomai', 'banhgau'], max: 2, flag: ['#ff8cae', '#8fdccb'], deco: 'long', hero: 'cam:1 phomai:0 banhgau:0' },
  // C11–20 · Chợ phố: bốn khu, sáu dòng
  { title: 'Chợ phố lên đèn', note: 'Có thêm khu nước. Món ở khu bạn đứng được đưa lên đầu danh sách.', must: ['nuoccam', 'tao'], flag: ['#ffcf7a', '#c9b3f5'], deco: 'long', hero: 'nuoccam:2' },
  { title: 'Đọc kỹ dung tích', note: 'Ba chai nước, mỗi chai một dung tích.', must: ['nuoccam:0', 'tradao:1', 'nuocsuoi:2'], flag: ['#8fdccb', '#7cc4f2'], deco: 'bong', hero: 'nuoccam:0 tradao:1 nuocsuoi:2' },
  { title: 'Mua đôi', note: 'Dòng nào cũng cần hai phần.', bulk: true, flag: ['#ff9dbb', '#ffd894'], deco: 'tim', hero: 'bonglan:0 bonglan:0' },
  { title: 'Tiệc trà chiều', note: 'Trà, bánh và dâu cho sáu bạn.', must: ['tradao', 'bonglan', 'banhquy', 'dautay', 'suachua'], flag: ['#f58b6b', '#fff6e8'], deco: 'hoa', hero: 'tradao:1 bonglan:1' },
  { title: 'Nước cam ba chai', note: 'Cùng là nước cam nhưng cần hai dung tích khác nhau.', must: ['nuoccam:0', 'nuoccam:2'], flag: ['#ffa53d', '#fff6e8'], deco: 'bong', hero: 'nuoccam:0 nuoccam:2' },
  { title: 'Cùng giá khác món', note: 'Quầy có món cùng giá nhưng khác loại. Tiền khớp chưa chắc đã đúng.', must: ['banhgau', 'banhtho'], same: true, flag: ['#b9805a', '#ffe8cf'], deco: 'sao', hero: 'banhgau:2' },
  { title: 'Dồn một góc phố', note: 'Phần lớn món nằm ở hai khu. Đi một vòng thôi là đủ.', must: ['suadau', 'suachuoi', 'phomai', 'tao', 'cam'], flag: ['#9fc8f5', '#ff9d9d'], deco: 'hoa', hero: 'cam:1 suachuoi:1' },
  { title: 'Nhỏ to xen kẽ', note: 'Cỡ nhỏ và cỡ lớn xen nhau qua sáu dòng.', size: 'xen', flag: ['#c9b3f5', '#8fdccb'], deco: 'sao', hero: 'soda:0 soda:2' },
  { title: 'Phiếu của Mochi', note: 'Mochi viết phiếu toàn gói nhỏ, có dòng lấy hai.', size: 'nho', must: ['phomai', 'suachua'], flag: ['#ffd666', '#ff9dbb'], deco: 'tim', hero: 'phomai:0 suachua:0' },
  { title: 'Đêm hội chợ phố', note: 'Gom mọi điều vừa học: hai cỡ, hai phần và món cùng giá.', must: ['soda:0', 'soda:2', 'banhtho'], same: true, flag: ['#8667b4', '#ffcf7a'], deco: 'long', hero: 'soda:1 banhtho:1' },
  // C21–30 · Siêu thị: sáu khu, tám dòng
  { title: 'Siêu thị mở cửa', note: 'Đủ sáu khu. Quầy thanh toán vẫn ở chỗ cũ.', flag: ['#7cc4f2', '#fffaf4'], deco: 'bong', hero: 'tuivai:1' },
  { title: 'Nồi canh rau củ', note: 'Bốn loại rau củ và vài món cho bếp.', must: ['carot', 'cachua', 'khoai', 'cu', 'nuocsuoi'], flag: ['#a9d98a', '#ff8a3d'], deco: 'hoa', hero: 'carot:1 cachua:0 cu:0' },
  { title: 'Cùng giá, khác kệ', note: 'Nhiều món cùng giá nằm ở khu khác. Đọc tên trước khi lấy.', must: ['banhtho', 'banhgau'], same: true, flag: ['#f3b562', '#fffaf4'], deco: 'sao', hero: 'banhtho:1 khoai:1' },
  { title: 'Dọn nhà cuối tuần', note: 'Khăn giấy, xà phòng, nến và túi vải.', must: ['khangiay', 'xaphong', 'nen', 'tuivai'], flag: ['#c9b3f5', '#a9c9f7'], deco: 'bong', hero: 'khangiay:0 xaphong:0 nen:0' },
  { title: 'Mua ba phần', note: 'Dòng nào cũng từ hai phần trở lên. Đếm kỹ kẻo dư.', bulk: true, flag: ['#f2628a', '#fffaf4'], deco: 'tim', hero: 'chuoi:0 chuoi:0 chuoi:0' },
  { title: 'Kho hàng cỡ lớn', note: 'Gói lớn nhất cho cả tháng.', size: 'lon', flag: ['#8fdccb', '#f3b562'], deco: 'long', hero: 'khangiay:2' },
  { title: 'Vừa khít ví', note: 'Lấy nhầm một cỡ là ví thiếu hoặc thừa ngay. Nhìn dòng Còn nhé.', must: ['suadau:1', 'suachuoi:1', 'tradao:1', 'nuoccam:1'], same: true, flag: ['#ff9dbb', '#8fdccb'], deco: 'sao', hero: 'suadau:1 tradao:1' },
  { title: 'Dã ngoại mùa hè', note: 'Nước, trái cây, bánh và túi vải đi dã ngoại.', must: ['nuoccam', 'soda', 'chuoi', 'dautay', 'bonglan', 'tuivai'], flag: ['#ffd666', '#7cc4f2'], deco: 'hoa', hero: 'chuoi:0 soda:0 tuivai:0' },
  { title: 'Đơn hàng sinh đôi', note: 'Hai món cần cả hai cỡ, tính là bốn dòng.', must: ['khangiay:0', 'khangiay:2', 'suadau:0', 'suadau:2'], flag: ['#a9c9f7', '#ff9dbb'], deco: 'tim', hero: 'khangiay:0 khangiay:2' },
  { title: 'Phiên chợ của Mây', note: 'Chuyến mua sắm lớn nhất cho buổi tiệc của Mây.', must: ['bonglan', 'dautay', 'soda:0', 'soda:2', 'nen'], same: true, bulk: false, flag: ['#8667b4', '#ffcf7a'], deco: 'long', hero: 'bonglan:2 nen:1' },
]
