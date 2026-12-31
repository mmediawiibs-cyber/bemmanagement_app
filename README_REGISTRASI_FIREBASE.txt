BEM MANAGEMENT — PEMBUATAN AKUN PETUGAS SECARA MASSAL

ALUR AKUN
- Administrator membuat akun Firebase Authentication dari data anggota aktif pada koleksi Firestore members.
- Email internal dibentuk otomatis: <documentId>@bemstit.id. Petugas cukup memilih nama pada halaman login dan memasukkan password.
- Password sementara akun baru: BEM12345.
- Pada login pertama, aplikasi mewajibkan anggota mengganti password menjadi minimal 8 karakter sebelum dashboard dibuka.
- Password dikelola Firebase Authentication dan tidak disimpan di Firestore atau kode aplikasi.
- Role, unit, dan jabatan berasal dari data anggota yang disiapkan administrator.

MEMBUAT AKUN MASSAL
1. Pastikan project Firebase aktif adalah mgbem-app dan koleksi members sudah berisi data anggota yang benar.
2. Setiap anggota yang akan dibuatkan akun harus memiliki status: "aktif". Pastikan ID dokumen anggota unik dan benar.
3. Buat service-account key dari Firebase Console > Project settings > Service accounts. Simpan di lokasi aman di luar folder proyek/repository.
4. Buka terminal pada folder proyek, lalu jalankan: cd functions && npm install && cd ..
5. PowerShell: $env:GOOGLE_APPLICATION_CREDENTIALS="C:\lokasi-aman\service-account.json"
6. Jalankan dari root proyek: node scripts/provision-accounts.js
7. Script hanya membuat akun yang belum ada. Akun yang sudah ada tidak di-reset passwordnya.
8. Bagikan password sementara kepada masing-masing petugas secara pribadi.

LOGIN PERTAMA
- Pilih nama pada halaman login.
- Masukkan password sementara BEM12345.
- Buat password baru minimal 8 karakter.

KEAMANAN
- Service-account key memiliki hak administratif. Jangan unggah atau kirimkan file tersebut.
- Password sementara sama untuk semua akun baru; bagikan secara pribadi dan minta petugas segera menggantinya.
- Role tidak dipilih oleh anggota. Perubahan role dilakukan melalui backend tepercaya oleh Super Admin/BPH.
- Firestore Rules saat ini mensyaratkan autentikasi, tetapi hak tulis pada koleksi aplikasi belum dibatasi per-role. Tinjau dan perketat sebelum penggunaan produksi.
