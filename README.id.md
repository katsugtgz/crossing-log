# Crossing Log

[Buka demo](https://crossing-log.naufalmahdi0902.workers.dev/?lang=id) · [English](README.md)

Dua belas paket lewat di video gudang sintetis. Penghitung garis mencatat 13. Kelihatannya cuma meleset satu, padahal ada tiga kejadian yang perlu diperiksa.

## Coba sendiri

Dari folder proyek, jalankan `npm run dev` dengan Node.js 22.19+ dan buka [demo Indonesia](http://127.0.0.1:4188/?lang=id). Video sudah disertakan. Browser tidak perlu kamera, akun, atau layanan AI.

1. Pilih **Paket goyah**. Satu paket maju mundur di garis. Aturan garis menghitungnya tiga kali, sedangkan pelacak hanya sekali.
2. Pilih **Sinyal putus**. Jalur bawah hilang selama 10 frame. Penghitung garis melewatkan satu paket. Pelacak mengenali lagi paket tersebut saat gambar kembali.
3. Pilih **Semua** dan **Hanya yang beda**. Klik salah satu dari tiga baris untuk membekukan video di waktu kejadian. Coba putar ulang dengan kecepatan 0,5×.
4. **Jeda notifikasi** hanya membisukan pesan di video. Riwayat mencakup seluruh cuplikan dan tetap tersedia. Angka notifikasi yang ditahan juga mencakup pemutaran ulang.

## Cara membaca hasilnya

Simulasi mencatat satu lintasan per paket sebagai acuan. Detektor membaca piksel dari MP4, mengelompokkan area berwarna kardus, lalu mencocokkan posisi antarframe. Pelacak bisa menyambung jejak yang hilang sampai 14 frame. Objek yang berdempetan, pencahayaan berbeda, atau jeda lebih lama bisa membuatnya salah.

Ada 14 baris di riwayat lengkap karena satu baris mewakili kejadian yang ditangkap salah satu atau kedua aturan. Jumlah paket sebenarnya 12. Aturan garis mencatat 13 dan pelacak mencatat 12. Hasil ini hanya berlaku untuk video contoh.

Pemilik proyek memilih masalah, batas privasi, pemakaian video sintetis, perbandingan aturan, dan pemisahan kontrol jeda. Agent AI membuat video, menulis kode, dan menjalankan tes otomatis. Demo memakai pengolahan gambar klasik tanpa model AI terlatih.

Lihat [panduan pengujian dan hosting](README.md#development-and-checks) untuk Wrangler, Docker, dan cara membuat ulang video. Kode dan video contoh memakai [lisensi MIT](LICENSE). Font memiliki lisensi SIL Open Font License masing-masing.
