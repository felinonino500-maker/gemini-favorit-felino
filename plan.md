# Rencana Implementasi — Gemini Neon Dashboard

## Arsitektur
Dashboard berbahasa Indonesia dilayani server Go dan membaca metadata/baris dari Neon `odoo-db` melalui `pgx`. Endpoint database hanya-baca, mengutip identifier SQL dan membatasi hasil. Panel Gemini menyimpan key opsional per-browser dan pilihan model di `localStorage`; daftar model dapat dimuat dari Gemini. Bila ada key lokal, permintaan Gemini dibuat langsung dari browser ke Google dan key tidak dikirim ke server aplikasi. Bila key lokal kosong, backend memakai key server yang sudah dikonfigurasi. Sampel yang dikirim dibatasi sampai 25 baris dari tabel yang dipilih. `localStorage` tidak terenkripsi dan akses ke profil browser/DevTools atau script berbahaya pada origin yang sama dapat membaca key.

## Struktur
- `main.go`: server HTTP, health endpoint, pembacaan Neon dan fallback Gemini server-side.
- `web/index.html`: dashboard, tabel, composer, pengaturan Gemini.
- `web/app.js`: API Neon, tabel dan baris, penyimpanan key/model lokal, pemuatan model, panggilan langsung ke Gemini.
- `web/styles.css`: gaya responsif dashboard.
- `web/manus-routes.json`: manifest halaman.
- `Dockerfile`: container build dan entrypoint.

## Desain
Dipilih panel operasional editorial yang terang: latar ivory, tinta navy, aksen jade dan coral, sans-serif modern dengan hierarki rapat, rail navigasi dan panel data. Prinsip: keterbacaan data, rasa aman, status jelas, interaksi langsung. Elemen khas: label lingkungan, baris tabel berpola, panel insight. Animasi halus untuk loading dan pergantian status tanpa mengganggu angka. Suara merek langsung dan tenang, CTA spesifik seperti “Muat tabel” dan “Tanyakan”. Identitas “G/N” memakai simbol node data dan kilau AI; jade menjadi warna tanda tangan.

## Keamanan
Jangan mengembalikan secret server ke browser. Key client disimpan hanya pada localStorage origin browser, bukan database; UI menjelaskan penyimpanannya tidak terenkripsi dan menyediakan penghapusan. Database memakai transaksi read-only dan allowlist katalog; konteks data dianggap tidak tepercaya oleh model. Output tampil sebagai teks biasa. Endpoint `/api/*` tetap dilindungi oleh pengaturan private API gateway proyek.
