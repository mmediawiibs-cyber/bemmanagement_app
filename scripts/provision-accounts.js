const {initializeApp, applicationDefault} = require('firebase-admin/app');
const {getAuth} = require('firebase-admin/auth');
const {getFirestore, FieldValue} = require('firebase-admin/firestore');

const PROJECT_ID = 'mgbem-app';
const TEMP_PASSWORD = '123456';
initializeApp({credential: applicationDefault(), projectId: PROJECT_ID});
const auth = getAuth();
const db = getFirestore();

(async () => {
  const snap = await db.collection('members').where('status', '==', 'aktif').get();
  let created = 0, skipped = 0, failed = 0;
  for (const doc of snap.docs) {
    const member = doc.data();
    const memberId = doc.id;
    const name = member.nama || member.name || memberId;
    const email = `${memberId}@bemstit.id`;
    try {
      let user;
      try {
        user = await auth.getUserByEmail(email);
        await auth.updateUser(user.uid, {password: TEMP_PASSWORD, displayName: name, disabled: false});
        console.log(`RESET ${name} (${email})`);
      } catch (error) {
        if (error.code !== 'auth/user-not-found') throw error;
        user = await auth.createUser({email, password: TEMP_PASSWORD, displayName: name, disabled: false});
        created++;
        console.log(`CREATED ${name} (${email})`);
      }
      const role = member.role || 'anggota';
      await auth.setCustomUserClaims(user.uid, {memberId, role, unitId: member.unitId || ''});
      await db.collection('userProfiles').doc(user.uid).set({
        uid: user.uid, memberId, name, role, unitId: member.unitId || '', title: member.jabatan || '',
        status: 'aktif', mustChangePassword: true, updatedAt: FieldValue.serverTimestamp(),
        createdBy: 'bulk-provision-script'
      }, {merge: true});
      await doc.ref.update({authUid: user.uid, accountStatus: 'aktif', accountCreatedAt: FieldValue.serverTimestamp()});
      await db.collection('activityLogs').add({action: 'account_password_reset', memberId, memberName: name, role, uid: user.uid, at: FieldValue.serverTimestamp()});
      skipped += 0;
    } catch (error) {
      failed++;
      console.error(`FAILED ${name} (${memberId}): ${error.message}`);
    }
  }
  console.log(`\nSelesai. Dibuat: ${created}; dilewati: ${skipped}; gagal: ${failed}.`);
  console.log(`Password sementara untuk semua akun aktif: ${TEMP_PASSWORD}`);
  process.exitCode = failed ? 1 : 0;
})().catch(error => { console.error(error); process.exit(1); });
