import type { Look } from '../engine/plan'

export type Tier = 'dau' | 'lon' | 'kho' | 'ratkho' | 'chuyengia'
export const TIER_NAMES: Record<Tier, string> = { dau: 'Khám phá', lon: 'Tủ lớn, tùy chọn', kho: 'Khó', ratkho: 'Rất khó', chuyengia: 'Chuyên gia' }
/** Một chương Studio. Chọn chương, nhãn, tủ, màn kế tiếp và mốc thưởng đều đọc từ đây. */
export interface Chapter { name: string; from: number; to: number; tier: Tier; look: Look; story: string; /** Kỷ vật nhận khi xong đủ mười màn. */ prize?: string }
const chapter = (from: number, tier: Tier, look: Look, name: string, story: string, prize?: string): Chapter => ({ name, from, to: from + 9, tier, look, story, prize })
export const CHAPTERS: Chapter[] = [
  chapter(1, 'dau', 'men', 'Kem đào', 'Mochi mang tới một lá thư: “Mời Mây dự buổi tiệc đầu tiên!” Mình bắt đầu từ khay men Kem đào nhé.'),
  chapter(11, 'dau', 'hopqua', 'Kẹo bông', 'Đi tiệc thì phải có quà. Hộp quà Kẹo bông mở ra hai cánh, bạn gói giúp Mây nhé.'),
  chapter(21, 'dau', 'quay', 'Trà sữa', 'Trước khi đi, Mây ghé quầy Trà sữa. Mỗi khách một phiếu gọi món.'),
  chapter(31, 'dau', 'hoa', 'Mưa hoa', 'Ngoài hiên mưa hoa. Mây chia hoa vào từng khay kéo.'),
  chapter(41, 'dau', 'voso', 'Biển ngọc', 'Mây mượn ngọc trai của biển: tủ vỏ sò xếp theo sắc độ.'),
  chapter(51, 'dau', 'guong', 'Vườn hồng', 'Tới bàn trang điểm trong Vườn hồng. Chai cao để trên, phấn cất vào ngăn.'),
  chapter(61, 'dau', 'thiennga', 'Hồ thiên nga', 'Bên Hồ thiên nga có tủ đôi, khoang này soi bóng khoang kia.'),
  chapter(71, 'dau', 'vali', 'Trăng mật', 'Đóng vali thôi! Đọc thư rồi chọn đúng đồ, món thừa cứ để ở nhà.'),
  chapter(81, 'dau', 'phale', 'Pha lê', 'Tủ Pha lê giữ một câu đố. Hai dấu hiệu mới ra một món.'),
  chapter(91, 'dau', 'dahoi', 'Dạ hội', 'Buổi tiệc dưới trăng sắp bắt đầu. Mình dọn từng bàn nhé!'),
  chapter(101, 'lon', 'tiem', 'Tủ lớn', 'Sau buổi tiệc, cả phố muốn có một cửa tiệm như của Mây.'),
  chapter(111, 'kho', 'nodoi', 'Tiệm Nơ Đôi', 'Khách của tiệm lúc nào cũng đi hai người. Mỗi món phải tìm được bạn của mình.', 'chiếc nơ đôi'),
  chapter(121, 'kho', 'hoguong', 'Hồ Gương', 'Mặt hồ lặng như gương. Trên bờ có gì, dưới nước có nấy.', 'chiếc gương hồ'),
  chapter(131, 'kho', 'thapmen', 'Tháp Men', 'Tháp men xây từng bậc. Món thấp đứng trước, món cao đứng sau.', 'ngọn tháp men'),
  chapter(141, 'kho', 'anhsac', 'Tủ Ánh Sắc', 'Đèn bật lên là cả tủ đổi màu. Mình xếp màu cho thật khéo nhé.', 'chiếc đèn ánh sắc'),
  chapter(151, 'ratkho', 'phieu', 'Quầy Phiếu Đặt Hàng', 'Phiếu đặt hàng gửi về tới tấp. Đếm đủ từng dòng rồi hãy giao.', 'chiếc chuông quầy'),
  chapter(161, 'ratkho', 'valikin', 'Vali Bí Mật', 'Vali có hạn mà đồ thì nhiều. Chỉ mang món khớp với dấu hiệu thôi.', 'chiếc khóa vali'),
  chapter(171, 'ratkho', 'ngankeo', 'Vườn Ngăn Kéo', 'Mỗi ngăn kéo là một luống vườn nhỏ, có tấm nhãn riêng.', 'chậu hoa ngăn kéo'),
  chapter(181, 'ratkho', 'haimat', 'Cửa Hàng Hai Mặt', 'Cửa hàng có hai mặt đón khách, hai mặt phải ăn ý với nhau.', 'cánh cửa hai mặt'),
  chapter(191, 'chuyengia', 'khophale', 'Kho Pha Lê', 'Kho pha lê cất những món rất giống nhau. Nhìn đủ dấu hiệu mới lấy đúng.', 'viên pha lê lớn'),
  chapter(201, 'chuyengia', 'lehoi', 'Lễ Hội Ba Quầy', 'Ba quầy chung một giỏ hàng. Quầy nào cũng đang chờ bạn.', 'chong chóng lễ hội'),
  chapter(211, 'chuyengia', 'nhakinh', 'Nhà Kính XL', 'Nhà kính có bốn luống. Làm xong luống nào, chốt luống đó.', 'ngôi nhà kính nhỏ'),
  chapter(221, 'chuyengia', 'dahoixxl', 'Dạ Hội XXL', 'Đêm dạ hội lớn nhất của Mây có sáu gian. Đi từng gian một nhé.', 'vương miện dạ hội'),
]
export const chapterOf = (n: number) => CHAPTERS[Math.floor((n - 1) / 10)]
