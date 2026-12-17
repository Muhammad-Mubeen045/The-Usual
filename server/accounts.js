import {DatabaseSync} from 'node:sqlite';
import {createHash, randomBytes, randomUUID, scrypt, timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';

const derive = promisify(scrypt);
const hash = s => createHash('sha256').update(s).digest('hex');
export const fail = (code,reason) => { throw Object.assign(new Error(reason),{status:code}); };
const day = 86400000;
export function accounts(file) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, name TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, verifier BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY, uid TEXT UNIQUE REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS blocks(owner TEXT REFERENCES users(id) ON DELETE CASCADE, target TEXT REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(owner,target));
    CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY, reporter TEXT, target TEXT, evidence TEXT, created INTEGER);
    CREATE INDEX IF NOT EXISTS exp ON sessions(expires);`);
  const q = s=>db.prepare(s);
  let active = 0;
  async function verify(name,password,signup) {
    if (typeof name!=='string'||!/^[a-z0-9_]{3,18}$/.test(name) || typeof password!=='string' ||
        password.length<15 || password.length>128 || !password.trim())
      fail(400,'Use 3–18 letters, numbers or underscores and a 15–128 character passphrase.');
    if (active>=2) fail(429,'Sign-in is busy. Try again shortly.');
    active++;
    try {
      const row=q('SELECT * FROM users WHERE name=?').get(name);
      const salt=row?.salt ?? randomBytes(24).toString('hex');
      const key=await derive(password,salt,64,{N:131072,r:8,p:1,maxmem:160*1024*1024});
      if (signup) {
        const id=randomUUID();
        if (!q('INSERT OR IGNORE INTO users VALUES(?,?,?,?)').run(id,name,salt,key).changes)
          fail(409,'Choose another player name.');
        return {id,name};
      }
      if (!row || !timingSafeEqual(row.verifier,key)) fail(401,'Check your player name and passphrase.');
      return {id:row.id,name};
    } finally { active--; }
  }
  return {
    verify,
    issue(user) {
      const token=randomBytes(32).toString('hex');
      q('INSERT OR REPLACE INTO sessions VALUES(?,?,?)').run(hash(token),user.id,Date.now()+day*7);
      return token;
    },
    find(token) {
      if(!token) return null;
      return q('SELECT id,name FROM users JOIN sessions ON users.id=sessions.uid WHERE key=? AND expires>?').get(hash(token),Date.now());
    },
    logout(token){q('DELETE FROM sessions WHERE key=?').run(hash(token));},
    erase(user){
      q('DELETE FROM users WHERE id=?').run(user.id);
      q('DELETE FROM reports WHERE reporter=? OR target=?').run(user.id,user.id);
    },
    block(a,b){q('INSERT OR IGNORE INTO blocks VALUES(?,?)').run(a,b);},
    blocked(a,b){return !!q('SELECT 1 FROM blocks WHERE (owner=? AND target=?) OR (owner=? AND target=?)').get(a,b,b,a);},
    report(a,b,text){q('INSERT INTO reports VALUES(?,?,?,?,?)').run(randomUUID(),a,b,text,Date.now());},
    clean(){
      q('DELETE FROM sessions WHERE expires<=?').run(Date.now());
      q('DELETE FROM reports WHERE created<?').run(Date.now()-day*30);
    },
    close(){db.close();}
  };
}
