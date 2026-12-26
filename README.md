# Pemilihan Ketua DKM Al Abror 2027–2031

Aplikasi untuk 30–50 pemilih bergiliran memakai tablet panitia. Pemilih menyentuh salah satu calon, meninjau nama, lalu menyentuh **Kirim suara**. Tidak ada isian, kode, atau akun pemilih. Layar terima kasih menutup sendiri setelah lima detik. Pilihan yang belum dikirim dibersihkan setelah 90 detik.

## Mulai di komputer panitia

1. Buka [simulasi](dist/Index.html) di browser untuk mencoba alur tanpa menyimpan suara.
2. Buka [pemasangan](dist/Pasang.html). Paket panitia sudah memuat foto M Arfan Dady, Ahmad Husen, dan Anis Alamsyah. Periksa urutan lewat **Coba simulasi** lalu pilih **Salin kode aplikasi**. Kolom unggah hanya diperlukan jika ingin mengganti foto. File [Code.gs](dist/Code.gs) sudah memuat ketiga foto.
3. Buka [Google Sheets panitia](https://docs.google.com/spreadsheets/d/1TwwNx9esIOPWibfxSe55H60Fgkvio8SagnNzKV-Wxpw/edit?usp=drivesdk). Untuk latihan, buat salinan baru saat rekap masih kosong. Lakukan langkah berikut pada salinan itu dahulu. Gunakan spreadsheet asli untuk pemilihan setelah pengujian selesai.
4. Dari spreadsheet, buka **Ekstensi → Apps Script**. Ganti isi Code.gs dengan seluruh kode yang disalin. Simpan dan jalankan fungsi **siapkan_** di editor dengan akun panitia. Periksa permintaan izin. Fungsi ini menautkan spreadsheet aktif ke aplikasi. Tidak perlu menambahkan berkas HTML atau mengaktifkan layanan tambahan.
5. Ikuti [panduan penerapan Google Apps Script](https://developers.google.com/apps-script/guides/web). Pilih **Deploy → New deployment → Web app**, jalankan sebagai **Me**, batasi akses ke **Only myself** lalu **Deploy**. Tablet perlu masuk ke akun panitia yang sama sebelum digunakan. Gunakan alamat **/exec** dari penerapan tersebut. Jaga tablet dalam mode kios dan batasi akses ke akun serta rekap.
6. Saat mengganti foto setelah penerapan, salin ulang kode dari halaman pemasangan, simpan pada proyek yang sama dan perbarui melalui **Deploy → Manage deployments → Edit → New version → Deploy**. Muat ulang tablet sebelum membuka pemilihan.

## Panel Panitia dan pemilihan ulang • EMAS-05

**Latihan tanpa spreadsheet.** Buka [Panitia.html](dist/Panitia.html). Dua calon memperoleh 20 suara dari total 45. Tekan **Mulai Putaran Kedua → Lanjutkan**, gunakan **+1 suara** untuk mencoba hasil baru, lalu tekan **Tutup Pemilihan** dan konfirmasikan. Simulasi hanya berjalan di halaman ini. Muat ulang untuk mengembalikan contoh awal.

### Pemasangan pada proyek yang sudah berjalan

1. Di Apps Script, buka **Setelan proyek → Properti skrip** dan tambahkan `KODE_PANITIA` dengan kata sandi panjang dan unik. Simpan `SHEET_ID` yang sudah ada. Jangan mencantumkan kode di URL atau berkas HTML. Kode hanya diminta di panel. Akses deployment tetap **Only myself**.
2. Salin kode dari [Pasang.html](dist/Pasang.html), ganti isi Code.gs pada proyek yang sama, simpan dan pilih **Deploy → Manage deployments → Edit → New version → Deploy**. Gunakan hanya deployment terbaru untuk semua perangkat. Tutup tab aplikasi versi lama. Periksa tulisan **EMAS-05** di Cara Memilih.
3. Tambahkan `?halaman=panitia` setelah `/exec` untuk masuk dari perangkat panitia. Tablet memakai `/exec` dan layar pengumuman memakai `/exec?halaman=pengumuman`. Hindari membuka panel atau spreadsheet di tablet pemilih. Tekan **Kunci panel** setelah selesai.

### Jika suara terbanyak sama

1. Selesaikan seluruh kiriman termasuk yang tertunda. Tekan **Perbarui data** (ikon panah melingkar) lalu **Tutup Pemilihan** di panel, atau pilih **TUTUP** pada Rekap!B4 dan perbarui panel. Cocokkan total dengan jumlah pemilih. Saat dibuka, panel hanya menampilkan total dan daftar calon.
2. Jika hasil tertinggi seri dan tata tertib mengizinkan pemilihan ulang, periksa nama dan nomor calon di panel. Tekan **Mulai Putaran Kedua** lalu **Lanjutkan**. Jangan menyunting spreadsheet selama pergantian putaran.
3. Aplikasi membuat **Pengaturan** untuk mencatat putaran dan nomor calon aktif. **Arsip Putaran 1** menyimpan salinan tetap seluruh surat suara dan perolehan setiap calon. Setelah verifikasi, aplikasi membersihkan hanya data aktif di Suara!A4:C, memeriksa Rekap!D4 bernilai nol, lalu membuka putaran baru. **Total Suara Pemilih** mengikuti Rekap!D4. Jangan mengganti nama, menghapus, atau mengedit tab pengaturan dan arsip. Batasi akses arsip seperti tab Suara.
4. Periksa nomor putaran, total nol di monitor dan nomor calon yang lolos sebelum memulai. Tablet yang sedang tidak dipakai memeriksa putaran setiap 20 detik. Muat ulang tablet dan layar pengumuman untuk langsung menampilkan daftar terbaru. Server menolak kiriman dari putaran sebelumnya. Semua pemilih yang berhak mendapat giliran baru sesuai tata tertib panitia.
5. Ulangi penutupan dan pengumuman. Jika seri kembali, gunakan **Mulai Putaran Ketiga** dan seterusnya. Tidak perlu deploy lagi tiap putaran. Jika tiga calon sama-sama tertinggi, ketiganya ikut kembali. Jika sudah ada pemenang tunggal, tidak tersedia tombol pemilihan ulang.

**Jika koneksi terputus**, perbarui panel dan periksa putaran aktif sebelum bertindak lagi. Saat tahap PINDAH, kiriman dan pengumuman diblokir. Pilih **Lanjutkan Pergantian** untuk memeriksa arsip kembali. Jika putaran baru sudah dibuat namun masih ditutup dengan nol suara, gunakan **Buka Pemilihan**. Bila ada pesan ketidakcocokan, periksa data dan rumus bersama pengelola spreadsheet. Jangan mengosongkan tab secara manual.

## Jika rekap belum terhubung

Galat “Argumen tidak valid: id” saat mengirim suara dapat terjadi jika properti skrip `SHEET_ID` belum diisi. Buka proyek yang menerbitkan URL aplikasi. Untuk proyek yang terikat pada spreadsheet rekap, jalankan `siapkan_` dari editor. Jika proyek berdiri sendiri, buka **Setelan proyek → Properti skrip** dan tambahkan atau perbarui `SHEET_ID`. Gunakan bagian URL di antara `/d/` dan `/edit` dari spreadsheet tujuan. Salinan latihan memiliki ID tersendiri.

Perubahan properti berlaku pada proyek yang sama tanpa menyalin ulang kode. Versi baru juga memiliki fungsi `cekKoneksi_` untuk memeriksa tautan dan status pemilihan dari editor tanpa menulis suara. Jika memperbarui kode, terbitkan versi baru melalui **Deploy → Manage deployments**.

## Latihan dan pelaksanaan

- Status awal **Rekap!B4** adalah **TUTUP**. Pastikan pengiriman saat ditutup tidak menambah suara. Ubah menjadi **BUKA** untuk memulai. Uji setiap calon sekali pada salinan. Periksa total 3 di D4, 1 di tiap sel C7:C9, dan masing-masing sekitar 33,3% di D7:D9.
- Pada hari pemilihan, periksa nama dan foto, pastikan total awal nol serta tulisan “Mode simulasi” tidak ada. Pastikan tablet terhubung ke internet. Gunakan daftar hadir terpisah dan atur giliran. Tanpa pemeriksaan identitas, aplikasi tidak dapat mencegah orang yang sama memilih lagi pada giliran baru.
- Setiap baris tab **Suara** menyimpan ID acak, nomor calon dan nama calon. Rekap menghitung hasil dari nomor calon. Jangan mengurutkan atau mengubah data dan rumus. Batasi akses editor karena urutan dan riwayat perubahan dapat mengungkap pilihan jika dicocokkan dengan urutan kehadiran.
- Jika koneksi bermasalah, pertahankan layar itu dan tekan **Kirim ulang**. Server memeriksa ID yang sama sebelum menambah baris. Jangan memulai giliran baru saat kiriman belum jelas. Jika peramban mengizinkan penyimpanan sesi, memuat ulang tab akan memeriksa ID tertunda. Jika tidak, minta panitia memeriksa perubahan jumlah suara sebelum mencoba lagi.
- Tunggu konfirmasi terakhir, pilih **TUTUP**, lalu cocokkan D4 dengan jumlah pemilih. Jangan gunakan alamat latihan untuk pemilihan resmi.

## Pengumuman di monitor • EMAS-05

Efek suara aktif saat halaman dibuka dan baru terdengar setelah hasil diperiksa. Coba simulasi dengan pengeras suara yang akan dipakai di acara. Ikon pengeras suara di kanan atas bisa mematikan atau mengaktifkan audio kapan saja. Ketukan mengikuti sorotan calon, lalu tabuhan mengikuti angka 5–1. Tepuk tangan hanya diputar jika ada satu pemenang. Efek dari Sound sudah dipotong, disesuaikan volumenya, dan disertakan dalam aplikasi. Surat suara tetap senyap.

1. Untuk latihan, buka [Pengumuman.html](dist/Pengumuman.html) atau [video simulasi](dist/Simulasi-Pengumuman.mp4). Nama pemenang dan angka pada simulasi hanyalah contoh. Kode resmi mengambil hasil dari spreadsheet.
2. Untuk memperbarui versi sebelumnya, buka [Pasang.html](dist/Pasang.html), pilih **Salin kode aplikasi** dan ganti isi Code.gs di proyek yang sama. Simpan dan pilih **Deploy → Manage deployments → Edit → New version → Deploy**. Pastikan versi di menu Cara Memilih sudah EMAS-05. Pengaturan SHEET_ID tetap berlaku pada proyek yang sama.
3. Alamat tablet tetap berakhir dengan `/exec`. Buka alamat yang sama di monitor dengan tambahan `?halaman=pengumuman` sehingga berakhir dengan `/exec?halaman=pengumuman`. Akses mengikuti izin deployment. Tetap gunakan **Only myself** dengan akun panitia. Tidak ada tombol pengumuman pada surat suara.
4. Tunggu semua kiriman selesai, atur **Rekap!B4** ke **TUTUP**, lalu periksa jumlah suara. Tekan **Mulai Pengumuman** di monitor. Jangan ubah status atau data hingga pengumuman selesai. Hasil diambil saat tombol ditekan dan tidak berubah selama animasi.
5. Calon yang mengikuti putaran aktif disorot bergantian. Setelah hitung mundur 5–1, layar menampilkan nama, foto, suara terbanyak, total suara masuk dan persentase. Hasil seri menampilkan semua calon dengan perolehan tertinggi tanpa memilih pemenang. **Kembali ke awal** hanya mengembalikan tampilan. Menekan mulai lagi akan membaca ulang hasil.

Jika ada perbedaan, periksa tab Suara mulai baris 4 untuk ID ganda, nomor calon, serta kecocokan nama. Periksa pula rumus di Rekap!C7:C9 dan D4. Halaman pengumuman tidak menulis data apa pun. Untuk latihan dengan suara asli yang disimulasikan panitia, gunakan salinan spreadsheet dan deployment latihan.

## Pengembangan

Gunakan Node.js 22 atau lebih baru. Jalankan `npm ci` dan `npm run dev`. Buka [simulasi lokal](http://localhost:5173) atau [pemasangan lokal](http://localhost:5173/pasang). Jalankan ulang `npm run build` setelah menyunting berkas sumber. Setiap keluaran di dist berdiri sendiri. Alternatif memasukkan foto saat build adalah menempatkan tiga berkas bernama 1.jpg, 2.jpg, 3.jpg di photos (PNG dan WebP juga didukung). Lindungi hasil build yang memuat foto asli.

- `src/index.html`, `src/style.css` dan `src/app.js` membentuk surat suara. `src/announcement.*` membentuk [pengumuman lokal](http://localhost:5173/pengumuman). Keduanya memakai `src/common.js`. `src/server.gs` memakai kunci skrip yang sama untuk pengiriman dan pembacaan hasil. Satu aplikasi resmi harus menggunakan satu proyek Apps Script.
- `npm test` menjalankan pengujian Chromium dan simulasi layanan Google. Atur variabel CHROMIUM jika lokasi peramban berbeda dari /usr/bin/chromium. Pengujian ini tidak mengirim data ke Google.
- [Catatan ilustrasi](assets/ilustrasi.md) memuat prompt ImageGen. Lora dan Plus Jakarta Sans disertakan bersama lisensi masing-masing di HTML.

## Foto bawaan

Paket ini memakai tiga gambar di photos/2027-2031/framed yang sudah berisi latar krem dan bingkai emas. Untuk membuat ulang potret dari tiga sumber yang sama, gunakan `node scripts/render-portraits.js` dengan Chromium dan ImageMagick, lalu jalankan `npm run build`. Kontur di scripts/portrait.html khusus untuk foto asli. Jika memilih foto pengganti, siapkan latar foto tersebut sebelum mengunggahnya.
