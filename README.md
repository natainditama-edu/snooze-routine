# SnoozeRoutine

Aplikasi mobile PWA pengunci kebiasaan scroll malam hari dengan gerbang tantangan bertingkat (3 hingga 5 tantangan bervalidasi server multi-token), pemutar Musik Mellow kustom dengan batas waktu putar, serta pencatat Brain Dump.

## Fitur Utama

1. **Onboarding Izin Perangkat & Jadwal Awal**
   - Sebelum masuk ke tampilan utama, aplikasi meminta izin Kamera, Mikrofon, dan Notifikasi serta menyiapkan target jam kunci malam.
2. **Gerbang Kunci Malam & 3 hingga 5 Tantangan Bertingkat**
   - Jumlah tantangan naik otomatis berdasarkan riwayat pelanggaran: 0x pelanggaran = 3 tantangan, 1x = 4 tantangan, 2x+ = 5 tantangan beruntun.
   - Dilengkapi penjaga kehadiran layar (*Page Visibility API*) yang mengirim notifikasi peringatan saat layar kunci ditinggalkan.
3. **Validasi AI Server dengan Rotasi Multi-Token & Keamanan Berlapis**
   - Mendukung rotasi otomatis antar beberapa kunci server (Gemini `AQ.`/`AIza`, Groq `gsk_`, dan OpenRouter `sk-or-`) dengan mekanisme *cooldown* dan *retry*.
   - Dilengkapi perlindungan *same-origin*, pembatasan laju per IP (*rate limiting*), validasi skema MIME/ukuran payload, serta *Content Security Policy* (CSP).
4. **Musik Mellow Kustom + Batas Waktu Putar**
   - Mendukung link lagu maupun playlist dari Spotify, YouTube Music, YouTube, Apple Music, SoundCloud, atau file audio HTTPS, ditambah *synth* bawaan yang berhenti otomatis saat timer habis.
5. **Multi-Bahasa (5 Bahasa) & Navigasi Bawah 3 Menu**
   - Tersedia dalam Bahasa Indonesia (`id`), English (`en`), 简体中文 (`zh`), Español (`es`), dan 日本語 (`ja`).
   - Navigasi bawah terdiri dari 3 menu: **Tidur**, **Statistik**, dan **Setelan**.

## Menjalankan Proyek

```bash
cp .env.example .env.local
# Isi AI_FREE_API_KEYS=key1,key2,... pada .env.local di sisi server
bun install
bun dev
```
