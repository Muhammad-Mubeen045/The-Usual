import {trips} from '../public/trips.js';
import {unpack} from '../public/space.js';
const landmarks=new Map(trips.flatMap(t=>t.sites.map(s=>[s.id,s])));
import {replayInfo} from '../public/replay.js';
import {randomUUID} from 'node:crypto';
const day=86400000;
export function contacts(db,fail){
  db.exec(`CREATE TABLE IF NOT EXISTS connections (
    a TEXT REFERENCES users(id) ON DELETE CASCADE,b TEXT REFERENCES users(id) ON DELETE CASCADE,
    source TEXT NOT NULL,accepted INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(a,b));
    CREATE TABLE IF NOT EXISTS sharing (
      uid TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      presence INTEGER NOT NULL DEFAULT 1, requests INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS mail (
    id TEXT PRIMARY KEY,a TEXT,b TEXT,sender TEXT,text TEXT,opens INTEGER,
    FOREIGN KEY(a,b) REFERENCES connections(a,b) ON DELETE CASCADE);
    CREATE TABLE IF NOT EXISTS hidden_notes(
      message TEXT PRIMARY KEY REFERENCES mail(id) ON DELETE CASCADE, landmark TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS mailbox ON mail(a,b,opens);
    CREATE INDEX IF NOT EXISTS mailExpiry ON mail(opens);
    CREATE TRIGGER IF NOT EXISTS drop_blocked AFTER INSERT ON blocks BEGIN
      DELETE FROM connections WHERE (a=NEW.owner AND b=NEW.target) OR (b=NEW.owner AND a=NEW.target);
    END;`);
  const sql=s=>db.prepare(s);
  function action(auth,me,data,online,position){
    const now=Date.now(),id=me.id;
    if(data.op==='privacy'||data.op==='setPrivacy'){
      if(data.op==='setPrivacy'){
        if(typeof data.presence!=='boolean'||typeof data.requests!=='boolean')fail(400,'Choose privacy settings.');
        sql('INSERT OR REPLACE INTO sharing VALUES(?,?,?)').run(id,+data.presence,+data.requests);
      }
      const pref=sql('SELECT presence,requests FROM sharing WHERE uid=?').get(id);
      const blocked=sql('SELECT name FROM users JOIN blocks ON users.id=blocks.target WHERE owner=? ORDER BY name').all(id);
      return {presence:pref?.presence!==0,requests:pref?.requests!==0,blocked:blocked.map(v=>v.name)};
    }
    if(data.op==='unblock'){
      if(typeof data.name!=='string'||!sql('DELETE FROM blocks WHERE owner=? AND target=(SELECT id FROM users WHERE name=?)').run(id,data.name).changes)fail(404,'Player unavailable.');
      return {};
    }
    if(data.op==='list'){
      const people=sql(`SELECT id,name,source,accepted,presence FROM connections JOIN users
        ON users.id=CASE WHEN a=? THEN b ELSE a END LEFT JOIN sharing ON users.id=sharing.uid WHERE a=? OR b=? ORDER BY name`).all(id,id,id);
      return {people:people.map(u=>({name:u.name,status:u.accepted?'friend':u.source===id?'sent':'received',online:!!u.accepted&&u.presence!==0&&online.has(u.id)}))};
    }
    if(typeof data.name!=='string'||!/^\w{3,18}$/.test(data.name))fail(400,'Choose a player.');
    const u=sql('SELECT id FROM users WHERE name=?').get(data.name);
    if(!u||u.id===id||auth.blocked(id,u.id))fail(404,'Contact unavailable.');
    const [a,b]=[id,u.id].sort();
    const link=sql('SELECT * FROM connections WHERE a=? AND b=?').get(a,b);
    if(data.op==='ask'){
      if(sql('SELECT 1 FROM sharing WHERE uid=? AND requests=0').get(u.id))fail(404,'Contact unavailable.');
      if(link)fail(409,'Already requested.');
      const count=sql('SELECT COUNT(*) AS n FROM connections WHERE a=? OR b=?');
      if([a,b].some(x=>count.get(x,x).n>=60))fail(409,'Contact limit reached.');
      sql('INSERT INTO connections(a,b,source) VALUES(?,?,?)').run(a,b,id);return {};
    }
    if(!link)fail(403,'Request a connection first.');
    if(data.op==='remove'||data.op==='block'){
      if(data.op==='block')auth.block(id,u.id);
      else sql('DELETE FROM connections WHERE a=? AND b=?').run(a,b);
      return {};
    }
    if(data.op==='accept'&&link.source!==id&&!link.accepted){
      sql('UPDATE connections SET accepted=1 WHERE a=? AND b=?').run(a,b);return {};
    }
    if(!link.accepted)fail(403,'Wait for an accepted request.');
    if(data.op==='find'){
      if(typeof data.message!=='string')fail(400,'Select a letter.');
      const found=sql(`SELECT landmark FROM hidden_notes JOIN mail ON message=id
        WHERE a=? AND b=? AND sender=? AND id=? AND opens<=? AND opens>=?`).get(a,b,u.id,data.message,now,now-day*30);
      if(!found)fail(404,'Letter unavailable. Refresh your conversation.');
      const s=landmarks.get(found.landmark),loc=position&&unpack(position.x,position.y);
      if(!s||!loc||Math.hypot(loc.x-s.x,loc.z-s.z)>4.85)fail(409,'Walk a little closer to the landmark.');
      sql('DELETE FROM hidden_notes WHERE message=?').run(data.message);
    }else if(data.op==='write'){
      const {text,delay=0}=data;
      if(![0,60000,day,7*day,30*day,365*day].includes(delay)||typeof text!=='string'||(text.length>200&&!replayInfo(text))||
        !text.trim()||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(text))fail(400,'Write 1–200 plain characters.');
      if(sql('SELECT COUNT(*) AS n FROM mail WHERE a=? AND b=? AND opens>?').get(a,b,now).n>=12&&delay)fail(409,'Too many sealed messages.');
      if(data.landmark!==undefined&&(!landmarks.has(data.landmark)||text.length>200))fail(400,'Select a place and write a short note.');
      const mid=randomUUID();
      db.exec('BEGIN IMMEDIATE');
      try{
        sql('INSERT INTO mail VALUES(?,?,?,?,?,?)').run(mid,a,b,id,text.trim(),now+delay);
        if(data.landmark)sql('INSERT INTO hidden_notes VALUES(?,?)').run(mid,data.landmark);
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
      sql('DELETE FROM mail WHERE id IN (SELECT id FROM mail WHERE a=? AND b=? AND opens<=? ORDER BY opens DESC LIMIT -1 OFFSET 60)').run(a,b,now);
    }else if(data.op==='report'&&typeof data.message==='string'){
      const msg=sql('SELECT text FROM mail WHERE a=? AND b=? AND id=? AND sender=? AND opens<=? AND NOT EXISTS (SELECT 1 FROM hidden_notes WHERE message=mail.id)').get(a,b,data.message,u.id,now);
      if(!msg)fail(404,'Message unavailable.');
      auth.report(id,u.id,msg.text);return {};
    }else if(data.op!=='read')fail(400,'Unknown request.');
    return {items:sql(`SELECT id,sender=? AS mine,
      CASE WHEN opens<=? AND (landmark IS NULL OR sender=?) THEN text ELSE NULL END AS text,
      opens,CASE WHEN opens<=? THEN landmark ELSE NULL END AS landmark FROM mail LEFT JOIN hidden_notes ON message=id
      WHERE a=? AND b=? AND opens>=? ORDER BY opens`).all(id,now,id,now,a,b,now-day*30)};
  }
  return {action,clean(){sql('DELETE FROM mail WHERE opens<?').run(Date.now()-day*30);}};
}
