# sennw-botz

Bot WhatsApp berbasis **Baileys** (`@whiskeysockets/baileys`) dan **Node.js (ESM)** yang ringan untuk dijalankan di **Termux**.

## Fitur Utama

- **Sistem Plugin Modular (`plugins/`)**: Memuat plugin secara dinamis agar penambahan atau pembaruan perintah lebih terstruktur.
- **Mode Akses (`config.js` & Perintah Owner)**:
  - `public`: Perintah dapat digunakan oleh pengguna umum.
  - `self`: Perintah dibatasi hanya untuk *owner*.
- **Media & Stiker (`library/stickerHelper.js` & `library/sticker/`)**:
  - `.sticker` / `.s` / `.stiker`: Membuat stiker WebP dari gambar atau gambar yang di-*reply*, lengkap dengan opsi *packname* dan *author*.
  - `.smeme` / `.stickermeme`: Membuat meme stiker dengan teks atas dan/atau teks bawah (menggunakan pemisah `|`).
  - `.brat`: Membuat stiker teks bergaya *brat* dengan batas panjang karakter dan validasi emoji.
  - `.qc` / `.quotely`: Membuat *quote card* stiker dari teks argumen atau pesan yang di-*reply*.
- **Utilitas & Informasi (`plugins/`)**:
  - `.menu` / `.help`: Menampilkan informasi bot, mode, *uptime*, tanggal, dan daftar perintah.
  - `.ping` / `.p`: Menampilkan status aktif, *uptime*, dan waktu respons bot.
  - `.cekidgc` / `.idgc` / `.cekidgrup`: Mengecek metadata dan ID grup dari grup aktif atau tautan undangan grup.
  - `.cekidch` / `.idch` / `.cekidsaluran`: Mengecek informasi dan ID saluran WhatsApp dari tautan atau ID saluran.
  - `.self` & `.public` / `.publik`: Mengubah mode akses bot (khusus *owner*).

## Struktur Folder

```text
sennw-botz/
├── index.js
├── sennw.js
├── config.js
├── package.json
├── library/
│   ├── stickerHelper.js
│   ├── sticker/
│   └── images/
│       └── sennw.jpg
└── plugins/
    ├── menu.js
    ├── ping.js
    ├── sticker.js
    ├── smeme.js
    ├── brat.js
    ├── qc.js
    ├── cekidgc.js
    ├── cekidch.js
    ├── public.js
    └── self.js
```

## Requirements

- Termux atau Panel Pterodactyl
- Internet connection
- Storage permission

## Tech Stack
- nodejs

## Credits

Special thanks to all open-source.

## Author

Created with by **HamzSenpaii**

GitHub:
https://github.com/HamzSenpaii

---

<p align="center">© 2026 <b>Sennw-Botz</b> – All rights reserved.</p>
