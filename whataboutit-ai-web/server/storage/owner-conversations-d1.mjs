/** D1 conversation persistence candidate; never instantiate on client. No DB provisioned here.
 * The caller must derive subject from verified identity, never from a browser body.
 * Only completed turns are stored. A retried turn id never overwrites content.
 */
export const SCHEMA=[
 "CREATE TABLE IF NOT EXISTS wai_chats (owner TEXT NOT NULL, chat_id TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY(owner,chat_id))",
 "CREATE TABLE IF NOT EXISTS wai_chat_turns (owner TEXT NOT NULL, chat_id TEXT NOT NULL, turn_id TEXT NOT NULL, user_text TEXT NOT NULL CHECK(length(user_text) BETWEEN 1 AND 2000), assistant_text TEXT NOT NULL CHECK(length(assistant_text) BETWEEN 1 AND 32000), created_at INTEGER NOT NULL, PRIMARY KEY(owner,chat_id,turn_id), FOREIGN KEY(owner,chat_id) REFERENCES wai_chats(owner,chat_id) ON DELETE CASCADE)",
 "CREATE INDEX IF NOT EXISTS wai_turn_order ON wai_chat_turns(owner,chat_id,created_at,turn_id)"
];
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
export function conversationStore(db,subject,{clock=()=>Date.now()}={}){
 if(!validId(subject)||typeof db?.prepare!=='function'||typeof db?.batch!=='function')throw Error('Invalid private persistence configuration');
 const statement=(sql,...values)=>db.prepare(sql).bind(...values);
 const check=id=>{if(!validId(id))throw Error('Invalid identifier');};
 return Object.freeze({
  async create(chatId){
   check(chatId);
   await statement('INSERT INTO wai_chats(owner,chat_id,created_at) VALUES(?,?,?) ON CONFLICT(owner,chat_id) DO NOTHING',subject,chatId,clock()).run();
  },
  async saveCompleted(chatId,turnId,userText,assistantText){
   check(chatId);check(turnId);
   if(typeof userText!=='string'||!userText.trim()||userText.length>2000||typeof assistantText!=='string'||!assistantText.trim()||assistantText.length>32000)throw Error('Invalid completed turn');
   // The FK denies a non-existent owner/chat. Conflict is idempotent only for identical content.
   const result=await statement('INSERT INTO wai_chat_turns(owner,chat_id,turn_id,user_text,assistant_text,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM wai_chats WHERE owner=? AND chat_id=?) ON CONFLICT(owner,chat_id,turn_id) DO NOTHING',subject,chatId,turnId,userText,assistantText,clock(),subject,chatId).run();
   if(result.meta?.changes===1)return {created:true};
   const old=await statement('SELECT user_text,assistant_text FROM wai_chat_turns WHERE owner=? AND chat_id=? AND turn_id=?',subject,chatId,turnId).first();
   if(!old||old.user_text!==userText||old.assistant_text!==assistantText)throw Error('Unknown chat or conflicting turn');
   return {created:false};
  },
  async recent(chatId,limit=20){
   check(chatId);if(!Number.isInteger(limit)||limit<1||limit>50)throw Error('Invalid history limit');
   const r=await statement('SELECT turn_id,user_text,assistant_text,created_at FROM wai_chat_turns WHERE owner=? AND chat_id=? ORDER BY created_at DESC,turn_id DESC LIMIT ?',subject,chatId,limit).all();
   return r.results.reverse();
  },
  async remove(chatId){
   check(chatId);
   // Explicit deletion and parent removal in one transactional D1 batch; no reliance on connection-specific FK settings.
   await db.batch([statement('DELETE FROM wai_chat_turns WHERE owner=? AND chat_id=?',subject,chatId),statement('DELETE FROM wai_chats WHERE owner=? AND chat_id=?',subject,chatId)]);
  }
 });
}
