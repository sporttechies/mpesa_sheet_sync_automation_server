// Usage: pnpm admin:create [email]   (creates an admin, or resets the password of an existing one)
const readline = require('readline'), bcrypt = require('bcryptjs');
const db = require('../src/config/db');
const AdminUser = require('../src/models/adminUser.model');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl._writeToOutput = function (s) { this.output.write(this.muted && s !== '\r\n' && s !== '\n' ? '*' : s); };
const ask = (q, mask) => new Promise(r => { rl.muted = false;
  rl.question(q, a => { rl.muted = false; r(a.trim()); }); rl.muted = !!mask; });

(async () => {
  const email = (process.argv[2] || await ask('Admin email: ')).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Not a valid email');
  const pw = await ask('Password (12+ characters): ', true); console.log();
  if (pw.length < 12) throw new Error('Password must be at least 12 characters');
  await AdminUser.save(email, await bcrypt.hash(pw, 10));
  console.log(`Admin saved: ${email}`);
  rl.close(); await db.end();
})().catch(e => { console.error(e.message); process.exit(1); });
