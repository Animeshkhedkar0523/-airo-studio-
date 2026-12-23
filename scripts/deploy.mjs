// Puts the website online: checks the login, makes the database once, updates it, builds and deploys.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
const W = 'node_modules/wrangler/bin/wrangler.js', CFG = 'wrangler.jsonc', NAME = 'airo-studio-db';
const run = (args, quiet) => spawnSync(process.execPath, args, { encoding: 'utf8', stdio: quiet ? 'pipe' : 'inherit' });
const stop = m => { console.error('\n' + m + '\n'); process.exit(1); };
const step = m => console.log('\n> ' + m);
if (!fs.existsSync(W)) stop('Run "npm install" first.');
step('Checking your Cloudflare login');
const list = run([W, 'd1', 'list', '--json'], true);
if (list.status !== 0) stop((list.stderr || list.stdout) + '\nCloudflare did not accept the login. Check the token in the .env file (see README.md), or run "npx wrangler login".');
const parse = s => { try { return JSON.parse(s.slice(s.indexOf('['))); } catch { return null; } };
let dbs = parse(list.stdout); if (!dbs) stop('Cloudflare sent an answer this script could not read:\n' + list.stdout);
let cfg = fs.readFileSync(CFG, 'utf8');
let db = dbs.find(d => d.name === NAME);
if (!db) { step('Creating the database'); if (run([W, 'd1', 'create', NAME], true).status !== 0) stop('The database could not be created. Check that the token has the "D1 Edit" permission.'); cfg = fs.readFileSync(CFG, 'utf8'); db = (parse(run([W, 'd1', 'list', '--json'], true).stdout) || []).find(d => d.name === NAME); if (!db) stop('The new database was not found. Please run this again.'); }
const id = db.uuid || db.database_id || db.id;
const next = cfg.replace(/("database_id":\s*")[^"]*(")/, `$1${id}$2`); if (!next.includes(id)) stop('The database id could not be saved in wrangler.jsonc.'); fs.writeFileSync(CFG, next);
step('Building the website'); if (run(['node_modules/vite/bin/vite.js', 'build']).status !== 0) stop('The build failed. The message above says why.');
step('Preparing the database'); if (spawnSync(process.execPath, [W, 'd1', 'migrations', 'apply', 'DB', '--remote'], { stdio: 'inherit', env: { ...process.env, CI: 'true' } }).status !== 0) stop('The database could not be updated.');
step('Uploading the website'); if (run([W, 'deploy']).status !== 0) stop('The upload failed. The message above says why.');
console.log('\nYour website is online at the workers.dev address shown above.\nFirst time? Create the live admin login now:  npm run admin:create:live\n');
