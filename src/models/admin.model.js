const db = require('../config/db');
const rows = async (sql, p) => (await db.query(sql, p)).rows;
exports.stats = async () => {
  const [t] = await rows(`select
    (select count(*) from users)::int users,
    (select count(*) from users where google_token_enc is not null)::int connected,
    (select count(*) from transactions)::int transactions,
    (select count(*) from transactions where created_at > now() - interval '1 day')::int today,
    (select count(*) from transactions where status='failed')::int failed,
    (select count(*) from transactions where status='pending')::int pending,
    (select count(*) from unparsed_messages)::int unparsed`);
  const daily = await rows(`select to_char(g.d,'YYYY-MM-DD') as day, count(t.id)::int as count
    from generate_series(current_date-6, current_date, interval '1 day') g(d)
    left join transactions t on t.created_at::date = g.d::date group by g.d order by g.d`);
  return { ...t, daily };
};
exports.users = search => rows(`select u.id, u.email, u.created_at, (u.google_token_enc is not null) as google_connected, u.sheet_id,
  count(t.id)::int as transactions, max(t.created_at) as last_transaction
  from users u left join transactions t on t.user_id=u.id where u.email ilike $1 group by u.id order by u.created_at desc limit 200`, [`%${search || ''}%`]);
exports.transactions = status => rows(`select t.id, t.code, t.amount, t.name, t.status, t.created_at, u.email
  from transactions t join users u on u.id=t.user_id where ($1::text is null or t.status=$1) order by t.created_at desc limit 200`, [status || null]);
exports.unparsed = () => rows(`select m.id, m.body, m.created_at, u.email from unparsed_messages m join users u on u.id=m.user_id order by m.created_at desc limit 200`);
exports.transaction = async id => (await rows('select * from transactions where id=$1', [id]))[0] || null;
exports.signOutUser = id => db.query('update users set device_id=gen_random_uuid()::text where id=$1', [id]);
exports.disconnectGoogle = id => db.query('update users set google_token_enc=null, sheet_id=null where id=$1', [id]);
exports.deleteUser = id => db.query('delete from users where id=$1', [id]);
exports.deleteUnparsed = id => db.query('delete from unparsed_messages where id=$1', [id]);
