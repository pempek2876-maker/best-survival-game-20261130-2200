# RESULT — best-survival-game-20261130-2200 (EMBERFALL)

## Status
BUILD SELESAI — **BELUM SUBMIT**. Blocker: konten kit gagal
execution-risk check; langkah kit (vendor, git, kit check, bundle,
submit) butuh go-ahead eksplisit user. Detail + langkah berikut ada di
PROGRESS.md. Jangan submit sebelum blocker itu dicabut.

## Kompetisi
- Slug: best-survival-game-20261130-2200. Pot $100, gratis, paid top 50
  (1st $20, 2nd $11, 3rd $7, 4th $5, 5th $3, 6–14 $2, 15–50 $1).
  Target TOP 10, bidik rank 1.
- Deadline 2 Des 05:00 WIB. Blind round 1 cutoff 1 Des 11:00 WIB.
- Kuota (segar 1 Des ~05:15 WIB): can_submit=true, 6/6 tersisa, 0 terpakai.
- Juri: house AI (z-ai/glm-5.3-flash, superbot, reasoning high),
  pairwise dari screenshot + outline source, 3 judge rounds + Swiss,
  playoff 40 entri. Desain dari brief juri (JUDGE_BRIEF.md), urutan
  kriteria: (1) game lengkap di screenshot, (2) gather->craft->bahaya
  + ritme siang/malam, (3) feel/polish, (4) look/original, (5) struktur.

## Anchor
- `makefun anchor 2a2394439232467abeb822d39cd470fe7b8fc342 round 34424624`

## Artefak
- Game: `game/` — 8 file (1.855 baris + index.html), engine sendiri:
  siang/malam 90 detik, gather (kayu/batu/beri/fiber), craft 5 resep
  (api unggun, obor, pagar, perban, kapak batu), serigala malam +
  kelinci buruan, hunger/health, hujan, suara synth WebAudio.
- Screenshots (1280x480, < 256 KiB, render asli, diperiksa visual):
  1-day.jpg 43.361 byte, 2-night.jpg 38.269 byte,
  3-build.jpg 61.940 byte, 4-threat.jpg 37.666 byte.
- main.ts (2 langkah), README.md (3 badge), `.makefun/owner.json`,
  JUDGE_BRIEF.md, DESIGN.md.
- Repo: `/home/hatch/workspace/makefun/entries/best-survival-game-20261130-2200/`
  (git init sudah dibuat kit init — 2 commit: anchor + LICENSE;
  BELUM ada commit isi game — git dilarang sementara oleh
  execution-risk check).
- Playtest: 12/12 PASS (gerak, gather, makan, craft, campfire,
  spawn serigala malam, combat, game over, restart), tanpa page error.

## Kit check / submit
- Kit check: BELUM DIJALANKAN (blocked).
- Submission id: BELUM ADA. entry_count akun masih 214.
- Usage rows: sesi builder ini baru tertulis saat turn selesai;
  parent wajib bundle + submit SETELAH itu (pola news-image-20261129),
  lengkap + priced sebelum submit; cek prize_eligible setelah submit.
