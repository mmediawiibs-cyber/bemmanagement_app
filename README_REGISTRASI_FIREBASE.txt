SISTEM AKUN FIREBASE BEM

Akun anggota dibuat secara massal oleh administrator melalui script scripts/provision-accounts.js atau callable provisionBemAccounts.
Password sementara untuk semua akun aktif: 123456.

Catatan penting: Firebase Authentication Email/Password mensyaratkan password minimal 6 karakter. Password 1234 tidak dapat digunakan pada metode autentikasi ini.

Setelah login pertama, anggota wajib mengganti password sebelum masuk dashboard. Password baru minimal 6 karakter.

Untuk mereset password seluruh akun aktif ke password sementara, jalankan kembali proses provisioning. Proses ini akan mengatur ulang password akun yang sudah ada dan menandai semua profil agar wajib mengganti password. Pastikan anggota diberi tahu sebelum menjalankannya.
