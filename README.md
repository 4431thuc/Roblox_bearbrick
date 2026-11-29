# Roblox Bearbrick 3D World

by thuc.hoang MACZT

> Game web đơn tệp (single-file HTML) kiểu Roblox Obby / leo thang, kết hợp bắn súng và bom champir, đồ họa 3D bằng Three.js, giao diện Tiếng Việt / English (nút 🌐 ở sảnh). Chạy trực tiếp trên trình duyệt, không cần cài đặt.

---

## 🎮 Giới thiệu

**Roblox Bearbrick 3D World** là trò chơi webphinsh kiểu ô-bê (obby / climb) với nhân vật phong cách Bearbrick (khối gỗ/vitse verein bloc có nút bumpy trên bề mặt). Người chơi điều khiển nhân vật di chuyển, nhảy, bắn laser, ném bom champir, thu thập gem, leo thang tránh chướng ngại vật, và săn mục tiêu trong mê cung.

Game có nhiều chế độ chơi, nhiều bản đồ, hệ thống skin sưu tập (13 skin), cửa hàng skin, lưu tiến trình cục bộ (`localStorage`), và hỗ trợ cả máy tính (PC) lẫn thiết bị di động (touch).

**Ngôn ngữ:** bấm nút **🌐 VI / EN** ở góc trên phải sảnh chính (hoặc nút **VI / EN** trong header Cờ công sở) để đổi cả web giữa Tiếng Việt và English. Mặc định Tiếng Việt; lựa chọn được lưu cùng tiến trình. Muốn đổi khi đang chơi thì về sảnh.

---

## 🗺️ Chế độ chơi & Bản đồ

| Chế độ | Tên | Bản đồ | Mô tả |
|--------|-----|--------|-------|
| `climb` | Leo thang | Map 1: Tháp Không Gian (18 bậc) | Leo platform, tránh chướng ngại, thu thập đủ gem để hoàn thành |
| `climb` | Leo thang | Map 2: Pháo Đài Không Gian (20 bậc) | Tương tự Map 1, thêm ray trượt nghiêng 15° |
| `hunt` | Săn bia | Map 1: Mê Cung Cổ Điển | Bia đứng yên, bắn hạ số lượng mục tiêu quy định |
| `hunt` | Săn bia | Map 2: Mê Cung Chuyển Động | Bia di chuyển chậm, bố cục tường khác |
| `runner` | Chạy ngang 3 làn | — | Chạy ngang kiểu Zombie Tsunami: vuốt lên/xuống đổi làn, chạm bất kỳ đâu để nhảy; hố gai, bục, dốc, bậc thang; nhặt 💥 tông phá và 🌉 ủi qua hố; 20 vòng tròn = 1 gem |
| `survivor` | Sinh tồn (Hiệp Khách) | Level 1: Thảo Nguyên Giang Hồ; Level 2: Rừng Phong Huyết Lang | Đứng giữa map vô tận, quái kéo tới từ 4 phía; tự đánh & ra chiêu, chỉ cần di chuyển; lên cấp chọn 1/3 thẻ nâng cấp; vượt 15 ải để thắng, mỗi ải +1~3 💎 |
| `bomber` | Đặt bom | Map 1: Đảo Bomber; Map 2: Đảo Nước | Đặt bom, phá thùng, hạ quái và Boss; map 2 có nước chặn đường nhưng không chặn vụ nổ |
| `office` | Cờ công sở (auto chess) | Đảo văn phòng khối stud | Mua tướng từ thẻ CV, xếp lên sàn 7×4, ghép 3 bản thành sao cao hơn, kích tộc hệ; hai đội tự đánh, đấu 7 doanh nghiệp bot. Có sảnh, cửa hàng và thành tích riêng |

Mỗi bản đồ climb bắt đầu ở **độ khó 1⭐**. Thắng map sẽ lưu độ khó kế tiếp riêng cho map đó và thêm **4 tầng** vào đường leo, xen kẽ ray trượt và vòng xoay.

Mỗi map Bomber có tiến độ riêng và hai màn, mỗi màn có đồng hồ riêng: level 1 là **2 phút/màn**, mỗi level tiếp theo tăng **1 phút/màn**. Đồng hồ được đặt lại khi chuyển sang màn Boss. Người chơi bắt đầu với 2 bom đồng thời; bot không coi bom là vật cản.

Boss ở cả hai map đều có chiêu bắn tia laser. Chiêu còn lại ở map 1 nổ khói quanh Boss với bán kính 14,8 đơn vị; ở map 2, 12 ô đường trống không kề cạnh được chọn ngẫu nhiên, cảnh báo rồi phóng tia điện.

Khi bắt đầu mỗi lượt Bomber, 6 vật phẩm nâng cấp được đặt ngẫu nhiên trên các ô đường trống có thể tới được; phá thùng vẫn có thể nhận thêm vật phẩm.

Phá thùng có thể nhận vật phẩm **💪**: mỗi lần nhặt cộng 50% sát thương cơ bản của bom lên quái và Boss (36 → 54 → 72...). Nâng cấp giữ qua màn Boss, đặt lại khi bắt đầu lượt chơi mới và không tăng sát thương lên người chơi.

Thanh máu quái và Boss chia theo sát thương bom hiện tại và cập nhật ngay khi nhặt 💪. Các vạch tính từ máu tối đa; nếu không chia hết, phần nhỏ hơn nằm bên trái. Thanh Boss trên HUD cũng chia theo tổng máu tối đa.

Trong sảnh, mở **Skin & VIP → Vũ khí** để chọn miễn phí **Bom thường** hoặc **Máy chích điện** cho Bomber. Bom thường tạo khói; máy chích điện phóng tia sét, với cùng phạm vi và sát thương. Lựa chọn được lưu cùng tiến trình.

### ♟️ Chế độ Cờ công sở

- **Vào chơi:** sảnh → 🎮 Chế độ chơi → tab **♟️ Cờ công sở** → **▶ Vào chơi**. Chế độ có sảnh riêng (Sảnh / Cửa hàng / Thành tích); bấm **Vào trận** (hoặc **Tiếp tục vòng X** / **Ván mới** nếu có ván dở). Nút 🏠 trong trận về sảnh cờ, nút **◀ Sảnh chính** về sảnh Bearbrick.
- **Lối chơi:** giống game mẫu Cờ Công Sở: 52 tướng thuộc 7 ngành và 6 vai trò, mua từ 5 thẻ CV, xếp lên nửa sàn 7×4, ghế chờ 10 ô; 3 bản giống nhau gộp lên ★★ rồi ★★★; tộc hệ mở mốc Đồng/Bạc/Vàng, có chiêu kết hợp; vòng 1–3 đánh quái PvE, sau đó đấu 7 doanh nghiệp bot. Uy tín về 0 là phá sản; hạ hết bot là **Tập đoàn số 1** (chữ VICTORY bay lên).
- **Nhân vật:** mỗi tướng là một Bearbrick thu nhỏ, loài theo ngành: Xây dựng gấu, Y tế thỏ, Ẩm thực hổ, Kinh doanh cáo, IT chuột, Giáo dục mèo, Văn phòng người rắn (đuôi cuộn, son môi, móng sơn, túi hiệu, hay buôn chuyện mua sắm); màu đồng phục + logo ngành trên ngực, món đồ theo vai trò (khiên Bảo Kê, cuốc Cày Cuốc, laptop Remote, khăn cổ + dao Đâm Lén, balo Hậu Cần, cà vạt vàng Sếp), mũ và phụ kiện riêng. Vòng dưới chân xanh là phe ta, đỏ là phe địch. Bearbrick của bạn (skin đang mặc) đứng cạnh sân, nhảy mừng khi thắng vòng.
- **Giao diện sân & skin:** 8 giao diện sân (Văn Phòng Gỗ, Công Trường, Bệnh Viện, Nhà Hàng, Phòng Server, Sân Trường, Tòa Nhà Kính, Hội Chợ Tết), đều là đảo khối stud với đồ vật theo ngành. Mỗi tướng có 3 skin: **Tết Sum Vầy** (khăn đỏ, lồng đèn), **Hè Biển Xanh** (kính râm, phao bơi), **Hoàng Kim** (thân vàng ánh, quầng sáng).
- **Thưởng:** huy chương dùng trong sảnh cờ (cửa hàng giao diện sân, skin tướng, thành tích). Hết ván còn nhận **gem** cho ví chung theo hạng: #1 **+5 💎**, #2–#4 **+2 💎**, #5–#8 **+1 💎**.
- **Phím tắt:** `D` lọc CV mới, `F` mở rộng VP, `E` cho nghỉ tướng đang chọn, `Esc` bỏ chọn. Âm thanh dùng chung nút bật/tắt của game chính.

### ⚔️ Chế độ Sinh tồn — Hiệp Khách Giang Hồ

- **Lối chơi:** nhân vật đứng giữa map gần như vô tận (đồng cỏ, đường đất, sông uốn lượn có cầu gỗ, cây cối sinh theo chunk). Quái kéo tới từ **tứ phương**. Nhân vật **tự đánh thường và tự ra chiêu**, người chơi chỉ di chuyển (WASD / mũi tên / joystick). Đi qua sông bị chậm 30%.
- **Vũ khí (chọn ở tab ⚔️ Sinh tồn):** 🔱 **Thương** đâm xuyên cả hàng quái kèm tia sét băng; 🏹 **Cung** bắn tên tầm xa; 🛡️ **Kiếm & Khiên** chém vòng cung, khiên giảm 25% sát thương nhận vào. Đánh thường ưu tiên quái gần nhất rồi tới quái xa hơn.
- **Lên cấp:** quái rơi EXP; đủ EXP thì game dừng và hiện **3 thẻ ngẫu nhiên** (chuột/chạm hoặc phím `1` `2` `3`):
  - 6 chiêu, mỗi chiêu tối đa Lv 5, mỗi chiêu một hiệu ứng riêng: 🔥 Hỏa Cầu (nổ lan + thiêu đốt), ❄️ Hàn Băng Trận (vòng băng làm chậm/đóng băng), 🌪️ Phong Quyển (lốc xoáy cuốn quái), 💧 Thủy Cầu Hộ Thân (cầu nước xoay quanh người, đẩy lùi), ⚡ Thiên Lôi (sét đánh, lan sang quái cạnh bên), 🪨 Địa Chấn Thạch Thương (hàng gai đá, gây choáng).
  - Nâng đánh thường: sát thương, ✨ đa kích (+1 bóng thương / +1 mũi tên / +1 luồng kiếm khí), tầm đánh.
  - Chỉ số: sát thương, tốc đánh, phạm vi chiêu, tia chiêu (+1 đạn cho mọi chiêu), hồi chiêu, máu tối đa, hồi máu, tốc chạy, hút EXP, chí mạng.
- **Quái:** Thảo Khấu (đi bộ), Huyết Lang (chạy nhanh), Cung Thủ Tặc (bắn xa, giữ khoảng cách), Thanh Long (rồng bay, phun lửa), bầy quái đi chung từ một hướng. Boss ở ải 5 (Hổ Vương — lao húc có cảnh báo), ải 10 (Hỏa Long Vương — vòng cầu lửa + bắn quạt), ải 15 (Minh Hồn Ma Vương — lao húc, vòng cầu lửa, triệu hồi).
- **Thông tin trên màn hình:** bảng ải/EXP nhỏ gọn phía trên, radar góc phải (quái đỏ, boss, vật phẩm), cột kỹ năng bên phải có viền hồi chiêu. Thanh máu nhân vật và quái nằm trên đầu; giáp ảo hiện thành vòng khiên quanh người.
- **Sát thương theo chiêu:** nút chiêu hiện số sát thương trong ải (reset mỗi ải), kết trận hiện tổng cả trận. Hết máu có thể trả 5 💎 để hồi sinh tại ải đang chơi.
- **Thẻ theo vũ khí:** cầm Thương hoặc Kiếm thì thẻ chiêu tầm gần (💧 nước, 🌪️ gió, ❄️ băng) và nâng cấp đánh thường ra nhiều hơn; 🔥 lửa và ⚡ sét ít hơn. Cung giữ tỉ lệ đều.
- **Zoom:** lăn chuột (PC) hoặc hai ngón tay (điện thoại).
- **Skin vũ khí:** tab Vũ khí trong shop có 3 skin cho mỗi nhóm thương, cung, kiếm.
- **Vật phẩm rơi:** cứ hạ đủ **20 quái** (đếm 🎁 trên HUD) sẽ rơi 1 vật phẩm có cột sáng, đi qua để nhặt (tồn tại 35 giây, nhấp nháy khi sắp mất). Boss rơi thêm 🍗 và 1 bom. Máu dưới 50% thì dễ rơi đồ hồi máu hơn.
  - Hồi máu: 🍵 Trà Sâm (+10%), 🍗 Đùi Gà Nướng (+20%).
  - Tiêu diệt: 🧊 **Bom Băng** (vòng băng tỏa ra bán kính 13, đóng băng rồi đập vỡ mọi quái thường; Boss mất 12% máu), 💣 Hỏa Lôi Đạn (nổ lửa bán kính 11, quái thường chết, Boss −10%), 🌩️ Lôi Bạo Trận (sét giáng xuống mọi quái trên màn hình, Boss −8%).
  - Tiện ích: 🧲 Nam Châm Thần (hút toàn bộ EXP trên map).
  - Buff tạm thời: ⚡ Cuồng Nộ (x2 tốc đánh, hồi chiêu nhanh 50%, 10s), 🔥 Hỏa Vòng Hộ Thể (vòng lửa quanh người gây sát thương liên tục, 10s), 💢 Sát Khí (+60% sát thương, 10s), 👟 Khinh Công Phù (+50% tốc chạy, 8s), 🛡️ Kim Cang Thuẫn (bất tử 6s). Thời gian còn lại hiện trên HUD.
- **Ải:** vượt **15 ải liên tiếp** là thắng map. Hết mỗi ải: **+1~3 💎** cộng thẳng vào kho (giữ lại cả khi thua), hồi 10% máu, hút hết EXP còn rơi.
- **Level map:** Level 1 *Thảo Nguyên Giang Hồ*; thắng Level 1 mở **Level 2 *Rừng Phong Huyết Lang*** (máu quái x1.8, sát thương x1.5, nhanh hơn, thêm Man Tướng khổng lồ và Hỏa Dược Quỷ tự nổ, gem mỗi ải cao hơn). Thêm level mới: thêm phần tử vào `SURVIVOR_LEVELS` trong `js/modes/survivor/config.js`.

### Chỉnh bố cục map

Sửa `BOMBER_MAP_1`, `BOMBER_MAP_2` trong `js/world/world-core.js` hoặc `HUNT_MAPS.map1` / `HUNT_MAPS.map2` trong `js/modes/hunt.js`: mỗi chuỗi là một hàng, `0` là đường đi và `1` là tường; riêng Bomber còn có `2` là nước chặn di chuyển nhưng không chặn vụ nổ. Có thể đặt cả tường và nước trong một map Bomber. Hàng đi từ bắc xuống nam, cột từ tây sang đông. Bomber có 11×11 ô bên trong viền nước, mỗi ô 4 đơn vị, dùng `0`/`1`/`2`; Săn bia có 49×49 ô bên trong tường viền, mỗi ô 2 đơn vị, chỉ dùng `0`/`1`.

Viền nước/tường, thùng Bomber, vị trí nhân vật, Boss, bia và các bục Săn bia được định nghĩa riêng, không nằm trong ma trận. Khi đổi tường, giữ các vị trí này thông thoáng, bảo đảm đường đi đủ rộng và các khu vực có thể tiếp cận; map Bomber cần ít nhất 6 ô trống có thể đến được ngoài vị trí người chơi và bot để đặt vật phẩm. Map 2 còn cần ít nhất 12 ô đường trống cùng màu trên bàn cờ ô xen kẽ để Boss chọn các ô nổ không kề cạnh, kể cả khi thùng chưa bị phá. Kiểm tra lại trong game.

---

## 👤 Skin & Cửa hàng

Có **13 skin** trong catalog:

| Skin | Tên | Loại | Giá (💎 Gem / 🎯 Mục tiêu) |
|------|-----|------|---------------------------|
| `chrome` | Classic Chrome | Mặc định (mở khóa) | 0 / 0 |
| `cyber` | Neon Cyber | Mặc định (mở khóa) | 0 / 0 |
| `gold` | Gold Edition | Standard | 10 / 15 |
| `pastel` | Pastel Panda | Standard | 15 / 20 |
| `lava` | Crimson Lava | Standard | 20 / 30 |
| `samurai` | Emerald Samurai | Standard | 28 / 40 |
| `galaxy` | Galaxy Void | Standard | 36 / 50 |
| `batman` | VIP Batman | VIP 3D | 36 / 50 |
| `thor` | VIP Thor | VIP 3D | 36 / 50 |
| `captain` | VIP Captain | VIP 3D | 36 / 50 |
| `spiderman` | VIP Spider-Man | VIP 3D | 36 / 50 |
| `maczt` | VIP Nhân Viên Maczt | VIP 3D | 0 / 0 |
| `hiepkhach` | VIP Hiệp Khách | VIP 3D (búi tóc, khăn trán, áo choàng; cầm vũ khí sinh tồn ở sảnh) | 0 / 0 |

Skin VIP cần đồng thời **36 💎 + 50 🎯** để mở khóa (trừ `maczt`, `hiepkhach` mặc định mở). Skin mặc định: `chrome`, `cyber`, `maczt`, `hiepkhach`.

---

## 🎹 Điều khiển

### Trên máy tính (PC)

| Hành động | Phím / Nút |
|-----------|------------|
| Tiến / Lùi | `W` / `S` (hoặc `↑` / `↓`) |
| Trái / Phải | `A` / `D` (hoặc `←` / `→`) |
| Nhảy | `Space` |
| Nhìn xung quanh | Chuột (khi Pointer Lock bật) |
| Bắn laser | `F` |
| Đổi loại đạn | `G` hoặc `Q` (`plasma` ↔ `lightning`) |
| Ném bom champir | Chuột phải giữ–ngắm, thả–ném |
| Đặt bom (bomber) | `E` hoặc `Space` |
| Chọn thẻ nâng cấp (sinh tồn) | `1` / `2` / `3` hoặc click |
| Developer Mode | Giữ `Ctrl` + `Shift`, nhấn `H` rồi `P` (trong 1,2 giây) |

### Trên thiết bị di động (Touch)

- Joystick ảo bên trái để di chuyển
- Kéo vùng ngoài joystick để xoay camera
- Nút `NHẢY`, `BẢN (F)`, `BOM` bên phải màn hình
- Nút bấm có hiệu ứng scale 0.92 khi nhấn

---

## 💾 Lưu tiến trình

- Dữ liệu lưu trong `localStorage` dưới key `roblox_bearbrick_3d_save_v4` (phiên bản 13)
- Tự động lưu (debounce) khi thay đổi tiến trình
- Có nút **Lưu ngay**, **Xuất JSON**, **Nhập JSON**, **Đặt lại dữ liệu**
- Cờ công sở lưu riêng trong `bb-office-profile` (huy chương, skin, thành tích) và `bb-office-game` (ván đang dở); file JSON xuất ra có thêm mục `officeChess`, nạp file sẽ khôi phục cả dữ liệu cờ, Đặt lại dữ liệu xóa luôn dữ liệu cờ
- Lưu: theme nền, cấp độ/map đã đạt, skin đã mở, vũ khí săn bia, Boom và Sinh tồn, số lần thắng từng level Sinh tồn, âm thanh, ngôn ngữ, tổng gem/mục tiêu, completed maps

---

## 🛠️ Công nghệ

- **HTML5**, **CSS** (Tailwind CSS qua CDN), **JavaScript** chia thành nhiều file trong thư mục `js/` (script thường, nạp theo thứ tự trong `index.html`; xem `treemap.md`)
- **Three.js r160** (via unpkg CDN) cho đồ họa 3D
- **Web Audio API** tạo âm thanh thủ tục (không cần file âm thanh ngoài)
- **Google Fonts** (Inter)
- Chạy trực tiếp qua `file://`, không cần build tool hay máy chủ local

---

## 🚀 Cách chơi

1. Mở tệp `index.html` trên trình duyệt web hiện đại (Chrome, Firefox, Edge, Safari)
2. Đảm bảo kết nối internet để tải Tailwind CSS, Google Fonts, Three.js từ CDN
3. Mở **🎮 Chế độ chơi** ở sảnh, chọn tab chế độ; bấm phần chữ của map để xem chi tiết, bấm **▶ Vào chơi** trên map đó để bắt đầu
4. Trong màn chơi, điều khiển nhân vật theo mục tiêu của từng chế độ
5. Nhấn **Thoát** để quay về màn hình chính (có hộp thoại xác nhận)

---

## ⚠️ Giới hạn

- Đây là bản chạy trên trình duyệt (web), **không phải** game Roblox thực sự sử dụng Lua/Roblox Studio
- Âm thanh được tạo thủ tục qua Web Audio API, cần tương tác người dùng đầu tiên (click/chạm) để khởi tạo `AudioContext`
- Dữ liệu lưu trữ cục bộ qua `localStorage`, có thể bị xóa nếu người dùng xóa dữ liệu duyệt web
- Một số tab trong cửa hàng sĩnh (phụ kiện, skin vũ khí) hiện là placeholder

---

*Tài liệu được sinh từ phân tích mã nguồn (`index.html` và thư mục `js/`) của dự án Roblox_bearbrick. Cấu trúc code: xem `treemap.md`.*
