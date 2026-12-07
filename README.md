# Gemini Neon Dashboard

Dashboard Go berbahasa Indonesia untuk membaca skema dan baris tabel dari PostgreSQL Neon, lalu mengajukan pertanyaan ke Gemini berdasarkan contoh baris terpilih.

Pada layar kecil, navigasi tersedia lewat tombol hamburger yang membuka sidebar geser; tutup dengan backdrop, tautan menu, tombol hamburger, atau Escape.

## Pengaturan Gemini

Di panel **Pengaturan Gemini**, masukkan API key untuk menyimpannya di `localStorage` browser ini; tautan **Ambil Gemini API key** membuka Google AI Studio. Lalu pilih model. Tombol **Cek koneksi** memverifikasi akses Gemini sekaligus memuat daftar model yang mendukung `generateContent`; **↻ Model** dapat dipakai untuk memuat ulang daftar tersebut. Pemeriksaan hanya meminta daftar model, bukan membuat teks. Jika key lokal tersedia, browser memeriksa Gemini langsung memakai key tersebut. Jika tidak, backend memeriksa menggunakan `GEMINI_API_KEY` server tanpa mengekspos key itu ke browser. Pilihan model disimpan di `localStorage`. Penyimpanan browser tidak terenkripsi; siapa pun atau ekstensi yang mengakses profil browser dapat membaca key tersebut. Saat bertanya, hingga 25 baris contoh data yang dipilih dikirim ke Google.

## Pemberitahuan kunjungan Discord

Saat dashboard dibuka, browser memanggil `POST /api/visit`. Backend mengirim ke Discord hanya event tetap `page_view`, waktu UTC dari server, dan path `/`. Request browser diabaikan; IP pengunjung, identitas, user-agent/fingerprint browser, referrer, pertanyaan, key, dan isi Neon tidak disertakan ke payload webhook. URL webhook disimpan hanya sebagai secret server `DISCORD_VISIT_WEBHOOK` dan tidak ditaruh di source atau log; header User-Agent dan redirect keluar dinonaktifkan. URL harus berupa HTTPS `discord.com/api/webhooks/...`. Untuk setup lokal, isi `DISCORD_VISIT_WEBHOOK` melalui environment yang aman. Tanpa secret, endpoint menjadi no-op.

## Menjalankan lokal

```sh
go mod download
go run .
```

Buka `http://localhost:3000`. Backend memerlukan `NEON_DATABASE_URL` untuk database. Opsional: `GEMINI_API_KEY` (fallback server), `GEMINI_MODEL` (default `gemini-2.5-flash`), `DISCORD_VISIT_WEBHOOK` (event kunjungan demo) dan `PORT` (default `3000`). Jangan commit file `.env`; `.env.example` hanya berisi nama variabel tanpa nilai.

Endpoint health: `/healthz`. API: `/api/tables`, `/api/table?schema=public&table=nama_tabel&limit=50`, `GET /api/gemini/models` untuk cek koneksi/memuat model dengan key server, `POST /api/visit` untuk notifikasi minimal, dan `POST /api/ask` dengan JSON `{"schema":"public","table":"nama_tabel","question":"Ringkas data ini","model":"gemini-2.5-flash"}`.

## Privasi dan keamanan

Database diakses melalui transaksi read-only. Aplikasi hanya mengizinkan nama tabel yang terdaftar pada `information_schema`, mengutip identifier SQL, membatasi tabel sampai 200 objek dan pembacaan sampai 100 baris. Gemini menerima pertanyaan dan maksimum 25 baris sampel dari tabel yang sedang dipilih. Isi database diperlakukan sebagai data tidak tepercaya, bukan instruksi. Jawaban model ditampilkan sebagai teks biasa. Pada situs privat, API dilindungi gateway Webdev; panggilan browser langsung ke Gemini memakai key lokal yang disimpan dalam profil browser. Webhook Discord hanya menerima event kunjungan minimal yang dijelaskan di atas; tokennya hanya berada di secret backend.
