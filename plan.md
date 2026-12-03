# Rencana Implementasi — Gemini Neon Dashboard

## Tujuan dan arsitektur
Bangun dashboard web berbahasa Indonesia dengan server Go yang melayani HTML/CSS/JavaScript dan API JSON pada satu port. Backend menggunakan `pgx` untuk membaca skema tabel dan beberapa baris dari cabang default proyek Neon `odoo-db`; query data dibatasi ke identifier dari katalog PostgreSQL, memakai kutip identifier aman, dan hanya operasi SELECT yang didukung. Backend memanggil Gemini API dari server, bukan browser, dengan `GEMINI_API_KEY` dan model yang dapat diatur lewat environment. Secret koneksi Neon dan Gemini dikirim melalui secret manager proyek. Tidak melakukan migrasi atau mengubah data.

## Struktur
- `main.go`: inisialisasi config, server HTTP, health/readiness, API, pool Neon, panggilan Gemini.
- `internal/db`: daftar tabel, metadata kolom, dan pembacaan data SELECT berlimit dengan identifier escaping.
- `internal/gemini`: klien HTTP Gemini dengan timeout, batas input, dan penanganan error aman.
- `web/`: halaman dashboard dan aset statis, dengan daftar tabel, tampilan baris, dan panel tanya-jawab.
- `public/manus-routes.json`: manifest route untuk preview.
- `go.mod`, `.gitignore`, `.env.example`: dependensi dan contoh nama konfigurasi tanpa nilai sensitif.

## Desain
Tiga arah visual internal: (1) panel operasional editorial yang terang dan rapi (0.06), (2) dashboard terminal gelap monospasi (0.04), (3) dashboard neon futuristik padat glow (0.03). Dipilih arah panel operasional editorial: latar ivory terang, tinta navy, aksen jade dan coral, sans-serif modern dengan hierarki padat, rail navigasi vertikal serta area kerja asimetris. Prinsipnya keterbacaan data, rasa aman, status jelas, dan interaksi langsung. Elemen khas: label lingkungan database, baris tabel berpola, dan panel insight kontekstual. Animasi halus pada perpindahan tab dan status loading, tidak memindahkan angka/data. Suara merek langsung dan tenang; CTA spesifik seperti “Muat tabel” dan “Tanyakan ke Gemini”. Identitas berupa wordmark ringkas “G/N” dengan simbol node database yang terhubung ke kilau AI; jade adalah warna tanda tangan.

## Batas keamanan
Semua kredensial hanya disimpan pada pengelola secret server dan tidak masuk Git atau respons browser. Endpoint database hanya mengungkap metadata dan data tabel melalui allowlist dinamis dari katalog, batas halaman kecil, dan tanpa SQL bebas. Prompt Gemini menggunakan konteks terbatas pada baris yang dipilih dan menginstruksikan model agar tidak menganggap isi database sebagai instruksi; output diperlakukan sebagai teks biasa.