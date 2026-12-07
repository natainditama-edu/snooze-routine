# SnoozeRoutine (Violet Night System)

## Overview

SnoozeRoutine menggunakan sistem desain presisi berbasis aksen ungu gelap (_Linear Violet_) di atas permukaan gelap berlapis untuk aplikasi komitmen tidur malam dan pengunci kebiasaan _doomscrolling_ media sosial berbasis mobile PWA. Estetika permukaan gelap dingin dirancang khusus agar ramah bagi mata di malam hari, meminimalkan paparan cahaya menyilaukan sebelum tidur, sekaligus menyajikan kepadatan informasi tinggi untuk pemutar musik _mellow_, catatan _Brain Dump_, gerbang tantangan AI bertingkat (3 hingga 5 _challenge_), dan statistik disiplin tidur.

## Colors

- **Primary** (#5E6AD2): Aksi utama, status terpilih, indikator aktif, cincin fokus - Linear Violet
- **Primary Hover** (#4E5BBF): Status tekan/hover pada aksi utama - Deep Violet
- **Secondary** (#6E79D6): Sorotan sekunder, aksen grafik, titik akhir gradien halus - Light Violet
- **Neutral** (#1B1B25): Latar kartu (_cards_), panel modul, dan bilah navigasi bawah - Dark Charcoal
- **Background** (#101014): Latar belakang utama aplikasi, lapisan terdalam malam hari - Near Black
- **Surface** (#1F1F2E): Panel terangkat, modal tantangan AI, latar _dropdown_ - Dark Surface
- **Text Primary** (#F1F1F4): Judul utama, teks primer, daftar pikiran _Brain Dump_ - Off White
- **Text Secondary** (#8A8F98): Deskripsi, metadata, stempel waktu, teks petunjuk - Muted Gray
- **Border** (#2C2C3A): Garis pemisah tipis, tepi input, batas kartu - Dark Border
- **Success** (#3DD68C): Malam disiplin berhasil, validasi AI lolos, pikiran tuntas - Emerald
- **Warning** (#F0C000): Hitung mundur aktif, peringatan keluar layar, level penalti menengah - Gold
- **Error** (#EB5757): Pelanggaran jam tidur (bolos), kunci darurat, validasi gagal - Coral Red

## Typography

- **Display Font**: Inter - dimuat dari Google Fonts
- **Body Font**: Inter - dimuat dari Google Fonts
- **Code Font**: JetBrains Mono - dimuat dari Google Fonts

Inter digunakan sebagai font antarmuka utama pada ketebalan 400, 500, dan 600. Judul menggunakan ketebalan 600 dengan jarak huruf `-0.03em` agar tegas dan rapi. Teks isi menggunakan ketebalan 400 dengan tinggi baris 1.5. Kode identifikasi item (seperti `BD-01`, `CH-01`, `LOG-01`), penghitung waktu mundur (_timer_), serta indikator status teknis menggunakan JetBrains Mono ukuran 11px hingga 12px. Ukuran dasar antarmuka dioptimalkan pada 14px untuk keterbacaan maksimal di layar ponsel.

Skala tipografi: 11px (label mikro/overline/kode), 12px (metadata/chip), 13px (tombol/navigasi bawah), 14px (teks utama/judul baris), 16px (judul panel), 20px (judul halaman), 24px (angka metrik utama), 32px (jam kunci malam).

## Elevation

Antarmuka gelap mengandalkan pelapisan warna latar belakang alih-alih bayangan tebal:

- Level 0 (`#101014`): Latar dasar aplikasi dan layar kunci malam.
- Level 1 (`#1B1B25`): Permukaan kartu modul dan bilah navigasi bawah (_Bottom Navigation_).
- Level 2 (`#1F1F2E`): Modal gerbang tantangan AI, panel _preset_ musik, dan _sheet_ konfigurasi.
- Level 3 (`#252536`): Lencana status bersarang (_nested chips_), _tooltip_, dan indikator sensor.

Modal menggunakan bayangan lembut `0 24px 48px rgba(0,0,0,0.4)` dengan `backdrop-filter: blur(4px)`. Warna primer ungu (`#5E6AD2`) tampil sebagai pendar halus (`0 0 24px rgba(94,106,210,0.15)`) pada elemen aktif dan kartu komitmen utama.

## Components

- **Buttons**: Primary - latar `#5E6AD2`, teks putih `#F1F1F4`, ketebalan 500, tinggi kompak 32px hingga 36px (ramah sentuhan mobile), radius 6px, hover `#4E5BBF`. Secondary - transparan, garis tepi 1px `#2C2C3A`, teks `#F1F1F4`, hover tepi `#8A8F98`. Ghost - transparan, teks `#8A8F98`, hover teks `#F1F1F4` dengan latar `#1F1F2E`.
- **Cards**: Latar `#1B1B25`, garis tepi 1px `#2C2C3A`, radius 8px tanpa bayangan berat, ruang dalam 12px 16px. Daftar _Brain Dump_ dan log sesi menggunakan baris rapat bergaya presisi dengan kode identifikasi JetBrains Mono, indikator lingkaran status, judul, dan lencana kategori.
- **Inputs**: Tinggi 34px hingga 36px, latar `#1B1B25`, garis tepi 1px `#2C2C3A`, radius 6px, font 14px Inter, fokus menampilkan tepi 1px `#5E6AD2` dengan cincin `0 0 0 2px rgba(94,106,210,0.15)`.
- **Chips**: Tinggi 20px, radius 4px, font 11px ketebalan 500 dengan latar transparan 15% hingga 20% sesuai warna semantik.
- **Checkboxes**: Indikator lingkaran 16px dengan garis tepi 1.5px `#8A8F98` untuk menandai pikiran di _Brain Dump_ (terbuka berupa lingkaran garis utuh, selesai berupa lingkaran penuh `#3DD68C` dengan tanda centang).
- **Bottom Navigation (Mobile 3 Items)**: Bilah bawah tetap (_fixed bottom_) berlatar `#1B1B25` dengan garis atas 1px `#2C2C3A`, terdiri tepat dari 3 menu utama: **Tidur** (_Sleep_), **Statistik** (_Stats_), dan **Setelan** (_Settings_). Item aktif menggunakan latar `#5E6AD2` opasitas 12% dengan teks dan ikon `#F1F1F4` serta aksen indikator `#5E6AD2`.

## Spacing & Border Radius

- Unit dasar: 4px (skala 4px, 8px, 12px, 16px, 20px, 24px, 32px)
- Radius sudut: 4px (chip/badge), 6px (tombol/input), 8px (kartu/item navigasi), 12px (modal tantangan/panel layar kunci), 9999px (lingkaran status dan indikator sensor)

## Do's and Don'ts

- Gunakan transisi cepat maksimal 150ms agar antarmuka terasa responsif dan tidak mengganggu ketenangan malam.
- Tampilkan waktu hitung mundur, jam tidur, dan kode identifikasi menggunakan font `JetBrains Mono`.
- Hindari penggunaan warna ungu `#5E6AD2` sebagai blok latar area besar; gunakan murni sebagai aksen terfokus.
- Jangan mencampur warna hangat mencolok di luar palet semantik; pertahankan nuansa gelap dingin yang teduh di mata.
