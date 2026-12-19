const db = require('../config/db');
const one = async (sql, p) => (await db.query(sql, p)).rows[0] || null;
module.exports = {
  findByEmail: email => one('select * from admins where email=$1', [email.toLowerCase()]),
  findById: id => one('select * from admins where id=$1', [id]),
  // creates the admin, or resets the password if the email already exists
  save: (email, hash) => one('insert into admins(email,password_hash) values($1,$2) on conflict (email) do update set password_hash=excluded.password_hash returning *', [email.toLowerCase(), hash]),
};
