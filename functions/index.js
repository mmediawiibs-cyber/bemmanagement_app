const {onCall, HttpsError} = require('firebase-functions/v2/https');
const {initializeApp} = require('firebase-admin/app');
const {getAuth} = require('firebase-admin/auth');
const {getFirestore, FieldValue} = require('firebase-admin/firestore');
const crypto = require('crypto');
initializeApp();
const db=getFirestore();
const REGION='asia-southeast2';
const hash=s=>crypto.createHash('sha256').update(String(s)).digest('hex');

exports.listRegistrableMembers=onCall({region:REGION},async()=>{
  const snap=await db.collection('members').where('status','==','aktif').get();
  const members=snap.docs.filter(d=>!d.data().authUid && d.data().accountStatus!=='aktif').map(d=>({id:d.id,name:d.data().nama||d.data().name||''})).filter(x=>x.name);
  return {members};
});

exports.registerBemMember=onCall({region:REGION},async(req)=>{
  const {memberId,code,password}=req.data||{};
  if(typeof memberId!=='string'||typeof code!=='string'||typeof password!=='string')throw new HttpsError('invalid-argument','Data registrasi tidak lengkap.');
  if(password.length<8)throw new HttpsError('invalid-argument','Password minimal 8 karakter.');
  const ref=db.collection('members').doc(memberId);
  const snap=await ref.get();
  if(!snap.exists)throw new HttpsError('not-found','Nama anggota tidak ditemukan.');
  const member=snap.data();
  if(member.status==='nonaktif'||member.accountStatus==='aktif'||member.authUid)throw new HttpsError('failed-precondition','Anggota ini tidak tersedia untuk registrasi.');
  if(!member.registrationCodeHash||hash(code)!==member.registrationCodeHash)throw new HttpsError('permission-denied','Kode registrasi salah atau sudah tidak berlaku.');
  const role=member.role||'anggota';
  const email=`${memberId}@bemstit.id`;
  let user;
  try{user=await getAuth().createUser({email,password,displayName:member.nama||member.name,disabled:false});}
  catch(e){if(e.code==='auth/email-already-exists')throw new HttpsError('already-exists','Akun untuk nama ini sudah pernah dibuat.');throw new HttpsError('internal','Firebase gagal membuat akun.');}
  try{
    await getAuth().setCustomUserClaims(user.uid,{memberId,role,unitId:member.unitId||''});
    await db.collection('userProfiles').doc(user.uid).set({uid:user.uid,memberId,name:member.nama||member.name,role,unitId:member.unitId||'',title:member.jabatan||'',status:'pending_approval',createdAt:FieldValue.serverTimestamp()});
    await ref.update({authUid:user.uid,accountStatus:'pending_approval',registrationCodeHash:FieldValue.delete(),registeredAt:FieldValue.serverTimestamp()});
    await db.collection('activityLogs').add({action:'account_registered',memberId,memberName:member.nama||member.name,role,uid:user.uid,at:FieldValue.serverTimestamp()});
    return {success:true};
  }catch(e){await getAuth().deleteUser(user.uid).catch(()=>{});throw new HttpsError('internal','Akun dibuat tetapi penyimpanan profil gagal. Silakan hubungi administrator.');}
});

exports.approveBemMember=onCall({region:REGION},async(req)=>{
  if(!req.auth)throw new HttpsError('unauthenticated','Login diperlukan.');
  const caller=req.auth.token;
  if(!['super_admin','bph','ketua_bem'].includes(caller.role))throw new HttpsError('permission-denied','Hanya Super Admin atau BPH yang dapat menyetujui akun.');
  const {uid}=req.data||{};if(typeof uid!=='string')throw new HttpsError('invalid-argument','UID tidak valid.');
  const ref=db.collection('userProfiles').doc(uid);const snap=await ref.get();if(!snap.exists)throw new HttpsError('not-found','Profil tidak ditemukan.');
  await ref.update({status:'aktif',approvedAt:FieldValue.serverTimestamp(),approvedBy:req.auth.uid});
  await db.collection('activityLogs').add({action:'account_approved',targetUid:uid,byUid:req.auth.uid,byRole:caller.role,at:FieldValue.serverTimestamp()});
  return {success:true};
});

exports.changeBemMemberRole=onCall({region:REGION},async(req)=>{
  if(!req.auth)throw new HttpsError('unauthenticated','Login diperlukan.');
  const caller=req.auth.token;if(!['super_admin','bph','ketua_bem'].includes(caller.role))throw new HttpsError('permission-denied','Hanya Super Admin atau BPH yang dapat mengubah role.');
  const {uid,newRole}=req.data||{};const allowed=['super_admin','ketua_bem','bendahara','sekretaris','kadiv','anggota'];
  if(typeof uid!=='string'||!allowed.includes(newRole))throw new HttpsError('invalid-argument','Data role tidak valid.');
  const authUser=await getAuth().getUser(uid);const oldRole=authUser.customClaims?.role||'anggota';
  if(caller.role!=='super_admin'&&newRole==='super_admin')throw new HttpsError('permission-denied','BPH tidak dapat memberikan role Super Admin.');
  await getAuth().setCustomUserClaims(uid,{...(authUser.customClaims||{}),role:newRole});
  const profileRef=db.collection('userProfiles').doc(uid);await profileRef.update({role:newRole,roleUpdatedAt:FieldValue.serverTimestamp(),roleUpdatedBy:req.auth.uid});
  const memberRef=db.collection('members').doc(authUser.customClaims?.memberId||'');if(authUser.customClaims?.memberId)await memberRef.update({role:newRole});
  await db.collection('activityLogs').add({action:'role_changed',targetUid:uid,oldRole,newRole,byUid:req.auth.uid,byRole:caller.role,at:FieldValue.serverTimestamp()});
  return {success:true,oldRole,newRole};
});
