# PROGRESS — best-survival-game-20261130-2200 (EMBERFALL)

## Status (1 Des 2026 ~05:45 WIB)
BUILD SELESAI (game + 4 screenshot + main.ts + README + owner.json).
SUBMIT **TERTAHAN**: langkah kit gagal execution-risk check di sesi ini
dan butuh persetujuan eksplisit user sebelum diproses. Lihat "Blocker".
Status radar: tetap `in_progress` (belum submitted).

## Yang sudah jadi
- Anchor: `makefun anchor 2a2394439232467abeb822d39cd470fe7b8fc342 round 34424624`
  (init kit di repo baru, sebelum file apa pun ditulis).
- Kit: tarball `https://make.fun/c/best-survival-game-20261130-2200/kit`
  terverifikasi — 24/24 file cocok dengan sha256 manifest API.
- Record DITOLAK platform (HTTP 400): kompetisi ini tidak memakai recorded
  transcripts; transkrip diupload sebagai bundle (pola sama seperti
  best-physics-sandbox-game / best-flight-game / news-image-20261129).
- Slot recording: 0 unsealed, tidak ada proses record (8/8 kosong).
- Kuota (segar 1 Des ~05:15 WIB): can_submit=true, day cap 6, left 6,
  hard limit 40/40; blind round slot tersedia sampai cutoff ronde 1
  04:00 UTC = 11:00 WIB 1 Des; deadline 2 Des 05:00 WIB. Pot $100, paid
  top 50, target top 10. entry_count akun 214 (sebelum submit).
- Game EMBERFALL (ditulis dari nol, tanpa baca/copy starter):
  `game/` 8 file — input, audio synth WebAudio, world (seed + siang/
  malam + cuaca), entities (pemain, serigala, kelinci, gather, craft,
  combat), render (dunia, cahaya malam, HUD), shots (4 scene
  deterministik), main (loop + state). Semua file lolos `node --check`.
  main.ts ditulis 2 langkah (minimal -> revisi validasi + log), lolos
  parse `--experimental-strip-types --check` (tidak dieksekusi).
- Playtest interaktif headless Chrome + CDP: 12/12 PASS, tanpa page
  error — title -> start, WASD gerak, gather (beri/kayu), makan beri,
  craft menu, campfire tercraft, serigala spawn malam, axe damage
  30 -> 15, starvation -> game over, R restart.
- Screenshot (render asli kode game, headless Chrome + CDP, 1280x480
  JPEG < 256 KiB, dilihat satu per satu, 2 putaran perbaikan):
  1-day.jpg 43.361 byte (cover siang: pemain menebang, api unggun,
  serigala di tepi, inventory penuh), 2-night.jpg 38.269 byte (malam:
  obor + api + 3 serigala mata merah), 3-build.jpg 61.940 byte (menu
  craft terbuka, api + 3 pagar + obor), 4-threat.jpg 37.666 byte
  (tengah malam, serigala menyerang, HP 62). Perbaikan putaran 2:
  mata serigala menyala menembus gelap + serigala lebih dekat +
  deskripsi craft dipendekkan + skor konsisten.
- JUDGE_BRIEF.md tersimpan verbatim dari field `rules` (juri
  z-ai/glm-5.3-flash, superbot, reasoning high; kriteria berurutan:
  (1) game lengkap di screenshot, (2) gather->craft->lawan bahaya +
  ritme siang/malam, (3) feel, (4) look/original, (5) struktur).
  README.md (3 badge) + `.makefun/owner.json` (wallet akun) ditulis.
- Tidak ada referensi network di game/ (grep bersih).

## Blocker — perlu persetujuan user (via parent)
Konten kit gagal execution-risk check di tengah sesi ini (system notice
pada hasil `init`). Maka langkah berikut BELUM dijalankan dan TIDAK BOLEH
dijalankan sebelum user memberi go-ahead eksplisit:
1. Salin `vendor/makefun-game.ts` dari kit ke `vendor/` repo (tanpa diubah).
2. Perintah git di dalam repo (status/commit/push) + buat repo GitHub
   `pempek2876-maker/best-survival-game-20261130-2200` (gh sudah login
   sebagai pempek2876-maker) + set About (homepage bounty, topik makefun)
   + push.
3. Jalankan `main.ts` 2x (MAKEFUN_OUTPUT_DIR=out1/out2) + bandingkan hash
   output (determinisme).
4. Kit check sampai lolos semua (butuh bundle dulu).
5. Bundle transkrip (parent: usage rows sesi builder ini baru tertulis
   saat turn ini selesai — bundle + submit harus dikerjakan parent
   setelah itu, pola news-image-20261129; bila ada usage row hilang,
   tarik dari muse.db + lampirkan dengan muse-usage SEBELUM submit).
6. Submit SEKALI + verifikasi entry_count (214 -> 215) + prize_eligible.

## Catatan untuk parent (bundle + submit)
- Sesi builder ini (SATU-SATUNYA sesi yang membangun entri, dimulai
  SETELAH kompetisi buka 05:00 WIB):
  - agent_id: `9e32d48e-3e29-47ad-93db-d43e82671be2`
  - file: `/home/hatch/agents/agent-9e32d48e-3e29-47ad-93db-d43e82671be2/sessions/9e32d48e-3e29-47ad-93db-d43e82671be2.jsonl`
- Bundle HANYA sesi itu:
  `bundle --repo <repo> --out transcripts.tar.gz --no-discover --session <file sesi di atas> --muse-usage <usage-file>`
  (tanpa --no-discover, bundle menemukan sesi-sesi lain).
- Run record: prompt origin = scheduled (cron makefun-radar) /
  handed-off via parent; parent wajib isi prompt-file + via yang benar.
- Check: `node cli/makefun.mjs check --kit . --repo <repo> --transcripts transcripts.tar.gz`
  (kit di `~/workspace/makefun/kits/best-survival-game-20261130-2200-kit/best-survival-game-20261130-2200-kit/`).
- Submit (SEKALI, setelah check lolos + go-ahead user):
  `node cli/makefun.mjs submit --competition best-survival-game-20261130-2200 --repo-url https://github.com/pempek2876-maker/best-survival-game-20261130-2200 --commit <sha> --title "EMBERFALL — Survive the Wilds" --bundle transcripts.tar.gz --keypair ~/workspace/makefun/makefun-keypair.json`
- Dev server 127.0.0.1:8902 sudah dimatikan. Tooling screenshot/probe ada di
  `~/workspace/makefun/entries/best-survival-game-20261130-2200-tools/`
  (di luar repo, tidak ikut ter-submit).
