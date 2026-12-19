const db = require('../config/db');
const one = async (sql, p) => (await db.query(sql, p)).rows[0] || null;
module.exports = {
  findById: id => one('select * from users where id=$1', [id]),
  findByEmail: email => one('select * from users where email=$1', [email.toLowerCase()]),
  create: (email, hash, deviceId, verified = false) => one('insert into users(email,password_hash,device_id,email_verified) values($1,$2,$3,$4) on conflict do nothing returning *', [email.toLowerCase(), hash, deviceId, verified]),
  setPassword: (id, hash) => db.query('update users set password_hash=$1 where id=$2', [hash, id]),
  setDevice: (id, deviceId) => one('update users set device_id=$1 where id=$2 returning *', [deviceId, id]),
  saveGoogle: (id, tokenEnc, sheetId) => db.query('update users set google_token_enc=$1, sheet_id=$2 where id=$3', [tokenEnc, sheetId, id]),
  setVerification: (id, codeHash, expires) => db.query('update users set verify_code_hash=$1, verify_expires=$2, verify_sent_at=now(), verify_attempts=0 where id=$3', [codeHash, expires, id]),
  addAttempt: id => db.query('update users set verify_attempts=verify_attempts+1 where id=$1', [id]),
  markVerified: id => db.query('update users set email_verified=true, verify_code_hash=null, verify_expires=null where id=$1', [id]),
  // Google proved who owns the email, so a password set before verification is discarded
  verifyViaGoogle: id => db.query('update users set email_verified=true, password_hash=null, verify_code_hash=null, verify_expires=null where id=$1', [id]),
};
