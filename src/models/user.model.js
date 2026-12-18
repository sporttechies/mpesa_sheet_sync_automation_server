const db = require('../config/db');
const one = async (sql, p) => (await db.query(sql, p)).rows[0] || null;
module.exports = {
  findById: id => one('select * from users where id=$1', [id]),
  findByEmail: email => one('select * from users where email=$1', [email.toLowerCase()]),
  create: (email, hash, deviceId) => one('insert into users(email,password_hash,device_id) values($1,$2,$3) on conflict do nothing returning *', [email.toLowerCase(), hash, deviceId]),
  setDevice: (id, deviceId) => one('update users set device_id=$1 where id=$2 returning *', [deviceId, id]),
  saveGoogle: (id, tokenEnc, sheetId) => db.query('update users set google_token_enc=$1, sheet_id=$2 where id=$3', [tokenEnc, sheetId, id]),
};
