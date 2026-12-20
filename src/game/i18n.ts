// BAHASA ANTARMUKA: English · Indonesia · 中文 · 日本語 · العربية
// Dipakai untuk lobby, menu, pengaturan, layar loading, pause & layar akhir. Arab otomatis kanan-ke-kiri (RTL).
import { useSettings, type Lang } from "./settings";

export const LANG_NAME: Record<Lang, string> = { en: "English", id: "Bahasa Indonesia", zh: "中文", ja: "日本語", ar: "العربية" };

type Entry = Record<Lang, string>;
const D = {
  tagline: { en: "Legends Across Every Realm", id: "Legenda Lintas Dunia", zh: "跨越万界的传说", ja: "全世界をめぐる伝説", ar: "أساطير عبر كل العوالم" },
  play: { en: "PLAY", id: "MAIN", zh: "开始游戏", ja: "プレイ", ar: "العب" },
  playSub: { en: "Choose chapter & region", id: "Pilih chapter & wilayah", zh: "选择章节与区域", ja: "章と地域を選択", ar: "اختر الفصل والمنطقة" },
  heroes: { en: "HEROES", id: "HERO", zh: "英雄", ja: "ヒーロー", ar: "الأبطال" },
  party: { en: "PARTY", id: "PARTY", zh: "队伍", ja: "パーティ", ar: "الفريق" },
  training: { en: "TRAINING", id: "LATIHAN", zh: "训练场", ja: "訓練場", ar: "التدريب" },
  trainingSub: { en: "Night oasis · Enkidu dummy & duel", id: "Oasis malam · Samsak & duel Enkidu", zh: "夜之绿洲 · 恩奇都木桩与对决", ja: "夜のオアシス · エルキドゥと訓練・決闘", ar: "واحة الليل · تدريب ومبارزة إنكيدو" },
  settings: { en: "SETTINGS", id: "PENGATURAN", zh: "设置", ja: "設定", ar: "الإعدادات" },
  settingsSub: { en: "Graphics · Audio · Music · Language", id: "Grafis · Suara · Musik · Bahasa", zh: "画面 · 声音 · 音乐 · 语言", ja: "グラフィック · サウンド · 音楽 · 言語", ar: "الرسومات · الصوت · الموسيقى · اللغة" },
  bossTest: { en: "BOSS TRIAL", id: "UJI BOSS", zh: "首领试炼", ja: "ボス試練", ar: "تحدي الزعيم" },
  record: { en: "Best floor", id: "Rekor lantai", zh: "最高层", ja: "最高到達階", ar: "أفضل طابق" },
  chaptersDone: { en: "Chapters cleared", id: "Chapter tamat", zh: "已通关章节", ja: "クリア章", ar: "الفصول المكتملة" },
  noHero: { en: "No hero yet", id: "Belum ada hero", zh: "尚无英雄", ja: "ヒーロー未選択", ar: "لا يوجد بطل" },
  close: { en: "Close", id: "Tutup", zh: "关闭", ja: "閉じる", ar: "إغلاق" },
  chooseChapter: { en: "CHOOSE CHAPTER / REGION", id: "PILIH CHAPTER / WILAYAH", zh: "选择章节 / 区域", ja: "章 / 地域を選択", ar: "اختر الفصل / المنطقة" },
  heroParty: { en: "HEROES & PARTY", id: "KARAKTER & PARTY", zh: "英雄与队伍", ja: "ヒーロー & パーティ", ar: "الأبطال والفريق" },
  floor: { en: "Floor", id: "Lantai", zh: "层", ja: "階", ar: "طابق" },
  floors: { en: "Floors", id: "Lantai", zh: "层", ja: "階", ar: "الطوابق" },
  boss: { en: "Boss", id: "Boss", zh: "首领", ja: "ボス", ar: "الزعيم" },
  cleared: { en: "CLEARED", id: "TAMAT", zh: "已通关", ja: "クリア", ar: "مكتمل" },
  enter: { en: "ENTER BATTLE", id: "MASUK MEDAN PERANG", zh: "进入战场", ja: "出陣", ar: "ادخل المعركة" },
  resume: { en: "CONTINUE · FLOOR", id: "LANJUTKAN · LANTAI", zh: "继续 · 层", ja: "続きから · 階", ar: "متابعة · طابق" },
  locked: { en: "LOCKED (Clear the previous chapter)", id: "TERKUNCI (Selesaikan Chapter Sebelumnya)", zh: "未解锁（先通关上一章）", ja: "ロック中（前の章をクリア）", ar: "مقفل (أكمل الفصل السابق)" },
  lockedHint: { en: "Clear the previous chapter to unlock the next one.", id: "Tamatkan chapter sebelumnya untuk membuka chapter berikutnya.", zh: "通关上一章即可解锁下一章。", ja: "前の章をクリアすると次の章が開放されます。", ar: "أكمل الفصل السابق لفتح الفصل التالي." },
  // pengaturan
  gfx: { en: "GRAPHICS QUALITY", id: "KUALITAS GRAFIS", zh: "画面质量", ja: "画質", ar: "جودة الرسومات" },
  qLow: { en: "LOW", id: "RENDAH", zh: "低", ja: "低", ar: "منخفض" },
  qMid: { en: "MEDIUM", id: "SEDANG", zh: "中", ja: "中", ar: "متوسط" },
  qHigh: { en: "HIGH", id: "TINGGI", zh: "高", ja: "高", ar: "عالٍ" },
  qHint0: { en: "Lightest for weak phones: lower resolution & scenery, no anti-aliasing.", id: "Paling ringan untuk HP lemah: resolusi & objek pemandangan dikurangi, tanpa anti-aliasing.", zh: "最流畅：降低分辨率与场景物件，关闭抗锯齿。", ja: "最も軽量：解像度と背景オブジェクトを削減、アンチエイリアスなし。", ar: "الأخف للهواتف الضعيفة: دقة ومشاهد أقل بدون تنعيم." },
  qHint1: { en: "Balanced: smooth edges, slightly reduced scenery.", id: "Seimbang: tepi halus (anti-aliasing), pemandangan sedikit dikurangi.", zh: "均衡：开启抗锯齿，场景略微精简。", ja: "バランス：アンチエイリアスあり、背景はやや削減。", ar: "متوازن: حواف ناعمة ومشاهد مخففة قليلاً." },
  qHint2: { en: "Full graphics: all scenery detail & sharp resolution. Needs a strong device.", id: "Grafik penuh: semua detail pemandangan & resolusi tajam. Butuh HP/PC kuat.", zh: "全特效：全部场景细节与高分辨率，需要高性能设备。", ja: "最高画質：全ての背景ディテールと高解像度。高性能端末向け。", ar: "رسومات كاملة: كل التفاصيل ودقة عالية. يحتاج جهازاً قوياً." },
  qNote: { en: "Scenery detail applies fully when a chapter starts.", id: "Detail pemandangan berlaku penuh saat chapter dimulai.", zh: "场景细节在章节开始时完全生效。", ja: "背景の詳細は章の開始時に反映されます。", ar: "تُطبَّق تفاصيل المشهد بالكامل عند بدء الفصل." },
  bright: { en: "BRIGHTNESS", id: "PENERANGAN", zh: "亮度", ja: "明るさ", ar: "السطوع" },
  dark: { en: "Dark", id: "Gelap", zh: "暗", ja: "暗い", ar: "داكن" },
  light: { en: "Bright", id: "Terang", zh: "亮", ja: "明るい", ar: "ساطع" },
  volume: { en: "MASTER VOLUME", id: "VOLUME SUARA", zh: "主音量", ja: "マスター音量", ar: "مستوى الصوت" },
  mute: { en: "Silent", id: "Senyap", zh: "静音", ja: "無音", ar: "صامت" },
  loud: { en: "Loud", id: "Keras", zh: "响亮", ja: "大きい", ar: "مرتفع" },
  music: { en: "BACKGROUND MUSIC", id: "MUSIK LATAR", zh: "背景音乐", ja: "BGM", ar: "الموسيقى الخلفية" },
  musicSub: { en: "Turn music off, sound effects stay on", id: "Matikan musik, efek suara tetap terdengar", zh: "关闭音乐，音效保留", ja: "音楽をオフにしても効果音は鳴ります", ar: "أوقف الموسيقى وتبقى المؤثرات الصوتية" },
  lobbyMusic: { en: "LOBBY THEME", id: "LAGU TEMA LOBBY", zh: "大厅主题曲", ja: "ロビーテーマ", ar: "موسيقى الردهة" },
  lobbyMusicSub: { en: "Each theme changes the lobby scenery. Lobby and battle music are always different.", id: "Tiap lagu mengganti pemandangan lobby. Lagu lobby & lagu pertempuran selalu berbeda.", zh: "每首曲目都会切换大厅场景。大厅与战斗音乐始终不同。", ja: "曲ごとにロビーの景色が変わります。ロビーと戦闘の曲は常に別です。", ar: "كل لحن يغيّر مشهد الردهة. موسيقى الردهة والمعركة مختلفة دائماً." },
  shuffle: { en: "SHUFFLE", id: "ACAK", zh: "随机", ja: "シャッフル", ar: "عشوائي" },
  nowPlaying: { en: "NOW PLAYING", id: "SEDANG DIPUTAR", zh: "正在播放", ja: "再生中", ar: "يُشغَّل الآن" },
  tapForMusic: { en: "Tap anywhere to play music", id: "Ketuk layar untuk memutar musik", zh: "轻触屏幕播放音乐", ja: "タップで音楽を再生", ar: "انقر لتشغيل الموسيقى" },
  musicOff: { en: "Music off", id: "Musik mati", zh: "音乐已关闭", ja: "音楽オフ", ar: "الموسيقى متوقفة" },
  language: { en: "LANGUAGE", id: "BAHASA", zh: "语言", ja: "言語", ar: "اللغة" },
  fps: { en: "SHOW FPS", id: "TAMPILKAN FPS", zh: "显示帧率", ja: "FPS表示", ar: "إظهار FPS" },
  // loading
  booting: { en: "Preparing the realms…", id: "Menyiapkan dunia…", zh: "正在准备世界…", ja: "世界を準備中…", ar: "جارٍ تجهيز العوالم…" },
  bootStep1: { en: "Forging the heroes", id: "Menempa para hero", zh: "锻造英雄", ja: "英雄を鍛造中", ar: "صياغة الأبطال" },
  bootStep2: { en: "Raising the arenas", id: "Membangun arena", zh: "建造竞技场", ja: "闘技場を建設中", ar: "بناء الساحات" },
  bootStep3: { en: "Tuning the music", id: "Menyetel musik", zh: "调校音乐", ja: "音楽を調律中", ar: "ضبط الموسيقى" },
  bootStep4: { en: "Opening the gate", id: "Membuka gerbang", zh: "开启大门", ja: "門を開く", ar: "فتح البوابة" },
  loadingArena: { en: "Loading arena", id: "Memuat arena", zh: "加载竞技场", ja: "アリーナ読み込み中", ar: "تحميل الساحة" },
  tips: { en: "TIPS", id: "TIPS & TRIK", zh: "提示", ja: "ヒント", ar: "نصائح" },
  // pause & layar akhir
  paused: { en: "Game Paused", id: "Permainan Dijeda", zh: "游戏已暂停", ja: "一時停止中", ar: "اللعبة متوقفة" },
  pauseTitle: { en: "PAUSE", id: "PAUSE", zh: "暂停", ja: "ポーズ", ar: "إيقاف" },
  battle: { en: "Battle", id: "Pertarungan", zh: "战斗", ja: "戦闘", ar: "المعركة" },
  enemiesLeft: { en: "Enemies left", id: "Sisa musuh", zh: "剩余敌人", ja: "残りの敵", ar: "الأعداء المتبقون" },
  hero: { en: "Hero", id: "Pahlawan", zh: "英雄", ja: "ヒーロー", ar: "البطل" },
  resumeGame: { en: "RESUME", id: "LANJUTKAN BERMAIN", zh: "继续游戏", ja: "再開", ar: "استئناف" },
  fullscreen: { en: "FULLSCREEN (LANDSCAPE)", id: "LAYAR PENUH (LANDSCAPE)", zh: "全屏（横屏）", ja: "全画面（横向き）", ar: "ملء الشاشة (أفقي)" },
  retryTraining: { en: "RESTART TRAINING", id: "ULANGI LATIHAN", zh: "重新训练", ja: "訓練をやり直す", ar: "إعادة التدريب" },
  retryStage: { en: "RESTART STAGE", id: "ULANGI STAGE", zh: "重新挑战", ja: "ステージやり直し", ar: "إعادة المرحلة" },
  toMenu: { en: "BACK TO MAIN MENU", id: "KEMBALI KE MENU UTAMA", zh: "返回主菜单", ja: "メインメニューへ", ar: "العودة للقائمة الرئيسية" },
  toLobby: { en: "BACK TO LOBBY", id: "KEMBALI KE LOBBY", zh: "返回大厅", ja: "ロビーへ戻る", ar: "العودة للردهة" },
  fallen: { en: "You Have Fallen", id: "Kamu Gugur", zh: "你倒下了", ja: "力尽きた…", ar: "لقد سقطت" },
  enemiesDefeated: { en: "enemies defeated", id: "musuh dikalahkan", zh: "名敌人被击败", ja: "体の敵を撃破", ar: "عدو هُزم" },
  retryFloor: { en: "RETRY FLOOR", id: "ULANGI LANTAI", zh: "重试此层", ja: "この階に再挑戦", ar: "أعد الطابق" },
  stageClear: { en: "Stage cleared", id: "Stage selesai", zh: "关卡完成", ja: "ステージクリア", ar: "اكتملت المرحلة" },
  nextChapter: { en: "NEXT CHAPTER", id: "LANJUT CHAPTER", zh: "下一章", ja: "次の章", ar: "الفصل التالي" },
  conquered: { en: "has been conquered.", id: "telah ditaklukkan.", zh: "已被征服。", ja: "を討ち取った。", ar: "قد هُزم." },
  theEnd: { en: "CLEARED", id: "TAMAT", zh: "通关", ja: "制覇", ar: "النصر" },
  // nama wilayah chapter
  ch1: { en: "Hellish Glacier", id: "Gletser Neraka", zh: "炼狱冰川", ja: "地獄の氷河", ar: "الجليد الجهنمي" },
  ch2: { en: "Agni's Fire Caldera", id: "Kaldera Api Agni", zh: "阿耆尼火山口", ja: "アグニの火口", ar: "فوهة نار أغني" },
  ch3: { en: "Majapahit Temples", id: "Candi Nusantara Majapahit", zh: "满者伯夷神庙", ja: "マジャパヒトの寺院", ar: "معابد ماجاباهيت" },
  ch4: { en: "Sakura & Sengoku Castle", id: "Sakura & Kastil Sengoku", zh: "樱花与战国城", ja: "桜と戦国の城", ar: "الساكورا وقلعة سينغوكو" },
  ch5: { en: "Qin Dynasty & Karst Peaks", id: "Dinasti Qin & Karst Karang", zh: "秦朝与喀斯特群峰", ja: "秦王朝とカルスト峰", ar: "سلالة تشين وقمم الكارست" },
  ch6: { en: "Glory of Cyrus' Persia", id: "Kemegahan Persia Cyrus", zh: "居鲁士的波斯荣光", ja: "キュロスのペルシア", ar: "مجد فارس قورش" },
  ch7: { en: "Gate of Uruk's Throne", id: "Gerbang Takhta Uruk", zh: "乌鲁克王座之门", ja: "ウルクの玉座の門", ar: "بوابة عرش أوروك" },
  secret: { en: "Secret Chapter", id: "Secret Chapter", zh: "隐藏章节", ja: "シークレット章", ar: "فصل سري" },
  chapter: { en: "Chapter", id: "Chapter", zh: "第", ja: "第", ar: "الفصل" },
  partyCount: { en: "PARTY", id: "PARTY", zh: "队伍", ja: "パーティ", ar: "الفريق" },
  tapHero: { en: "Tap a hero to add / remove", id: "Ketuk hero untuk masuk / keluar", zh: "点击英雄加入 / 移出", ja: "タップで加入 / 離脱", ar: "انقر على البطل للإضافة / الإزالة" },
  viewHero: { en: "VIEW HERO DETAILS (3D)", id: "LIHAT DETAIL HERO (3D)", zh: "查看英雄详情（3D）", ja: "ヒーロー詳細（3D）", ar: "تفاصيل البطل (3D)" },
  slot: { en: "SLOT", id: "SLOT", zh: "位置", ja: "枠", ar: "خانة" },
  inParty: { en: "IN PARTY", id: "DI PARTY", zh: "已在队伍", ja: "加入中", ar: "في الفريق" },
  join: { en: "ADD", id: "MASUK", zh: "加入", ja: "加入", ar: "أضف" },
  controls: { en: "WASD move · Click attack · E skill · R/T skills · Q burst · Space dash · 1–3 switch hero", id: "WASD gerak · Klik serang · E skill · R/T skill · Q burst · Spasi dash · 1–3 ganti hero", zh: "WASD 移动 · 点击攻击 · E 技能 · R/T 技能 · Q 爆发 · 空格 冲刺 · 1–3 切换英雄", ja: "WASD 移動 · クリック 攻撃 · E スキル · R/T スキル · Q 奥義 · Space ダッシュ · 1–3 交代", ar: "WASD حركة · نقر هجوم · E مهارة · R/T مهارات · Q انفجار · مسافة اندفاع · 1–3 تبديل" },
  credits: { en: "CREDITS", id: "KREDIT", zh: "制作人员", ja: "クレジット", ar: "الاعتمادات" },
  createdBy: { en: "Created by", id: "Dibuat oleh", zh: "制作", ja: "制作", ar: "من صنع" },
  withLove: { en: "Made with love", id: "Dibuat dengan cinta", zh: "用爱打造", ja: "愛を込めて", ar: "صُنع بحب" },
  version: { en: "Season I · World of Legends", id: "Season I · Dunia Para Legenda", zh: "第一赛季 · 传奇世界", ja: "シーズンI · 伝説の世界", ar: "الموسم الأول · عالم الأساطير" },
} satisfies Record<string, Entry>;

export type TKey = keyof typeof D;
export function tr(lang: Lang, k: TKey): string { return D[k][lang] ?? D[k].en; }
/** Hook terjemahan: `const { t, lang, rtl } = useT();` */
export function useT() {
  const lang = useSettings((s) => s.lang);
  return { t: (k: TKey) => tr(lang, k), lang, rtl: lang === "ar" };
}
/** Terjemahan di luar komponen React (mis. teks loading). */
export function tNow(k: TKey) { return tr(useSettings.getState().lang, k); }