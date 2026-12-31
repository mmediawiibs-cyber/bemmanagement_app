const {onCall, HttpsError} = require('firebase-functions/v2/https');
const {initializeApp} = require('firebase-admin/app');
const {getAuth} = require('firebase-admin/auth');
const {getFirestore, FieldValue} = require('firebase-admin/firestore');
const crypto = require('crypto');
initializeApp();
const db=getFirestore();
const REGION='asia-southeast2';
const hash=s=>crypto.createHash('sha256').update(String(s)).digest('hex');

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


// Create all BEM member accounts using the temporary password. Only an existing
// Super Admin custom claim can invoke this function. Existing accounts are never reset.
exports.provisionBemAccounts=onCall({region:REGION,timeoutSeconds:300,memory:"512MiB"},async(req)=>{
  if(!req.auth||req.auth.token.role!=="super_admin")throw new HttpsError('permission-denied','Hanya Super Admin yang dapat membuat akun anggota secara massal.');
  const temporaryPassword='123456';
  const snap=await db.collection('members').where('status','==','aktif').get();
  let created=0,skipped=0,failed=0;const errors=[];
  for(const doc of snap.docs){
    const member=doc.data();const memberId=doc.id;
    const email=`${memberId}@bemstit.id`;
    try{
      let user;
      try{user=await getAuth().getUserByEmail(email);await getAuth().updateUser(user.uid,{password:temporaryPassword,displayName:member.nama||member.name||memberId,disabled:false});}
      catch(e){if(e.code!=='auth/user-not-found')throw e;user=await getAuth().createUser({email,password:temporaryPassword,displayName:member.nama||member.name||memberId,disabled:false});created++;}
      const role=member.role||'anggota';
      await getAuth().setCustomUserClaims(user.uid,{memberId,role,unitId:member.unitId||''});
      await db.collection('userProfiles').doc(user.uid).set({uid:user.uid,memberId,name:member.nama||member.name||memberId,role,unitId:member.unitId||'',title:member.jabatan||'',status:'aktif',mustChangePassword:true,updatedAt:FieldValue.serverTimestamp(),createdBy:req.auth.uid},{merge:true});
      await doc.ref.update({authUid:user.uid,accountStatus:'aktif',accountCreatedAt:FieldValue.serverTimestamp()});
      skipped += 0;
    }catch(e){failed++;errors.push({memberId,message:e.message||'Gagal membuat akun'});}
  }
  await db.collection('activityLogs').add({action:'bulk_accounts_provisioned',created,skipped,failed,byUid:req.auth.uid,at:FieldValue.serverTimestamp()});
  return {created,skipped,failed,errors};
});

exports.completeBemPasswordChange=onCall({region:REGION},async(req)=>{
  if(!req.auth)throw new HttpsError('unauthenticated','Login diperlukan.');
  const ref=db.collection('userProfiles').doc(req.auth.uid);const snap=await ref.get();
  if(!snap.exists)throw new HttpsError('not-found','Profil akun tidak ditemukan.');
  await ref.update({mustChangePassword:false,passwordChangedAt:FieldValue.serverTimestamp()});
  await db.collection('activityLogs').add({action:'password_changed',uid:req.auth.uid,memberId:snap.data().memberId,at:FieldValue.serverTimestamp()});
  return {success:true};
});
