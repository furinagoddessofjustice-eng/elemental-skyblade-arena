// TERJEMAHAN SELURUH GAME (REVISI v5)
// Teks game (banner pertempuran, peringatan boss, dialog, nama skill, panel latihan, dll.) ditulis
// dalam Bahasa Indonesia di kode. L(teks) menerjemahkan teks itu ke bahasa aktif saat ditampilkan.
// Format tabel: indonesia|english|中文|日本語|العربية ; {0} {1} = bagian dinamis (angka/nama).
// Teks yang belum ada di tabel: kata-kata umum diterjemahkan lewat glosarium, sisanya tampil apa adanya.
import { useSettings, type Lang } from "./settings";

const COL: Record<Lang, number> = { id: 0, en: 1, zh: 2, ja: 3, ar: 4 };

const RAW = `
Arena Latihan · Oasis Malam|Training Arena · Night Oasis|训练场 · 夜之绿洲|訓練場 · 夜のオアシス|ساحة التدريب · واحة الليل
Enkidu · Samsak|Enkidu · Training Dummy|恩奇都 · 木桩|エルキドゥ · 訓練人形|إنكيدو · دمية تدريب
Enkidu · Duel|Enkidu · Duel|恩奇都 · 对决|エルキドゥ · 決闘|إنكيدو · مبارزة
Padang Pasir · Oasis Malam|Desert · Night Oasis|沙漠 · 夜之绿洲|砂漠 · 夜のオアシス|الصحراء · واحة الليل
Enkidu — Rantai Surgawi|Enkidu — Chains of Heaven|恩奇都 — 天之锁|エルキドゥ — 天の鎖|إنكيدو — سلاسل السماء
Arena kosong 5× lebih luas dari arena biasa. Bukan bagian story — progres chapter tidak berubah. Semua hero bisa menguji damage maksimalnya di sini.|An open arena 5× larger than a normal one. Not part of the story — chapter progress is unchanged. Every hero can test their maximum damage here.|比普通竞技场大 5 倍的空旷场地。不属于剧情，章节进度不变。所有英雄都可以在这里测试最大伤害。|通常の5倍広い空きアリーナ。ストーリー外なので章の進行は変わりません。全ヒーローが最大ダメージを試せます。|ساحة مفتوحة أكبر بخمس مرات من الساحة العادية. ليست جزءاً من القصة — لا يتغير تقدم الفصول. يمكن لكل بطل اختبار أقصى ضرر هنا.
Gilgamesh di party: FULL POWER (damage ×1.5, cooldown & Energi Ea lebih cepat). Enkidu jauh lebih tebal dan agresif saat duel.|Gilgamesh in party: FULL POWER (damage ×1.5, faster cooldowns & Ea Energy). Enkidu is far tougher and more aggressive in duels.|吉尔伽美什在队伍中：全力模式（伤害 ×1.5，冷却与乖离剑能量更快）。对决时恩奇都更耐打、更具攻击性。|ギルガメッシュ編成中：フルパワー（ダメージ×1.5、CDとエアエネルギーが速い）。決闘ではエルキドゥがはるかに硬く攻撃的。|جلجامش في الفريق: قوة كاملة (ضرر ×1.5، تبريد وطاقة إيا أسرع). إنكيدو أشد صلابة وعدوانية في المبارزة.
SAMSAK ENKIDU|ENKIDU DUMMY|恩奇都木桩|エルキドゥ訓練人形|دمية إنكيدو
Enkidu diam. Damage dihitung, HP-nya tidak berkurang.|Enkidu stands still. Damage is counted, HP never drops.|恩奇都静止不动。统计伤害，生命值不会减少。|エルキドゥは動きません。ダメージを計測、HPは減りません。|إنكيدو ثابت. يُحسب الضرر ولا تنقص صحته.
AJAK DUEL ENKIDU|DUEL ENKIDU|挑战恩奇都|エルキドゥと決闘|بارز إنكيدو
Gym Mode: 12 skill dalam 3 fase · Babylon Rain · Rantai Hidup · Enuma Elish: Pilar Penciptaan. HP 8× World Boss.|Gym Mode: 12 skills across 3 phases · Babylon Rain · Living Chains · Enuma Elish: Pillar of Creation. HP 8× World Boss.|训练模式：3 个阶段 12 个技能 · 巴比伦之雨 · 活之锁 · 天地乖离开辟之星：创世之柱。生命值为世界首领 8 倍。|ジムモード：3フェーズ12スキル · バビロンレイン · 生ける鎖 · エヌマ・エリシュ：創世の柱。HPはワールドボスの8倍。|وضع التدريب: 12 مهارة في 3 مراحل · مطر بابل · السلاسل الحية · إينوما إليش: عمود الخلق. الصحة 8× زعيم العالم.
PAPAN DAMAGE|DAMAGE BOARD|伤害面板|ダメージボード|لوحة الضرر
DPS 5 dtk|DPS 5s|5秒 DPS|DPS 5秒|DPS 5ث
Hit terbesar|Biggest hit|最高单击|最大ヒット|أكبر ضربة
Jumlah hit|Hits|命中次数|ヒット数|عدد الضربات
Kritikal|Critical|暴击|会心|حرجة
Waktu|Time|时间|時間|الوقت
Menang|Wins|胜|勝ち|فوز
Kalah|Losses|负|負け|خسارة
SAMSAK|DUMMY|木桩|人形|دمية
KELUAR ARENA|LEAVE ARENA|离开竞技场|アリーナを出る|غادر الساحة
Status AI Boss|Boss AI State|首领 AI 状态|ボスAI状態|حالة ذكاء الزعيم
Uji Skill|Test Skill|测试技能|スキル試験|اختبار مهارة
PERISAI BUMI|EARTH SHIELD|大地护盾|大地の盾|درع الأرض
FASE|PHASE|阶段|フェーズ|المرحلة
■ HENTIKAN AI GILGAMESH vs ENKIDU|■ STOP AI GILGAMESH vs ENKIDU|■ 停止 AI 吉尔伽美什 vs 恩奇都|■ AI ギルガメッシュ vs エルキドゥ停止|■ أوقف ذكاء جلجامش ضد إنكيدو
▶ AI GILGAMESH vs ENKIDU|▶ AI GILGAMESH vs ENKIDU|▶ AI 吉尔伽美什 vs 恩奇都|▶ AI ギルガメッシュ vs エルキドゥ|▶ ذكاء جلجامش ضد إنكيدو
⚔ ADU KEKUATAN vs ENKIDU|⚔ POWER CLASH vs ENKIDU|⚔ 与恩奇都力量对决|⚔ エルキドゥと力比べ|⚔ صدام القوة ضد إنكيدو
RESET BOSS|RESET BOSS|重置首领|ボスをリセット|إعادة الزعيم
GATE OF BABYLON MENDOMINASI! ENKIDU −50% HP|GATE OF BABYLON DOMINATES! ENKIDU −50% HP|王之财宝压制！恩奇都 −50% 生命|王の財宝が圧倒！エルキドゥ HP−50%|بوابة بابل تهيمن! إنكيدو −50% صحة
AGE OF BABYLON MENANG! GILGAMESH JATUH −50% HP|AGE OF BABYLON WINS! GILGAMESH FALLS −50% HP|巴比伦时代获胜！吉尔伽美什坠落 −50% 生命|エイジ・オブ・バビロン勝利！ギルガメッシュ墜落 HP−50%|عصر بابل ينتصر! جلجامش يسقط −50% صحة
⚠ ENKIDU MENGAJAK ADU KEKUATAN!|⚠ ENKIDU CHALLENGES YOU TO A CLASH!|⚠ 恩奇都发起力量对决！|⚠ エルキドゥが力比べを挑む！|⚠ إنكيدو يتحداك في صدام!
⚠ ENKIDU MENARIK ENUMA ELISH DARI BUMI!|⚠ ENKIDU DRAWS ENUMA ELISH FROM THE EARTH!|⚠ 恩奇都自大地召唤天地乖离开辟之星！|⚠ エルキドゥが大地からエヌマ・エリシュを引き出す！|⚠ إنكيدو يستدعي إينوما إليش من الأرض!
DTK|s|秒|秒|ث
ADU GATE OF BABYLON|CLASH GATE OF BABYLON|王之财宝对决|王の財宝で対抗|صدام بوابة بابل
TEKAN BERULANG!|MASH IT!|连续点击！|連打！|اضغط بسرعة!
EA PENUH|EA FULL|乖离剑满能|エア満タン|إيا ممتلئة
Ascension sesuai stage · Berkat tempur · HP penuh|Ascension per stage · Battle blessing · Full HP|按关卡飞升 · 战斗祝福 · 满血|ステージ相応のアセンション · 戦闘加護 · HP全快|ارتقاء حسب المرحلة · بركة القتال · صحة كاملة
TES WORLD BOSS|WORLD BOSS TRIAL|世界首领试炼|ワールドボス試練|تحدي زعيم العالم
Laporan FPS disalin|FPS report copied|FPS 报告已复制|FPSレポートをコピー|تم نسخ تقرير الإطارات
Salin laporan FPS|Copy FPS report|复制 FPS 报告|FPSレポートをコピー|انسخ تقرير الإطارات
Seluruh Badan|Full Body|全身|全身|الجسم كاملاً
Setengah Badan|Half Body|半身|半身|نصف الجسم
Wajah|Face|面部|顔|الوجه
Diam|Idle|待机|待機|ثابت
Berjalan|Walk|行走|歩行|مشي
Menyerang|Attack|攻击|攻撃|هجوم
Putar|Spin|旋转|回転|تدوير
Geser untuk memutar · cubit / roda mouse untuk perdekat|Drag to rotate · pinch / mouse wheel to zoom|拖动旋转 · 双指或滚轮缩放|ドラッグで回転 · ピンチ／ホイールでズーム|اسحب للتدوير · قرّب بالإصبعين أو عجلة الفأرة
Tutup detail hero|Close hero details|关闭英雄详情|ヒーロー詳細を閉じる|أغلق تفاصيل البطل
Hero sebelumnya|Previous hero|上一个英雄|前のヒーロー|البطل السابق
Hero berikutnya|Next hero|下一个英雄|次のヒーロー|البطل التالي
dtk|s|秒|秒|ث
musuh|enemies|敌人|体|أعداء
musuh dikalahkan|enemies defeated|名敌人被击败|体撃破|أعداء هُزموا
BUFF AKTIF|ACTIVE BUFFS|生效增益|発動中バフ|التعزيزات النشطة
Belum ada buff aktif.|No active buffs yet.|暂无生效增益。|発動中のバフはありません。|لا توجد تعزيزات نشطة.
Lihat buff aktif|View active buffs|查看生效增益|発動中バフを見る|عرض التعزيزات
Jeda Permainan|Pause Game|暂停游戏|ゲームを一時停止|إيقاف اللعبة مؤقتاً
Pedang Hitam · auto kritikal|Black Sword · auto critical|黑剑 · 自动暴击|黒剣 · 自動会心|السيف الأسود · حرجة تلقائية
Aura Api Purba · 7 jurus · reaksi Pyro|Primordial Fire Aura · 7 moves · Pyro reaction|太古火焰光环 · 7 式 · 火元素反应|太古の炎オーラ · 7連技 · 炎元素反応|هالة النار البدائية · 7 حركات · تفاعل النار
Eye of the Mind · siap menangkis|Eye of the Mind · ready to parry|心眼 · 准备格挡|心眼 · 受け流し準備完了|عين العقل · جاهز للصد
Akasha Blessing: Kec. serang +25% · Damage +20% · CD E −2s|Akasha Blessing: Attack speed +25% · Damage +20% · E CD −2s|阿卡夏祝福：攻速 +25% · 伤害 +20% · E 冷却 −2秒|アーカーシャの加護：攻撃速度+25% · ダメージ+20% · E CD−2秒|بركة أكاشا: سرعة الهجوم +25% · الضرر +20% · تبريد E −2ث
Segel Irminsul · Damage tim −20%|Irminsul Seal · Team damage taken −20%|伊尔明苏尔封印 · 队伍受伤 −20%|イルミンスールの封印 · 被ダメージ−20%|ختم إرمينسول · ضرر الفريق −20%
Trial of Humanity Dimenangkan|Trial of Humanity Won|人类试炼胜利|人類の試練に勝利|انتصرت في محنة البشرية
World Boss Ditaklukkan|World Boss Conquered|世界首领已被征服|ワールドボス撃破|تم قهر زعيم العالم
Dunia Babylonia Selamat|The World of Babylonia Is Saved|巴比伦尼亚得救了|バビロニアは救われた|عالم بابل نجا
Gilgamesh (Sovereign) kini terbuka permanen di tim-mu.|Gilgamesh (Sovereign) is now permanently unlocked in your team.|吉尔伽美什（君王）已永久加入你的队伍。|ギルガメッシュ（覇王）が永久にチームに加わりました。|جلجامش (السيد) متاح الآن بشكل دائم في فريقك.
Latihan selesai|Training complete|训练完成|訓練完了|انتهى التدريب
Keempat World Boss telah ditaklukkan dan cahaya fajar kembali menyinari arena langit.|All four World Bosses have fallen and dawn shines over the sky arena once more.|四大世界首领皆已被征服，黎明之光再次照耀天空竞技场。|四体のワールドボスを討ち、夜明けの光が再び天空の闘技場を照らす。|سقط زعماء العالم الأربعة وعاد نور الفجر يضيء ساحة السماء.
Ketahanan boss|Boss stagger|首领韧性|ボスの耐久|صمود الزعيم
Nyawa|Lives|生命|ライフ|الأرواح
dari|of|/|/|من
Ganti ke|Switch to|切换到|交代：|بدّل إلى
ELIT|ELITE|精英|エリート|نخبة
Pegunungan Glasial|Glacial Mountains|冰川山脉|氷河の山脈|الجبال الجليدية
Kawah Gunung Berapi|Volcano Crater|火山口|火山の火口|فوهة البركان
Colosseum Kekaisaran Qin|Colosseum of the Qin Empire|秦帝国斗技场|秦帝国のコロッセオ|كولوسيوم إمبراطورية تشين
Istana Megah Persepolis|Grand Palace of Persepolis|波斯波利斯大宫殿|ペルセポリスの大宮殿|قصر برسيبوليس العظيم
Uruk · Malam Babylonia|Uruk · Babylonian Night|乌鲁克 · 巴比伦之夜|ウルク · バビロニアの夜|أوروك · ليل بابل
Pendopo Agung Majapahit|Great Pavilion of Majapahit|满者伯夷大殿|マジャパヒトの大殿|جناح ماجاباهيت العظيم
Kastil Azuchi · Bulan Darah|Azuchi Castle · Blood Moon|安土城 · 血月|安土城 · 血の月|قلعة أزوتشي · القمر الدموي
Hutan Salju Mencekam|Dread Snow Forest|阴森雪林|凍てつく雪の森|غابة الثلج المرعبة
Senja Keemasan|Golden Dusk|金色黄昏|黄金の黄昏|الغسق الذهبي
Malam Aurora|Aurora Night|极光之夜|オーロラの夜|ليلة الشفق
Badai Kelam|Dark Storm|暗黑风暴|暗黒の嵐|العاصفة المظلمة
Fajar Ilahi|Divine Dawn|神圣黎明|神聖なる夜明け|الفجر الإلهي
{0} Dikalahkan|{0} Defeated|{0} 已被击败|{0} 撃破|هُزم {0}
{0} — FASE II|{0} — PHASE II|{0} — 第二阶段|{0} — 第二形態|{0} — المرحلة الثانية
{0} MENGAMUK! (AMARAH {1})|{0} GOES BERSERK! (RAGE {1})|{0} 暴怒！（怒气 {1}）|{0} 激昂！（怒り {1}）|{0} يثور! (الغضب {1})
ADU SEIMBANG! ENKIDU MEMANGGIL ENUMA ELISH — TEKAN "ENUMA ELISH"!|DEADLOCK! ENKIDU CALLS ENUMA ELISH — PRESS "ENUMA ELISH"!|势均力敌！恩奇都召唤天地乖离开辟之星——按下「ENUMA ELISH」！|互角！エルキドゥがエヌマ・エリシュを呼ぶ——「ENUMA ELISH」を押せ！|تعادل! إنكيدو يستدعي إينوما إليش — اضغط "ENUMA ELISH"!
AEGIS MEMANTUL — LEDAKAN BALIK!|AEGIS REFLECTS — COUNTERBLAST!|神盾反弹——反击爆炸！|イージス反射——反撃の爆発！|الإيجيس يرتد — انفجار مضاد!
AGE OF BABYLON MENANG — GILGAMESH JATUH & KEHILANGAN 50% HP!|AGE OF BABYLON WINS — GILGAMESH FALLS & LOSES 50% HP!|巴比伦时代获胜——吉尔伽美什坠落并失去 50% 生命！|エイジ・オブ・バビロン勝利——ギルガメッシュ墜落、HP50%喪失！|عصر بابل ينتصر — جلجامش يسقط ويفقد 50% من صحته!
AI DUEL: ENKIDU MENANG — GILGAMESH TUMBANG. DUEL DIULANG|AI DUEL: ENKIDU WINS — GILGAMESH FALLS. DUEL RESTARTS|AI 对决：恩奇都获胜——吉尔伽美什倒下。对决重开|AI決闘：エルキドゥ勝利——ギルガメッシュ敗北。再戦|مبارزة الذكاء: إنكيدو يفوز — جلجامش يسقط. تُعاد المبارزة
AI DUEL: GILGAMESH MENANG — ENKIDU TUMBANG!|AI DUEL: GILGAMESH WINS — ENKIDU FALLS!|AI 对决：吉尔伽美什获胜——恩奇都倒下！|AI決闘：ギルガメッシュ勝利——エルキドゥ敗北！|مبارزة الذكاء: جلجامش يفوز — إنكيدو يسقط!
AI: PASSIVE DUMMY — ENKIDU HANYA MENERIMA PUKULAN|AI: PASSIVE DUMMY — ENKIDU ONLY TAKES HITS|AI：被动木桩——恩奇都只挨打|AI：受け身人形——エルキドゥは攻撃を受けるだけ|الذكاء: دمية سلبية — إنكيدو يتلقى الضربات فقط
AI: RIVAL OVERDRIVE — AGRESI PENUH!|AI: RIVAL OVERDRIVE — FULL AGGRESSION!|AI：宿敌超载——全力进攻！|AI：宿敵オーバードライブ——全力攻撃！|الذكاء: منافس بأقصى طاقة — عدوانية كاملة!
AI: TELEGRAPHED SPARRING — TELEGRAPH LEBIH PANJANG|AI: TELEGRAPHED SPARRING — LONGER TELEGRAPHS|AI：预警陪练——预警更长|AI：予告付きスパー——予告が長い|الذكاء: تدريب مع إنذار — إنذارات أطول
AMUKAN RAKSASA — SEMUA SENJATA GHOST +40% DAMAGE|GIANT'S FURY — ALL GHOST WEAPONS +40% DAMAGE|巨人之怒——所有幽灵武器伤害 +40%|巨人の憤怒——全ゴースト武器ダメージ+40%|غضب العملاق — كل أسلحة الشبح +40% ضرر
ARENA BEKU — SEMUA MUSUH MEMBEKU {0} DTK (OFF-FIELD)|FROZEN ARENA — ALL ENEMIES FROZEN {0}s (OFF-FIELD)|冰封竞技场——所有敌人冻结 {0} 秒（后台）|凍結アリーナ——全敵 {0}秒凍結（控え）|ساحة متجمدة — كل الأعداء متجمدون {0}ث (خارج الميدان)
ARENA LATIHAN — ENKIDU MENJADI SAMSAK|TRAINING ARENA — ENKIDU BECOMES A DUMMY|训练场——恩奇都化为木桩|訓練場——エルキドゥが人形に|ساحة التدريب — إنكيدو يصبح دمية
AURA API PURBA — 7 JURUS · REAKSI PYRO TERBUKA|PRIMORDIAL FIRE AURA — 7 MOVES · PYRO REACTIONS OPEN|太古火焰光环——7 式 · 火元素反应开启|太古の炎オーラ——7連技 · 炎反応解放|هالة النار البدائية — 7 حركات · تفاعلات النار مفتوحة
AUTO KRITIKAL {0} DTK — TANAH MEMBARA {1} DTK|AUTO CRIT {0}s — BURNING GROUND {1}s|自动暴击 {0} 秒——灼烧大地 {1} 秒|自動会心 {0}秒——灼熱の大地 {1}秒|حرجة تلقائية {0}ث — أرض مشتعلة {1}ث
BALA BANTUAN MUSUH DATANG!|ENEMY REINFORCEMENTS INCOMING!|敌方援军来袭！|敵の増援が来る！|تعزيزات العدو قادمة!
BOSS — Sun Tzu · "Pasukan, bentuk formasi!"|BOSS — Sun Tzu · "Troops, form ranks!"|首领——孙子 ·「全军，列阵！」|ボス——孫子 ·「全軍、陣を組め！」|الزعيم — صن تزو · "أيها الجنود، شكّلوا الصفوف!"
CONSUMMATED SHAPE — PECAHKAN PERISAI BUMI!|CONSUMMATED SHAPE — BREAK THE EARTH SHIELD!|完成形态——击碎大地护盾！|完成形態——大地の盾を砕け！|الشكل المكتمل — حطّم درع الأرض!
DUEL DIMULAI — ENKIDU MELAWAN!|DUEL BEGINS — ENKIDU FIGHTS BACK!|对决开始——恩奇都反击！|決闘開始——エルキドゥが反撃！|بدأت المبارزة — إنكيدو يقاتل!
EA MENANG ADU — ENKIDU KEHILANGAN 60% HP!|EA WINS THE CLASH — ENKIDU LOSES 60% HP!|乖离剑赢得对决——恩奇都失去 60% 生命！|エアが勝利——エルキドゥ HP60%喪失！|إيا تفوز بالصدام — إنكيدو يفقد 60% من صحته!
ELIT {0} Dikalahkan|ELITE {0} Defeated|精英 {0} 已被击败|エリート {0} 撃破|هُزم النخبة {0}
ENERGI EA {0} — SERANG DENGAN EA SAMPAI PENUH|EA ENERGY {0} — ATTACK WITH EA UNTIL FULL|乖离剑能量 {0}——用乖离剑攻击直到充满|エアエネルギー {0}——満タンまでエアで攻撃|طاقة إيا {0} — هاجم بإيا حتى تمتلئ
ENERGI EA PENUH — LUNCURKAN ENUMA ELISH (Q)|EA ENERGY FULL — UNLEASH ENUMA ELISH (Q)|乖离剑能量已满——释放天地乖离开辟之星（Q）|エアエネルギー満タン——エヌマ・エリシュ発動（Q）|طاقة إيا ممتلئة — أطلق إينوما إليش (Q)
ENKIDU BANGKIT LAGI — DUEL BERIKUTNYA|ENKIDU RISES AGAIN — NEXT DUEL|恩奇都再度站起——下一场对决|エルキドゥ再起——次の決闘|إنكيدو ينهض مجدداً — المبارزة التالية
ENKIDU KEMBALI|ENKIDU RETURNS|恩奇都归来|エルキドゥ帰還|إنكيدو يعود
ENKIDU MENANGKIS GATE OF BABYLON!|ENKIDU PARRIES THE GATE OF BABYLON!|恩奇都挡下王之财宝！|エルキドゥが王の財宝を弾く！|إنكيدو يصد بوابة بابل!
ENKIDU MENANTANG ADU KEKUATAN — TEKAN "ADU GATE OF BABYLON"!|ENKIDU CHALLENGES A CLASH — PRESS "CLASH GATE OF BABYLON"!|恩奇都发起力量对决——按下「王之财宝对决」！|エルキドゥが力比べを挑む——「王の財宝で対抗」を押せ！|إنكيدو يتحدى بصدام — اضغط "صدام بوابة بابل"!
ENKIDU TUMBANG — DUEL DIMENANGKAN!|ENKIDU FALLS — DUEL WON!|恩奇都倒下——对决胜利！|エルキドゥ敗北——決闘勝利！|إنكيدو يسقط — فزت بالمبارزة!
ENKIDU — BAR NYAWA {0} · AMARAH TANAH LIAT|ENKIDU — LIFE BAR {0} · WRATH OF CLAY|恩奇都——生命条 {0} · 泥土之怒|エルキドゥ——ライフバー {0} · 泥の怒り|إنكيدو — شريط الحياة {0} · غضب الطين
ENUMA ELISH ENKIDU MENANG — GILGAMESH KEHILANGAN 60% HP!|ENKIDU'S ENUMA ELISH WINS — GILGAMESH LOSES 60% HP!|恩奇都的天地乖离开辟之星获胜——吉尔伽美什失去 60% 生命！|エルキドゥのエヌマ・エリシュ勝利——ギルガメッシュ HP60%喪失！|إينوما إليش إنكيدو ينتصر — جلجامش يفقد 60% من صحته!
ENUMA ELISH TERKUNCI — LEPASKAN RAUNGAN EA (T) DULU|ENUMA ELISH LOCKED — UNLEASH EA'S ROAR (T) FIRST|天地乖离开辟之星未解锁——先释放乖离剑咆哮（T）|エヌマ・エリシュ封印中——先にエアの咆哮（T）を|إينوما إليش مقفل — أطلق زئير إيا (T) أولاً
ENUMA ELISH — {0} DMG!|ENUMA ELISH — {0} DMG!|天地乖离开辟之星——{0} 伤害！|エヌマ・エリシュ——{0} ダメージ！|إينوما إليش — {0} ضرر!
ENUMA ELISH — ENKIDU MENJADI RANTAI SURGAWI!|ENUMA ELISH — ENKIDU BECOMES THE CHAINS OF HEAVEN!|天地乖离开辟之星——恩奇都化为天之锁！|エヌマ・エリシュ——エルキドゥが天の鎖と化す！|إينوما إليش — إنكيدو يصبح سلاسل السماء!
EXCALIBUR TERSEGEL — {0} SEGEL (PAKAI SEAL THIRTEEN)|EXCALIBUR SEALED — {0} SEALS (USE SEAL THIRTEEN)|誓约胜利之剑封印中——{0} 道封印（使用十三拘束）|エクスカリバー封印中——封印 {0}（シール・サーティーンを使え）|إكسكاليبر مختوم — {0} أختام (استخدم الختم الثالث عشر)
FASE 2 OVERDRIVE — PORTAL & RANTAI ×2!|PHASE 2 OVERDRIVE — PORTALS & CHAINS ×2!|第二阶段超载——传送门与锁链 ×2！|フェーズ2オーバードライブ——門と鎖×2！|المرحلة 2 بأقصى طاقة — البوابات والسلاسل ×2!
GAJAH MADA — SANG PENAKLUK NUSANTARA|GAJAH MADA — CONQUEROR OF THE ARCHIPELAGO|加查·马达——努山塔拉征服者|ガジャ・マダ——群島の征服者|غاجا مادا — فاتح الأرخبيل
GATE OF BABYLON MENDOMINASI — ENKIDU KEHILANGAN 50% HP!|GATE OF BABYLON DOMINATES — ENKIDU LOSES 50% HP!|王之财宝压制——恩奇都失去 50% 生命！|王の財宝が圧倒——エルキドゥ HP50%喪失！|بوابة بابل تهيمن — إنكيدو يفقد 50% من صحته!
GATE OF BABYLON vs AGE OF BABYLON!|GATE OF BABYLON vs AGE OF BABYLON!|王之财宝 vs 巴比伦时代！|王の財宝 vs エイジ・オブ・バビロン！|بوابة بابل ضد عصر بابل!
GERBANG EMAS TERBUKA… LANTAI {0}|THE GOLDEN GATE OPENS… FLOOR {0}|黄金之门开启……第 {0} 层|黄金の門が開く…… {0}階|البوابة الذهبية تُفتح… الطابق {0}
GILGAMESH STAGGER BREAK!|GILGAMESH STAGGER BREAK!|吉尔伽美什破韧！|ギルガメッシュ ブレイク！|كسر توازن جلجامش!
GILGAMESH TERKUNCI — TAKLUKKAN LANTAI {0}|GILGAMESH LOCKED — CONQUER FLOOR {0}|吉尔伽美什未解锁——征服第 {0} 层|ギルガメッシュ未解放——{0}階を制覇せよ|جلجامش مقفل — اقهر الطابق {0}
GILGAMESH — BAR NYAWA {0}|GILGAMESH — LIFE BAR {0}|吉尔伽美什——生命条 {0}|ギルガメッシュ——ライフバー {0}|جلجامش — شريط الحياة {0}
GOD HAND — BANGKIT (sisa {0}) · RESIST {1}|GOD HAND — REVIVED ({0} left) · RESIST {1}|十二试炼——复活（剩余 {0}）· 抗性 {1}|ゴッド・ハンド——蘇生（残り {0}）· 耐性 {1}|اليد الإلهية — نهوض (المتبقي {0}) · مقاومة {1}
MAD ENHANCEMENT — MENGAMUK! · DASH → TELEPORT|MAD ENHANCEMENT — BERSERK! · DASH → TELEPORT|狂化——暴走！· 冲刺 → 瞬移|狂化——暴走！· ダッシュ → テレポート|التعزيز المجنون — هياج! · الاندفاع ← انتقال فوري
GRIMOIRE BINTANG BIRU — {0} MUSUH SALING MENYERANG · DEF −40%|BLUE STAR GRIMOIRE — {0} ENEMIES TURN ON EACH OTHER · DEF −40%|蓝星魔导书——{0} 名敌人互相攻击 · 防御 −40%|青星の魔導書——敵 {0}体が同士討ち · 防御−40%|غريموار النجم الأزرق — {0} أعداء يهاجمون بعضهم · الدفاع −40%
GRIMOIRE BINTANG BIRU — DEF WORLD BOSS −40%|BLUE STAR GRIMOIRE — WORLD BOSS DEF −40%|蓝星魔导书——世界首领防御 −40%|青星の魔導書——ワールドボス防御−40%|غريموار النجم الأزرق — دفاع زعيم العالم −40%
GYM MODE — ENKIDU, SENJATA PARA DEWA|GYM MODE — ENKIDU, WEAPON OF THE GODS|训练模式——恩奇都，众神之兵|ジムモード——エルキドゥ、神々の兵器|وضع التدريب — إنكيدو، سلاح الآلهة
HEART OF IRMINSUL — AKASHA BLESSING: +25% KEC. SERANG · +20% DAMAGE · CD E −2 DTK|HEART OF IRMINSUL — AKASHA BLESSING: +25% ATK SPEED · +20% DAMAGE · E CD −2s|伊尔明苏尔之心——阿卡夏祝福：攻速 +25% · 伤害 +20% · E 冷却 −2秒|イルミンスールの心——アーカーシャの加護：攻速+25% · ダメージ+20% · E CD−2秒|قلب إرمينسول — بركة أكاشا: +25% سرعة هجوم · +20% ضرر · تبريد E −2ث
HONNŌ-JI TERBAKAR — Sang Penakluk Sengoku mengamuk!|HONNŌ-JI BURNS — The Conqueror of Sengoku rages!|本能寺燃烧——战国霸主暴怒！|本能寺炎上——戦国の覇者が猛る！|هونّو-جي تحترق — فاتح عصر سنغوكو يثور!
HUJAN PANAH — PANAH LASER +160% & SELALU KRITIKAL|ARROW RAIN — LASER ARROWS +160% & ALWAYS CRIT|箭雨——激光箭 +160% 且必定暴击|矢の雨——レーザー矢+160%＆常時会心|مطر السهام — سهام الليزر +160% وحرجة دائماً
JERAT AKAR KUSUMA — {0} MUSUH TERIKAT · SLOW · PENETRASI REAKSI +{1}|KUSUMA ROOT SNARE — {0} ENEMIES BOUND · SLOW · REACTION PENETRATION +{1}|花根缠缚——{0} 名敌人被束缚 · 减速 · 反应穿透 +{1}|花根の罠——敵 {0}体拘束 · 鈍足 · 反応貫通+{1}|فخ جذور كوسوما — {0} أعداء مقيدون · إبطاء · اختراق التفاعل +{1}
JERAT ENKIDU DIHINDARI!|ENKIDU'S SNARE DODGED!|躲开了恩奇都的束缚！|エルキドゥの拘束を回避！|تفاديت فخ إنكيدو!
KAMU TUMBANG — ENKIDU MENANG. DUEL DIULANG|YOU FELL — ENKIDU WINS. DUEL RESTARTS|你倒下了——恩奇都获胜。对决重开|あなたは倒れた——エルキドゥの勝利。再戦|سقطت — إنكيدو يفوز. تُعاد المبارزة
KEISTIMEWAAN RAJA — ARMADA GATE OF BABYLON!|ROYAL PRIVILEGE — GATE OF BABYLON ARMADA!|王之特权——王之财宝舰队！|王の特権——王の財宝の大艦隊！|امتياز الملك — أسطول بوابة بابل!
KEISTIMEWAAN RAJA — HUJAN PILAR EA!|ROYAL PRIVILEGE — RAIN OF EA PILLARS!|王之特权——乖离剑之柱雨！|王の特権——エアの柱の雨！|امتياز الملك — مطر أعمدة إيا!
KEKASIH — HANYA SAAT FIRMAN & RUKKHADEVATA SATU TIM|LOVERS — ONLY WHEN FIRMAN & RUKKHADEVATA SHARE A TEAM|恋人——仅当 Firman 与 Rukkhadevata 同队时|恋人——Firman と Rukkhadevata が同じチームの時のみ|العاشقان — فقط عندما يكون فرمان وروكهاديفاتا في فريق واحد
KEKASIH — TUNGGU {0} DTK|LOVERS — WAIT {0}s|恋人——等待 {0} 秒|恋人——あと {0}秒|العاشقان — انتظر {0}ث
KUTUKAN DARAH|BLOOD CURSE|鲜血诅咒|血の呪い|لعنة الدم
KUTUKAN DARAH — MATA MERAH · AUTO KRITIKAL {0} DTK|BLOOD CURSE — CRIMSON EYES · AUTO CRIT {0}s|鲜血诅咒——赤红之眼 · 自动暴击 {0} 秒|血の呪い——紅の瞳 · 自動会心 {0}秒|لعنة الدم — عيون قرمزية · حرجة تلقائية {0}ث
LANTAI {0} — TRIAL OF HUMANITY|FLOOR {0} — TRIAL OF HUMANITY|第 {0} 层——人类试炼|{0}階——人類の試練|الطابق {0} — محنة البشرية
LU BU: "AKU TAK PERNAH KALAH!" — MENGAMUK|LU BU: "I HAVE NEVER LOST!" — BERSERK|吕布：「吾从未败过！」——暴怒|呂布：「我は負けぬ！」——激昂|لو بو: "لم أُهزم قط!" — يثور
MAHKOTA BINTANG BEKU|CROWN OF FROZEN STARS|冰星之冠|凍星の冠|تاج النجوم المتجمدة
MERODACH {0}|MERODACH {0}|梅罗达赫 {0}|メロダック {0}|مَرودَخ {0}
METEOR MATAHARI PURBA — MENGORBANKAN 70% HP|PRIMORDIAL SUN METEOR — SACRIFICES 70% HP|太古日陨——牺牲 70% 生命|太古の太陽隕石——HP70%を犠牲|نيزك الشمس البدائية — يضحي بـ70% من الصحة
METEOR RANTAI MENGEJAR — DASH DI DETIK TERAKHIR!|CHAIN METEOR PURSUES — DASH AT THE LAST SECOND!|锁链陨石追击——最后一刻冲刺！|鎖の隕石が追う——最後の瞬間にダッシュ！|نيزك السلاسل يطاردك — اندفع في اللحظة الأخيرة!
MODE AI DIMATIKAN — KENDALI KEMBALI KE PEMAIN|AI MODE OFF — CONTROL RETURNS TO THE PLAYER|AI 模式已关闭——控制权交还玩家|AIモード終了——操作がプレイヤーに戻る|تم إيقاف وضع الذكاء — التحكم يعود للاعب
MODE AI — GILGAMESH vs ENKIDU! SIAPA YANG MENANG?|AI MODE — GILGAMESH vs ENKIDU! WHO WILL WIN?|AI 模式——吉尔伽美什 vs 恩奇都！谁会获胜？|AIモード——ギルガメッシュ vs エルキドゥ！勝つのはどっち？|وضع الذكاء — جلجامش ضد إنكيدو! من سيفوز؟
MODE SAMSAK — HP ENKIDU TIDAK BERKURANG|DUMMY MODE — ENKIDU'S HP NEVER DROPS|木桩模式——恩奇都生命不会减少|人形モード——エルキドゥのHPは減らない|وضع الدمية — صحة إنكيدو لا تنقص
MUSUH ELIT — {0}|ELITE ENEMY — {0}|精英敌人——{0}|エリート敵——{0}|عدو نخبة — {0}
NUKE BERHASIL DIHINDARI|NUKE DODGED|成功躲开大招|必殺を回避|تفاديت الضربة الكبرى
NUKE MENGHANTAM|NUKE HITS|大招命中|必殺が直撃|الضربة الكبرى أصابت
ODA NOBUNAGA — “Tanegashima & katana — majulah!”|ODA NOBUNAGA — “Tanegashima & katana — advance!”|织田信长——“火绳枪与太刀，前进！”|織田信長——「種子島と刀——進め！」|أودا نوبوناغا — "تانيغاشيما وكاتانا — تقدّموا!"
PEDANG HITAM GRIMOIRE — SERANGAN AUTO KRITIKAL · SKILL TERKUNCI 10 DTK|GRIMOIRE BLACK SWORD — AUTO CRIT ATTACKS · SKILLS LOCKED 10s|魔导书黑剑——攻击自动暴击 · 技能锁定 10 秒|魔導書の黒剣——自動会心 · スキル封印10秒|سيف الغريموار الأسود — هجمات حرجة تلقائية · المهارات مقفلة 10ث
PENJARA PETIR FATUI|FATUI THUNDER PRISON|愚人众雷狱|ファデュイの雷獄|سجن برق الفاتوي
PENJARA PETIR FATUI — {0} MUSUH TERSAMBAR|FATUI THUNDER PRISON — {0} ENEMIES STRUCK|愚人众雷狱——{0} 名敌人被击中|ファデュイの雷獄——敵 {0}体に落雷|سجن برق الفاتوي — {0} أعداء صُعقوا
PERISAI PASIR — SHIELD TEBAL TIM|SAND SHIELD — THICK TEAM SHIELD|沙之护盾——厚重团队护盾|砂の盾——チームに厚いシールド|درع الرمل — درع سميك للفريق
PERISAI PECAH — ENKIDU TERSUNGKUR 4 DETIK! (OVERDRIVE AKTIF SETELAHNYA)|SHIELD BROKEN — ENKIDU DOWNED 4 SECONDS! (OVERDRIVE AFTERWARD)|护盾破碎——恩奇都倒地 4 秒！（之后进入超载）|盾破壊——エルキドゥ4秒ダウン！（その後オーバードライブ）|انكسر الدرع — إنكيدو ساقط 4 ثوانٍ! (بعدها أقصى طاقة)
Pilar Mata Fatui|Fatui Eye Pillar|愚人众之眼石柱|ファデュイの眼の柱|عمود عين الفاتوي
QIN SHI HUANG — FASE II · BLINDFOLD OFF: STAR EYES|QIN SHI HUANG — PHASE II · BLINDFOLD OFF: STAR EYES|秦始皇——第二阶段 · 摘下眼罩：星之瞳|始皇帝——第二形態 · 目隠し解除：星の瞳|تشين شي هوانغ — المرحلة الثانية · نزع العصابة: عيون النجوم
QIN SHI HUANG — FASE III · PEDANG GOUJIAN: EMPEROR'S WRATH|QIN SHI HUANG — PHASE III · GOUJIAN SWORD: EMPEROR'S WRATH|秦始皇——第三阶段 · 越王勾践剑：帝王之怒|始皇帝——第三形態 · 越王勾践剣：皇帝の怒り|تشين شي هوانغ — المرحلة الثالثة · سيف غوجيان: غضب الإمبراطور
RANTAI ABYSS|ABYSS CHAINS|深渊锁链|深淵の鎖|سلاسل الهاوية
RANTAI ABYSS — BOSS TERJERAT RANTAI BERDURI|ABYSS CHAINS — BOSS BOUND BY THORNED CHAINS|深渊锁链——首领被荆棘锁链缠住|深淵の鎖——ボスを茨の鎖で拘束|سلاسل الهاوية — الزعيم مقيد بسلاسل شائكة
RANTAI ENKIDU — PERBURUAN|ENKIDU'S CHAINS — THE HUNT|恩奇都之锁——狩猎|エルキドゥの鎖——狩り|سلاسل إنكيدو — المطاردة
RANTAI SURGAWI MENUSUK KE LANGIT!|THE CHAINS OF HEAVEN PIERCE THE SKY!|天之锁刺穿苍穹！|天の鎖が天を貫く！|سلاسل السماء تخترق السماء!
RAUNGAN EA|EA'S ROAR|乖离剑咆哮|エアの咆哮|زئير إيا
RESET — HP, PERISAI & FASE ENKIDU DIPULIHKAN|RESET — ENKIDU'S HP, SHIELD & PHASE RESTORED|重置——恩奇都生命、护盾与阶段已恢复|リセット——エルキドゥのHP・盾・フェーズを回復|إعادة ضبط — استُعيدت صحة إنكيدو ودرعه ومرحلته
RESTU MERODACH — DAMAGE EA +{0}|MERODACH'S BLESSING — EA DAMAGE +{0}|梅罗达赫祝福——乖离剑伤害 +{0}|メロダックの加護——エアのダメージ+{0}|بركة مَرودَخ — ضرر إيا +{0}
RIBUAN PORTAL BERADU — TEKAN BERULANG UNTUK MENDORONG!|THOUSANDS OF PORTALS CLASH — MASH TO PUSH!|千门对决——连续点击以推进！|無数の門が激突——連打で押し返せ！|آلاف البوابات تتصادم — اضغط بسرعة للدفع!
SANCTUARY OF SKANDHA — {0} MUSUH TERSEGEL · DAMAGE TIM −20%|SANCTUARY OF SKANDHA — {0} ENEMIES SEALED · TEAM DAMAGE TAKEN −20%|蕴种圣域——{0} 名敌人被封印 · 队伍受伤 −20%|スカンダの聖域——敵 {0}体封印 · 被ダメージ−20%|ملاذ سكاندا — {0} أعداء مختومون · ضرر الفريق −20%
SANCTUARY OF SKANDHA — PERLINDUNGAN TIM −20% DAMAGE|SANCTUARY OF SKANDHA — TEAM PROTECTION −20% DAMAGE|蕴种圣域——队伍守护 · 受伤 −20%|スカンダの聖域——チーム保護 被ダメージ−20%|ملاذ سكاندا — حماية الفريق −20% ضرر
SANGKAR SULUR — DASH KELUAR!|VINE CAGE — DASH OUT!|藤蔓牢笼——冲刺脱出！|蔓の檻——ダッシュで脱出！|قفص الكروم — اندفع للخارج!
SEAL THIRTEEN — DECISION START! EXCALIBUR SIAP DILEPASKAN|SEAL THIRTEEN — DECISION START! EXCALIBUR READY TO BE RELEASED|十三拘束——决议开始！誓约胜利之剑准备解放|シール・サーティーン——決議開始！エクスカリバー解放準備完了|الختم الثالث عشر — بدء القرار! إكسكاليبر جاهز للإطلاق
SEGEL {0} — {1} menyetujui|SEAL {0} — {1} approves|封印 {0}——{1} 同意|封印 {0}——{1} が承認|الختم {0} — {1} يوافق
SKILL TERKUNCI — MODE PEDANG HITAM|SKILLS LOCKED — BLACK SWORD MODE|技能锁定——黑剑模式|スキル封印——黒剣モード|المهارات مقفلة — وضع السيف الأسود
SKILL TERKUNCI — MODE PEDANG HITAM {0} DTK|SKILLS LOCKED — BLACK SWORD MODE {0}s|技能锁定——黑剑模式 {0} 秒|スキル封印——黒剣モード {0}秒|المهارات مقفلة — وضع السيف الأسود {0}ث
Stage {0} — BOSS|Stage {0} — BOSS|第 {0} 关——首领|ステージ {0}——ボス|المرحلة {0} — الزعيم
Stage {0} — WORLD BOSS|Stage {0} — WORLD BOSS|第 {0} 关——世界首领|ステージ {0}——ワールドボス|المرحلة {0} — زعيم العالم
Stage {0} — TES WORLD BOSS|Stage {0} — WORLD BOSS TRIAL|第 {0} 关——世界首领试炼|ステージ {0}——ワールドボス試練|المرحلة {0} — تحدي زعيم العالم
Sun Tzu: "Bala bantuan, MAJU!"|Sun Tzu: "Reinforcements, ADVANCE!"|孙子：「援军，前进！」|孫子：「援軍、進め！」|صن تزو: "التعزيزات، تقدّموا!"
Sun Tzu: "Formasi Delapan Gerbang — KEPUNG!"|Sun Tzu: "Eight Gates Formation — SURROUND!"|孙子：「八门阵——包围！」|孫子：「八門の陣——包囲せよ！」|صن تزو: "تشكيل البوابات الثماني — طوّقوا!"
Sun Tzu: "Pemanah — bidik... LEPAS!"|Sun Tzu: "Archers — aim... LOOSE!"|孙子：「弓手——瞄准……放！」|孫子：「弓隊——狙え……放て！」|صن تزو: "الرماة — صوّبوا... أطلقوا!"
Sun Tzu: "Seluruh pasukan — SERBU BERSAMA!"|Sun Tzu: "All troops — CHARGE TOGETHER!"|孙子：「全军——一同冲锋！」|孫子：「全軍——一斉に突撃！」|صن تزو: "كل الجنود — اهجموا معاً!"
Sun Tzu: "Tabuh genderang — semangat pasukan!"|Sun Tzu: "Beat the drums — rally the troops!"|孙子：「擂鼓——鼓舞士气！」|孫子：「太鼓を打て——士気を上げよ！」|صن تزو: "اقرعوا الطبول — ارفعوا الهمم!"
Sun Tzu: "Tutup gerbang — TEBAS!"|Sun Tzu: "Close the gates — CUT THEM DOWN!"|孙子：「关门——斩！」|孫子：「門を閉じよ——斬れ！」|صن تزو: "أغلقوا البوابات — اضربوا!"
TAMAN SUMERU — ARENA JADI PADANG RUMPUT · HEAL TIM {0}/DTK|SUMERU GARDEN — ARENA TURNS TO MEADOW · TEAM HEAL {0}/s|须弥花园——竞技场化为草原 · 队伍治疗 {0}/秒|スメールの庭——アリーナが草原に · チーム回復 {0}/秒|حديقة سوميرو — الساحة تصبح مرجاً · شفاء الفريق {0}/ث
TANTANGAN ENKIDU BERLALU|ENKIDU'S CHALLENGE PASSES|恩奇都的挑战已过|エルキドゥの挑戦は過ぎ去った|انقضى تحدي إنكيدو
TANTANGAN ZULFIKAR — SEMUA MUSUH MENYERANG ALI!|ZULFIQAR'S CHALLENGE — ALL ENEMIES TARGET ALI!|双刃剑的挑衅——所有敌人攻击阿里！|ズルフィカールの挑発——全敵がアリを狙う！|تحدي ذو الفقار — كل الأعداء يهاجمون علياً!
TEBASAN GLETSER HITAM|BLACK GLACIER SLASH|黑冰川斩|黒氷河斬り|ضربة النهر الجليدي الأسود
TEBASAN MELAYANG BINTANG|FLOATING STAR SLASH|浮星斩|浮遊星斬り|ضربة النجم الطائر
TEBASAN WATER JET|WATER JET SLASH|水刃斩|ウォータージェット斬り|ضربة النفاث المائي
TERHANTAM PERISAI — STUN!|SHIELD BASHED — STUNNED!|被盾击中——眩晕！|盾で強打——スタン！|ضربة الدرع — دوار!
TERJANGAN NAGA — DEF MUSUH -30%|DRAGON CHARGE — ENEMY DEF -30%|龙之突袭——敌人防御 -30%|竜の突撃——敵防御-30%|انقضاض التنين — دفاع العدو -30%
TERJEBAK RETAKAN BUMI!|TRAPPED IN AN EARTH FISSURE!|被困于大地裂隙！|大地の裂け目に囚われた！|عالق في شق الأرض!
TERJERAT AKAR BATU!|BOUND BY STONE ROOTS!|被岩根缠住！|岩の根に拘束された！|مقيد بجذور الحجر!
TERJERAT AKAR BUMI!|BOUND BY EARTH ROOTS!|被大地之根缠住！|大地の根に拘束された！|مقيد بجذور الأرض!
TERJERAT ENKIDU — TEMBOK BABYLON DIBUKA!|SNARED BY ENKIDU — THE WALL OF BABYLON OPENS!|被恩奇都缚住——巴比伦之墙开启！|エルキドゥに拘束——バビロンの壁が開く！|إنكيدو قيّدك — جدار بابل يُفتح!
TERJERAT RANTAI SURGAWI!|BOUND BY THE CHAINS OF HEAVEN!|被天之锁缚住！|天の鎖に拘束された！|مقيد بسلاسل السماء!
TERJERAT SELENDANG NYI RORO KIDUL!|BOUND BY NYI RORO KIDUL'S SASH!|被南海女王的披巾缠住！|ニャイ・ロロ・キドゥルの帯に捕らわれた！|مقيد بوشاح ني رورو كيدول!
TOMBAK PENGHAKIMAN SUCI — HEAL TIM · KRITIKAL {0} DTK|HOLY JUDGMENT SPEAR — TEAM HEAL · CRIT {0}s|神圣审判之枪——队伍治疗 · 暴击 {0} 秒|聖なる裁きの槍——チーム回復 · 会心 {0}秒|رمح الحكم المقدس — شفاء الفريق · حرجة {0}ث
ULTIMATE — {0}|ULTIMATE — {0}|终极技——{0}|奥義——{0}|الضربة القاضية — {0}
WORLD BOSS — {0}|WORLD BOSS — {0}|世界首领——{0}|ワールドボス——{0}|زعيم العالم — {0}
BOSS — {0}|BOSS — {0}|首领——{0}|ボス——{0}|الزعيم — {0}
ZONA SUCI MELINDUNGIMU!|THE SACRED ZONE PROTECTS YOU!|圣域守护着你！|聖域があなたを守る！|المنطقة المقدسة تحميك!
“AMUKTI PALAPA!”|“AMUKTI PALAPA!”|“阿穆克提·帕拉帕！”|「アムクティ・パラパ！」|"أموكتي بالابا!"
“BHAYANGKARA, MAJU!”|“BHAYANGKARA, ADVANCE!”|“御林军，前进！”|「バヤンカラ、進め！」|"بهايانغكارا، تقدّموا!"
“SAN-DAN UCHI — TIGA RIBU SENAPAN!”|“SAN-DAN UCHI — THREE THOUSAND GUNS!”|“三段击——三千火枪！”|「三段撃ち——三千挺の鉄砲！」|"سان-دان أوتشي — ثلاثة آلاف بندقية!"
“SUMPAH PALAPA!” — Gajah Mada menghunus keris pusaka|“THE PALAPA OATH!” — Gajah Mada draws his sacred kris|“帕拉帕誓言！”——加查·马达拔出圣剑|「パラパの誓い！」——ガジャ・マダが神剣クリスを抜く|"قَسَم بالابا!" — غاجا مادا يستل خنجره المقدس
“TANAH MAJAPAHIT, BANGKITLAH!”|“LAND OF MAJAPAHIT, RISE!”|“满者伯夷之地，崛起吧！”|「マジャパヒトの大地よ、目覚めよ！」|"يا أرض ماجاباهيت، انهضي!"
“TENKA FUBU — SELURUH NEGERI DI BAWAH SENAPANKU!”|“TENKA FUBU — THE WHOLE REALM UNDER MY GUNS!”|“天下布武——天下尽在我枪下！”|「天下布武——天下は我が鉄砲の下に！」|"تينكا فوبو — المملكة كلها تحت بنادقي!"
⚠ BUMI PERTIWI MURKA — BERDIRI DI JURING BERMOTIF SURYA!|⚠ MOTHER EARTH'S WRATH — STAND IN THE SUN-MARKED SECTOR!|⚠ 大地母亲之怒——站在太阳纹扇区内！|⚠ 母なる大地の怒り——太陽紋の区画に立て！|⚠ غضب الأرض الأم — قف في القطاع ذي نقش الشمس!
⚠ KUROGANE BATTOU — IAI PEMBELAH DIMENSI!|⚠ KUROGANE BATTOU — DIMENSION-SPLITTING IAI!|⚠ 黑金拔刀——斩裂次元的居合！|⚠ 黒鉄抜刀——次元を断つ居合！|⚠ كوروغاني باتّو — إياي يشق الأبعاد!
⚠ ODACHI — PEMBELAH LANGIT!|⚠ ODACHI — SKY SPLITTER!|⚠ 大太刀——劈开苍穹！|⚠ 大太刀——天を裂く！|⚠ أوداتشي — شاقّ السماء!
⚠ SALVO RAJA IBLIS — BACA GARIS TEMBAK, BERDIRI DI CELAH ATAU DASH MENEMBUS!|⚠ DEMON KING'S SALVO — READ THE FIRE LINES, STAND IN A GAP OR DASH THROUGH!|⚠ 魔王齐射——看清弹道，站在空隙或冲刺穿过！|⚠ 魔王の一斉射撃——射線を読み、隙間に立つかダッシュで抜けろ！|⚠ وابل ملك الشياطين — اقرأ خطوط النار، قف في فجوة أو اندفع عبرها!
⚠ TEBASAN ODACHI DARI LANGIT — KELUAR DARI GARIS MERAH!|⚠ ODACHI SLASH FROM THE SKY — GET OUT OF THE RED LINE!|⚠ 天降大太刀斩——离开红线！|⚠ 天からの大太刀斬り——赤い線から出ろ！|⚠ ضربة أوداتشي من السماء — اخرج من الخط الأحمر!
⚠ TIKAMAN KERIS PUSAKA — MENGHINDAR KE SAMPING!|⚠ SACRED KRIS THRUST — DODGE SIDEWAYS!|⚠ 圣剑刺击——向侧面闪避！|⚠ 神剣クリスの突き——横へ回避！|⚠ طعنة الخنجر المقدس — تفادَ جانباً!
💞 KEKASIH — FIRMAN × RUKKHADEVATA|💞 LOVERS — FIRMAN × RUKKHADEVATA|💞 恋人——Firman × Rukkhadevata|💞 恋人——Firman × Rukkhadevata|💞 العاشقان — فرمان × روكهاديفاتا
💞 SERANGAN BERSAMA {0}|💞 JOINT ATTACK {0}|💞 合击 {0}|💞 連携攻撃 {0}|💞 هجوم مشترك {0}
💞 SERANGAN KEKASIH — PUNCAK CINTA!|💞 LOVERS' STRIKE — THE PEAK OF LOVE!|💞 恋人之击——爱之巅峰！|💞 恋人の一撃——愛の極み！|💞 ضربة العاشقين — ذروة الحب!
Napas Tri-Glasial|Tri-Glacial Breath|三重冰川吐息|三重氷河のブレス|نَفَس الجليد الثلاثي
Hujan Icicle|Icicle Rain|冰锥雨|氷柱の雨|مطر رقاقات الجليد
Terjangan Gorgon|Gorgon Charge|戈耳工冲撞|ゴルゴンの突進|انقضاض الغورغون
Hutan Kristal|Crystal Forest|水晶森林|水晶の森|غابة الكريستال
Cincin Nol Mutlak|Absolute Zero Ring|绝对零度之环|絶対零度の環|حلقة الصفر المطلق
NUKE: Badai Salju Abadi|NUKE: Eternal Blizzard|大招：永恒暴雪|必殺：永遠の吹雪|ضربة كبرى: العاصفة الثلجية الأبدية
Tebasan Pedang Magma|Magma Sword Slash|熔岩剑斩|マグマ剣斬り|ضربة سيف الصهارة
Palu Meteor|Meteor Hammer|陨石之锤|隕石の槌|مطرقة النيزك
Sungai Lava|Lava River|熔岩之河|溶岩の川|نهر الحمم
Lompatan Kaldera|Caldera Leap|火山口跃击|カルデラ跳躍|قفزة الكالديرا
Rantai Geiser Magma|Magma Geyser Chain|熔岩间歇泉链|マグマ間欠泉の連鎖|سلسلة ينابيع الصهارة
NUKE: Meteor Lava Raksasa|NUKE: Giant Lava Meteor|大招：巨型熔岩陨石|必殺：巨大溶岩隕石|ضربة كبرى: نيزك الحمم العملاق
Gate of Babylon: Hujan Harta|Gate of Babylon: Treasure Rain|王之财宝：宝具之雨|王の財宝：宝の雨|بوابة بابل: مطر الكنوز
Jerat Enkidu → Eksekusi GOB|Enkidu Snare → GOB Execution|恩奇都束缚 → 王之财宝处决|エルキドゥ拘束 → 王の財宝処刑|فخ إنكيدو ← إعدام بوابة بابل
Rantai Enkidu: Perburuan → Tembok Harta|Enkidu's Chains: The Hunt → Treasure Wall|恩奇都之锁：狩猎 → 宝库之墙|エルキドゥの鎖：狩り → 宝の壁|سلاسل إنكيدو: المطاردة ← جدار الكنوز
Merodach: Terjangan Raja|Merodach: King's Charge|梅罗达赫：王之突袭|メロダック：王の突撃|مَرودَخ: انقضاض الملك
Vimana: Serbuan Langit|Vimana: Sky Assault|维摩那：天空突袭|ヴィマーナ：天空強襲|فيمانا: هجوم السماء
Penjara Babylon|Prison of Babylon|巴比伦之狱|バビロンの牢獄|سجن بابل
Ig-Alima: Gunung Pedang|Ig-Alima: Mountain of Swords|伊加利马：剑之山|イガリマ：剣の山|إيغ-أليما: جبل السيوف
NUKE: Enuma Elish|NUKE: Enuma Elish|大招：天地乖离开辟之星|必殺：エヌマ・エリシュ|ضربة كبرى: إينوما إليش
Vimana: Gate of Babylon Raksasa|Vimana: Giant Gate of Babylon|维摩那：巨型王之财宝|ヴィマーナ：巨大な王の財宝|فيمانا: بوابة بابل العملاقة
Vimana: Salvo Sayap Harta|Vimana: Treasure Wing Salvo|维摩那：宝翼齐射|ヴィマーナ：宝翼の斉射|فيمانا: وابل أجنحة الكنوز
Ea: Gelombang Aura|Ea: Aura Wave|乖离剑：气场冲击|エア：オーラの波|إيا: موجة الهالة
Ea: Badai Petir Purba|Ea: Primordial Thunderstorm|乖离剑：太古雷暴|エア：太古の雷嵐|إيا: عاصفة الرعد البدائية
Enuma Elish: Pemisah Langit & Bumi|Enuma Elish: Sunderer of Heaven & Earth|天地乖离开辟之星：分割天地|エヌマ・エリシュ：天地を裂く|إينوما إليش: فاصل السماء والأرض
Ea: Terjangan Raja Penakluk|Ea: Conqueror King's Charge|乖离剑：征服王突袭|エア：征服王の突撃|إيا: انقضاض الملك الفاتح
Sapuan Gada Surya|Sun Mace Sweep|太阳锤横扫|太陽の槌の薙ぎ払い|اكتساح صولجان الشمس
Terjangan Perisai Bhayangkara|Bhayangkara Shield Charge|御林军盾冲|バヤンカラの盾突進|انقضاض درع بهايانغكارا
Panggilan Bhayangkara Elit|Elite Bhayangkara Call|召唤精锐御林军|精鋭バヤンカラ召集|استدعاء نخبة بهايانغكارا
Lompatan Gempa Nusantara|Archipelago Quake Leap|群岛震地跃|群島震撼跳躍|قفزة زلزال الأرخبيل
Taring Bumi Majapahit|Majapahit Earth Fangs|满者伯夷地之牙|マジャパヒトの大地の牙|أنياب أرض ماجاباهيت
Akar Batu Penjerat|Ensnaring Stone Roots|缠缚岩根|捕縛の岩根|جذور الحجر المقيِّدة
Amukan Gada Empat Penjuru|Four-Corner Mace Rampage|四方锤之狂怒|四方の槌の暴威|هيجان صولجان الجهات الأربع
Tikaman Keris Pusaka|Sacred Kris Thrust|圣剑刺击|神剣クリスの突き|طعنة الخنجر المقدس
ULTIMATE: Amukti Palapa — Bumi Pertiwi Murka|ULTIMATE: Amukti Palapa — Mother Earth's Wrath|终极技：阿穆克提·帕拉帕——大地母亲之怒|奥義：アムクティ・パラパ——母なる大地の怒り|الضربة القاضية: أموكتي بالابا — غضب الأرض الأم
Pukulan Gada Bumi|Earth Mace Blow|大地锤击|大地の槌撃|ضربة صولجان الأرض
Benteng Bumi Majapahit|Majapahit Earth Bastion|满者伯夷大地堡垒|マジャパヒトの大地の砦|حصن أرض ماجاباهيت
Retakan Bumi Bercabang|Forking Earth Fissure|分叉地裂|枝分かれする地割れ|شق الأرض المتفرع
Lompatan Gada Penakluk|Conqueror's Mace Leap|征服者锤跃|征服者の槌跳躍|قفزة صولجان الفاتح
Tarian Keris Bumi|Earth Kris Dance|大地剑舞|大地のクリスの舞|رقصة خنجر الأرض
Pusaran Taring Bumi|Earth Fang Vortex|地牙漩涡|大地の牙の渦|دوامة أنياب الأرض
Hentakan Gajah Bumi|Earth Elephant Stomp|大地象踏|大地の象の踏みつけ|دوسة فيل الأرض
Gelombang Tanah Wilwatikta|Wilwatikta Earth Wave|威尔瓦蒂克塔地波|ウィルワティクタの地波|موجة أرض ويلواتيكتا
Tinju Bumi Palapa|Palapa Earth Fist|帕拉帕大地之拳|パラパの大地の拳|قبضة أرض بالابا
Taring Bumi Pengejar|Pursuing Earth Fangs|追踪地牙|追尾する大地の牙|أنياب الأرض المطاردة
Balasan Bhayangkara|Bhayangkara Riposte|御林军反击|バヤンカラの反撃|رد بهايانغكارا
Tangkisan Raja Iblis|Demon King's Parry|魔王格挡|魔王の受け流し|صد ملك الشياطين
Hiki-uchi: Mundur & Battou|Hiki-uchi: Retreat & Battou|退击：后撤拔刀|引き撃ち：後退＆抜刀|هيكي-أوتشي: تراجع وباتّو
San-dan Uchi: Tiga Ribu Senapan Iblis|San-dan Uchi: Three Thousand Demon Guns|三段击：三千魔枪|三段撃ち：三千の魔銃|سان-دان أوتشي: ثلاثة آلاف بندقية شيطانية
Tebas & Shisouka: Eksekusi Mesiu|Slash & Shisouka: Gunpowder Execution|斩击与死相火：火药处决|斬撃＆死相火：火薬処刑|ضربة وشيسوكا: إعدام البارود
Langit Neraka: Hujan Peluru Iblis|Hell Sky: Demon Bullet Rain|地狱之空：魔弹之雨|地獄の空：魔弾の雨|سماء الجحيم: مطر رصاص الشياطين
Odachi: Pembelah Langit|Odachi: Sky Splitter|大太刀：劈天|大太刀：天裂き|أوداتشي: شاق السماء
Kurogane Battou: Iai Pembelah Dimensi|Kurogane Battou: Dimension-Splitting Iai|黑金拔刀：斩裂次元居合|黒鉄抜刀：次元断ちの居合|كوروغاني باتّو: إياي شاق الأبعاد
ULTIMATE: Dairokuten Maou — Domain Honno-ji|ULTIMATE: Dairokuten Maou — Honno-ji Domain|终极技：第六天魔王——本能寺领域|奥義：第六天魔王——本能寺の領域|الضربة القاضية: دايروكوتن ماؤو — مجال هونّو-جي
Tsuki Kuro: Sabit Hitam Neraka|Tsuki Kuro: Black Crescent of Hell|月黑：地狱黑月镰|月黒：地獄の黒き鎌|تسوكي كورو: هلال الجحيم الأسود
Shukuchi: Langkah Iblis|Shukuchi: Demon Step|缩地：魔之步|縮地：魔の歩み|شوكوتشي: خطوة الشيطان
Badai Tanegashima Hantu|Phantom Tanegashima Storm|幽灵火绳枪风暴|亡霊種子島の嵐|عاصفة تانيغاشيما الشبحية
Bom Horoku|Horoku Bomb|焙烙火弹|焙烙玉|قنبلة هوروكو
Bayangan Raja Iblis|Demon King's Shadow|魔王之影|魔王の影|ظل ملك الشياطين
Neraka Honno-ji|Honno-ji Inferno|本能寺地狱|本能寺の業火|جحيم هونّو-جي
Tebasan Salib Raja Iblis|Demon King's Cross Slash|魔王十字斩|魔王の十字斬り|ضربة صليب ملك الشياطين
Pilar Api Enma|Enma Fire Pillar|阎魔火柱|閻魔の火柱|عمود نار إنما
Tenka Fubu: Hujan Senapan Neraka|Tenka Fubu: Hellfire Gun Rain|天下布武：地狱枪雨|天下布武：地獄の銃雨|تينكا فوبو: مطر بنادق الجحيم
Tanegashima Pengejar|Pursuing Tanegashima|追踪火绳枪|追尾する種子島|تانيغاشيما المطارِدة
Kaeshi-giri: Balasan Raja Iblis|Kaeshi-giri: Demon King's Riposte|返斩：魔王反击|返し斬り：魔王の反撃|كايشي-غيري: رد ملك الشياطين
ENUMA ELISH: LARI KE ZONA SUCI — DI LUAR ZONA = MATI!|ENUMA ELISH: RUN TO THE SACRED ZONE — OUTSIDE = DEATH!|天地乖离开辟之星：跑进圣域——圣域外即死！|エヌマ・エリシュ：聖域へ走れ——外は即死！|إينوما إليش: اركض إلى المنطقة المقدسة — خارجها = موت!
JERAT ENKIDU — DASH KELUAR DARI LINGKARAN!|ENKIDU'S SNARE — DASH OUT OF THE CIRCLE!|恩奇都束缚——冲出圆圈！|エルキドゥの拘束——円からダッシュで出ろ！|فخ إنكيدو — اندفع خارج الدائرة!
TERJERAT! QUICK-SWAP KE HEALER / ALI (SHIELDER)!|SNARED! QUICK-SWAP TO A HEALER / ALI (SHIELDER)!|被束缚！快速切换到治疗 / 阿里（护盾）！|拘束された！ヒーラー／アリ（盾役）に即交代！|مقيد! بدّل سريعاً إلى المعالج / علي (الدرع)!
GILGAMESH KELELAHAN — DEF −50%! SERANG DENGAN BURST!|GILGAMESH IS EXHAUSTED — DEF −50%! BURST HIM DOWN!|吉尔伽美什力竭——防御 −50%！全力爆发！|ギルガメッシュ疲弊——防御−50%！一気に攻めろ！|جلجامش منهك — الدفاع −50%! هاجم بكل قوتك!
GILGAMESH MENAIKI VIMANA — TENGAH MALAM URUK!|GILGAMESH BOARDS THE VIMANA — MIDNIGHT IN URUK!|吉尔伽美什登上维摩那——乌鲁克午夜！|ギルガメッシュがヴィマーナに乗る——ウルクの真夜中！|جلجامش يركب الفيمانا — منتصف ليل أوروك!
GILGAMESH TURUN DARI VIMANA — LANGIT MEMERAH, EA DIHUNUS!|GILGAMESH DESCENDS FROM THE VIMANA — THE SKY TURNS RED, EA IS DRAWN!|吉尔伽美什走下维摩那——天空染红，乖离剑出鞘！|ギルガメッシュ降臨——空が赤く染まり、エアが抜かれる！|جلجامش ينزل من الفيمانا — السماء تحمرّ، إيا تُستل!
GATE OF BABYLON RAKSASA — SENJATA RAKSASA DARI VIMANA, TERUS BERGERAK!|GIANT GATE OF BABYLON — GIANT WEAPONS FROM THE VIMANA, KEEP MOVING!|巨型王之财宝——维摩那降下巨兵，持续移动！|巨大な王の財宝——ヴィマーナから巨大武器、動き続けろ！|بوابة بابل العملاقة — أسلحة عملاقة من الفيمانا، استمر بالحركة!
TEMBOK HARTA — BERGERAK KE SAMPING, HINDARI JALUR!|TREASURE WALL — MOVE SIDEWAYS, AVOID THE LANE!|宝库之墙——横向移动，避开路线！|宝の壁——横に動いて射線を避けろ！|جدار الكنوز — تحرك جانباً، تجنب المسار!
RANTAI ENKIDU MENGEJAR — TERUS BERLARI & DASH MENGHINDAR!|ENKIDU'S CHAINS GIVE CHASE — KEEP RUNNING & DASH AWAY!|恩奇都之锁追击——持续奔跑并冲刺闪避！|エルキドゥの鎖が追う——走り続けダッシュで回避！|سلاسل إنكيدو تطاردك — استمر بالركض واندفع!
RANTAI ENKIDU DIHINDARI!|ENKIDU'S CHAINS DODGED!|躲开了恩奇都之锁！|エルキドゥの鎖を回避！|تفاديت سلاسل إنكيدو!
ENUMA ELISH: PEMISAH LANGIT & BUMI — DASH MENEMBUS SAPUAN!|ENUMA ELISH: SUNDERER OF HEAVEN & EARTH — DASH THROUGH THE SWEEP!|天地乖离开辟之星：分割天地——冲刺穿过横扫！|エヌマ・エリシュ：天地を裂く——薙ぎ払いをダッシュで抜けろ！|إينوما إليش: فاصل السماء والأرض — اندفع عبر الاكتساح!
MERODACH — GILGAMESH AKAN MENERJANG! DASH KE SAMPING!|MERODACH — GILGAMESH IS ABOUT TO CHARGE! DASH SIDEWAYS!|梅罗达赫——吉尔伽美什即将突袭！向侧面冲刺！|メロダック——ギルガメッシュが突撃する！横へダッシュ！|مَرودَخ — جلجامش سينقض! اندفع جانباً!
MERODACH — SERANGAN KRITIKAL!|MERODACH — CRITICAL STRIKE!|梅罗达赫——暴击！|メロダック——会心の一撃！|مَرودَخ — ضربة حرجة!
Zasshu... beraninya kau menginjakkan kaki di Uruk.|Mongrel... how dare you set foot in Uruk.|杂种……竟敢踏足乌鲁克。|雑種……ウルクに足を踏み入れるとはな。|أيها الهجين... كيف تجرؤ على أن تطأ أوروك.
Berlututlah di hadapan Raja. Akan kutunjukkan harta Babylon!|Kneel before the King. I shall show you the treasures of Babylon!|在王面前跪下。让你见识巴比伦的宝库！|王の前に跪け。バビロンの宝を見せてやろう！|اركع أمام الملك. سأريك كنوز بابل!
VIMANA — MENJAUH DARI JALUR TERBANG!|VIMANA — STAY OUT OF ITS FLIGHT PATH!|维摩那——远离飞行路线！|ヴィマーナ——飛行経路から離れろ！|فيمانا — ابتعد عن مسار الطيران!
PENJARA BABYLON — KUBAH HARTA! KELUAR LEWAT CELAH CAHAYA!|PRISON OF BABYLON — TREASURE DOME! ESCAPE THROUGH THE GAP OF LIGHT!|巴比伦之狱——宝库穹顶！从光之缝隙逃出！|バビロンの牢獄——宝のドーム！光の隙間から脱出！|سجن بابل — قبة الكنوز! اخرج عبر فجوة الضوء!
IG-ALIMA — MENGHINDAR DARI GARIS PEDANG!|IG-ALIMA — DODGE THE SWORD LINES!|伊加利马——躲开剑之线！|イガリマ——剣の線を避けろ！|إيغ-أليما — تفادَ خطوط السيوف!
GATE OF BABYLON TERBUKA PENUH — JANGAN BERHENTI BERGERAK!|GATE OF BABYLON FULLY OPEN — DON'T STOP MOVING!|王之财宝全开——不要停下！|王の財宝全開——止まるな！|بوابة بابل مفتوحة بالكامل — لا تتوقف عن الحركة!
SALVO SAYAP HARTA — SAPUAN DARI SISI VIMANA, LARI KE ARAH BERLAWANAN!|TREASURE WING SALVO — SWEEP FROM THE VIMANA'S SIDE, RUN THE OTHER WAY!|宝翼齐射——维摩那侧翼横扫，向反方向跑！|宝翼の斉射——ヴィマーナ側面から掃射、反対へ走れ！|وابل أجنحة الكنوز — اكتساح من جانب الفيمانا، اركض بالاتجاه المعاكس!
EA: GELOMBANG AURA — DASH MENEMBUS CINCIN ANGIN MERAH!|EA: AURA WAVE — DASH THROUGH THE RED WIND RING!|乖离剑：气场冲击——冲刺穿过红色风环！|エア：オーラの波——赤い風の輪をダッシュで抜けろ！|إيا: موجة الهالة — اندفع عبر حلقة الريح الحمراء!
EA: BADAI PETIR PURBA — MENJAUH DARI GILGAMESH & LINGKARAN PETIR!|EA: PRIMORDIAL THUNDERSTORM — GET AWAY FROM GILGAMESH & THE LIGHTNING RINGS!|乖离剑：太古雷暴——远离吉尔伽美什与雷圈！|エア：太古の雷嵐——ギルガメッシュと雷の輪から離れろ！|إيا: عاصفة الرعد البدائية — ابتعد عن جلجامش ودوائر البرق!
EA: TERJANGAN RAJA — DASH KE SAMPING DARI GARIS MERAH!|EA: KING'S CHARGE — DASH SIDEWAYS OFF THE RED LINE!|乖离剑：王之突袭——向侧面冲刺离开红线！|エア：王の突撃——赤い線から横へダッシュ！|إيا: انقضاض الملك — اندفع جانباً بعيداً عن الخط الأحمر!
GILGAMESH MEMBUKA GERBANG — KUNCI EA DILEPASKAN!|GILGAMESH OPENS THE GATE — THE KEY OF EA IS RELEASED!|吉尔伽美什开启宝库——乖离剑之钥解放！|ギルガメッシュが門を開く——エアの鍵が解き放たれる！|جلجامش يفتح البوابة — مفتاح إيا يُطلق!
JELAJAH URUK — IKUTI JALAN PROSESI KE GERBANG ISHTAR|EXPLORE URUK — FOLLOW THE PROCESSIONAL WAY TO THE ISHTAR GATE|探索乌鲁克——沿游行大道前往伊什塔尔城门|ウルク探索——行列道路を辿りイシュタル門へ|استكشف أوروك — اتبع طريق المواكب إلى بوابة عشتار
JELAJAH URUK|EXPLORE URUK|探索乌鲁克|ウルク探索|استكشف أوروك
Bangunlah, Ea. Panggung ini pantas untukmu!|Awaken, Ea. This stage is worthy of you!|醒来吧，乖离剑。这舞台配得上你！|目覚めよ、エア。この舞台こそ相応しい！|استيقظي يا إيا. هذا المسرح يليق بك!
Rasakan angin yang membelah langit dan bumi... ENUMA ELISH!|Feel the wind that sunders heaven and earth... ENUMA ELISH!|感受这分割天地之风吧……ENUMA ELISH！|天地を裂く風を受けよ……エヌマ・エリシュ！|اشعر بالريح التي تشق السماء والأرض... إينوما إليش!
GILGAMESH MURKA — EA DIANGKAT, AURA DIHEMPASKAN LAGI!|GILGAMESH IS ENRAGED — EA RAISED, AURA UNLEASHED AGAIN!|吉尔伽美什暴怒——举起乖离剑，再次释放气场！|ギルガメッシュ激怒——エアを掲げ、再びオーラを放つ！|جلجامش غاضب — إيا مرفوعة، والهالة تنطلق مجدداً!
Berani-beraninya kau membuatku berlutut... Terimalah murka Ea!|How dare you make me kneel... Receive the wrath of Ea!|竟敢让我屈膝……接受乖离剑之怒吧！|この我を跪かせるとは……エアの怒りを受けよ！|كيف تجرؤ على جعلي أركع... تلقَّ غضب إيا!
Lagi?! Rasa sakitku akan kubalas berlipat ganda!|Again?! I will repay my pain a hundredfold!|又来？！我的痛楚将百倍奉还！|また貴様か！この痛み、倍にして返してやる！|مرة أخرى؟! سأرد ألمي أضعافاً!
Cukup, bedebah! Lenyaplah ditelan badai Ea!|Enough, wretch! Vanish into Ea's storm!|够了，混账！消失在乖离剑的风暴中吧！|もうよい、下郎！エアの嵐に呑まれて消えよ！|كفى أيها الحقير! تلاشَ في عاصفة إيا!
AKU RAJA SEGALA PAHLAWAN! MUSNAHLAH!|I AM THE KING OF ALL HEROES! PERISH!|吾乃英雄之王！灰飞烟灭吧！|我こそ英雄王！消え失せよ！|أنا ملك الأبطال جميعاً! اهلك!
Manusia yang layak... Kekuatanku kini menjadi milikmu!|A worthy human... My power is now yours!|值得认可的人类……我的力量如今归你所有！|見事だ、人間……我が力は今や汝のものだ！|إنسان جدير... قوتي الآن ملك لك!
Beraninya kau melukai Raja... Rasakan langit Babylon dari atas Vimana!|You dare wound the King... Taste the sky of Babylon from atop the Vimana!|竟敢伤及王……从维摩那上感受巴比伦的天空吧！|王を傷つけるとは……ヴィマーナからバビロンの空を味わえ！|تجرؤ على جرح الملك... ذق سماء بابل من فوق الفيمانا!
Cukup sudah! Kuizinkan kau melihat pedang yang membelah langit dan bumi... Ea!|Enough! I permit you to behold the sword that sunders heaven and earth... Ea!|够了！准许你目睹分割天地之剑……乖离剑！|もうよい！天地を裂く剣を見ることを許そう……エア！|كفى! أسمح لك برؤية السيف الذي يشق السماء والأرض... إيا!
BADAI SALJU ABADI — berlindung di kubah kristal es!|ETERNAL BLIZZARD — shelter in the ice crystal dome!|永恒暴雪——躲进冰晶穹顶！|永遠の吹雪——氷晶のドームに避難せよ！|العاصفة الثلجية الأبدية — احتمِ بقبة الكريستال الجليدية!
METEOR LAVA RAKSASA — lari keluar dari kawah!|GIANT LAVA METEOR — run out of the crater!|巨型熔岩陨石——跑出火山口！|巨大溶岩隕石——火口から逃げろ！|نيزك الحمم العملاق — اركض خارج الفوهة!
PENGHAKIMAN KAISAR — HUJAN PEDANG GOUJIAN! LAWAN TARIKAN & LARI KELUAR LINGKARAN EMAS!|EMPEROR'S JUDGMENT — GOUJIAN SWORD RAIN! RESIST THE PULL & RUN OUT OF THE GOLDEN CIRCLE!|帝王审判——勾践剑雨！抵抗牵引，跑出金圈！|皇帝の裁き——勾践剣の雨！引き寄せに抗い金の円から出ろ！|حكم الإمبراطور — مطر سيوف غوجيان! قاوم السحب واخرج من الدائرة الذهبية!
⚠ DEKRET API SUCI: BERLINDUNG DI ALTAR API!|⚠ SACRED FIRE DECREE: SHELTER AT THE FIRE ALTAR!|⚠ 圣火敕令：躲到火之祭坛！|⚠ 聖火の勅令：火の祭壇に避難せよ！|⚠ مرسوم النار المقدسة: احتمِ بمذبح النار!
⚠ AMUKTI PALAPA — BERDIRI DI JURING BERMOTIF SURYA EMAS!|⚠ AMUKTI PALAPA — STAND IN THE GOLDEN SUN SECTOR!|⚠ 阿穆克提·帕拉帕——站在金色太阳扇区！|⚠ アムクティ・パラパ——金の太陽の区画に立て！|⚠ أموكتي بالابا — قف في قطاع الشمس الذهبية!
DAIROKUTEN MAOU — DOMAIN HONNO-JI! BACA GARIS SALVO & DASH MENEMBUS!|DAIROKUTEN MAOU — HONNO-JI DOMAIN! READ THE SALVO LINES & DASH THROUGH!|第六天魔王——本能寺领域！看清齐射线并冲刺穿过！|第六天魔王——本能寺の領域！射線を読みダッシュで抜けろ！|دايروكوتن ماؤو — مجال هونّو-جي! اقرأ خطوط الوابل واندفع عبرها!
Raja Pahlawan|King of Heroes|英雄王|英雄王|ملك الأبطال
Hempasan Aura Ea|Ea Aura Blast|乖离剑气场冲击|エアのオーラ衝撃|انفجار هالة إيا
Enkidu: Tembok Babylon|Enkidu: Wall of Babylon|恩奇都：巴比伦之墙|エルキドゥ：バビロンの壁|إنكيدو: جدار بابل
Restu Merodach|Merodach's Blessing|梅罗达赫祝福|メロダックの加護|بركة مَرودَخ
CYRUS THE GREAT — FASE II · KING OF THE FOUR CORNERS|CYRUS THE GREAT — PHASE II · KING OF THE FOUR CORNERS|居鲁士大帝——第二阶段 · 四方之王|キュロス大王——第二形態 · 四方の王|قورش الكبير — المرحلة الثانية · ملك الجهات الأربع
CYRUS THE GREAT — FASE III · SHAHANSHAH: WRATH OF THE SUN|CYRUS THE GREAT — PHASE III · SHAHANSHAH: WRATH OF THE SUN|居鲁士大帝——第三阶段 · 万王之王：太阳之怒|キュロス大王——第三形態 · 諸王の王：太陽の怒り|قورش الكبير — المرحلة الثالثة · شاهنشاه: غضب الشمس
⚠ CYRUS KELELAHAN — DEF -50%! SERANG DENGAN BURST!|⚠ CYRUS IS EXHAUSTED — DEF -50%! BURST HIM DOWN!|⚠ 居鲁士力竭——防御 -50%！全力爆发！|⚠ キュロス疲弊——防御-50%！一気に攻めろ！|⚠ قورش منهك — الدفاع -50%! هاجم بكل قوتك!
EYE OF PERSEPOLIS — LARI MENGIKUTI PUTARAN SINAR!|EYE OF PERSEPOLIS — RUN WITH THE ROTATING BEAM!|波斯波利斯之眼——顺着光束旋转方向跑！|ペルセポリスの眼——光線の回転に合わせて走れ！|عين برسيبوليس — اركض مع دوران الشعاع!
SCYTHED CHARIOT BLITZ — MENJAUH DARI JALUR MERAH!|SCYTHED CHARIOT BLITZ — STAY OFF THE RED LANES!|镰刀战车突袭——远离红色路线！|大鎌戦車の電撃——赤い経路から離れろ！|هجوم العربات المنجلية — ابتعد عن المسارات الحمراء!
ROYAL ARROW BARRAGE — HINDARI LINGKARAN MERAH!|ROYAL ARROW BARRAGE — AVOID THE RED CIRCLES!|皇家箭雨——避开红圈！|王家の矢の弾幕——赤い円を避けろ！|وابل السهام الملكية — تجنب الدوائر الحمراء!
IMMORTAL PHALANX — PASUKAN ABADI MAJU!|IMMORTAL PHALANX — THE IMMORTALS ADVANCE!|不死方阵——不死军团前进！|不死の密集陣——不死隊が進軍！|كتيبة الخالدين — الخالدون يتقدمون!
ATAR — NAFAS API SUCI! HINDARI SEMBURAN & GEYSER API!|ATAR — BREATH OF SACRED FIRE! AVOID THE BLASTS & FIRE GEYSERS!|阿塔尔——圣火吐息！避开喷射与火焰间歇泉！|アータル——聖火の息吹！噴射と炎の間欠泉を避けろ！|آتار — نَفَس النار المقدسة! تجنب الدفقات وينابيع النار!
CYRUS CYLINDER DECREE — CARI CELAH DI ANTARA SILINDER!|CYRUS CYLINDER DECREE — FIND THE GAP BETWEEN THE CYLINDERS!|居鲁士圆柱敕令——在圆柱间寻找空隙！|キュロスの円筒の勅令——円筒の間の隙間を探せ！|مرسوم أسطوانة قورش — ابحث عن الفجوة بين الأسطوانات!
PERSEPOLIS COLLAPSE — PILAR APADANA ROBOH!|PERSEPOLIS COLLAPSE — THE APADANA PILLARS FALL!|波斯波利斯崩塌——阿帕达纳石柱倒塌！|ペルセポリス崩壊——アパダナの柱が倒れる！|انهيار برسيبوليس — أعمدة الأبادانا تسقط!
DEKRET EMPAT PENJURU — LARI KE JURING TANPA API!|DECREE OF THE FOUR CORNERS — RUN TO A SECTOR WITHOUT FIRE!|四方敕令——跑到没有火焰的扇区！|四方の勅令——炎のない区画へ走れ！|مرسوم الجهات الأربع — اركض إلى قطاع بلا نار!
SOLAR CHAKRAM STORM — CAKRAM KEMBALI KE CYRUS!|SOLAR CHAKRAM STORM — THE CHAKRAMS RETURN TO CYRUS!|太阳轮刃风暴——轮刃飞回居鲁士！|太陽のチャクラムの嵐——円刃がキュロスへ戻る！|عاصفة شاكرام الشمس — الأقراص تعود إلى قورش!
`;

const EXACT = new Map<string, string[]>();
const UPPER = new Map<string, string[]>();
const TPL: { re: RegExp; out: string[] }[] = [];
const esc = (s: string) => s.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&");
for (const line of RAW.split("\n")) {
  if (!line.trim()) continue;
  const p = line.split("|");
  if (p.length < 5) continue;
  if (/\{\d\}/.test(p[0]!)) {
    const src = p[0]!.split(/(\{\d\})/).map((s) => (/^\{\d\}$/.test(s) ? "(.+?)" : esc(s))).join("");
    TPL.push({ re: new RegExp("^" + src + "$"), out: p });
  } else {
    EXACT.set(p[0]!, p);
    UPPER.set(p[0]!.toUpperCase(), p);
  }
}
// Templat yang lebih panjang dicoba dulu (lebih spesifik).
TPL.sort((a, b) => b.out[0]!.length - a.out[0]!.length);

/** Glosarium kata umum Indonesia → Inggris (cadangan untuk teks yang tidak ada di tabel). */
const GLOSS: [RegExp, string][] = ([
  ["FASE", "PHASE"], ["DTK", "s"], ["DETIK", "SECONDS"], ["MUSUH", "ENEMIES"], ["TERJERAT", "SNARED"], ["HINDARI", "AVOID"],
  ["MENGHINDAR", "DODGE"], ["LARI", "RUN"], ["KELUAR", "OUT"], ["DARI", "FROM"], ["KE", "TO"], ["DAN", "AND"], ["DI", "AT"],
  ["SAMPING", "SIDEWAYS"], ["LINGKARAN", "CIRCLE"], ["MERAH", "RED"], ["EMAS", "GOLD"], ["HIJAU", "GREEN"], ["HITAM", "BLACK"],
  ["SERANGAN", "ATTACK"], ["SERANG", "ATTACK"], ["TEBASAN", "SLASH"], ["TERJANGAN", "CHARGE"], ["HUJAN", "RAIN"], ["PEDANG", "SWORD"],
  ["RANTAI", "CHAINS"], ["PERISAI", "SHIELD"], ["PETIR", "LIGHTNING"], ["BADAI", "STORM"], ["API", "FIRE"], ["ES", "ICE"],
  ["NAGA", "DRAGON"], ["BUMI", "EARTH"], ["LANGIT", "SKY"], ["TANAH", "GROUND"], ["AKAR", "ROOTS"], ["GERBANG", "GATE"],
  ["TOMBAK", "SPEAR"], ["PANAH", "ARROWS"], ["RAJA", "KING"], ["SUCI", "SACRED"], ["KRITIKAL", "CRITICAL"], ["MENANG", "WINS"],
  ["KALAH", "LOSES"], ["BERSAMA", "TOGETHER"], ["PENUH", "FULL"], ["TERKUNCI", "LOCKED"], ["AKTIF", "ACTIVE"], ["SIAP", "READY"],
  ["BERLINDUNG", "TAKE COVER"], ["MENJAUH", "STAY AWAY"], ["JALUR", "PATH"], ["RAKSASA", "GIANT"], ["IBLIS", "DEMON"],
  ["PUSAKA", "SACRED"], ["GELOMBANG", "WAVE"], ["LEDAKAN", "EXPLOSION"], ["PUTARAN", "SPIN"], ["SAPUAN", "SWEEP"],
  ["PUKULAN", "BLOW"], ["LOMPATAN", "LEAP"], ["TINJU", "FIST"], ["TARING", "FANGS"], ["PENGEJAR", "PURSUER"], ["BALASAN", "RIPOSTE"],
  ["TANGKISAN", "PARRY"], ["BAYANGAN", "SHADOW"], ["NERAKA", "HELL"], ["CINCIN", "RING"], ["PILAR", "PILLAR"], ["SALIB", "CROSS"],
  ["MENGAMUK", "RAGES"], ["AMARAH", "RAGE"], ["BANGKIT", "RISES"], ["SISA", "LEFT"], ["DIKALAHKAN", "DEFEATED"], ["TUMBANG", "FALLS"],
  ["JATUH", "FALLS"], ["KEKUATAN", "POWER"], ["ADU", "CLASH"], ["TEKAN", "PRESS"], ["BERULANG", "REPEATEDLY"], ["LATIHAN", "TRAINING"],
  ["NYAWA", "LIFE"], ["DARAH", "BLOOD"], ["KUTUKAN", "CURSE"], ["PENJARA", "PRISON"], ["PASIR", "SAND"], ["TIM", "TEAM"],
] as [string, string][]).map(([a, b]) => [new RegExp(`(^|[^A-Za-zÀ-ÿ])${a}(?=$|[^A-Za-zÀ-ÿ])`, "gi"), b] as [RegExp, string]);

const keepCase = (src: string, out: string) => (src === src.toUpperCase() ? out.toUpperCase() : src[0] === src[0]!.toUpperCase() ? out[0]!.toUpperCase() + out.slice(1).toLowerCase() : out.toLowerCase());
function gloss(s: string): string {
  let o = s;
  for (const [re, en] of GLOSS) o = o.replace(re, (m, pre: string) => pre + keepCase(m.slice(pre.length), en));
  return o;
}

const cache = new Map<string, string>();
function look(s: string, c: number, deep: number): string | null {
  const e = EXACT.get(s) ?? UPPER.get(s.toUpperCase());
  if (e) return (e[c] || e[1])!;
  for (const t of TPL) {
    const m = t.re.exec(s);
    if (!m) continue;
    let o = (t.out[c] || t.out[1])!;
    for (let i = 1; i < m.length; i++) o = o.split(`{${i - 1}}`).join(deep < 2 ? tl(m[i]!, c, deep + 1) : m[i]!);
    return o;
  }
  return null;
}
function tl(s: string, c: number, deep = 0): string {
  const t = s.trim();
  if (!t) return s;
  const hit = look(t, c, deep);
  if (hit !== null) return hit;
  // Gabungan "A — B" / "A · B": terjemahkan per bagian
  for (const sep of [" — ", " · ", " → "]) {
    if (t.includes(sep)) {
      const parts = t.split(sep);
      if (parts.some((p) => look(p.trim(), c, deep) !== null)) return parts.map((p) => tl(p, c, deep)).join(sep);
    }
  }
  return gloss(t);
}

/** Terjemahkan teks game ke bahasa aktif (atau `lang`). Bahasa Indonesia = teks asli. */
export function L(text: string | null | undefined, lang?: Lang): string {
  if (!text) return text ?? "";
  const lg = lang ?? useSettings.getState().lang;
  if (lg === "id") return text;
  const key = lg + "\u0000" + text;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const out = tl(text, COL[lg]);
  if (cache.size > 4000) cache.clear();
  cache.set(key, out);
  return out;
}

/** Hook: komponen ikut render ulang saat bahasa diganti. `const L = useL(); L("teks")` */
export function useL() {
  const lang = useSettings((s) => s.lang);
  return (text: string | null | undefined) => L(text, lang);
}