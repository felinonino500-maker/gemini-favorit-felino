# Gemini Neon Dashboard

Dashboard Go berbahasa Indonesia untuk membaca skema dan baris tabel dari PostgreSQL Neon, lalu mengajukan pertanyaan ke Gemini berdasarkan contoh baris terpilih.

## Konfigurasi

Atur secret `NEON_DATABASE_URL` dengan connection string branch default `main` dari proyek Neon `odoo-db`, serta `GEMINI_API_KEY` dengan API key Gemini. Nilai secret dikelola melalui secret environment proyek, bukan file `.env` dan tidak dikirim ke browser. Opsional: `GEMINI_MODEL` (default `gemini-2.5-flash`) dan `PORT` (default `3000`). File `.env.example` hanya berisi nama variabel placeholder.

## Menjalankan lokal

```sh
go mod download
go run .
```

Buka `http://localhost:3000`. Endpoint health: `/healthz`. API: `/api/tables`, `/api/table?schema=public&table=nama_tabel&limit=50`, dan `POST /api/ask` dengan JSON `{"schema":"public","table":"nama_tabel","question":"Ringkas data ini"}`.

## Privasi dan keamanan

Database diakses melalui transaksi read-only. Aplikasi hanya mengizinkan nama tabel yang terdaftar pada `information_schema`, mengutip identifier SQL, membatasi tabel sampai 200 objek dan pembacaan sampai 100 baris. Gemini menerima pertanyaan dan maksimum 25 baris sampel dari tabel yang sedang dipilih. Isi database diperlakukan sebagai data tidak tepercaya, bukan instruksi. Jawaban model ditampilkan sebagai teks biasa.
