BEM MANAGEMENT — KONFIGURASI FIREBASE

Aplikasi menggunakan Firebase Authentication (Email/Password), Cloud Firestore, Firebase Storage, dan Cloud Functions. Konfigurasi Firebase Web sudah berada di app.js. Konfigurasi web tersebut bukan service-account key.

PERSIAPAN
1. Pastikan Firebase project yang digunakan adalah mgbem-app.
2. Aktifkan Authentication > Sign-in method > Email/Password.
3. Siapkan koleksi Firestore members. ID dokumen harus sama dengan ID anggota yang dipakai aplikasi.
4. Data anggota aktif minimal memiliki nama/nama (field nama atau name), role, unitId, jabatan, dan status: "aktif".
5. Deploy Cloud Functions dan Firestore Rules dari folder proyek.

DEPLOY
- firebase use mgbem-app
- cd functions && npm install && cd ..
- firebase deploy --only functions,firestore:rules

PENTING
- Jangan gunakan rules pengujian yang mengizinkan semua pengguna membaca/menulis seluruh database.
- Periksa matriks akses Firestore sebelum produksi. Rules saat ini membatasi akses ke pengguna terautentikasi dan koleksi aplikasi yang diizinkan, tetapi hak tulis pada koleksi aplikasi belum dibatasi per-role.
- Jangan pernah menyimpan service-account JSON di folder website, repository, atau ZIP yang akan dibagikan.
- Data localStorage dari browser lama tidak otomatis dipindahkan ke Firestore.
