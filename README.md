#  Celestial Clash Arena

MASTER PROMPT: 3D ANIME HACK-AND-SLASH ARENA (GENSHIN IMPACT-INSPIRED)







1. DESKRIPSI PROYEK & TECH STACK



Bangun web game 3D anime hack-and-slash arena berkecepatan tinggi dengan visual cel-shaded low-poly terinspirasi Genshin Impact.



- Framework: React 19 + TanStack Start v1 (Vite) + TypeScript.



- 3D Engine: Three.js + React Three Fiber (R3F) + @react-three/drei.



- Styling & UI: Tailwind CSS v4, Lucide Icons.



- Audio: Web Audio API (prosedural synthesizer tanpa aset eksternal).



- Arsitektur Game:



  * Logika simulasi & rules murni di plain TS (`src/game/engine.ts`, `src/game/rules.ts`).



  * Rendering R3F hanya membaca state simulasi via satu loop `useFrame` berprioritas tinggi (`GameCanvas.tsx`).



  * Snapshot HUD Zustand diperbarui pada 10 Hz agar re-render React minimal dan performa stabil 60 FPS di desktop & mobile.



2. ARENA & LINGKUNGAN



- Arena melingkar batu melayang di atas langit berawan cerah dengan toon sky shader, matahari, dan kabut anime.



- Detail tepi arena: Bebatuan kristal instanced dan rumput bergoyang tertiup angin (custom vertex shader).



- Lantai arena dihiasi rune melingkar emas bercahaya (Floor Inlay) serta partikel debu/kelopak melayang (Ambient Motes).



- Kamera third-person halus (rotasi mouse/touch drag, WASD untuk jalan, Shift/tombol Dash untuk i-frame dash berkecepatan tinggi).



- Kontrol Dual: Desktop (Keyboard + Mouse) serta Virtual Touch Joystick & Action Buttons responsif untuk Mobile.



3. SISTEM TIM (SHARED HP & QUICK SWITCH 1-4)



Satu bar HP bersama untuk seluruh tim (Shared Team HP). Pergantian hero instan (cooldown singkat ~1 detik). Keempat hero memiliki elemen, senjata, animasi rig prosedural, serta jurus E & Q yang unik:







1. Anastasya (Elemen Cryo / Es)



- Visual Dasar: Gadis berambut perak, gaun putih-biru, mahkota es kecil.



- Mode Busur (Default): Menembakkan panah es tajam berbulu es. Serangan ke-4 menembakkan 3 panah menyebar.



- Skill (E) - Mode Tombak Es & Terbang:



  * Durasi: 10 detik terbang melayang di udara dengan aura es dan partikel salju jatuh. Hindari berjalan saat terbang dan dmg basic atk lebih sakit



  * Perubahan Visual: Gaun berubah menjadi gaun panjang mewah, seperti di gambar, dan mahkota es kecil berubah menjadi Giant Floating Ice Halo Crown di atas kepala. Seperti gambar yg ku kirim



  * Senjata: Tombak Es Raksasa sesuai gambar yang ku kirim



  * Melee Attack: 4-step combo tusukan es di udara dengan 8% Life Steal tim.



- Burst (Q) - Cryo Burst:



   Jika dalam Mode Tombak*: Membuka lingkaran Halo Mahkota Es Raksasa di langit -> Hujan 16 tombak es menancap ke tanah -> Menjatuhkan Tombak Es Raksasa dari langit yang meledak masif -> Hujan es penyembuh HP tim selama 6 detik.



   Jika dalam Mode Busur*: Buff 10 detik tembakan panah es raksasa penembus musuh beruntun dengan ring kristal bercahaya. Bentuk ya seperti kerucut tombak anak panah







2. Rinnedottir (Elemen Holy Light / Cahaya Suci)



- Visual: Gadis berkerudung putih dengan rambut pirang panjang terurai, halo emas melayang di punggung.



- Senjata: Kitab Suci Melayang (Catalyst). Menembakkan peluru orbs cahaya mistis homing.



- Skill (E): Memanggil 3 bola cahaya suci berputar mengorbit tubuh, menyerang musuh terdekat sekaligus menyembuhkan HP tim bertahap.



- Burst (Q): Memanggil Monster Pegasus Suci Kuda Unicorn Emas Bersayap Raksasa selama 10 detik.



  * Pegasus memiliki zirah emas, sayap bulu multi-layer mengepak dinamis, tanduk bercahaya, kaki gallop melayang di udara, dan membantai musuh secara otomatis.







3. Il Capitano (Elemen Obsidian Cryo / Es Hitam)



- Visual: Pria tegap berpakaian militer gelap sesuai desain gambar dengan kerah bulu tebal, topeng hitam sesuai gambar render tanpa wajah, tanpa jubah pokoknya sesuai desain



- Senjata: Obsidian Greatsword kristal es gelap.



- Pasif Life Steal: Serangan menyerap 6% damage jadi HP (meningkat ke 12% jika musuh beku/slow).



- Skill (E) - Obsidian Flight:



  * Melompat dan terbang tinggi selama 10 detik dengan Dark Obsidian Aura menyelimuti tubuh (tanpa duri mengganggu).



  * Menyerang bebas dari udara dengan tebasan tebasan pedang aerial variatif (downward slash, reverse cut, spinning plunge).



- Burst (Q): Menjatuhkan 6 Gunung Es Obsidian Raksasa berbentuk tebing kristal tajam tak beraturan ke depan, menimbulkan gempa, shockwave, dan ledakan area.







4. Pierro (Elemen Dark Electro / Petir Kelam)



- Visual: Pria berwibawa berjubah biru-tua/putih dengan rambut perak dan setengah topeng misterius.



- Senjata: Grimoire Sihir Hitam. Serangan petir ungu gelap berantai (Chain Lightning).



- Skill (E): Pusaran bola gravitasi petir gelap yang menyedot musuh di tengah dan menyerap darah (Life Siphon) untuk tim per detik.



- Burst (Q): Membuka Domain Badai Petir Kelam. Menghujani arena dengan 15 sambaran petir ungu dahsyat otomatis dan diakhiri Pilar Petir Raksasa di tengah arena.



4. SISTEM WAVE, BOSS & SUSTAIN



- Wave Normal: Gelombang Slime dan Goblin bersenjata dengan pertambahan HP/Attack tiap wave.



- Drop Kristal HP: Musuh tewas menjatuhkan kristal HP hijau di lantai yang tersedot otomatis saat didekati.



- Boss Tiap Wave 5, 10, 15...: Boss raksasa dengan HP bar besar di atas layar dan telegraph indikator merah di lantai (cone/circle).



- Boss Slayer Ascension Buff:



  * Max HP tim bertambah +25% permanen & HP langsung pulih penuh.



  * Damage semua serangan naik +20% permanen per Boss.



  * Life Steal tim bertambah +3% permanen per Boss.



  * Status stack buff ditampilkan di HUD.



5. SISTEM AUDIO & VFX



- Audio Synthesizer (Web Audio API): Sound effect procedural realtime untuk setiap elemen:



  * Es (Anastasya): Denting kristal bernada tinggi & ledakan es renyah.



  * Cahaya (Rinnedottir): Bell chime suci, kepakan sayap, dan dengung surgawi.



  * Obsidian (Capitano): Tebasan berat bergemuruh & dentuman batu es pecah.



  * Petir (Pierro): Retakan listrik tegangan tinggi & gemuruh petir gelap.



- VFX Terpusat: GPU Point Cloud Particles (1 draw call) untuk serpihan kristal, kilatan petir, sparkles sayap, dan jejak slash trail.



Sesuaikan ama gambar desainnya dan untuk anastasya bukan jubah melainkan gaunnya saat e skill yg berubah sesuai desain yg ku kirim, termasuk semua karakter ya,  klo kredit habis minimal bisa di mainkan karakter anastasya aja buat percobaan bisa dilanjutkan besok untuk karakter lain

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2ce99d2e-3639-4e2c-aea9-d8a7f2e33fa3).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
