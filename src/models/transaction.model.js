const db = require('../config/db');
module.exports = {
  // fresh=true when the row was newly inserted, false when it already existed
  async upsert(userId, t) {
    const r = await db.query(`insert into transactions(user_id,code,tx_date,tx_time,amount,name,phone) values($1,$2,$3,$4,$5,$6,$7)
      on conflict (user_id,code) do update set status=transactions.status returning status, (xmax = 0) as fresh`,
      [userId, t.code, t.date, t.time, t.amount, t.name, t.phone]);
    return r.rows[0];
  },
  setStatus: (userId, code, status) => db.query('update transactions set status=$1 where user_id=$2 and code=$3', [status, userId, code]),
  listForUser: async userId => (await db.query('select code,tx_date,tx_time,amount,name,phone,status from transactions where user_id=$1 order by created_at desc limit 100', [userId])).rows,
  saveUnparsed: (userId, body) => db.query('insert into unparsed_messages(user_id,body) values($1,$2)', [userId, body]),
};
module.exports.listAll = async (userId, from, to) => (await db.query(
  `select code,tx_date,tx_time,amount,name,phone,status from transactions where user_id=$1
   and ($2::text is null or tx_date >= $2) and ($3::text is null or tx_date <= $3)
   order by tx_date desc, created_at desc limit 20000`, [userId, from || null, to || null])).rows;
