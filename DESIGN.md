# Surat suara DKM Al Abror

## Konteks dan arah visual
Tablet bersama untuk 30–50 jemaah. Satu tindakan utama, memilih ketua. Kesan yang dituju ramah, khidmat, jelas, dan setara. Inti visualnya **surat suara masjid**. Susunan tiga kolom bernomor mengikuti cara membaca surat suara Indonesia. Contoh Al Abror di folder Unduhan memberi acuan warna hijau dan emas. Bentuk khasnya lengkung mihrab bergaris emas di belakang setiap potret, dengan skala dan hiasan yang sama.

## Token CSS
| Peran | Nilai |
|---|---|
| Judul dan merek | Lora 600–700 |
| Nama dan kontrol | Plus Jakarta Sans 500–800 |
| Skala acuan | Rasio 1,25 dari 16 px, langkah 13, 16, 20, 25, 31, 39, 49 px |
| Kanvas, permukaan | oklch(98.6% .009 91), putih |
| Teks, sekunder, garis | oklch(31% .057 174), oklch(43% .031 174), oklch(85% .025 171) |
| Aksi dan sukses, kontras | oklch(43% .083 171), putih |
| Emas, peringatan, galat | oklch(79% .112 82), oklch(48% .092 74), oklch(43% .15 27) |
| Ritme | 4 px, sudut 12 dan 24 px, bayangan lembut ke bawah |
| Gerak | 160 ms ease-out, nonaktif saat pengguna membatasi animasi |

## Tata letak dan interaksi
Lambang masjid dan bantuan ada di bilah atas. Nama calon ditebalkan dan area sentuh mencakup seluruh kartu. Tiga kolom pada tablet, baris mendatar pada ponsel. Ikon garis, fokus jelas, status tertulis, dialog dengan tombol kembali dan kirim. Selama pengiriman, tombol terkunci. Layar terima kasih menghilangkan pilihan sebelum giliran berikutnya.

## Riwayat
1.0 — Rancangan surat suara tablet untuk periode 2027–2030.

## Audit visual
1.1 — Pemeriksaan Chromium mencakup tablet tegak dan mendatar, ponsel, serta dialog konfirmasi. Jarak vertikal diperpendek agar pilihan dan keterangan terlihat utuh pada tablet 1280 × 800. Judul ponsel memakai pemenggalan seimbang. Setelah selesai, fokus kembali ke judul agar tidak menandai calon terakhir. Ilustrasi sementara dapat diganti serentak melalui halaman pemasangan.

1.2 — Tiga foto dari panitia ditampilkan dalam bingkai lengkung yang sama. Posisi dan skala masing-masing foto disesuaikan lewat CSS dan dipertahankan pada dialog konfirmasi.

1.3 — Latar krem bermotif dan bingkai mihrab emas mengikuti contoh panitia. Ketiga potret memakai satu tekstur yang sama. Kontur SVG mengikuti siluet foto masing-masing, tanpa menggambar ulang wajah. Potret pengganti memakai bingkai umum.

1.4 — EMAS-02 menyertakan tiga potret WebP dengan latar dan bingkai yang telah dirender. Kartu dan dialog menggunakan berkas yang sama. Menu Cara Memilih menampilkan versi untuk memeriksa penerapan di tablet.

## Pengumuman pada monitor

Halaman untuk panitia dan jemaah ini terasa khidmat, meriah, dan mudah dibaca dari jauh. Inti visualnya **panggung hijau emas**. Latar hijau gelap meneruskan identitas surat suara. Lora untuk judul dan nama, Jakarta untuk hitungan dan kontrol. Emas terang menunjukkan giliran setiap potret di bawah lampion, lalu membentuk ornamen bintang yang mengelilingi angka hitung mundur. Ketiga calon mendapat waktu sorot yang sama. Hanya pemenang tunggal mendapat sepasang tangkai daun dan hujan kepingan emas. Status simulasi selalu terlihat pada latihan.

1.5 — EMAS-03. Uji monitor 1920 × 1080, 1366 × 768, tablet dan ponsel mencakup layar pembuka dan hasil. Lampion digeser ke tepi agar judul tetap jelas dan tinggi konten disesuaikan agar tidak bergulir. Mode gerak terbatas mempertahankan hitung mundur tanpa sorotan bergerak atau konfeti.
