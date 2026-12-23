// Creates an admin, or sets a new password for one. The password is never saved in a file.
import readline from 'node:readline';
import { spawnSync } from 'node:child_process';
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import fs from 'node:fs';
const live = process.argv.includes('--remote');
const ask = (q, hide) => new Promise(done => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
  if (hide && process.stdin.isTTY) { const w = rl._writeToOutput.bind(rl); let on = false; rl._writeToOutput = s => on ? (s.includes('\n') || s.includes('\r\n')) && w('\n') : w(s); setImmediate(() => { on = true; }); }
  rl.question(q, a => { rl.close(); done(a); });
});
let email, pass;
if (process.stdin.isTTY) {
  console.log(`\nAdmin login for the ${live ? 'LIVE website' : 'website on this computer'}\n`);
  email = (await ask('Email: ')).trim().toLowerCase();
  pass = await ask('Password (12 characters or more, it stays hidden): ', true);
  if (pass !== await ask('Type the password again: ', true)) { console.error('\nThe passwords do not match. Please run this again.'); process.exit(1); }
} else { const l = fs.readFileSync(0, 'utf8').split(/\r?\n/); email = (l[0] || '').trim().toLowerCase(); pass = l[1] || ''; }
if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) { console.error('\nThat email address does not look right.'); process.exit(1); }
if (pass.length < 12) { console.error('\nPlease use at least 12 characters.'); process.exit(1); }
const key = pbkdf2Sync(pass.normalize('NFKC'), 'airo-studio:v1:' + email, 600000, 32, 'sha256').toString('hex'); // same steps as the login page
const salt = randomBytes(16).toString('hex'), hash = pbkdf2Sync(key, salt, 5000, 32, 'sha256').toString('hex');
const file = `.tmp-admin-${process.pid}.sql`;
fs.writeFileSync(file, `INSERT INTO admins (email, salt, hash, created_at) VALUES ('${email}', '${salt}', '${hash}', ${Date.now()}) ON CONFLICT(email) DO UPDATE SET salt = excluded.salt, hash = excluded.hash;\nDELETE FROM sessions WHERE admin_id = (SELECT id FROM admins WHERE email = '${email}');\n`, { mode: 0o600 });
let r; try { r = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB', live ? '--remote' : '--local', '--yes', '--file', file], { encoding: 'utf8' }); } finally { fs.rmSync(file, { force: true }); }
if (r.status !== 0) { console.error(r.stdout, r.stderr, `\nThe login could not be saved. ${live ? 'Run "npm run deploy" first.' : 'Run "npm run dev" once first.'}`); process.exit(1); }
console.log(`\nDone. ${email} can now log in at /admin on the ${live ? 'live website' : 'local website'}.`);
