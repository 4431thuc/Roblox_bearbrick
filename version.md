## 29.11.2026 (10)
 - cờ công sở, màn rộng: Tộc hệ và Thống kê trận chung một khung (bấm tab để chuyển), Bảng xếp hạng + Nhật ký sang cột trái; khay tuyển tướng sát mép phải, Hồ sơ nhân sự ngay bên dưới; hai cột bằng nhau nên sân nằm giữa màn hình
 - cờ công sở: nút Mở rộng nằm gọn trong thẻ Quy mô; nút Lọc CV thành nút tròn ↻ ở ô trống cuối lưới thẻ (phím D vẫn dùng được)

## 29.11.2026 (9)
 - cờ công sở: tướng mỗi ngành là một loài riêng trên khuôn Bearbrick, vẫn giữ đồng phục, đồ vai trò, mũ, phụ kiện: Xây dựng gấu, Y tế thỏ cái (tai dài một tai cụp, nơ hồng), Ẩm thực hổ (lông cam sọc), Kinh doanh cáo cái (tai nhọn, đuôi xù, son), IT chuột (tai tròn to, đuôi mảnh), Giáo dục mèo đen (mắt xanh, râu), Văn phòng người rắn (đuôi cuộn thay chân, mắt vàng, phấn mắt, son, móng sơn, bông tai, túi hiệu, kính mát cài đầu); tai thú xuyên qua mũ
 - cờ công sở: 20 câu thoại buôn chuyện mua sắm cho ngành Văn phòng (túi fake, sale 11.11, nối mi...), có bản tiếng Anh
 - cờ công sở: bong bóng thoại không còn bị cắt ở mép sân, chữ không bị ép méo, nét hơn (canvas HUD theo đúng độ phân giải màn hình); hai người đứng gần thì câu đáp xếp lên trên

## 29.11.2026 (8)
 - cờ công sở: trên máy tính / máy tính bảng (màn rộng từ 900px) sân 3D phủ toàn màn, bàn cờ vẫn ở giữa; bảng tộc hệ, thống kê, xếp hạng, hồ sơ và khay shop nổi đè lên với nền mờ 50%, thẻ CV và nút giữ nguyên
 - cờ công sở: đảo stud mở rộng hai bên và phía dưới; đồ vật trang trí to gấp đôi, xếp vòng quanh sân (sau lưng đối thủ, hai bên, dưới ghế chờ) để không còn chỗ trống; điện thoại giữ bố cục cũ

## 29.11.2026 (7)
 - toàn web có 2 ngôn ngữ: nút 🌐 VI / EN ở góc trên phải sảnh chính (và nút VI / EN trong header Cờ công sở) đổi cả web giữa Tiếng Việt và English, chữ cập nhật ngay; mặc định Tiếng Việt, lựa chọn lưu cùng tiến trình và đi theo file JSON
 - dịch hết chữ người chơi thấy: sảnh, cửa hàng, HUD, thông báo, bảng kết quả, tên map và mô tả, skin; Sinh tồn: chiêu, quái, vật phẩm, thẻ nâng cấp, skin vũ khí (tên riêng dịch nghĩa: Jianghu Grassland, Wandering Swordsman, Fire/Ice/Wind/Water/Thunder/Earth...); Cờ công sở dùng bản tiếng Anh có sẵn của game mẫu (52 tướng, kỹ năng, thoại)
 - code: `js/core/i18n.js` (`LANG`, `L(vi, en)`, `i18nData`, từ điển chữ tĩnh HTML, `setLang`); smoke test thêm `--lang` báo chữ tiếng Việt còn sót

## 29.11.2026 (6)
 - cờ công sở: 8 giao diện sân kiểu khối Roblox: đồ vật quanh sân có hạt stud, cây/bóng tròn thành khối bo góc, mây khối trắng bên dưới đảo; ảnh thu nhỏ giao diện trong cửa hàng cũng có stud
 - cờ công sở: nền sảnh cờ là trời sao + mây khối + mép đảo stud theo giao diện đang dùng
 - cờ công sở: 3 skin tướng trên Bearbrick: Tết Sum Vầy (khăn đỏ viền vàng, lồng đèn bên hông), Hè Biển Xanh (kính râm, phao bơi), Hoàng Kim (thân ánh vàng, quầng sáng phía sau)
 - cờ công sở: nút Vào ca! đổi sang gradient cyan như nút ▶ Vào chơi

## 29.11.2026 (5)
 - cờ công sở: hết ván nhận gem cho ví chung theo hạng (#1 +5, #2–4 +2, #5–8 +1), hiện trong bảng kết quả; thẻ map ở sảnh chính hiện số huy chương, số ván, hạng cao nhất
 - cờ công sở: Xuất/Nhập JSON ở sảnh chính mang theo dữ liệu cờ (huy chương, skin, giao diện, thành tích, ván dở); Đặt lại dữ liệu xóa luôn dữ liệu cờ
 - sảnh: tab ♟️ Cờ công sở chuyển lên thứ 2, sau ⚔️ Sinh tồn

## 29.11.2026 (4)
 - chế độ mới ♟️ **Cờ công sở** (auto chess, chép từ repo Game_2_office_chess): tab cuối ở sảnh → sảnh riêng (Sảnh / Cửa hàng / Thành tích) → Vào trận; giữ nguyên 52 tướng, kỹ năng, thoại, kinh tế, tộc hệ, chiêu kết hợp, vật phẩm, 7 bot
 - tướng dựng theo khuôn Bearbrick: tai gấu, mõm, logo ngành trên ngực, món đồ theo vai trò, mũ và phụ kiện riêng; vòng chân xanh/đỏ theo phe
 - sân là đảo khối stud kiểu Roblox lơ lửng giữa trời sao, có mây khối; Bearbrick của người chơi đứng cạnh sân, nhảy mừng khi thắng vòng; hết ván hiện VICTORY / LOSE như các chế độ khác
 - giao diện chế độ cờ theo style kính mờ tối + font Inter của game; chỉ tiếng Việt; âm thanh dùng chung nút của game chính
 - code: `js/modes/office/` (47 file), `css/office.css`; smoke test `tools/smoke-office.js`

## 29.11.2026 (3)
 - sảnh: sắp xếp lại tab chế độ: ⚔️ Sinh tồn (chọn sẵn) → 🏔️ Leo map → 💣 Boom → 🎯 Săn bia → 🏃 Chạy

## 29.11.2026 (2)
 - sảnh: nút "🎮 Chế độ chơi" chỉ mở bảng chọn map; mỗi map có nút "▶ Vào chơi" riêng để vào game, bấm phần chữ của map để xem chi tiết; Level 2 sinh tồn khi chưa mở hiện "🔒 Khóa"
 - sinh tồn: viền skill đứng yên khi không có quái (không còn quay giật); vòng băng và lốc xoáy chỉ tung khi có quái trong tầm
 - sinh tồn: cầm Thương/Kiếm thì thẻ chiêu tầm gần (nước, gió, băng) và nâng cấp đánh thường ra nhiều hơn, lửa và sét ít hơn
 - code: tách `index.html` thành 29 file trong `js/` (core, characters, world, modes, game, main) để dễ thêm chế độ, nhân vật, skin; thêm `CLAUDE.md` và viết lại `treemap.md`

## 01.12.2026
 - thanh máu quái và boss: máu trắng trên nền xám đậm để dễ nhìn
 - mỗi nút chiêu (và vũ khí) có số sát thương đã gây trong ải; sang ải mới số này reset, chiêu cao nhất được tô vàng; kết trận hiện tổng sát thương cả trận theo từng chiêu
 - quái và boss rung lắc khi nhận sát thương (boss rung mạnh hơn)
 - hết máu trong sinh tồn: nút 💎 Hồi sinh (5 gem) để chơi tiếp ngay tại ải hiện tại, giữ nguyên chiêu thức và chỉ số

## 30.11.2026
 - sinh tồn, màn hình điện thoại: bảng thông tin gọn lại thành một khối nhỏ phía trên; radar góc phải hiện chấm đỏ quái, boss (luôn ở rìa) và chấm màu vật phẩm
 - cột kỹ năng bên phải: viền quanh icon chạy theo thời gian hồi chiêu, viền buff chạy theo thời gian còn lại
 - mọi quái có thanh máu nhỏ trên đầu, nhân vật có thanh máu riêng (xanh) và giáp ảo (xanh nhạt)
 - thẻ nâng cấp mới Hút máu (Lv1-4: hồi 5/10/20/30% sát thương đã gây)
 - vật phẩm mới Giáp Ảo Phù: thêm 20% máu tối đa thành giáp ảo, hấp thụ sát thương trước máu, có vòng khiên quay quanh nhân vật
 - skin cho 3 nhóm vũ khí (thương, cung, kiếm) trong tab Vũ khí của shop: mỗi nhóm 3 skin, 1 miễn phí
 - zoom: lăn chuột (PC) hoặc hai ngón tay (điện thoại), phạm vi 0.6x đến 1.35x; nhân vật nằm thấp hơn để thấy quái từ phía trên

## 29.11.2026
 - thêm nhân vật VIP Hiệp Khách (búi tóc, khăn trán tím, áo choàng cổ chéo, đai lưng), mở sẵn miễn phí
 - 3 loại vũ khí cho hiệp khách: thương (mũi phát sáng, tia sét băng), cung, kiếm & khiên (giảm 25% sát thương)
 - chế độ mới ⚔️ Sinh tồn: đứng giữa map vô tận (đường đi, cây cối, sông, cầu gỗ), quái kéo tới từ tứ phương
 - tự động đánh thường + ra chiêu, người chơi chỉ di chuyển; đánh quái gần trước rồi tới xa
 - nhặt EXP lên cấp, chọn 1 trong 3 thẻ: chiêu Hỏa / Băng / Phong / Thủy / Lôi / Thổ hoặc nâng sát thương, tốc đánh, tia chiêu, phạm vi chiêu...
 - quái: đi bộ, chạy nhanh, bắn xa, rồng bay, bầy quái đi chung; Boss ở ải 5, 10, 15
 - 15 ải liên tiếp là thắng map, mỗi ải +1~3 gem tích lũy
 - 2 level map: thắng Level 1 mở Level 2 (máu, sát thương quái tăng, thêm Man Tướng và Hỏa Dược Quỷ)
 - sinh tồn: cứ hạ 20 quái rơi 1 vật phẩm: hồi 10% / 20% máu, bom băng đóng băng rồi đập vỡ quái xung quanh, bom lửa, lôi bạo trận đánh mọi quái trên màn hình, nam châm hút EXP
 - buff tạm thời: cuồng nộ (x2 tốc đánh), vòng lửa hộ thể gây sát thương xung quanh, sát khí (+60% sát thương), khinh công (+50% tốc chạy), kim cang thuẫn (bất tử)

## 19.11.2026
 - chế độ Chạy: chuyển sang chạy ngang kiểu Zombie Tsunami, 3 làn (vuốt lên/xuống hoặc W/S đổi làn, chạm/Space để nhảy)
 - địa hình: có hố (rơi là thua) và bục cao phải nhảy lên, khối chướng ngại phải né hoặc nhảy qua
 - quy đổi: 20 vòng tròn = 1 gem, phần dư được giữ lại cho lần chạy sau
 - hố có đồ họa: đáy đầy chông, viền đỏ sáng; rơi vào chông là thua
 - điều khiển dùng cả vùng 3D: vuốt lên/xuống đổi làn, chạm hoặc click bất kỳ đâu để nhảy; bỏ joystick và nút nhảy ở chế độ chạy
 - bục cao nhiều hình dạng: khối, bục, bục có dốc đi xuống tự động, bậc thang
 - vật phẩm: 💥 tông phá bục/khối, 🌉 ủi qua hố (7 giây mỗi lần)

## 16.11.2026
 - chỉnh label hiển thị thông số boom, thanh máu boss, nhân vật
 - chỉnh view nhìn map boom
 - boom nổ hiện sác thương ở nhân vật và bot
 - chỉnh hiệu ứng nổ boom
 - sắp nổ trước 0.5s hiện ranh giới nổ dưới đất
 - chế độ tăng level cho map 1 boom
 - kết thúc màn có hoạt ảnh thắng, thua 5s rồi mới hiện popup thoát game
 - 
## Sắp làm

⭐ thêm chế độ Cờ công sở (clone từ game cờ công sở ở repo khác)
⭐ thêm chế độ thủ thành
⭐ thêm chế độ mario