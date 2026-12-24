// Account locale - password hashate con bcrypt (bcryptjs)
// Nessun segreto nel codice: solo libreria pubblica.

const AUTH_KEY = "vcl_users";
const SESSION_KEY = "vcl_session";

function loadUsers(){ try { return JSON.parse(localStorage.getItem(AUTH_KEY)||"[]"); } catch(e){ return []; } }
function saveUsers(u){ localStorage.setItem(AUTH_KEY, JSON.stringify(u)); }

function currentUser(){
  const s = localStorage.getItem(SESSION_KEY);
  if(!s) return null;
  try { return JSON.parse(s); } catch(e){ return null; }
}

async function register(username, password){
  username = (username||"").trim();
  if(username.length < 3) throw new Error("Username troppo corto (min 3).");
  if((password||"").length < 6) throw new Error("Password troppo corta (min 6).");
  const users = loadUsers();
  if(users.find(u=>u.username.toLowerCase()===username.toLowerCase())) throw new Error("Username già in uso.");
  const hash = await bcrypt.hash(password, 10);
  const user = { username, hash, createdAt: Date.now(), history: [] };
  users.push(user);
  saveUsers(users);
  localStorage.setItem(SESSION_KEY, JSON.stringify({username}));
  return {username};
}

async function login(username, password){
  const users = loadUsers();
  const u = users.find(x=>x.username.toLowerCase()===(username||"").trim().toLowerCase());
  if(!u) throw new Error("Utente non trovato.");
  const ok = await bcrypt.compare(password, u.hash);
  if(!ok) throw new Error("Password errata.");
  localStorage.setItem(SESSION_KEY, JSON.stringify({username:u.username}));
  return {username:u.username};
}

function logout(){ localStorage.removeItem(SESSION_KEY); }

function saveHistory(entry){
  const s = currentUser();
  if(!s) return;
  const users = loadUsers();
  const u = users.find(x=>x.username===s.username);
  if(!u) return;
  u.history = u.history || [];
  u.history.unshift(entry);
  if(u.history.length > 50) u.history = u.history.slice(0,50);
  saveUsers(users);
}

function getHistory(){
  const s = currentUser();
  if(!s) return [];
  const u = loadUsers().find(x=>x.username===s.username);
  return u ? (u.history||[]) : [];
}