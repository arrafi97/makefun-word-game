# TANGGA KATA — Word Staircase

[![TANGGA KATA](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/arrafi97/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/arrafi97/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entri untuk bounty [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) ($100, 10 tempat berbayar).

## Gamenya

**TANGGA KATA — Word Staircase**: panjat tangga kata dari 3 huruf sampai ke puncak 8 huruf. Game memberi kata awal 3 huruf; setiap kata berikutnya harus diawali huruf TERAKHIR kata sebelumnya, dan SATU HURUF LEBIH PANJANG: 3 → 4 → 5 → 6 → 7 → 8. Sampai di puncak sebelum tali 120 detik habis.

- **Twist-nya:** dua aturan yang saling mengunci — huruf awal ditentukan kata sebelumnya, panjangnya naik satu tiap anak tangga. Jadi pemain tidak sekadar menebak kata, tapi merencanakan rantai: kata yang dipilih hari ini menentukan huruf awal kata besok.
- **Kedalaman:** huruf langka (J Q X Z +8, K V +4) dibayar lebih, streak beruntun tanpa salah dibayar +5 per anak tangga, dan aturan *landing*: kalau tidak ada kata yang lebih panjang dari huruf itu, kata sepanjang kata sebelumnya tetap diterima — sebagai anak tangga datar, setengah poin. *RALLY*: 3 anak tangga bersih beruntun (tanpa salah dan tanpa petunjuk) menyalakan rally — anak tangga berikutnya dibayar ganda (×2). Jadi tidak ada jalan buntu: 2.236 kata di kamus game sudah dicek, setiap kata punya jalan naik atau landing.
- **Lengkap:** skor, skor terbaik, streak, dan tali waktu 120 detik di HUD; layar judul berisi cara main + contoh rantai asli dari kamus game; jeda, game over (puncak atau waktu habis) dengan statistik lengkap; restart instan dengan R.
- **Tampilan:** ruang malam teal dengan ornamen batik di tepinya, anak tangga yang naik miring dengan kata di tiap anak tangga, ubin huruf untuk kata yang sedang diketik, dan banner feedback besar di setiap tebakan — hijau saat naik, merah lengkap dengan alasannya saat salah.

## Cara main

Buka `game/index.html` di desktop Chrome (atau jalankan `node serve.ts` lalu buka http://localhost:8080).

| Kontrol | Fungsi |
| --- | --- |
| Ketik huruf A–Z | Mengetik kata (semua huruf bisa diketik, termasuk H/P/M/R) |
| Enter / Spasi / tombol SUBMIT | Mengirim kata |
| Backspace | Menghapus huruf |
| ? / tombol HINT | Petunjuk (−15 poin, kata diisi ke ubin) |
| Spasi | Mulai (dari layar judul/akhir) |
| Esc | Jeda |
| Klik SOUND | Suara on/off |
| R | Main lagi (dari layar jeda/akhir; saat mengetik, R adalah huruf) |

Tidak ada network request, tidak ada library — hanya file statis di `game/`.

## Struktur

```
main.ts            program hand-in: menyalin game/ + screenshots/ ke /output,
                   menulis dossier.json via vendor/makefun-game.ts
game/
  index.html       halaman game (canvas 1280x720)
  src/
    config.js      semua tuning: waktu, skor, langkah, palet
    random.js      RNG ber-seed (adegan screenshot bisa diulang)
    words.js       kamus 2.236 kata Inggris umum, per panjang kata
    validate.js    kamus bersih + kandidat kata + hitung skor
    audio.js       semua suara disintesis WebAudio, tanpa file audio
    input.js       keyboard + mouse (satu antrean event per frame)
    world.js       mesin panjat: anak tangga, tebakan, landing, rally, waktu
    render.js      semua gambar: tangga, pendaki, bendera, meter rally, ubin, HUD, layar menu
    shots.js       penggerak screenshot deterministik (?shot=...&seed=...)
    main.js        loop game + state machine (judul/main/jeda/game over)
screenshots/      4 render asli dari kode game (cover: 3 anak tangga + kata ke-4 diketik)
```

## Screenshot

1. `1-cover.jpg` — ronde berjalan: 3 anak tangga terisi (VOW → WALK → KNOCK), kata ke-4 KNIFE sudah diketik penuh sebagai landing (banner menjelaskan "NO 6-LETTER WORD STARTS WITH K"), footer berisi aturan twist, meter RALLY 2/3
2. `2-start.jpg` — layar judul + cara main (5 aturan, termasuk RALLY) + contoh rantai
3. `3-climb.jpg` — 4 anak tangga terisi, KNIFE sebagai landing amber, RALLY menyala (×2 untuk anak tangga berikutnya), kata EAG setengah diketik, tali 41 detik
4. `4-summit.jpg` — layar puncak: skor akhir 775, rantai VOW → WALK → KNOCK → KNIFE → EXPLODE → EXCHANGE, bonus waktu, Rallies 1

## Verifikasi lokal

```sh
node take-shots.mjs   # render 4 screenshot (Playwright headless Chromium)
node playtest.mjs     # cek: judul, mulai, ketik, tebakan benar/salah, petunjuk, jeda, puncak, restart
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # dua run -> dossier.json byte-identik
```

## Lisensi

MIT — lihat [LICENSE](LICENSE).
