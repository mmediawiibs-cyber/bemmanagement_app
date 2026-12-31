BEM MANAGEMENT — FIREBASE + ROLE SELECTOR

Login tetap seperti yang diminta: hanya memilih role (BPH, Kadiv, Anggota, Super Admin), tanpa email dan password.
Firebase Anonymous Authentication dipakai diam-diam sebagai identitas teknis agar Firestore Rules dapat mensyaratkan request.auth != null. Role yang dipilih dicatat pada log aktivitas, tetapi tidak menjadi bukti identitas orang.

LANGKAH AKTIVASI
1. Firebase Console > Authentication > Sign-in method > aktifkan Anonymous.
2. Firebase Console > Firestore Database > Rules: salin rules dari FIREBASE_RULES_TESTING.txt untuk uji coba.
3. Jika mengunggah bukti transaksi ke Storage, salin Storage Rules dari file yang sama ke Firebase Storage > Rules.
4. Deploy tiga file aplikasi (index.html, style.css, app.js) ke GitHub/Vercel.
5. Buka aplikasi, pilih role, lalu buat satu data uji (misalnya proker). Periksa Firestore > Data: koleksi prokers harus berisi dokumen baru. Koleksi activityLogs merekam login, write, dan delete.

CATATAN
- Firebase config terpasang untuk project mgbem-app.
- Data yang sudah tersimpan di localStorage browser lama tidak otomatis dipindahkan ke Firestore.
- Jika muncul permission-denied, cek Anonymous Auth dan Firestore Rules.
- Rules pengujian ini TIDAK AMAN untuk produksi. Pengunjung dapat membuat sesi anonymous dan mengakses database. Role selector tidak dapat mengamankan data dari manipulasi browser.
