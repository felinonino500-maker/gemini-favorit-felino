# Gemini Neon Dashboard

Dashboard Go berbahasa Indonesia untuk membaca skema dan baris tabel dari PostgreSQL Neon, lalu mengajukan pertanyaan ke Gemini berdasarkan contoh baris terpilih.

## Pengaturan Gemini

Di panel **Pengaturan Gemini**, masukkan API key untuk menyimpannya di `localStorage` browser ini, lalu pilih model. Tombol **↻ Model** mengambil daftar model yang mendukung `generateContent` dari Gemini dengan key yang tersimpan. Pilihan model juga disimpan di `localStorage`. Penyimpanan browser tidak terenkripsi; siapa pun atau ekstensi yang mengakses profil browser dapat membaca key tersebut. Saat key lokal tersedia, browser memanggil Google Gemini secara langsung. Pertanyaan dan hingga 25 baris contoh data yang dipilih dikirim ke Google. Jika key lokal tidak disimpan, backend dapat memakai `GEMINI_API_KEY` yang telah dikonfigurasi pada server.

## Menjalankan lokal

```sh
go mod download
go run .
```

Buka `http://localhost:3000`. Backend memerlukan `NEON_DATABASE_URL` untuk database. Opsional: `GEMINI_API_KEY` (fallback server), `GEMINI_MODEL` (default `gemini-2.5-flash`) dan `PORT` (default `3000`). Jangan commit file `.env`; `.env.example` hanya berisi nama variabel tanpa nilai.

Endpoint health: `/healthz`. API: `/api/tables`, `/api/table?schema=public&table=nama_tabel&limit=50`, dan `POST /api/ask` dengan JSON `{"schema":"public","table":"nama_tabel","question":"Ringkas data ini","model":"gemini-2.5-flash"}`.

## Privasi dan keamanan

Database diakses melalui transaksi read-only. Aplikasi hanya mengizinkan nama tabel yang terdaftar pada `information_schema`, mengutip identifier SQL, membatasi tabel sampai 200 objek dan pembacaan sampai 100 baris. Gemini menerima pertanyaan dan maksimum 25 baris sampel dari tabel yang sedang dipilih. Isi database diperlakukan sebagai data tidak tepercaya, bukan instruksi. Jawaban model ditampilkan sebagai teks biasa. Pada situs privat, API dilindungi gateway Webdev; panggilan browser langsung ke Gemini memakai key lokal yang disimpan dalam profil browser.
