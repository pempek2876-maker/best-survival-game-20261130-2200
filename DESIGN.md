# EMBERFALL — Design Spec (best-survival-game-20261130-2200)

Game survival top-down 2D canvas, original, judul EMBERFALL ("Survive the
wilds. Feed the fire."). Satu file HTML + JS modular, tanpa network,
tanpa aset eksternal, suara synth WebAudio.

## Checklist brief juri (kriteria 1, penentu utama)
Setiap screenshot WAJIB memperlihatkan sebanyak mungkin item ini:
karakter di dunia, siang DAN malam (siklus penuh), readout health +
hunger, inventory kecil (6 slot), sesuatu yang dikumpulkan (kayu/batu/
beri), sesuatu yang dibangun (api unggun/pagar/obor), ancaman di layar
(serigala). Cover = scene siang: paling terang, paling terbaca.

## Loop inti (kriteria 2: gather -> craft -> lawan bahaya)
- Kumpulkan: tebang pohon (kayu), tambang batu (batu), petik beri
  (makanan), cabut serat (fiber). Tombol E / klik.
- Craft (menu C): api unggun (5 kayu + 3 batu) = cahaya + masak daging
  + serigala menjauh; obor (2 kayu + 1 fiber) = cahaya ikut pemain;
  pagar kayu (3 kayu) = halangi serigala; perban (2 fiber) = +30 HP;
  kapak batu (3 batu + 2 kayu) = gather 2x lebih cepat.
- Bahaya: serigala muncul malam hari, kejar pemain, gigit -12 HP.
  Api unggun mengusir mereka; pagar menahan mereka.
- Ritme siang/malam: 1 hari = 90 detik. Siang aman untuk gather,
  malam berbahaya. Hujan sesekali (visual + beri tumbuh lebih cepat).
- Trade-off sumber daya: sprint (Shift) 1.6x cepat tapi hunger 2.5x;
  makan beri (+18 hunger) vs simpan fiber untuk perban; kayu dibakar
  api unggun (bahan bakar) vs disimpan untuk pagar.
- Hunger turun terus; hunger 0 -> HP turun. Makan beri mentah atau
  daging masak di api unggun (+35 hunger). Kelinci liar: diburu -> daging
  mentah -> dimasak. Skor = hari bertahan + total gather.

## Feel (kriteria 3)
- Feedback instan: teks melayang "+1 Kayu", kilat saat kena pukul,
  getar layar kecil saat digigit, suara berbeda tiap aksi.
- Kamera mengikuti pemain dengan lookahead ke arah mouse, jadi bahaya
  terlihat sebelum tiba. Minimap tidak ada — kamera + tepi layar
  cukup; serigala memberi tanda (!) + lolongan saat muncul.

## Look (kriteria 4)
- Dunia: padang rumput bernuansa hijau dengan petak warna, danau,
  pohon pinus + ek, batu, semak beri merah, bunga, awan bergerak,
  hujan sesekali, bintang + bulan + kunang-kunang malam, cahaya api
  (radial glow) dan radius obor.
- Makhluk bisa dibedakan: serigala abu-abu mata merah, kelinci putih
  kecil, pemain bertopi merah + kapak.
- HUD sewarna dunia: panel kayu, bar HP merah + hunger oranye, jam
  siang/malam (busur matahari/bulan), inventory slot kayu.

## Struktur (kriteria 5) — satu file satu tugas, nama jelas
- game/index.html — halaman + canvas 1280x480 + daftar script
- game/src/input.js — keyboard + mouse
- game/src/audio.js — synth suara WebAudio
- game/src/world.js — RNG seed, generate dunia, siang/malam, cuaca
- game/src/entities.js — pemain, serigala, kelinci, gather, craft, combat
- game/src/render.js — gambar dunia, entitas, cahaya malam, HUD, layar
- game/src/shots.js — scene deterministik untuk screenshot (?shot=)
- game/src/main.js — loop, state (title/playing/gameover), boot

## Screenshot (4, 1280x480 JPEG, render asli)
1. 1-day.jpg (COVER): siang, pemain menebang pohon, api unggun sudah
   dibangun, inventory berisi kayu/batu/beri, serigala mengintai di tepi.
2. 2-night.jpg: malam, obor + api unggun menyala, 3 serigala mendekat,
   bulan + bintang.
3. 3-build.jpg: sore, menu craft terbuka, api unggun + 3 pagar + obor,
   inventory penuh.
4. 4-threat.jpg: tengah malam, serigala menyerang, HP 62, kapak diayun,
   kilat merah di tepi layar.
Scene deterministik via ?shot=day|night|build|threat (seed tetap,
simulasi dibekukan, window.__survival_ready setelah render pertama).

## Aturan teknis
- Node 22 main.ts di root: salin game/ + screenshots/ ke /output
  (atau $MAKEFUN_OUTPUT_DIR), tulis dossier.json via buildDossier.
- Screenshots <= 256 KiB, 3-4 file. game/ <= 993 entri, 48 MiB.
- Tidak ada referensi network di index.html / script mana pun.
