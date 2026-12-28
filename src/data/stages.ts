import type { BayDesign, Design, Role } from '../engine/design'

/**
 * 110 màn Studio, mỗi màn là một bố cục đích viết tay. Cách đọc ký hiệu ở engine/design.ts.
 * Máy chỉ chọn món cụ thể hợp với bố cục và xáo giỏ, không tự nghĩ ra bố cục.
 */
const bay = (rule: string, note: string, rows: string[], more: Partial<BayDesign> = {}): BayDesign => ({ rule, note, rows, ...more })
const one = (title: string, role: Role, rule: string, note: string, rows: string[], more: Partial<BayDesign> & Pick<Design, 'extra'> = {}): Design => { const { extra, ...b } = more; return { title, role, bays: [bay(rule, note, rows, b)], ...(extra ? { extra } : {}) } }
const many = (title: string, role: Role, bays: BayDesign[], more: Partial<Design> = {}): Design => ({ title, role, bays, ...more })

const MIRROR = 'Hàng dưới là gương của hàng trên: đảo trái sang phải, cùng màu là được.'
export const CHAPTER_STORY = [
  'Mochi mang tới một lá thư: “Mời Mây dự buổi tiệc đầu tiên!” Mình bắt đầu từ khay men Kem đào nhé.',
  'Đi tiệc thì phải có quà. Hộp quà Kẹo bông mở ra hai cánh, bạn gói giúp Mây nhé.',
  'Trước khi đi, Mây ghé quầy Trà sữa. Mỗi khách một phiếu gọi món.',
  'Ngoài hiên mưa hoa. Mây chia hoa vào từng khay kéo.',
  'Mây mượn ngọc trai của biển: tủ vỏ sò xếp theo sắc độ.',
  'Tới bàn trang điểm trong Vườn hồng. Chai cao để trên, phấn cất vào ngăn.',
  'Bên Hồ thiên nga có tủ đôi, khoang này soi bóng khoang kia.',
  'Đóng vali thôi! Đọc thư rồi chọn đúng đồ, món thừa cứ để ở nhà.',
  'Tủ Pha lê giữ một câu đố. Hai dấu hiệu mới ra một món.',
  'Buổi tiệc dưới trăng sắp bắt đầu. Mình dọn từng bàn nhé!',
  'Sau buổi tiệc, cả phố muốn có một cửa tiệm như của Mây.',
]

export const STAGES: Design[] = [
  // ───── S01–10 · Kem đào: khay men, dải màu, cặp đôi, soi gương
  one('Khay men hai màu', 'mo', 'Dải màu', 'Nửa khay màu này, nửa khay màu kia. Loại nào cũng được.', ['h h k k', 'k k h h']),
  one('Từng cặp chai', 'bien', 'Cặp cùng loại', 'Hai ô cùng chữ cần hai món cùng loại, ví dụ hai thỏi son.', ['1 1 2 2', '3 3 4 4'], { same: 'kind' }),
  one('Ba dải kem đào', 'mo', 'Dải màu', 'Mỗi tầng một dải màu, dải giữa ngắn hơn.', ['h h h h', 'd d d', 'k k k k']),
  one('Quầy kem ba vị', 'nhieu', 'Ba khay ba vị', 'Mỗi khay một vị: dâu, kem, bạc hà. Trong khay xếp sao cũng đúng.', ['d d d', 'k k k', 'x x x']),
  one('Soi gương', 'bien', 'Gương trên dưới', 'Hàng trên theo màu. Hàng dưới đảo lại như trong gương.', ['h h k k x x', '< 0 tone']),
  one('Khay của riêng bạn', 'nghi', 'Mỗi tầng một màu', 'Mỗi tầng chọn một màu bạn thích, cả tầng cùng màu đó.', ['? ? ? | all tone', '? ? ? | all tone', '? ? ? | all tone']),
  one('Mặt nước đào', 'bien', 'Tầng trên in bóng', 'Hai tầng dưới lặp lại màu của tầng đầu: một tầng y hệt, một tầng đảo ngược.', ['h k x t', '= 0 tone', '< 0 tone']),
  one('Đừng đứng cạnh nhau', 'nhieu', 'Cạnh nhau khác màu', 'Hai món đứng sát nhau phải khác màu. Còn lại tùy bạn.', ['? ? ? ? | apart tone', '? ? ? ? | apart tone', '? ? ? ? | apart tone']),
  one('Cặp đôi trong gương', 'hop', 'Cặp và gương', 'Tầng một ghép cặp cùng loại. Tầng hai theo màu, tầng ba là gương của tầng hai.', ['1 1 2 2', 'h k k h', '< 1 tone'], { same: 'kind' }),
  one('Quầy Kem đào mở cửa', 'ket', 'Dải màu, loại và gương', 'Tầng một theo màu, tầng hai theo loại, tầng ba soi gương tầng một.', ['h h h k k k', 'P P N N S S', '< 0 tone']),

  // ───── S11–20 · Kẹo bông: hộp quà hai cánh
  one('Nơ nào đi đôi?', 'mo', 'Nắp đối diện', 'Hai cánh hộp soi nhau qua vách giữa. Ô cùng chữ thì cùng kiểu nắp.', ['1 2 2 1', '3 4 4 3'], { same: 'topper', split: true }),
  one('Nắp nào hộp nấy', 'mo', 'Đúng kiểu nắp', 'Nhìn hình nắp trên nhãn rồi chọn món đội đúng nắp đó.', ['^no ^no ^tim ^tim', '^la ^la ^tho ^tho'], { split: true }),
  one('Hộp kẹo tự gói', 'nghi', 'Mỗi tầng một kiểu nắp', 'Mỗi tầng tự chọn một kiểu nắp cho cả hai món.', ['? ? | all topper', '? ? | all topper', '? ? | all topper', '? ? | all topper']),
  one('Nửa còn lại', 'bien', 'Hoàn thiện nửa kia', 'Cánh trái đã gói sẵn. Gói cánh phải cho nắp soi gương cánh trái.', ['1! 2! 3! 3 2 1', '4! 5! 6! 6 5 4'], { same: 'topper', split: true }),
  one('Đổi cánh chéo nhau', 'bien', 'Nắp chéo góc', 'Tìm bạn cùng nắp nằm chéo ở tầng dưới.', ['1 2 3 4', '4 3 2 1', '5 6 6 5'], { same: 'topper', split: true }),
  one('Cặp màu tự do', 'nhieu', 'Cặp cùng màu', 'Sáu cặp cùng màu. Cặp nào vào chỗ nào cũng được.', ['1 1 2 2 3 3', '4 4 5 5 6 6'], { same: 'tone' }),
  one('Cùng nắp, khác màu', 'hop', 'Cặp nắp, màu xen kẽ', 'Mỗi cặp cùng nắp, nhưng hai món cạnh nhau phải khác màu.', ['1 1 2 2 | apart tone', '3 3 4 4 | apart tone', '5 5 6 6 | apart tone'], { same: 'topper' }),
  one('Ruy băng đan', 'bien', 'Nơ và tim đan nhau', 'Nơ và tim đan chéo như ruy băng quấn quanh hộp.', ['^no ^tim ^no', '^tim ^no ^tim', '^no ^tim ^no', '^tim ^no ^tim']),
  one('Gói theo bộ', 'nhieu', 'Đủ bộ trong mỗi cánh', 'Mỗi cánh hộp cần hai món Sữa dâu và một món Bánh thỏ, đứng sao cũng được.', ['[@dau @dau @banh] [@dau @dau @banh]', '[@dau @banh @banh] [@dau @banh @banh]'], { split: true }),
  one('Hộp quà Kẹo bông', 'ket', 'Nắp, cặp và nửa có sẵn', 'Tầng một ghép nắp đối diện, tầng hai hoàn thiện nửa kia, tầng ba buộc nơ.', ['1 2 3 3 2 1', '4! 5! 6! 6 5 4', '^no ^no ^tim ^tim ^no ^no'], { same: 'topper', split: true }),

  // ───── S21–30 · Trà sữa: ly cao thấp, phiếu gọi món
  one('Ly cao, ly thấp', 'mo', 'Tầng theo chiều cao', 'Món cao đứng tầng trên, món thấp đứng tầng dưới.', ['cao cao cao cao', 'thap thap thap thap']),
  one('Bậc thang trân châu', 'bien', 'Thấp dần, cao dần', 'Tầng một thấp tới cao, tầng hai cao xuống thấp. Bằng nhau vẫn được.', ['? ? ? ? ? | up', '? ? ? ? ? | down']),
  one('Phiếu gọi món', 'mo', 'Đủ món theo phiếu', 'Mỗi tầng là một phiếu: một son, một phấn, một nước hoa. Thứ tự tùy bạn.', ['[S P N]', '[S P N]', '[S P N]']),
  one('Ba cỡ thẳng hàng', 'bien', 'Cột theo chiều cao', 'Mỗi cột một cỡ: thấp, vừa, cao.', ['thap vua cao', 'thap vua cao', 'thap vua cao', 'thap vua cao']),
  one('Khách quen, khách lạ', 'nhieu', 'Bốn phiếu khác nhau', 'Mỗi nửa tầng là một phiếu riêng. Đọc phiếu rồi bày đủ món.', ['[S S N] [P M D]', '[O O E] [A K K]'], { split: true }),
  one('Ly dâu, ly kem', 'hop', 'Chiều cao và màu', 'Mỗi ô cần đúng cả chiều cao lẫn màu.', ['cao+h cao+h cao+k cao+k', 'thap+h thap+h thap+k thap+k']),
  one('Giờ nghỉ trưa', 'nghi', 'Hai đầu có luật', 'Món thấp đứng đầu, món cao đứng cuối. Ở giữa bày gì cũng được.', ['thap ? ? cao', 'thap ? ? cao', 'thap ? ? cao']),
  one('Mỗi khách một kiểu', 'nhieu', 'Mỗi tầng đủ loại', 'Trong một tầng không có hai món cùng loại.', ['? ? ? ? | diff kind', '? ? ? ? | diff kind', '? ? ? ? | diff kind', '? ? ? ? | diff kind']),
  one('Đôi ly cao thấp', 'bien', 'Từng đôi cao thấp', 'Mỗi đôi gồm một món cao và một món thấp, ai đứng trước cũng được.', ['[cao thap] [cao thap] [cao thap]', '[cao vua] [cao vua] [cao vua]']),
  one('Quầy Trà sữa đông khách', 'ket', 'Phiếu, cỡ và bậc thang', 'Tầng một toàn ly cao, tầng hai theo hai phiếu, tầng ba xếp thấp tới cao.', ['cao cao cao cao cao', '[S P N] [O E]', '? ? ? ? ? | up']),

  // ───── S31–40 · Mưa hoa: khay kéo theo cánh hoa
  one('Bông hoa ba lớp', 'mo', 'Mỗi lớp cánh một màu', 'Cánh ngoài hồng, nhụy đỏ, cánh dưới tím.', ['h h h', 'd d', 't t t']),
  one('Vườn tự trồng', 'nghi', 'Mỗi khay một màu', 'Chọn màu cho từng khay hoa, cả khay cùng màu là đẹp.', ['? ? | all tone', '? ? ? ? | all tone', '? ? | all tone']),
  one('Cánh hồng, nhụy kem', 'mo', 'Nhóm cánh hoa', 'Mỗi bông có hai cánh hồng và một nhụy kem, xoay hướng nào cũng được.', ['[h h k] [h h k]', '[t t k] [t t k]'], { split: true }),
  one('Lá che hoa', 'bien', 'Lá hai đầu', 'Nắp lá đứng hai đầu khay, giữa là phấn và bảng mắt.', ['^la P P ^la', '^la M M ^la', '^la O O ^la']),
  one('Bó hoa ba sắc', 'nhieu', 'Mỗi khay ba màu', 'Ba món trong một khay phải khác màu nhau.', ['? ? ? | diff tone', '? ? ? | diff tone', '? ? ? | diff tone', '? ? ? | diff tone']),
  one('Hoa đôi trong mưa', 'bien', 'Cặp loại cách nhau', 'Cặp cùng loại nhảy cách một ô, như hai giọt mưa.', ['1 2 1 2', '3 4 3 4', '5 6 5 6'], { same: 'kind' }),
  one('Mỗi cánh một món', 'nhieu', 'Đủ sắc hoa, không đứng sát', 'Cả tủ cần bốn hồng, bốn tím, bốn bạc hà, tầng nào cũng được. Hai món cạnh nhau phải khác màu.', ['[a: h t h t] | apart tone', '[a: h x t x] | apart tone', '[a: h x t x] | apart tone']),
  one('Khay kéo so le', 'bien', 'Loại theo ô, màu theo nhóm', 'Đầu khay là loại, cuối khay là một nhóm màu.', ['S S [h k]', 'N N [t x]', 'D D [k d]']),
  one('Cánh hoa có tên', 'hop', 'Loại và màu, rồi nắp', 'Tầng một đủ cả loại và màu. Tầng hai mỗi đôi cùng nắp, tầng ba soi gương màu tầng một.', ['S+h N+h S+t N+t', '1 1 2 2', '< 0 tone'], { same: 'topper' }),
  one('Hộp Mưa hoa đậy nắp', 'ket', 'Nhóm cánh rồi đậy nắp', 'Bày hai bông hoa, thêm hàng lá, cuối cùng đậy đúng kiểu nắp.', ['[h h h k k]', '^la ^la ^la', '[t t t x x]', '^tim ^no ^sao ^no ^tim']),

  // ───── S41–50 · Biển ngọc: sắc độ, cặp trái phải
  one('Sóng ba sắc', 'mo', 'Sắc độ từ đậm tới nhạt', 'Đỏ dâu, hồng rồi kem: màu nhạt dần như sóng vào bờ.', ['d d h h k k', 'd d h h k k']),
  one('Vỏ sò khép đôi', 'bien', 'Màu đối xứng', 'Hai nửa vỏ sò cùng màu, gặp nhau ở giữa.', ['1 2 3 3 2 1', '4 5 5 4'], { same: 'tone' }),
  one('Hạt ngọc nào cũng xinh', 'nghi', 'Hai đầu cùng loại', 'Hai hạt ngoài cùng cùng loại. Bên trong tùy bạn.', ['1 ? ? ? 1', '2 ? ? ? 2', '3 ? ? ? 3'], { same: 'kind' }),
  one('Dòng biển ngược', 'bien', 'Sắc độ đảo chiều', 'Tầng dưới chảy ngược tầng trên. Tầng cuối lại xuôi dòng.', ['n d h k x t', '< 0 tone', '= 0 tone']),
  one('Bạch tuộc đếm ngọc', 'nhieu', 'Mỗi tầng đủ sáu màu', 'Mỗi tầng có đủ sáu màu, không màu nào lặp lại.', ['? ? ? ? ? ? | diff tone', '? ? ? ? ? ? | diff tone', '? ? ? ? ? ? | diff tone']),
  one('Thềm san hô', 'mo', 'Sắc độ theo cột', 'Mỗi cột một màu, đậm bên trái, nhạt bên phải.', ['n d h k', 'n d h k', 'n d h k', 'n d h k']),
  one('Cá ngựa bơi cặp', 'nhieu', 'Đôi cùng bộ, khác màu', 'Cả tầng cùng một bộ, nhưng cạnh nhau phải khác màu.', ['? ? ? ? ? | all theme, apart tone', '? ? ? ? ? | all theme, apart tone', '? ? ? ? ? | all theme, apart tone']),
  one('Rạn ngọc nửa chìm', 'bien', 'Nửa sóng có sẵn', 'Bên trái đã có ngọc. Hoàn thiện nửa phải cho màu cân nhau.', ['1! 2! 3! 3 2 1', '4! 5! 5 4', '6! 7! 8! 8 7 6'], { same: 'tone' }),
  one('Ngọc cao, ngọc thấp', 'hop', 'Sắc độ và chiều cao', 'Tầng một theo màu, tầng hai cùng màu nhưng phải thấp tới cao.', ['x x h h k k', '? ? ? ? ? | all theme, up', '< 0 tone']),
  one('Tủ vỏ sò Biển ngọc', 'ket', 'Sóng, cặp và cột', 'Bốn tầng sóng: sắc độ, gương, cặp màu và một tầng đủ màu.', ['d d h h k k', '< 0 tone', '1 2 3 3 2 1', '? ? ? ? ? ? | diff tone'], { same: 'tone' }),

  // ───── S51–60 · Vườn hồng: bàn gương, chai cao tầng mở, phấn trong ngăn
  one('Bàn gương của Mây', 'mo', 'Chai cao lên kệ, phấn vào ngăn', 'Chai cao đứng hai tầng trên. Phấn và bảng mắt cất ngăn dưới.', ['cao cao cao cao', 'cao cao cao cao', '[P P M M]'], { split: true }),
  many('Hai bên chiếc gương', 'bien', [bay('Bên trái theo loại', 'Bày đúng loại từng ô.', ['N N N', 'E E A', 'P P P']), bay('Bên phải soi gương', 'Mỗi tầng cùng loại với bên trái, đảo chiều qua gương.', ['< 0.0 kind', '< 0.1 kind', '< 0.2 kind'])]),
  one('Ngăn kéo bí mật', 'mo', 'Mỗi ngăn một nhóm', 'Mỗi ngăn một nhóm đồ. Trong ngăn xếp tùy ý.', ['[N N N]', '[S S O O]', '[P P]', '[M M D D]']),
  one('Buổi sáng thong thả', 'nghi', 'Chỉ cần đúng tầng', 'Tầng trên đồ cao, tầng dưới đồ thấp, ở giữa thoải mái.', ['cao cao cao', '? ? ? ? ?', 'thap thap thap']),
  one('Hồng leo giàn', 'bien', 'Màu leo chéo', 'Màu hồng leo chéo từ dưới lên trên giàn.', ['k k k h', 'k k h x', 'k h x x', 'h x x x']),
  one('Bàn trang điểm hai người', 'nhieu', 'Mỗi người một bộ đồ', 'Bên trái Sữa dâu, bên phải Bánh thỏ. Mỗi bên một son, một nước hoa, một phấn, một dưỡng da.', ['[a: S+@dau N+@dau] [b: S+@banh N+@banh]', '[a: P+@dau D+@dau] [b: P+@banh D+@banh]'], { split: true }),
  many('Gương trong gương', 'bien', [bay('Màu soi trên dưới', MIRROR, ['h d h k', '< 0 tone', '? ? ? ? | all theme']), bay('Nắp soi trên dưới', 'Hàng dưới là gương của hàng trên theo kiểu nắp.', ['^la ^tim ^no ^la', '< 0 topper', '? ? ? ? | all kind'])]),
  one('Giỏ hồng ba tầng', 'nhieu', 'Mỗi tầng một màu, khác loại', 'Cả tầng cùng màu nhưng không món nào cùng loại.', ['? ? ? ? | all tone, diff kind', '? ? ? ? | all tone, diff kind', '? ? ? ? | all tone, diff kind']),
  many('Người làm vườn tỉ mỉ', 'hop', [bay('Cao và đúng bộ', 'Tầng trên đồ cao của bộ Sữa dâu, tầng dưới theo phiếu.', ['cao+@dau cao+@dau cao+@dau cao+@dau', '[S P O]', '1 2 2 1'], { same: 'tone' }), bay('Thấp và đúng bộ', 'Tầng trên đồ của bộ Bánh thỏ, tầng dưới xếp thấp tới cao.', ['@banh @banh @banh @banh', '? ? ? | up', '1 1 2 2'], { same: 'topper' })]),
  many('Vườn hồng khai hội', 'ket', [bay('Kệ chai cao', 'Chai cao tầng một và hai, phấn trong ngăn dưới.', ['cao+h cao+h cao+k cao+k', '? ? ? ? | diff kind', '[P P M M]']), bay('Kệ soi gương', 'Hai tầng trên soi gương khoang bên. Tầng cuối ghép cặp nắp.', ['< 0.0 tone', '< 0.1 kind', '1 2 2 1'], { same: 'topper' })]),

  // ───── S61–70 · Hồ thiên nga: tủ đôi, bóng, khoang mẫu
  many('Bóng trên mặt hồ', 'mo', [bay('Nhìn bóng đoán món', 'Mẫu chỉ còn bóng. Nhìn nắp và dáng để tìm đúng món.', ['* * *', '* * *'], { shade: true }), bay('Cùng loại khoang bên', 'Mỗi ô cùng loại với ô tương ứng ở khoang bên cạnh.', ['= 0.0 kind', '= 0.1 kind'])]),
  many('Khoang mẫu, khoang mình', 'mo', [bay('Khoang mẫu bày sẵn', 'Khoang này đã bày sẵn cho bạn nhìn. Sang khoang bên nhé.', ['h! h! k! k!', 'x! t! t! x!']), bay('Cùng màu khoang mẫu', 'Cùng màu với khoang mẫu, đúng từng ô.', ['= 0.0 tone', '= 0.1 tone'])]),
  one('Thiên nga soi bóng', 'bien', 'Bóng và gương', 'Tầng một nhìn bóng. Tầng hai cùng nắp với tầng một, tầng ba cùng nắp nhưng đảo chiều.', ['* * * * *', '= 0 topper', '< 0 topper'], { shade: true }),
  many('Đôi cánh trắng', 'nhieu', [bay('Cánh trái', 'Mỗi tầng một màu do bạn chọn.', ['? ? ? | all tone', '? ? ? | all tone', '? ? ? | all tone']), bay('Cánh phải', 'Cùng màu với cánh trái, đối xứng qua giữa.', ['< 0.0 tone', '< 0.1 tone', '< 0.2 tone'])]),
  many('Chiều yên bên hồ', 'nghi', [bay('Tự do một nửa', 'Khoang này bày gì cũng được, miễn mỗi tầng cùng bộ.', ['? ? ? | all theme', '? ? ? | all theme']), bay('Chỉ nhìn cỡ', 'Tầng trên đồ cao, tầng dưới đồ thấp.', ['cao cao cao', 'thap thap thap'])]),
  many('Lông vũ đổi chỗ', 'bien', [bay('Bóng bên trái', 'Tầng đầu nhìn bóng, tầng sau theo loại.', ['* * * *', 'S N S N'], { shade: true }), bay('Đổi tầng', 'Tầng một giống loại tầng hai bên kia, tầng hai giống tầng một.', ['= 0.1 kind', '= 0.0 kind'])]),
  many('Hai chị em thiên nga', 'nhieu', [bay('Chị thích dâu', 'Danh sách chung cả khoang: ba son, ba nước hoa, hai phấn, đều bộ Sữa dâu.', ['[a: S+@dau S+@dau S+@dau P+@dau]', '[a: N+@dau N+@dau N+@dau P+@dau]']), bay('Em thích bánh', 'Danh sách chung cả khoang: ba bảng mắt, ba sơn móng, hai kẻ mắt, đều bộ Bánh thỏ.', ['[a: M+@banh M+@banh M+@banh K+@banh]', '[a: O+@banh O+@banh O+@banh K+@banh]'])]),
  many('Mặt hồ gợn sóng', 'bien', [bay('Sóng màu', 'Màu lên xuống như sóng.', ['x t x t x', 't x t x t', 'x t x t x']), bay('Sóng nắp', 'Hai kiểu nắp lên xuống ngược với màu bên kia.', ['1 2 1 2 1', '2 1 2 1 2', '1 2 1 2 1'], { same: 'topper' })]),
  many('Vũ điệu tủ đôi', 'hop', [bay('Bóng và cặp', 'Tầng một nhìn bóng, tầng hai cặp cùng màu, tầng ba thấp tới cao.', ['* * * *', '1 2 2 1', '? ? ? ? | up'], { shade: true, same: 'tone' }), bay('Soi khoang bên', 'Tầng một cùng nắp, tầng hai cùng màu và đảo chiều, tầng ba cao xuống thấp.', ['= 0.0 topper', '< 0.1 tone', '? ? ? ? | down'])]),
  many('Đêm diễn Hồ thiên nga', 'ket', [bay('Màn một', 'Bóng, màu rồi phiếu đồ diễn.', ['* * * * *', 'x x t t k', '[S P N O D]', '1 2 3 2 1'], { shade: true, same: 'kind' }), bay('Màn hai', 'Soi lại màn một: cùng loại, đảo màu, rồi hai tầng tự bày theo luật.', ['= 0.0 kind', '< 0.1 tone', '? ? ? ? ? | diff kind', '? ? ? ? ? | apart tone'])]),

  // ───── S71–80 · Trăng mật: vali, chọn theo thư, được để lại món dư
  one('Vali đi dự tiệc', 'mo', 'Mang đúng tám món', 'Thư dặn: mỗi ngăn vali một đôi son, nước hoa, phấn và dưỡng da. Bốn món còn lại để ở nhà.', ['S S N N', 'P P D D'], { split: true, extra: 4 }),
  one('Túi nhỏ ven biển', 'mo', 'Chỉ mang màu của biển', 'Biển hợp màu bạc hà, tím và kem. Món màu khác để lại nhé.', ['x x t t', 'k k x x'], { extra: 4 }),
  one('Hai ngăn vali', 'bien', 'Mỗi ngăn một người', 'Ngăn trái đồ bộ Sữa dâu, ngăn phải đồ bộ Bánh thỏ. Không mang phấn má.', ['[S+@dau N+@dau O+@dau] [S+@banh N+@banh O+@banh]', '[M+@dau D+@dau E+@dau] [M+@banh D+@banh E+@banh]'], { split: true, extra: 5 }),
  one('Vali tự chọn', 'nghi', 'Mỗi hàng một bộ', 'Mang gì cũng được, miễn mỗi hàng cùng một bộ. Thừa thì để nhà.', ['? ? ? ? | all theme', '? ? ? ? | all theme', '? ? ? | all theme'], { extra: 6 }),
  one('Quà cho cô hàng xóm', 'nhieu', 'Ba gói, mỗi gói ba màu', 'Mỗi hàng là một gói quà có ba màu khác nhau. Có món thừa để bạn lựa.', ['? ? ? | diff tone', '? ? ? | diff tone', '? ? ? | diff tone'], { extra: 5 }),
  many('Vali đôi', 'bien', [bay('Vali của Mây', 'Chai cao một hàng, phấn và bảng mắt một hàng.', ['cao cao cao cao', '[P P M M]']), bay('Vali của Mochi', 'Toàn nắp tai thỏ và nắp tim.', ['^tho ^tho ^tho ^tho', '^tim ^tim ^tim ^tim'])], { extra: 6 }),
  one('Xếp sao cho vừa', 'bien', 'Khoang theo cỡ', 'Vali có chỗ cao chỗ thấp. Chọn món vừa từng khoang.', ['cao thap cao thap cao', 'thap cao thap cao thap', 'vua vua vua'], { extra: 5 }),
  one('Thư viết bằng mực tím', 'nhieu', 'Đủ danh sách, khác màu', 'Cả vali cần bốn son và bốn sơn móng, cạnh nhau phải khác màu.', ['[a: S S S S] | apart tone', '[b: O O O O] | apart tone'], { extra: 5 }),
  many('Chuyến tàu đêm', 'hop', [bay('Toa một', 'Đọc thư: ba món tím và ba món kem, rồi một hàng thấp tới cao.', ['[t t t k k k]', '? ? ? ? | up']), bay('Toa hai', 'Hàng một ghép cặp nắp, hàng hai cùng màu với đuôi thư.', ['1 2 3 3 2 1', 'k k x x'], { same: 'topper' })], { extra: 6 }),
  many('Khóa vali, lên đường', 'ket', [bay('Đồ của Mây', 'Danh sách cả khoang: hai son, hai nước hoa, hai mascara, hai phấn. Hàng cuối đủ bốn màu.', ['[a: S S N N]', '[a: A A P P]', '? ? ? ? | diff tone']), bay('Quà mang theo', 'Soi gương màu hàng cuối của Mây, rồi ghép cặp loại và buộc nơ.', ['< 0.2 tone', '1 1 2 2', '^no ^no ^sao ^sao'], { same: 'kind' })], { extra: 8 }),

  // ───── S81–90 · Pha lê: hai dấu hiệu, vị trí tương đối
  many('Hai dấu hiệu', 'mo', [bay('Loại và màu', 'Mỗi ô có hai dấu hiệu, món phải đúng cả hai.', ['S+h N+h O+h', 'S+x N+x D+x']), bay('Bộ và loại', 'Nhìn quả dâu hoặc mặt thỏ, rồi nhìn loại.', ['@dau+P @dau+M @dau+E', '@banh+P @banh+M @banh+E'])]),
  many('Nắp gì, màu gì?', 'bien', [bay('Nắp và màu', 'Đúng kiểu nắp và đúng màu.', ['^la+d ^la+d ^tim+h ^tim+h', '^tho+n ^tho+n ^banh+k ^banh+k']), bay('Nắp và cỡ', 'Đúng kiểu nắp và đúng cỡ.', ['^sao+cao ^sao+cao ^tho+cao', '^tim+thap ^no+thap ^banh+thap'])]),
  many('Bậc thang pha lê', 'mo', [bay('Cao dần, cùng bộ', 'Cả tầng cùng bộ và xếp thấp tới cao.', ['? ? ? ? ? | up, all theme', '? ? ? ? ? | up, all theme']), bay('Thấp dần, khác loại', 'Cao xuống thấp, không trùng loại.', ['? ? ? ? | down, diff kind', '? ? ? ? | down, diff kind'])]),
  many('Ánh sáng lọt qua', 'nghi', [bay('Chỉ một dấu hiệu', 'Mỗi tầng một dấu hiệu dễ. Nghỉ mắt chút nhé.', ['@dau @dau @dau @dau', '? ? ? ? | all kind']), bay('Tủ kính tự bày', 'Bày sao cũng được, chỉ tránh hai món cùng màu cạnh nhau.', ['? ? ? ? | apart tone', '? ? ? ? | apart tone'])]),
  many('Câu đố hàng xóm', 'bien', [bay('Son đứng giữa', 'Giữa là son, hai bên cùng một loại.', ['1 1 S 1 1', '2 2 S 2 2', '3 3 S 3 3'], { same: 'kind' }), bay('Kem đứng hai đầu', 'Hai đầu màu kem, ở giữa ba màu khác nhau và không có kem.', ['k [h x t] k', 'k [d x n] k', 'k [h t n] k'])]),
  many('Bốn mặt pha lê', 'nhieu', [bay('Khác màu, khác loại', 'Mỗi tầng không trùng màu, cũng không trùng loại.', ['? ? ? ? | diff tone, diff kind', '? ? ? ? | diff tone, diff kind', '? ? ? ? | diff tone, diff kind']), bay('Khác nắp, cùng bộ', 'Mỗi tầng cùng bộ mà không trùng nắp.', ['? ? ? ? | all theme, diff topper', '? ? ? ? | all theme, diff topper', '? ? ? ? | all theme, diff topper'])]),
  many('Cao nhất đứng đâu?', 'bien', [bay('Đỉnh núi ở giữa', 'Leo dần tới giữa: thấp, vừa, cao rồi xuống lại.', ['thap vua cao vua thap', 'thap vua cao vua thap', '1 2 3 2 1'], { same: 'tone' }), bay('Thung lũng', 'Hai đầu cao, giữa thấp. Tầng cuối cùng màu đỉnh núi bên kia.', ['cao vua thap vua cao', 'cao vua thap vua cao', '= 0.2 tone'])]),
  many('Tủ kính hai chìa', 'nhieu', [bay('Chìa vàng', 'Đủ danh sách, mỗi món hai dấu hiệu, thứ tự tùy bạn.', ['[S+k N+k P+k D+k]', '[S+t N+t P+t D+t]', '? ? ? ? | all kind, diff tone']), bay('Chìa bạc', 'Mỗi tầng một nắp, không trùng loại.', ['? ? ? ? | all topper, diff kind', '? ? ? ? | all topper, diff kind', '? ? ? ? | all topper, diff kind'])]),
  many('Mật mã viền vàng', 'hop', [bay('Hai dấu và bậc thang', 'Màu cho sẵn, chiều cao phải tăng dần.', ['h k x n | up', 'S+h N+k S+x N+n', '1 2 2 1 | diff kind'], { same: 'tone' }), bay('Đọc ngược mật mã', 'Tầng một đảo màu bên kia, tầng hai cùng loại, tầng ba đảo màu.', ['< 0.0 tone', '= 0.1 kind', '< 0.2 tone'])]),
  many('Tủ Pha lê hoàn chỉnh', 'ket', [bay('Mặt trước', 'Hai dấu hiệu, bậc thang, đủ màu và cặp nắp.', ['cao+h cao+k cao+x cao+n cao+t', '? ? ? ? ? | up, all theme', '? ? ? ? ? | diff tone', '1 2 3 2 1'], { same: 'topper' }), bay('Mặt sau', 'Mặt sau in bóng mặt trước rồi thêm hai luật riêng.', ['< 0.0 tone', '? ? ? ? ? | down, all theme', '= 0.2 tone', '? ? ? ? ? | diff topper'])]),

  // ───── S91–100 · Dạ hội: dọn từng bàn tiệc
  many('Bàn chào khách', 'mo', [bay('Khăn hồng', 'Hai đầu bàn màu hồng, giữa màu kem.', ['h k k h', 'h k k h']), bay('Bàn quà', 'Mỗi phần quà một son và một nước hoa.', ['[S N] [S N]', '[S N] [S N]']), bay('Bàn nến', 'Món cao đứng thẳng hàng như nến.', ['cao cao cao cao', '? ? ? ? | all tone'])]),
  many('Bữa tiệc dưới trăng', 'mo', [bay('Cánh đối chiếu', 'Đặt đúng món như trong ảnh.', ['* * *', '* * *']), bay('Cánh ghép cặp', 'Ghép cặp cùng nắp qua trục giữa.', ['1 2 2 1', '3 4 4 3'], { same: 'topper' }), bay('Cánh chia nhóm', 'Hai món tím, hai món kem, đứng đâu cũng được.', ['[a: t k]', '[a: t k]'])]),
  many('Đèn lồng xếp hàng', 'bien', [bay('Đèn bậc thang', 'Mỗi dây đèn thấp tới cao.', ['? ? ? ? | up', '? ? ? ? | up', '? ? ? ? | up']), bay('Đèn hai màu', 'Hai màu xen kẽ.', ['d k d k', 'k d k d', 'd k d k']), bay('Đèn soi hồ', 'Soi lại màu của bàn giữa.', ['< 1.0 tone', '< 1.1 tone', '< 1.2 tone'])]),
  many('Bàn trà cho Mochi', 'nghi', [bay('Đồ có tai thỏ', 'Mochi chỉ thích nắp tai thỏ.', ['^tho ^tho ^tho', '^tho ^tho ^tho']), bay('Bàn bánh', 'Bày bộ Bánh thỏ, loại nào cũng được.', ['@banh @banh @banh', '@banh @banh @banh']), bay('Bàn tùy ý', 'Mỗi tầng một loại do bạn chọn.', ['? ? ? | all kind', '? ? ? | all kind'])]),
  many('Thực đơn ba món', 'nhieu', [bay('Khai vị', 'Phiếu cả bàn: ba son, ba phấn, hai bảng mắt.', ['[a: S S S P]', '[a: P P M M]']), bay('Món chính', 'Mỗi tầng đủ bốn loại khác nhau.', ['? ? ? ? | diff kind', '? ? ? ? | diff kind']), bay('Tráng miệng', 'Mỗi tầng đủ bốn màu khác nhau.', ['? ? ? ? | diff tone', '? ? ? ? | diff tone'])], { extra: 4 }),
  many('Khăn trải so le', 'bien', [bay('Chéo trái', 'Dải màu chạy chéo sang trái.', ['h k x t', 'k x t h', 'x t h k', 't h k x']), bay('Chéo nắp', 'Kiểu nắp chạy chéo sang phải.', ['1 2 3 4', '4 1 2 3', '3 4 1 2', '2 3 4 1'], { same: 'topper' }), bay('Cột loại', 'Mỗi cột một loại.', ['S P N O', 'S P N O', 'S P N O', 'S P N O'])]),
  many('Người giữ nhịp', 'bien', [bay('Nhịp ba', 'Lặp lại nhịp ba màu.', ['h k x h k x', 'x k h x k h']), bay('Nhịp đôi', 'Cặp loại đi đôi, cạnh nhau khác màu.', ['1 1 2 2 3 3 | apart tone', '4 4 5 5 6 6 | apart tone'], { same: 'kind' }), bay('Nhịp lặng', 'Nhìn bóng rồi lặp lại nắp.', ['* * * * *', '= 0 topper'], { shade: true })]),
  many('Ai ngồi cạnh ai?', 'nhieu', [bay('Bàn tròn', 'Cạnh nhau khác màu, cả tầng cùng bộ.', ['? ? ? ? ? | apart tone, all theme', '? ? ? ? ? | apart tone, all theme']), bay('Bàn dài', 'Cạnh nhau khác loại, cả tầng cùng cỡ cao thấp.', ['? ? ? ? ? | apart kind, all co', '? ? ? ? ? | apart kind, all co']), bay('Bàn nhỏ', 'Không trùng nắp trong một tầng.', ['? ? ? ? | diff topper', '? ? ? ? | diff topper', '? ? ? ? | diff topper'])]),
  many('Tổng duyệt', 'hop', [bay('Hai dấu hiệu', 'Loại và màu, rồi cặp nắp đối xứng.', ['S+h N+k N+k S+h', '1 2 2 1', '? ? ? ? | up'], { same: 'topper' }), bay('Danh sách và gương', 'Đủ danh sách, rồi soi gương bàn bên.', ['[P P O O]', '< 0.0 tone', '? ? ? ? | diff tone, diff kind']), bay('Nửa đã dọn', 'Nửa trái dọn sẵn. Hoàn thiện nửa phải cùng loại.', ['1! 2! 2 1', '3! 4! 4 3', '? ? ? ? | down, all theme'], { same: 'kind' })]),
  many('Buổi tiệc đầu tiên của Mây', 'ket', [bay('Bàn danh dự', 'Ảnh mẫu, dải màu và cặp nắp của những ngày đầu.', ['* * * * *', 'h h k x x', '1 2 3 2 1', 'cao cao cao cao cao'], { same: 'topper' }), bay('Bàn bạn bè', 'Phiếu gọi món, bậc thang và đủ sáu màu.', ['[S S P N O D]', '? ? ? ? ? ? | up', '? ? ? ? ? ? | diff tone']), bay('Bàn của trăng', 'Soi gương bàn danh dự, rồi buộc nơ cho Mochi.', ['< 0.1 tone', '= 0.2 topper', '^no ^tho ^sao ^tho ^no', '? ? ? ? ? | all theme, diff kind'])]),

  // ───── S101–105 · XL: bốn khoang, bốn nhiệm vụ riêng, 96 món
  many('Bốn gian hàng', 'mo', [
    bay('Gian màu', 'Mỗi tầng một màu.', ['h h h h h h', 'k k k k k k', 'x x x x x x', 't t t t t t']),
    bay('Gian loại', 'Mỗi nửa tầng một loại.', ['S S S N N N', 'P P P O O O', 'D D D M M M', 'E E E K K K']),
    bay('Gian bộ', 'Hai tầng Sữa dâu, hai tầng Bánh thỏ.', ['@dau @dau @dau @dau @dau @dau', '@dau @dau @dau @dau @dau @dau', '@banh @banh @banh @banh @banh @banh', '@banh @banh @banh @banh @banh @banh']),
    bay('Gian cỡ', 'Trên cùng cao, dưới cùng thấp.', ['cao cao cao cao cao cao', 'cao cao cao cao cao cao', 'vua vua vua vua vua vua', 'thap thap thap thap thap thap']),
  ]),
  many('Phố đi đôi', 'bien', [
    bay('Đôi cùng loại', 'Ô cùng chữ thì cùng loại.', ['1 1 2 2 3 3', '4 4 5 5 6 6', '7 7 8 8 9 9', '1 2 3 4 5 6'], { same: 'kind' }),
    bay('Đôi đối diện', 'Nắp cùng kiểu gặp nhau qua trục giữa.', ['1 2 3 3 2 1', '4 5 6 6 5 4', '1 3 2 2 3 1', '6 4 5 5 4 6'], { same: 'topper', split: true }),
    bay('Đôi trên dưới', 'Tầng chẵn soi gương tầng lẻ theo màu.', ['h k x t d n', '< 0 tone', 'n d t x k h', '< 2 tone']),
    bay('Đôi có sẵn', 'Một nửa đã bày. Tìm bạn cùng màu cho mỗi món.', ['1! 2! 3! 3 2 1', '4! 5! 6! 6 5 4', '1 2 3 4 5 6', '6 5 4 3 2 1'], { same: 'tone' }),
  ]),
  many('Bốn câu đố', 'hop', [
    bay('Đố hai dấu hiệu', 'Đúng cả loại lẫn màu.', ['S+h S+d S+t N+h N+d N+t', 'P+h P+d P+k D+h D+d D+k', '? ? ? ? ? ? | up', '? ? ? ? ? ? | diff tone']),
    bay('Đố nhìn bóng', 'Nhìn bóng tầng một, rồi suy ra các tầng sau.', ['* * * * * *', '= 0 topper', '< 0 topper', '= 0 kind'], { shade: true }),
    bay('Đố bậc thang', 'Lên rồi xuống, mỗi tầng một bộ.', ['? ? ? ? ? ? | up, all theme', '? ? ? ? ? ? | down, all theme', 'thap vua cao cao vua thap', '? ? ? ? ? ? | diff kind']),
    bay('Đố hàng xóm', 'Cạnh nhau không giống nhau.', ['? ? ? ? ? ? | apart tone, apart kind', '? ? ? ? ? ? | apart tone, apart kind', '? ? ? ? ? ? | diff tone', '= 0.3 tone']),
  ]),
  many('Đi đường nào cũng tới', 'nhieu', [
    bay('Tự chọn màu', 'Mỗi tầng một màu bạn thích.', ['? ? ? ? ? ? | all tone', '? ? ? ? ? ? | all tone', '? ? ? ? ? ? | all tone', '? ? ? ? ? ? | all tone']),
    bay('Tự chọn loại', 'Mỗi tầng một loại bạn thích.', ['? ? ? ? | all kind', '? ? ? ? | all kind', '? ? ? ? ? ? | all theme', '? ? ? ? ? ? ', ]),
    bay('Danh sách chung', 'Đủ danh sách là xong, tầng nào cũng được.', ['[a: S S S N N N]', '[a: P P P O O O]', '[a: h h h h k k]', '[a: x x t t d n]']),
    bay('Đủ màu mỗi tầng', 'Mỗi tầng sáu màu, thứ tự của bạn.', ['? ? ? ? ? ? | diff tone', '? ? ? ? ? ? | diff tone', '? ? ? ? ? ? | diff tone', '? ? ? ? ? ? | diff tone']),
  ], { salt: 1 }),
  many('Trung tâm Kem đào', 'ket', [
    bay('Kem và kẹo', 'Dải màu và gương như những màn đầu.', ['h h h k k k', '< 0 tone', '1 2 3 3 2 1', '^no ^no ^tim ^tim ^la ^la'], { same: 'topper' }),
    bay('Trà và hoa', 'Phiếu gọi món và nhóm cánh hoa.', ['[S P N] [S P N]', '[h h k] [t t k]', 'cao cao cao cao cao cao', '? ? ? ? ? ? | up']),
    bay('Biển và hồ', 'Sắc độ, bóng và gương.', ['d d h h k k', '* * * * * *', '= 1 topper', '< 0 tone'], { shade: true }),
    bay('Pha lê và tiệc', 'Hai dấu hiệu và những tầng đủ màu.', ['S+h S+x N+h N+x O+k O+n', '? ? ? ? ? ? | diff tone', '? ? ? ? ? ? | all theme, diff kind', '1 1 2 2 3 3'], { same: 'tone' }),
  ]),

  // ───── S106–110 · XXL: sáu khoang thành cửa tiệm, 144 món
  many('Cửa tiệm chia quầy', 'mo', [
    bay('Quầy son móng', 'Trên son, dưới sơn móng.', ['S S S S S S', 'S S S S S S', 'O O O O O O', 'O O O O O O']),
    bay('Quầy nước hoa', 'Nước hoa trên cao, phấn ở dưới.', ['N N N N N N', 'N N N N N N', 'P P P P P P', 'P P P P P P']),
    bay('Quầy màu ấm', 'Đỏ, hồng, kem, nâu.', ['d d d d d d', 'h h h h h h', 'k k k k k k', 'n n n n n n']),
    bay('Quầy màu mát', 'Bạc hà và tím chia đôi.', ['x x x t t t', 't t t x x x', 'x x x t t t', 't t t x x x']),
    bay('Quầy Sữa dâu', 'Toàn bộ Sữa dâu.', ['@dau @dau @dau @dau @dau @dau', '@dau+S @dau+S @dau+N @dau+N @dau+D @dau+D', '@dau @dau @dau @dau @dau @dau', '@dau+cao @dau+cao @dau+cao @dau+cao @dau+cao @dau+cao']),
    bay('Quầy Bánh thỏ', 'Toàn bộ Bánh thỏ.', ['@banh @banh @banh @banh @banh @banh', '@banh+S @banh+S @banh+M @banh+M @banh+O @banh+O', '@banh @banh @banh @banh @banh @banh', '@banh+cao @banh+cao @banh+cao @banh+cao @banh+cao @banh+cao']),
  ]),
  many('Hội chợ kết đôi', 'bien', [
    bay('Đôi trái phải', 'Cùng nắp, đối xứng qua giữa.', ['1 2 3 3 2 1', '4 5 6 6 5 4', '2 1 4 4 1 2', '3 6 5 5 6 3'], { same: 'topper', split: true }),
    bay('Đôi sát nhau', 'Hai món cạnh nhau cùng màu.', ['1 1 2 2 3 3', '4 4 5 5 6 6', '7 7 8 8 9 9', '3 3 2 2 1 1'], { same: 'tone' }),
    bay('Đôi trên dưới', 'Hai tầng một, cùng loại từng cột.', ['1 2 3 4 5 6', '1 2 3 4 5 6', '6 5 4 3 2 1', '6 5 4 3 2 1'], { same: 'kind' }),
    bay('Đôi cách khoang', 'Cùng màu với khoang Tim, đảo chiều.', ['< 1.0 tone', '< 1.1 tone', '< 1.2 tone', '< 1.3 tone']),
    bay('Đôi cao thấp', 'Mỗi đôi một cao, một thấp.', ['[cao thap] [cao thap] [cao thap]', '[cao vua] [cao vua] [cao vua]', '[cao thap] [cao thap] [cao thap]', '[vua thap] [vua thap] [vua thap]']),
    bay('Đôi có sẵn', 'Một nửa đã bày, tìm bạn cùng loại.', ['1! 2! 3! 3 2 1', '4! 5! 6! 6 5 4', '1 2 3 4 5 6', '6 5 4 3 2 1'], { same: 'kind' }),
  ]),
  many('Thám tử cửa tiệm', 'hop', [
    bay('Manh mối bóng', 'Tầng một chỉ còn bóng.', ['* * * * * *', '= 0 topper', '= 0 kind', '< 0 topper'], { shade: true }),
    bay('Manh mối đôi', 'Loại và màu cùng lúc.', ['S+h S+k S+x N+h N+k N+x', 'O+h O+k O+x D+h D+k D+x', '? ? ? ? ? ? | diff tone', '? ? ? ? ? ? | diff kind']),
    bay('Manh mối bậc thang', 'Núi rồi thung lũng.', ['thap vua cao cao vua thap', 'cao vua thap thap vua cao', '? ? ? ? ? ? | up', '? ? ? ? ? ? | down']),
    bay('Manh mối nắp', 'Nắp và cỡ cùng lúc.', ['^tho+cao ^tho+cao ^la+cao ^la+cao ^sao+cao ^sao+cao', '^tim ^no ^tim ^no ^tim ^no', '1 2 3 1 2 3', '3 2 1 3 2 1'], { same: 'tone' }),
    bay('Manh mối hàng xóm', 'Cạnh nhau khác màu và khác loại.', ['? ? ? ? ? ? | apart tone, apart kind', '? ? ? ? ? ? | apart tone, apart kind', '? ? ? ? ? ? | apart topper', '? ? ? ? ? ? | apart topper']),
    bay('Mở khóa', 'Ghép manh mối từ khoang Tim và Dâu.', ['< 1.0 tone', '< 1.1 kind', '= 3.1 topper', '< 3.2 tone']),
  ]),
  many('Tiệm của cả nhóm', 'nhieu', [
    bay('Mỗi tầng một màu', 'Màu nào cũng được.', ['? ? ? ? ? ? | all tone', '? ? ? ? ? ? | all tone', '? ? ? ? ? ? | all tone', '? ? ? ? ? ? | all tone']),
    bay('Mỗi tầng đủ màu', 'Sáu màu một tầng.', ['? ? ? ? ? ? | diff tone', '? ? ? ? ? ? | diff tone', '? ? ? ? ? ? | diff tone', '? ? ? ? ? ? | diff tone']),
    bay('Mỗi tầng đủ loại', 'Không trùng loại.', ['? ? ? ? ? ? | diff kind', '? ? ? ? ? ? | diff kind', '? ? ? ? ? ? | diff kind', '? ? ? ? ? ? | diff kind']),
    bay('Danh sách lớn', 'Đủ danh sách là xong.', ['[a: S S S S N N]', '[a: N N P P P P]', '[a: D D D D O O]', '[a: O O M M M M]']),
    bay('Mỗi tầng một bộ', 'Dâu hoặc bánh, bạn quyết.', ['? ? ? ? ? ? | all theme', '? ? ? ? ? ? | all theme', '? ? ? ? ? ? | all theme', '? ? ? ? ? ? | all theme']),
    bay('Tránh trùng màu', 'Chỉ cần cạnh nhau khác màu.', ['? ? ? ? ? ? | apart tone', '? ? ? ? ? ? | apart tone', '? ? ? ? ? ? | apart tone', '? ? ? ? ? ? | apart tone']),
  ], { salt: 2 }),
  many('Ngày khai trương lớn', 'ket', [
    bay('Cửa chính', 'Dải màu và gương chào khách.', ['h h k k h h', 'x x k k x x', '< 0 tone', '< 1 tone']),
    bay('Quầy quà', 'Nắp đối xứng, nửa trái có sẵn.', ['1! 2! 3! 3 2 1', '4 5 6 6 5 4', '^no ^no ^no ^tim ^tim ^tim', '? ? ? ? ? ? | all theme'], { same: 'topper', split: true }),
    bay('Quầy trà', 'Phiếu gọi món và bậc thang.', ['[S S P P N N]', '[O D E] [O D E]', '? ? ? ? ? ? | up', 'cao cao cao cao cao cao']),
    bay('Quầy ngọc', 'Sắc độ và đủ sáu màu.', ['n d h k x t', '< 0 tone', '? ? ? ? ? ? | diff tone', '1 2 3 3 2 1'], { same: 'tone' }),
    bay('Quầy pha lê', 'Hai dấu hiệu và bóng.', ['* * * * * *', 'S+t N+t O+k P+k D+h E+h', '= 0 kind', '? ? ? ? ? ? | diff kind'], { shade: true }),
    bay('Bàn tiệc', 'Gom mọi luật cho bàn cuối.', ['< 3.0 tone', '= 4.1 kind', '? ? ? ? ? ? | down, all theme', '^tho ^sao ^no ^no ^sao ^tho']),
  ]),
]
