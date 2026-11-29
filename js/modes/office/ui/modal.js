'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- modal & help ---------- */
function openModal(h) {
  $('#mbody').innerHTML = h;
  $('#modal').hidden = false;
}
function closeModal() {
  $('#modal').hidden = true;
}
$('#modal').addEventListener('click', e => {
  if (e.target.id === 'modal' && !G.over && !G.pick) closeModal();
});
$('#helpBtn').onclick = () => {
  const tl = k =>
    `<li>${badge(k)} <b>${TR[k].th.join(' / ')}</b>: ${TR[k].th.map((x, i) => TR[k].f(TR[k].v[i])).join('; ')}.</li>`;
  const lists = {
    cb: `<ul class="tlist">${Object.keys(COMBO)
      .map(k => `<li>${badge(k)} <b>${COMBO[k].n}</b>: ${COMBO[k].d}</li>`)
      .join('')}</ul>`,
    it: `<ul class="tlist">${Object.values(ITEMS)
      .map(it => `<li><b>${it.i} ${it.n}</b>: ${it.d}</li>`)
      .join('')}</ul>`,
    g: `<ul class="tlist">${Object.keys(TR)
      .filter(k => TR[k].k === 'g')
      .map(tl)
      .join('')}</ul>`,
    r: `<ul class="tlist">${Object.keys(TR)
      .filter(k => TR[k].k === 'r')
      .map(tl)
      .join('')}</ul>`,
  };
  openModal(
    L(
      `<h2>Luật chơi Cờ Công Sở</h2>
  <ul><li>Mỗi vòng nhận lương 5 vàng, +1 lãi mỗi 10 vàng (tối đa 5), thưởng chuỗi thắng hoặc thua, +1 nếu thắng.</li>
  <li>Bấm thẻ CV để tuyển. Trên thẻ: chip <b>Sân/Ghế</b> cho biết bạn đang có bản nào, dòng <b>2>3</b> là số tộc hệ trên sàn trước và sau khi thêm người này (tô vàng nếu đạt mốc buff). Rê chuột lên thẻ để xem chi tiết; tướng cùng tộc hệ trên bàn sẽ nhấp nháy biểu tượng. <b>Lọc CV mới</b> (2 vàng, phím <span class="kbd">D</span>). <b>Mở rộng VP</b> (4 vàng, phím <span class="kbd">F</span>) tăng kinh nghiệm; quy mô bằng số ghế trên sàn.</li>
  <li>Kéo nhân sự giữa ghế chờ và nửa dưới bàn. Kéo vào khu tuyển dụng, hoặc chọn rồi bấm <span class="kbd">E</span>, để cho nghỉ việc.</li>
  <li>3 nhân sự 1★ giống nhau tự ghép thành Trưởng nhóm ★★ (×1,8). <b>2 tướng 2★ + 1 tướng 1★</b> là lên Giám đốc ★★★ (×3,24).</li>
  <li><b>Tâm điểm chiêu</b>: khi một tướng tung chiêu, sân tối lại và cả trận chậm hẳn trong 1–2 giây; chỉ người tung chiêu chạy bình thường. Vòng đỏ là vùng sắp trúng, tâm ngắm đỏ là mục tiêu, vòng xanh là đồng minh được hồi/khiên. Ai đầy năng lượng sẽ xếp hàng tung lần lượt.</li>
  <li><b>Kỹ năng</b>: mọi tướng có thanh năng lượng xanh dưới thanh máu (đầy khi đánh và bị đánh). Đầy thì tướng <b>vận chiêu</b>: hiện tên chiêu và thanh vận chiêu vàng trên đầu; bị choáng lúc này sẽ <b>bị ngắt</b> và mất nửa năng lượng. Sát thương, hồi máu, khiên, số mục tiêu, thời gian choáng và độ hoành tráng hiệu ứng tăng theo sao; 3★ (và tướng 4–5 vàng) có thêm băng giới thiệu chiêu.</li>
  <li>Dưới chân mỗi tướng: vòng ngoài và ô vuông là màu <b>tộc</b> (ngành), vòng trong và tam giác là màu <b>hệ</b> (vai trò).</li>
  <li><b>Deadline</b>: khi trận còn 15 giây, mọi tướng trên sân mất 50% máu còn lại và +50% sát thương để trận kết thúc nhanh.</li>
  <li>Ghế chờ có 10 chỗ. Lúc chuẩn bị, bấm vào tướng đối thủ (hiện mờ ở nửa trên) để xem hồ sơ của họ.</li>
  <li>3 vòng đầu đánh khách hàng; sau đó đấu 7 doanh nghiệp. Thua mất uy tín theo số sao đối thủ còn sống. Về 0 là phá sản.</li></ul>
  <h3>Chiêu kết hợp</h3><p class="note">Trong trận, khi có 2 tướng khác nhau cùng tộc hoặc cùng hệ còn sống, thỉnh thoảng họ phối hợp tung chiêu kết hợp (tối đa 3 lần mỗi trận). Sức mạnh tăng theo sao của hai tướng.</p>${lists.cb}
  <h3>Vật phẩm</h3><p class="note">Ở vòng ${ITEM_ROUNDS.join(', ')} được chọn 1 trong 3 vật phẩm. Kéo từ Túi đồ vào tướng (hoặc chạm vật phẩm rồi chạm tướng). Mỗi tướng giữ 3 món; ghép hoặc bán tướng sẽ giữ lại vật phẩm.</p>${lists.it}
  <h3>Tộc · ngành nghề (ô vuông)</h3>${lists.g}
  <h3>Hệ · vai trò (tam giác)</h3>${lists.r}
  <div class="row"><button class="btn red" id="mClose">Vào làm thôi</button></div>`,
      `<h2>How to play Office Chess</h2>
  <ul><li>Each round you earn a 5 gold salary, +1 interest per 10 gold (max 5), a win or loss streak bonus, and +1 for a win.</li>
  <li>Click a CV card to hire. On the card: <b>Board/Bench</b> chips show the copies you own; the <b>2>3</b> line is the trait count on the board before and after adding this unit (highlighted when it reaches a bonus tier). Hover the card for details; units sharing its traits blink on the board. <b>Reroll</b> (2 gold, key <span class="kbd">D</span>). <b>Level up</b> (4 gold, key <span class="kbd">F</span>) adds XP; your level equals the seats on the floor.</li>
  <li>Drag staff between the bench and the lower half of the board. Drag onto the shop, or select and press <span class="kbd">E</span>, to sell.</li>
  <li>3 identical 1★ staff merge into a Team Lead ★★ (×1.8). <b>Two 2★ + one 1★</b> make a Director ★★★ (×3.24).</li>
  <li><b>Skill spotlight</b>: when a unit casts, the board dims and the battle slows right down for 1–2 seconds; only the caster moves at full speed. A red circle marks the area about to be hit, a red crosshair marks the target, a green ring marks allies being healed or shielded. Units with full energy queue up and cast one by one.</li>
  <li><b>Skills</b>: every unit has a blue energy bar under its HP bar (fills when attacking and being hit). When full, the unit <b>casts</b>: the skill name and a yellow cast bar appear above its head; a stun at this moment <b>interrupts</b> it and costs half the energy. Damage, healing, shields, number of targets, stun duration and visual flair grow with stars; 3★ units (and 4–5 gold units) also get a skill banner.</li>
  <li>Under each unit: the outer ring and square show its <b>origin</b> (trade) colour, the inner ring and triangle show its <b>class</b> (role) colour.</li>
  <li><b>Deadline</b>: with 15 seconds left, every unit loses 50% of its remaining HP and gains +50% damage so the fight wraps up.</li>
  <li>The bench has 10 seats. While planning, click an opponent unit (faded, top half) to see its profile.</li>
  <li>The first 3 rounds are against clients; after that you face 7 companies. Losing costs reputation based on the stars of surviving enemies. At 0 you go bankrupt.</li></ul>
  <h3>Combo skills</h3><p class="note">In battle, when 2 different living units share an origin or class, they sometimes team up for a combo skill (up to 3 per battle). Power grows with both units' stars.</p>${lists.cb}
  <h3>Items</h3><p class="note">In rounds ${ITEM_ROUNDS.join(', ')} you pick 1 of 3 items. Drag from the Bag onto a unit (or tap the item, then the unit). Each unit holds 3 items; merging or selling keeps the items.</p>${lists.it}
  <h3>Origins · trades (squares)</h3>${lists.g}
  <h3>Classes · roles (triangles)</h3>${lists.r}
  <div class="row"><button class="btn red" id="mClose">Let's get to work</button></div>`,
    ),
  );
  $('#mClose').onclick = closeModal;
};
