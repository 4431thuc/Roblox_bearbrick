# Roblox Bearbrick 3D World — Code Treemap

Bản đồ code cho agent/contributor. **Đọc file này trước, sau đó chỉ mở đúng file cần sửa**, không đọc toàn bộ repo. Số dòng là ước lượng và thay đổi theo các lần cập nhật; tìm theo tên hàm/hằng.

## 1. Cấu trúc repository

```text
Roblox_bearbrick/
├── index.html                 # HTML + CSS + markup sảnh/HUD/modal + markup #office-root; nạp Three.js (+ addon bloom) rồi các file js theo thứ tự
├── css/office.css             # CSS chế độ Cờ công sở: phần đầu sinh tự động (scope dưới #office-root), cuối file là lớp đè style kính tối
├── tools/smoke-office.js      # smoke test Cờ công sở bằng Chrome/Edge headless (DevTools Protocol)
├── js/
│   ├── core/
│   │   ├── i18n.js            # ngôn ngữ toàn web: LANG, L(vi, en), i18nData, từ điển chữ tĩnh HTML, setLang/onLangChange (nạp đầu tiên)
│   │   ├── audio.js           # SoundEngine (Web Audio thủ tục) + instance `sound`
│   │   ├── scene.js           # scene, perspectiveCamera, bomberCamera, renderer, backdrop Galaxy/Noel, hemiLight, dirLight
│   │   └── textures.js        # texture canvas (stud, cỏ, nhãn dầu gội, logo VIP), mesh chai dầu gội
│   ├── characters/
│   │   ├── skins.js           # SKINS: 13 skin (màu, giá, VIP)
│   │   └── bearbrick.js       # class BearbrickCharacter + instance `player` (cuối file)
│   ├── world/
│   │   └── world-core.js      # worldGroup + registry, clearWorld, platform/tường/hồ/ray/vòng xoay, BOMBER_MAP_1/2, trang trí, sảnh
│   ├── modes/
│   │   ├── runner.js          # Chạy ngang 3 làn
│   │   ├── bomber.js          # Đặt bom (quái, Boss, bom, vật phẩm)
│   │   ├── climb.js           # buildClimbMap1 / buildClimbMap2
│   │   ├── hunt.js            # HUNT_MAPS, buildHuntArenaMap, sinh bia
│   │   ├── hunt-weapons.js    # súng laser/tia sét, bom dầu gội, đạn
│   │   ├── survivor/          # Sinh tồn "Hiệp Khách Giang Hồ" (xem mục 4)
│   │   └── office/            # Cờ công sở (auto chess, chép từ repo Game_2_office_chess; xem mục 4b)
│   ├── game/
│   │   ├── state.js           # `state`, HUD chung, toast, sát thương/thua/thắng, updateMenuStatsUI
│   │   ├── shop.js            # shop skin, icon skin canvas, vũ khí Boom, chọn vũ khí Sinh tồn
│   │   ├── save.js            # LocalSaveManager (localStorage + JSON), DEFAULT_UNLOCKED_SKINS, `saveManager`
│   │   ├── flow.js            # VICTORY/LOSE, START, enterMainMenu, startGameMode, tạm dừng/thoát
│   │   ├── input.js           # bàn phím, chuột, chạm, joystick, runner swipe, zoom sinh tồn
│   │   ├── menu.js            # tab chế độ, hình minh họa, thẻ map + nút ▶ Vào chơi, hộp chi tiết, nút sảnh
│   │   ├── physics.js         # chướng ngại động, vật lý AABB, updateCamera theo từng mode, gem
│   │   └── minimap.js         # radar (săn bia + sinh tồn)
│   └── main.js                # animate(), resize, nạp save, khởi động
├── CLAUDE.md                  # quy tắc ngắn cho agent
├── README.md                  # giới thiệu, chế độ, điều khiển (cho người chơi)
├── rulegame.md                # luật chơi chi tiết từng chế độ
├── treemap.md                 # file này
└── version.md                 # nhật ký thay đổi theo ngày
```

## 2. Cách nạp code (quan trọng khi thêm file)

- `<head>` có import map trỏ `three@0.160.0` (unpkg). Một `<script type="module">` nhỏ ở cuối `index.html` gán `window.THREE` và `window.RoundedBoxGeometry`.
- Các file trong `js/` là **script thường** (`<script defer src="...">`), không có `import/export`. Chúng chạy **đúng thứ tự khai báo trong `index.html`**, sau module Three.js, và dùng chung một global scope: `const`/`let`/`function`/`class` cấp cao nhất ở file này dùng được ở file khác.
- Mỗi file bắt đầu bằng `'use strict';` và một dòng mô tả.
- **Quy tắc thứ tự:** code chạy ngay lúc nạp (lệnh cấp cao nhất, ví dụ `const player = new BearbrickCharacter(...)`, `modeTabs.forEach(drawModeArt)`) chỉ được dùng thứ đã khai báo ở file **trước**. Code bên trong hàm (sự kiện, `animate`, `startGameMode`) dùng được mọi thứ.
- Thêm file mới: thêm thẻ `<script defer src="js/...js?v=...">` đúng vị trí trong `index.html`.
- **Khi deploy:** đổi giá trị `?v=` (đang là ngày, ví dụ `?v=20261129`) ở tất cả thẻ script để điện thoại không dùng file cũ trong cache.
- Không có build/bundler. Chạy được bằng `file://` và GitHub Pages (deploy từ nhánh `main`). Cần mạng để tải Tailwind, Inter, Three.js.

## 3. Biến toàn cục chính

| Tên | File | Ý nghĩa |
|---|---|---|
| `state` | game/state.js | Trạng thái chung: `screen` (`menu`/`playing`), `gameMode` (`climb`/`hunt`/`runner`/`bomber`/`survivor`), máu, vị trí, input, tiến trình từng mode, skin, vũ khí, ví gem/mục tiêu |
| `surv` | modes/survivor/config.js | Trạng thái một trận Sinh tồn (quái, chiêu, chỉ số, ải, buff, giáp, thống kê sát thương...) |
| `player` | characters/bearbrick.js | Nhân vật duy nhất (`player.root` là THREE.Group) |
| `scene`, `camera`, `perspectiveCamera`, `bomberCamera`, `renderer`, `dirLight`, `spaceBackdrop` | core/scene.js | Three.js |
| `worldGroup`, `colliders`, `stars`, `targets`... | world/world-core.js | Đối tượng của map hiện tại, dọn bằng `clearWorld()` |
| `sound` | core/audio.js | `sound.playHit()`, `playShoot()`, `playStarCollect()`, `syncBackgroundMusic()`... |
| `saveManager` | game/save.js | `saveNow()`, `scheduleSave()`, `buildPayload()`, `applyLoadedData()` |
| `LANG`, `L()`, `LOC()`, `i18nData()`, `setLang()`, `toggleLang()`, `onLangChange()` | core/i18n.js | Ngôn ngữ toàn web (`'vi'` / `'en'`), dùng chung với Cờ công sở. Xem mục 3b |
| `OFFICE`, `OFFICE_ROOT` | modes/office/core/config.js | Cờ công sở: `OFFICE.active` (đang mở), gốc DOM `#office-root`. `state.screen === 'office'` khi đang mở |
| `G`, `C`, `P`, `U`, `UD`, `TR`, `R3D`, `CHIBI`, `U3`, `FX3`, `OP` | modes/office/* | Cờ công sở (tên ngắn giữ nguyên bản gốc): ván, trận, hồ sơ, tướng, tộc hệ, renderer riêng, model, view tướng, hiệu ứng, Bearbrick người chơi |

Tiền tố theo mode: `surv*`/`SURV_*` (sinh tồn), `bomber*`/`BOMBER_*`, `runner*`/`RUNNER_*`; săn bia dùng `targets`, `bullets`, `shampooBombs`.

## 3b. Ngôn ngữ (Tiếng Việt / English)

- Nút 🌐 ở góc trên phải sảnh chính (`#menu-btn-lang`) và nút `EN`/`VI` trong header Cờ công sở (`#langBtn`) cùng gọi `toggleLang()`. Ngôn ngữ lưu trong save (`lang`), đi theo file JSON; `core/i18n.js` đọc lại từ localStorage ngay lúc nạp nên chữ tạo lúc khởi động đã đúng. Mặc định `vi`. Trong màn chơi không có nút đổi.
- **Chữ do JS sinh:** viết `L('tiếng Việt', 'English')` tại chỗ (toast, HUD, kết quả, chữ trong `innerHTML`, `aria-label`).
- **Dữ liệu tạo lúc nạp file** (tên skin, map, quái, chiêu, vật phẩm, skin vũ khí...): giữ tiếng Việt trong object, đăng ký bản tiếng Anh bằng `i18nData(obj, { name: '...', desc: '...' })` ngay sau khai báo; `setLang` tráo các trường đó. Mô tả dạng hàm (`desc: lv => ...`) thì dùng `L()` trong thân hàm.
- **Chữ tĩnh trong `index.html`** (ngoài `#office-root`): thêm cặp vào `I18N_DOM` (khóa = đoạn chữ đã gộp khoảng trắng, `&` chứ không `&amp;`). `applyDomLang()` duyệt text node và `aria-label`/`title`/`placeholder`, tra cả ngược Anh→Việt nên mỗi bản tiếng Anh phải khác nhau và khác chữ tiếng Anh có sẵn (Background, Skin...).
- **Vẽ lại khi đổi:** đăng ký `onLangChange(fn)`. main.js: `syncAudioLabels`, `setWeaponMode`, `updateMenuStatsUI`; menu.js: `aria-label` nút ▶ Play; office/ui/input.js: `applyLang`, `renderUI`, `renderStats`, `renderLobby`.
- **Cờ công sở** dịch bằng hệ của repo mẫu (`EN`, `HT`, `data-l`/`data-lt`, `applyLang()` trong `i18n/i18n.js`), chỉ dùng chung `LANG`/`L()`.
- Kiểm tra: `node tools/smoke-office.js --rounds 2 --lang <thư mục ảnh>` báo chữ tiếng Việt còn sót (chỉ chữ đang hiện) ở sảnh, cửa hàng, Sinh tồn, Boom, Leo map, sảnh và màn chơi Cờ công sở.

## 4. Chế độ Sinh tồn (`js/modes/survivor/`)

| File | Nội dung | Tìm nhanh |
|---|---|---|
| config.js | Hằng số và cấu hình | `SURVIVOR_LEVELS` (level map, theme, hệ số máu/sát thương, kiểu quái thêm), `SURV_ENEMY_TYPES`, `SURV_WEAPONS`, `SURV_SKILLS`, `SURV_STATS`, object `surv` |
| world.js | Map vô tận theo chunk 40×40 | `survRiverZ`, `buildSurvivorChunk`, `updateSurvivorChunks`, `buildSurvivorEnemyGeometries`, `createSurvivorGfx` |
| effects.js | SFX giới hạn tần suất, số sát thương, fx | `survSfx`, `survShowPopup`, `survAddFx`, `survSpawnBurst`, `survMakeBolt` |
| enemies.js | Quái và Boss | `spawnSurvivorEnemy`, `survPickEnemyType`, `startSurvivorWave`, `updateSurvivorSpawning`, `updateSurvivorEnemies`, `updateSurvivorBoss`, `survDamageEnemy` (sát thương, chí mạng, hút máu, rung, ghi thống kê theo `opts.src`), `survHurtPlayer` (giáp ảo, khiên) |
| items.js | EXP và vật phẩm | `survDropOrb`, `SURV_ITEMS`, `SURV_ITEM_EVERY` (20 quái/1 món), `applySurvivorItem`, bom băng/lửa/sét, buff |
| extras.js | Phần bổ sung UI và hệ thống | hút máu `SURV_LIFESTEAL_PCT`, thanh máu nhân vật, vòng giáp ảo, cột kỹ năng `updateSurvivorSkillColumn` + viền `updateSurvivorRings`, skin vũ khí `SURV_WEAPON_SKINS`, radar `renderSurvivorRadar`, thống kê `survRecordSkillDamage`, hồi sinh `reviveSurvivor` (`SURV_REVIVE_COST`) |
| combat.js | Đánh thường + 6 chiêu | `updateSurvivorBasicAttack`, `survSpearThrust`/`survFireArrow`/`survSwordSlash`, `castSurvivorFire/Ice/Wind/Thunder/Earth`, nước = `updateSurvivorWaterOrbs`, `SURV_SKILL_CASTERS`, `updateSurvivorSkills` |
| cards.js | Thẻ lên cấp | `SURV_SKILL_REACH` + `SURV_MELEE_REACH_WEIGHT` (thương/kiếm ưu tiên chiêu gần), `survBuildCardPool`, `survPickCards`, `openSurvivorLevelUp`, `chooseSurvivorCard` |
| game.js | Vòng đời trận | `updateSurvivorHUD`, `showSurvivorBanner`, `disposeSurvivorWorld`, `startSurvivorGame`, `survCameraDistance`, `updateSurvivorPlayer`, `updateSurvivorWorld` (vòng lặp mỗi frame), `completeSurvivorWave`, `completeSurvivorMap` |

Nguồn sát thương (`opts.src` trong `survDamageEnemy`): `weapon`, `fire`, `ice`, `wind`, `water`, `thunder`, `earth`. Vật phẩm và buff không ghi thống kê.

## 4b. Chế độ Cờ công sở (`js/modes/office/`)

Chép từ repo `Game_2_office_chess` (giữ cấu trúc thư mục `core data game render render3d ui audio i18n`). Tài liệu kiến trúc gốc: `CLAUDE.md` của repo đó (G/C/P, `fx({k})` → `FX3.H`, thêm tướng, thêm tộc hệ). File dữ liệu (`data/units/*.js`, `traits.js`, `rules.js`, `meta.js`, `chatter.js`, `skill-vis.js`) giữ gần nguyên văn để chép cập nhật từ repo mẫu sang.

Khác biệt so với bản gốc:

| File | Thay đổi |
|---|---|
| core/config.js | `OFFICE_ROOT`, `OFFICE`; key `bb-office-set`. `LANG`/`L()`/`LOC()` chuyển sang `js/core/i18n.js` (dùng chung cả web) |
| main.js | Không tự khởi động: `officeEnter()` (gọi từ menu.js `launchMapChoice`) ẩn giao diện chính, dừng render chính, lần đầu `officeBoot()`; `officeExit()` (nút **◀ Sảnh chính** `#exitBtn`) → `enterMainMenu()` |
| render/board.js | `frame()` chỉ chạy khi `OFFICE.active` |
| audio/audio.js | `setAudio()` theo `sound.muted` của game chính; `ainit()` chỉ khi đang mở |
| ui/input.js | Bỏ nút ngôn ngữ/nhạc/tiếng; `#sndBtn` gọi `sound.toggleMute()`; phím D/F/E/Esc chỉ khi `OFFICE.active` |
| game/profile.js | Key `bb-office-profile`, `bb-office-game`; `officeGemReward(place)`, `officeSaveData()` / `officeLoadSaveData(d)` / `officeResetData()` (saveManager gọi khi xuất/nạp JSON, xóa dữ liệu; đặt `OFFICE.reload`), `officeProgressText()` (dòng tiến độ ở thẻ map, gọi trong `updateMenuStatsUI`) |
| ui/lobby.js | `finishGame` cộng gem vào `state.totalStarsAllTime` + dòng 💎 trong bảng kết quả |
| i18n/i18n.js | `applyLang()` chỉ dịch trong `#office-root`, không đổi `document.title`; `HT.exitL` cho nút ◀ Sảnh chính |
| ui/input.js, ui/panels.js | tab `#lpane .ptabs` (Tộc hệ / Thống kê); `ROLLBTN` (nút tròn Lọc CV) gắn lại cuối `#cards` mỗi lần `renderUI`; `#xpBtn` nằm trong `.lvl` |
| ui/input.js | `#langBtn` gọi `toggleLang()` (đổi cả web); `onLangChange` vẽ lại khi chế độ đã boot |
| render3d/bear.js (mới) | `CHIBI.buildBear`: tướng khuôn Bearbrick (6 bộ phận như `CHIBI.build`), `BEAR_FUR`, logo ngành (`g.badge`), món đồ theo vai trò, món đồ skin (`tet` khăn + lồng đèn, `he` phao bơi). `CHIBI.style = 'bear'`. Loài theo ngành `ANIMAL_BY_TRADE`/`ANIMALS` (gấu, thỏ, hổ, cáo, chuột, mèo, người rắn): tai, mõm, đuôi, màu lông; `BLK.bearFace(K, loài)` vẽ mắt tròng khe, lông mi, má hồng, phấn mắt. Người rắn: không có chân (legL/legR rỗng), đuôi cuộn gắn vào thân |
| render3d/chibi.js (`CHIBI.instance`) | bộ phận có geometry `null` vẫn tạo nhóm (để hoạt ảnh chân của người rắn không lỗi) |
| render3d/chibi.js | `CHIBI.build` rẽ sang `buildBear`; `CHIBI.instance` dán decal logo ngực; skin `vang`: `emBase` (units3d giữ emissive nền) + `aura` quầng sáng |
| render3d/player3d.js (mới) | `OP`: `BearbrickCharacter` của người chơi đứng mép phải nửa sân nhà; `OP.react(win)` gọi trong `endCombat`/`gameOver` |
| render3d/board3d.js | Map khối stud: `B3.studTex/studMat`, `B3.skyTex`, `B3.buildIsland` (đảo 34×23 đủ phủ màn rộng, mây, sao), viền bàn stud; màu theo theme trong `B3.themeChanged` (gọi lại `fitCamera` để đặt sương) |
| render3d/core.js | `fitCamera` thêm điểm của Bearbrick người chơi. Màn ≥900px (`R3D.fullMQ`): `R3D.full`, class `full3d` trên `#office-root`, `#cv3` chuyển lên gốc và phủ toàn màn; `R3D.applyView()` (mỗi frame) gắn `camera.setViewOffset` để khung frustum gốc trùng hình chữ nhật của `#cv`; `toScreen`/`loc` quy đổi qua `R3D.vo`. Vùng bóng đổ ±12 khi toàn màn |
| render3d/units3d.js | `v.sideRing`: vòng ngoài xanh (ta) / đỏ (địch) |
| render3d/props3d.js | `PB.build`: hình `sph` → khối bo góc `rsph`, hạt stud trên mặt khối hộp nằm ngang (gộp theo màu); bỏ slot đồ vật ở mép phải nửa sân nhà (chỗ của `OP`). Toàn màn: `PROP_SLOTS_FULL` (đồ vật to ~2 lần, vòng rộng sau lưng đối thủ, hai bên, dưới ghế chờ) |
| render/board.js | `placeWide(on)` (gọi trong `fit()`): màn ≥1101×620 dời `#side` (xếp hạng, nhật ký) sang `#leftcol`, `#shop` sang `#rightcol` trên `#prof`; màn hẹp trả về chỗ cũ. `paintStuds()`; `paintBG` vẽ hạt stud lên ô cờ (mặt bàn 3D, ảnh thu nhỏ giao diện, nền sảnh). `CVR`: độ phân giải riêng của `#cv` = cỡ hiển thị × devicePixelRatio (tính trong `fit()`, `sizeCv()`), HUD 3D vẽ với `setTransform(CVR...)` |
| render/chatter.js | `lobbyBackdrop(w, h)`: nền sảnh cờ = trời sao + mây khối + mép đảo + sàn stud (cache theo giao diện, kích thước). `bubble()`: câu dài thu nhỏ cỡ chữ (không ép ngang), luôn nằm trong khung canvas; trong trận cỡ chữ bù theo tỉ lệ thu nhỏ của sân, hai người đứng gần thì câu đáp xếp lên trên. `talkLine()`: có tướng Văn phòng thì ~70% dùng `TALK_VP` (data/chatter.js) |
| game/combat.js | `gameOver` gọi `beginResultPresentation(type, ms, onDone)` (flow.js) để hiện VICTORY/LOSE rồi mới `finishGame` |
| ui/panels.js, render3d/portrait3d.js | Bảng thống kê dùng `portrait()` 3D thay `portrait2d()` |
| Mọi file | `'use strict'` + dòng mô tả; font `Inter` thay `Be Vietnam Pro` |

- **CSS:** `css/office.css` = CSS gốc đã scope (mọi selector có tiền tố `#office-root`, `body.x` → `#office-root.x`, keyframes có tiền tố `oc-`) + lớp đè cuối file. Khi chép CSS mới từ repo mẫu, chạy lại script scope rồi giữ nguyên phần "Bearbrick: lớp đè" ở cuối.
- **Three.js:** module ở cuối `index.html` gán `window.THREE` = bản sao namespace r160 + `RoundedBoxGeometry`, `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `OutputPass`.
- **Kiểm tra:** `node tools/smoke-office.js --rounds 6 [--size 390x844] [--lobby-shot a.png] [--combat-shot b.png] [--shot c.png] [--menu-shot d.png] [--roster e.png --roster-skins ,tet,he,vang] [--themes <thư mục>] [--lang <thư mục>]`.

## 5. Luồng chạy

- Khởi động (`main.js`): `saveManager.loadFromStorage()` → `setBackgroundTheme()` → `enterMainMenu()` → hook ngôn ngữ + `syncLangUI()` → `animate()` khi trang tải xong.
- Vào trận: nút **▶ Vào chơi** trên thẻ map (menu.js `launchMapChoice`) → `startGameMode(mode, mapId)` (flow.js) dựng map, đặt HUD theo mode.
- Mỗi frame `animate()`: `updateSpaceBackdrop` → `updateDynamicObstacles` → `updatePhysics` (rẽ nhánh `updateRunnerPhysics` / `updateBomberPlayerPhysics` / `updateSurvivorPlayer`) → `updateBomberVisuals` → `updateSurvivorWorld` → `updateResultPresentation` → `player.animate` → `updateBombAimPreview` → `updateProjectiles` → `updateCollectibles` → `updateCamera` → `renderMiniMap` → render.
- Kết thúc: `triggerGameOver()` / `completeCurrentMap()` (state.js), `completeSurvivorMap()`, `beginResultPresentation()` (flow.js) rồi hiện `#result-modal`.
- Thoát: `pauseForExitConfirmation()` → `enterMainMenu()` (gọi `clearWorld()`, `disposeSurvivorWorld()` được gọi bên trong).

## 6. Checklist mở rộng

- **Thứ tự tab chế độ ở sảnh:** mảng `modeTabs` (menu.js) và thứ tự nút `mode-tab-*` / panel `mode-panel-*` trong `index.html` phải khớp. Tab đầu tiên là mặc định: nút có `aria-selected="true"`, panel không có class `hidden`. Hiện tại: survivor → office → climb → bomber → hunt → runner.
- **Thêm chế độ chơi**: tạo `js/modes/<ten>.js` (game lớn thì thư mục `js/modes/<ten>/` như survivor) (builder + update), thêm thẻ script cùng nhóm `modes`; `index.html`: tab `mode-tab-<ten>`, panel, nút map; `menu.js`: `modeTabs`, `drawModeArt`, `mapChoices`; `flow.js`: nhánh trong `startGameMode` và ẩn/hiện HUD; `physics.js`: nhánh `updatePhysics`, `updateCamera`; `main.js`: gọi update mỗi frame nếu cần; `state.js`: `updateObjectiveHUD`, `triggerGameOver`, `updateMenuStatsUI`; `save.js` nếu có tiến trình; cập nhật README/rulegame/version/treemap.
- **Thêm skin nhân vật:** `skins.js` (entry), `bearbrick.js` `buildVipAccessories`, `shop.js` `drawSkinAvatarIcon`; skin miễn phí thì thêm vào `DEFAULT_UNLOCKED_SKINS` (save.js).
- **Thêm skin vũ khí Sinh tồn:** `SURV_WEAPON_SKINS` trong survivor/extras.js (bảng màu `shaft/gold/glow/aura/tassel/wood/steel/plate`).
- **Thêm chiêu Sinh tồn:** `SURV_SKILLS` (config.js), hàm cast + entry `SURV_SKILL_CASTERS` (combat.js, nhớ `src` khi gọi `survDamageEnemy`), tầm trong `SURV_SKILL_REACH` (cards.js).
- **Thêm quái Sinh tồn:** `SURV_ENEMY_TYPES` (config.js), geometry trong `buildSurvivorEnemyGeometries` (world.js), `SURV_BAR_HEIGHT` (extras.js), tỉ lệ trong `survPickEnemyType` (enemies.js).
- **Thêm vật phẩm Sinh tồn:** `SURV_ITEMS` + nhánh trong `applySurvivorItem` (items.js).
- **Thêm level map Sinh tồn:** phần tử mới trong `SURVIVOR_LEVELS` + nút map trong `index.html` + `mapChoices`.
- **Thêm chữ hiển thị:** luôn có bản tiếng Anh (mục 3b): `L()` trong JS, `i18nData` cho dữ liệu, `I18N_DOM` cho HTML tĩnh.
- **Thêm dữ liệu lưu:** `buildPayload` / `applyLoadedData` / `resetAllData` trong save.js, tăng `version` (hiện 13). Dữ liệu Cờ công sở không nằm trong payload localStorage; chỉ gộp vào file JSON (`officeChess`) ở `exportToJsonFile` / `importFromJsonFile`.
- **Sửa map Bomber/Săn bia:** ma trận `BOMBER_MAP_1/2` (world/world-core.js), `HUNT_MAPS` (modes/hunt.js).

## 7. Kiểm tra

- Không có test runner. Kiểm tra cú pháp: `for f in $(find js -name '*.js'); do node --check "$f"; done` và `git diff --check`.
- Chạy thử: mở `index.html` trong trình duyệt (cần mạng cho CDN). Lỗi thứ tự nạp sẽ hiện trong console lúc mở trang dạng `X is not defined`.
- Playwright (môi trường không có mạng tới CDN): chuyển hướng `unpkg.com/three@0.160.0/...` sang gói npm `three@0.160.0`, `cdn.tailwindcss.com` sang `@tailwindcss/browser`; thêm một file script `defer` cuối trang để gán `window.__t = { state, surv, startGameMode, ... }` khi cần điều khiển game từ test.
