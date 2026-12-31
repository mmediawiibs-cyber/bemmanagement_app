BEM MANAGEMENT — REGISTRASI FIREBASE

ISI PAKET
- index.html, style.css, app.js: aplikasi utama; login memakai Firebase Email/Password.
- register.html: halaman registrasi terbuka; anggota memilih nama, memasukkan kode registrasi pribadi dan password.
- functions/: backend tepercaya untuk daftar nama, registrasi, persetujuan akun, dan perubahan role.
- firestore.rules: aturan dasar Firestore.

PENTING SEBELUM DIPAKAI
1. Jangan deploy hanya file HTML. Deploy seluruh folder aplikasi ke hosting yang sama.
2. Install Firebase CLI dan login dengan akun pemilik project.
3. Dari folder proyek, jalankan: firebase use mgbem-app
4. Jalankan: cd functions && npm install && cd ..
5. Jalankan: firebase deploy --only functions,firestore:rules
6. Di Firebase Console > Authentication > Sign-in method, aktifkan Email/Password. Anonymous tidak diperlukan untuk alur ini.
7. Pastikan Cloud Functions tersedia pada project dan billing/Blaze plan sudah diaktifkan bila diminta Firebase.

PENYIAPAN DATA ANGGOTA
- Dokumen anggota harus sudah ada di koleksi Firestore `members`, dengan Document ID sama dengan ID anggota yang dipakai aplikasi (contoh a-1).
- Minimal field: nama, role, unitId, status: "aktif", jabatan.
- Tambahkan `registrationCodeHash` untuk tiap anggota yang boleh mendaftar. Isinya SHA-256 dari kode pribadi yang dibagikan kepada anggota. Jangan simpan kode asli.
- Buat kode berbeda dan acak untuk setiap anggota. Jangan gunakan satu kode bersama.
- Jika dokumen anggota belum ada di Firestore, sinkronkan/masukkan daftar anggota terlebih dahulu.

CARA MEMBUAT HASH KODE
Di terminal Node.js jalankan:
node -e "console.log(require('crypto').createHash('sha256').update('KODE-ACAK-UNTUK-ANGGOTA').digest('hex'))"
Ganti teks KODE-ACAK-UNTUK-ANGGOTA dengan kode unik. Simpan hasil hash ke field registrationCodeHash pada dokumen anggota yang tepat. Kirim kode aslinya secara pribadi kepada anggota tersebut.

ALUR ANGGOTA
1. Buka /register.html
2. Pilih nama, masukkan kode pribadi, password minimal 8 karakter, lalu Daftar Akun.
3. Akun dibuat di Firebase Authentication dengan email internal otomatis: IDANGGOTA@bemstit.id. Anggota tidak perlu mengetahui email tersebut.
4. Profil dibuat dengan status pending_approval. Akun belum dapat masuk dashboard sampai disetujui.

PERSETUJUAN & ROLE
- Cloud Function `approveBemMember` tersedia untuk persetujuan akun oleh Super Admin/BPH.
- Cloud Function `changeBemMemberRole` tersedia untuk mengubah role dan mencatat log.
- Fungsi tersebut memeriksa custom claim role pada akun pemanggil. Sebelum digunakan, akun Super Admin pertama harus di-bootstrap oleh pemilik project melalui Admin SDK tepercaya; jangan mengatur custom claims dari browser.
- UI pengelolaan persetujuan dan perubahan role belum disambungkan ke halaman aplikasi dalam paket ini. Gunakan Firebase Admin SDK dari lingkungan tepercaya untuk bootstrap Super Admin pertama; setelah itu fungsi callable dapat dipakai oleh panel admin yang akan diintegrasikan.

KEAMANAN
- Kode pribadi adalah verifikasi bahwa nama memang diberikan kepada petugas tersebut. Link registrasi boleh dibagikan, tetapi kode tidak boleh dipublikasikan di grup umum.
- Jangan menaruh service account JSON atau private key di folder website atau GitHub.
- Firestore Rules bukan pengganti validasi backend. Functions memakai Admin SDK dan memvalidasi status anggota serta kode registrasi.
- Review rules sebelum produksi. Aturan data operasional di paket ini mengharuskan login, tetapi hak akses per koleksi masih perlu diperketat sesuai matriks role BEM.
- Jika password hilang, gunakan proses reset password yang aman; jangan minta anggota mengirim password kepada admin.
