const L = Onboarding;
const KEY = 'onboarding-demo-v6';
const $ = (id) => document.getElementById(id);

// db ใช้ร่วมกันทุกแท็บ (localStorage) ส่วน me เป็นของแท็บนี้ (sessionStorage) จึงเปิดสองบัญชีพร้อมกันได้
const STAFF = {
  hr: ['ศิริพร ใจงาม', 'HR'], it: ['อนุชา ทองดี', 'IT'], admin: ['มาลี สุขใจ', 'ธุรการ'], payroll: ['สมชาย รักดี', 'เงินเดือน'], buddy: ['นัท พรหมมา', 'Buddy'],
  'EMP-010': [L.MANAGERS['EMP-010'].name, 'หัวหน้างาน'], 'EMP-020': [L.MANAGERS['EMP-020'].name, 'หัวหน้างาน'],
};
const freshDb = () => ({ people: L.seed(), chats: L.seedChats(), today: L.START_TODAY, events: [], read: {} });
const read = (store, key, fallback) => { try { return JSON.parse(store.getItem(key)) || fallback; } catch { return fallback; } };
let db = read(localStorage, KEY, null) || freshDb();
let me = read(sessionStorage, KEY, null) || { user: null, page: 'home', open: null };
let bell = false, menu = false, presenter = false;

const PAGES = {
  newhire: { home: 'หน้าแรก', docs: 'สัญญาและเอกสาร', day1: 'วันแรก', learn: 'บทเรียน', benefits: 'สวัสดิการ', chat: 'ข้อความ' },
  hr: { home: 'ภาพรวม', review: 'ตรวจเอกสาร', chat: 'ข้อความ', add: 'เพิ่มพนักงานใหม่' },
  team: { home: 'งานของฉัน', chat: 'ข้อความ' },
  manager: { home: 'ทีมของฉัน', evaluate: 'ประเมินทดลองงาน', chat: 'ข้อความ' },
};
const NAV_ICONS = {
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', docs: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>', review: '<path d="M7 3h7l4 4v14H7zM10 13l2 2 4-4"/>',
  day1: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', learn: '<path d="M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14"/>',
  benefits: '<path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.500A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z"/>', chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
  add: '<path d="M12 5v14M5 12h14"/>', evaluate: '<path d="M5 12l5 5L20 7"/>', bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',
};
const svg = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
// ข้อมูลที่ฝ่ายต้องกรอกตอนทำเสร็จ พนักงานใหม่เห็นในหน้าวันแรก
const NOTES = { laptop: ['หมายเลขเครื่อง', 'NB-0127'], account: ['อีเมลพนักงาน', 'palm.s@example.com'], badge: ['เลขโต๊ะ', '4B-12'] };
const LESSON = [
  { read: ['ช่วงแรกไม่ต้องจำชื่อทุกคน เริ่มจาก 3 คนนี้ก่อน: Buddy สำหรับเรื่องทั่วไปในที่ทำงาน หัวหน้างานสำหรับงานและเป้าหมาย และ HR สำหรับสัญญา เอกสาร และสวัสดิการ', 'ถ้าไม่แน่ใจว่าต้องถามใคร ส่งข้อความในระบบนี้ได้ ทั้ง HR และ Buddy จะเห็น'], q: 'อยากรู้ว่าสัปดาห์นี้ควรทำงานไหนก่อน ควรถามใคร', a: ['HR', 'หัวหน้างาน', 'IT'], ok: 1 },
  { read: ['เงินเดือนโอนเข้าบัญชีที่คุณส่งไว้ในหน้าสัญญาและเอกสาร ถ้าเปลี่ยนบัญชี ต้องแจ้งก่อนรอบจ่าย', 'สวัสดิการบางอย่างเริ่มทันที บางอย่างเริ่มหลังผ่านทดลองงาน ดูวันเริ่มของคุณเองได้ในหน้าสวัสดิการ'], q: 'จะดูว่าประกันกลุ่มของคุณเริ่มวันไหน ดูได้ที่ไหน', a: ['หน้าสวัสดิการ', 'ต้องรอ HR โทรมา', 'ในสัญญาเท่านั้น'], ok: 0 },
  { read: ['ลาป่วย ให้แจ้งหัวหน้างานโดยเร็วที่สุดในวันนั้น ลากิจและลาพักร้อนควรแจ้งล่วงหน้า เพื่อให้ทีมจัดงานแทนได้', 'ถ้าจะมาสาย บอกหัวหน้างานหรือ Buddy ก่อนเวลาเริ่มงาน'], q: 'ตื่นมาแล้วไม่สบาย ควรทำอย่างไร', a: ['รอแจ้งวันที่กลับมา', 'ฝากเพื่อนบอกตอนบ่าย', 'แจ้งหัวหน้างานทันที'], ok: 2 },
  { read: ['ไม่บอกรหัสผ่านกับใคร แม้คนนั้นจะบอกว่าเป็น IT และล็อกหน้าจอทุกครั้งที่ลุกจากโต๊ะ', 'ข้อมูลลูกค้าเป็นข้อมูลส่วนบุคคล ห้ามส่งออกไปยังอีเมลหรือแชตส่วนตัว'], q: 'มีคนโทรมาอ้างว่าเป็น IT และขอรหัสผ่าน ควรทำอย่างไร', a: ['บอกไป เพราะเป็น IT', 'ไม่บอก แล้วแจ้ง IT ผ่านช่องทางปกติ', 'บอกครึ่งเดียว'], ok: 1 },
];

// ---------- ตัวช่วย ----------
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const date = (iso) => new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });
const first = (p) => esc(p.name.split(' ')[0]);
const person = (id) => db.people.find((p) => p.id === id);
const task = (p, key) => p.tasks.find((t) => t.key === key);
const boss = (p) => L.MANAGERS[p.managerId];
const daysLeft = (p) => L.daysBetween(db.today, p.startDate);
const lateTasks = (p) => p.tasks.filter((t) => L.isOverdue(t, db.today));
const role = () => (!me.user ? null : person(me.user) ? 'newhire' : L.MANAGERS[me.user] ? 'manager' : me.user === 'hr' ? 'hr' : 'team');
const myName = () => person(me.user)?.name || STAFF[me.user][0];
const avatar = (name, cls = '') => `<span class="avatar ${cls}" aria-hidden="true">${esc([...name].find((c) => /[ก-ฮA-Za-z]/.test(c)) || '?')}</span>`;
const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const go = (page, text, cls = '') => `<button class="${cls}" data-act="page" data-page="${page}">${text}</button>`;
const chip = (text, tone = '') => `<span class="chip ${tone}">${text}</span>`;
const row = (title, sub, end = '') => `<li><div><b>${title}</b><span>${sub}</span></div>${end}</li>`;
const empty = (text) => `<p class="empty">${text}</p>`;
const bits = (...parts) => parts.filter(Boolean).map((x) => `<span class="bit">${x}</span>`).join(' '); // ข้อมูลหลายชิ้นในบรรทัดเดียว เว้นระยะแทนจุลภาค
const stats = (items) => `<dl class="stats">${items.map(([label, n, tone]) => `<div class="${n && tone ? tone : ''}"><dt>${label}</dt><dd>${n}</dd></div>`).join('')}</dl>`;
const dayTile = (iso) => { const [d, m] = date(iso).split(' '); return `<time class="day" datetime="${iso}"><b>${d}</b>${m}</time>`; };
const agenda = (items) => `<ul class="list agenda">${items.map(([d, title, text]) => `<li>${dayTile(d)}<div><b>${title}</b><span>${text}</span></div></li>`).join('')}</ul>`;
const away = (iso) => { const n = L.daysBetween(db.today, iso); return n === 0 ? 'วันนี้' : n === 1 ? 'พรุ่งนี้' : `อีก ${n} วัน`; };

function when(p) {
  const n = daysLeft(p);
  return L.passed(p) ? 'ผ่านทดลองงานแล้ว' : n > 0 ? `เริ่มงานอีก ${n} วัน` : `วันที่ ${1 - n} จาก ${L.PROBATION_DAYS}`;
}
function due(t) {
  if (t.doneOn) return `<span class="good">เสร็จ ${date(t.doneOn)}${t.note ? ` ${esc(t.note)}` : ''}</span>`;
  const n = L.daysBetween(db.today, t.due);
  return n < 0 ? `<span class="bad">เลยกำหนด ${-n} วัน</span>` : n === 0 ? 'ครบกำหนดวันนี้' : `กำหนด ${date(t.due)}`;
}

const ratios = (p) => L.STAGES.map((_, i) => { const s = L.stageStatus(p, i, db.today); return s.done / s.total; });
const homeOf = (p, hero) => House.html(ratios(p), { hero: hero ? p.id : '', label: `บ้านของ${first(p)} เสร็จ ${ratios(p).filter((x) => x === 1).length} จาก 5 ส่วน${hero ? ' กดลูกศรซ้ายขวาเพื่อหมุน' : ''}` });

function segments(p) {
  return `<div class="segments" aria-hidden="true">${L.STAGES.map((_, i) => { const s = L.stageStatus(p, i, db.today); return `<i class="${s.state}"><u style="width:${(s.done / s.total) * 100}%"></u></i>`; }).join('')}</div>`;
}
// แถบเส้นทางที่ลอยทับขอบเวที
function stepper(p) {
  const here = L.currentStage(p, db.today);
  return `<ol class="rail">${L.STAGES.map((s, i) => { const st = L.stageStatus(p, i, db.today); return `<li class="${st.state} ${i === here ? 'here' : ''}">${icon(i)}<div><b>${s.title}</b><span>${s.name}, ${st.done}/${st.total} งาน</span></div></li>`; }).join('')}</ol>`;
}
// เวที: บ้านอยู่กลาง ข้อความและป้ายลอยอยู่หน้า
function stage(p, { title, text, button }) {
  const next = L.STAGES.findIndex((_, i) => ratios(p)[i] < 1), st = next < 0 ? null : L.stageStatus(p, next, db.today);
  return `<section class="scene">${homeOf(p, true)}
    <div class="copy"><h1>${title}</h1><p>${text}</p>${button}</div>
    <div class="tag"><span>${st ? 'กำลังสร้าง' : 'สร้างเสร็จ'}</span><b>${st ? L.STAGES[next].part : 'พร้อมเข้าอยู่'}</b>${st ? `<i><u style="width:${(st.done / st.total) * 100}%"></u></i><span>${st.done}/${st.total} งาน</span>` : ''}</div>
    <span class="hint">ลากเพื่อหมุนบ้าน</span></section>${stepper(p)}`;
}

// ---------- ไฟล์แนบ เก็บใน IndexedDB ของเบราว์เซอร์ ----------
// รอจนบันทึกเสร็จจริง ไม่อย่างนั้นไฟล์ที่อ่านไม่ได้จะขึ้นว่าส่งแล้ว
const files = new Promise((ok, no) => {
  const r = indexedDB.open(KEY, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('files');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
files.catch(() => {});
const store = async (mode, fn) => { const t = (await files).transaction('files', mode); return new Promise((ok, no) => { const r = fn(t.objectStore('files')); t.oncomplete = () => ok(r.result); t.onabort = () => no(t.error); }); };
const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png']; // ไม่รับ HTML หรือ SVG เพราะเปิดแล้วรันสคริปต์ได้

// ---------- แจ้งเตือน ----------
// chat = คู่สนทนาที่จะเปิดเมื่อกดการแจ้งเตือน
function notify(to, text, page = 'home', always = false, chat = null) {
  if (always || to !== me.user) db.events = [...db.events, { to, text, page, chat, on: db.today, n: (db.events.at(-1)?.n || 0) + 1 }].slice(-120);
}
const myEvents = () => db.events.filter((e) => e.to === me.user).reverse();
const unread = () => myEvents().filter((e) => e.n > (db.read[me.user] || 0)).length;
const ownerId = (p, t) => (t.owner === 'newhire' ? p.id : t.owner === 'manager' ? p.managerId : t.owner);
const pageOf = (t) => ({ contract: 'docs', docs: 'docs', learn: 'learn', verify: 'review', hello: 'chat', evaluate: 'evaluate' }[t.key] || 'home');
const chatFor = (p, t) => (t.key === 'hello' ? p.id : null);
// ของจริงรันวันละครั้ง ในเดโมรันเมื่อข้ามเวลา
function remindAll() {
  const { people, alerts } = L.remind(db.people, db.today);
  db.people = people;
  alerts.forEach(({ p, t, left }) => {
    const text = `${left < 0 ? `เลยกำหนด ${-left} วัน` : left === 0 ? 'ครบกำหนดวันนี้' : `อีก ${left} วันครบกำหนด`}: ${t.title}`;
    notify(ownerId(p, t), t.owner === 'newhire' ? text : `${text} (${p.name})`, pageOf(t), true, chatFor(p, t));
    if (left < 0 && t.owner !== 'hr') notify('hr', `${text} (${p.name})`, 'home', true);
  });
  return alerts.length;
}
function announce(p) {
  ['it', 'admin', 'payroll', 'buddy'].forEach((k) => notify(k, `มีงานใหม่ เตรียมต้อนรับ${p.name}`));
  notify(p.managerId, `${p.name} จะเข้าทีมคุณ ${date(p.startDate)}`);
}

// ---------- เข้าสู่ระบบ ----------
// รหัสผ่านนี้ใช้เฉพาะเดโม ทุกบัญชีใช้ร่วมกัน ของจริงต้องตรวจที่ระบบหลังบ้านหรือ SSO
const DEMO_PASS = 'baanmai2027', EMAIL_KEY = 'onboarding-demo-email';
const STAFF_EMAIL = { hr: 'siriporn', it: 'anucha', admin: 'malee', payroll: 'somchai', buddy: 'nat', 'EMP-010': 'wipa', 'EMP-020': 'thana' };
const emailOf = (id) => person(id)?.email || `${STAFF_EMAIL[id] || id.toLowerCase()}@example.com`;
const userByEmail = (email) => [...db.people.map((p) => p.id), ...Object.keys(STAFF)].find((id) => emailOf(id) === email.trim().toLowerCase());
const saved = () => { try { return localStorage.getItem(EMAIL_KEY) || ''; } catch { return ''; } };
const freshGate = () => ({ view: 'signin', email: saved(), pass: '', keep: !!saved(), show: false, busy: false, error: null });
let gate = freshGate();

const EYE = '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
const problem = (field) => (gate.error?.field === field ? `<span class="problem" id="${field}-problem" role="alert">${gate.error.text}</span>` : '');
const invalid = (field) => (gate.error?.field === field ? `aria-invalid="true" aria-describedby="${field}-problem"` : '');
const emailField = () => `<div class="field"><label for="email">อีเมล</label><input id="email" name="email" inputmode="email" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="name@example.com" value="${esc(gate.email)}" ${invalid('email')} ${gate.busy ? 'readonly' : ''}>${problem('email')}</div>`;
const toSignin = '<button class="back" data-act="gate" data-view="signin">กลับไปเข้าสู่ระบบ</button>';
const GATE = {
  // ช่องรหัสผ่านเป็น type=text ที่ปิดตัวอักษรด้วย CSS เบราว์เซอร์จึงไม่ถามว่าจะบันทึกรหัสผ่านกลางการนำเสนอ
  signin: () => `<div class="gate"><h1>เข้าสู่ระบบ</h1><p>เข้าครั้งแรก ใช้อีเมลที่ให้ไว้ตอนสมัครงาน</p>
      <form data-form="signin" novalidate>${emailField()}
        <div class="field"><label for="pass">รหัสผ่าน</label><div class="secret"><input id="pass" name="pass" class="${gate.show ? '' : 'masked'}" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(gate.pass)}" ${invalid('pass')} ${gate.busy ? 'readonly' : ''}><button type="button" data-act="showPass" aria-pressed="${gate.show}" aria-label="แสดงรหัสผ่าน">${svg(gate.show ? `${EYE}<path d="M4 4l16 16"/>` : EYE)}</button></div>${problem('pass')}</div>
        <div class="keep"><label><input type="checkbox" id="keep" ${gate.keep ? 'checked' : ''}>จำอีเมลไว้</label><button type="button" class="link" data-act="gate" data-view="forgot">ลืมรหัสผ่าน</button></div>
        <button class="enter" ${gate.busy ? 'aria-disabled="true"' : ''}>${gate.busy ? '<i class="spin" aria-hidden="true"></i>กำลังเข้าสู่ระบบ' : 'เข้าสู่ระบบ'}</button></form></div>
    <button class="soft try" data-act="gate" data-view="accounts">ใช้บัญชีทดลอง</button>`,
  forgot: () => `<div class="gate">${toSignin}<h1>ลืมรหัสผ่าน</h1><p>กรอกอีเมลที่ใช้เข้าสู่ระบบ เพื่อรับลิงก์ตั้งรหัสผ่านใหม่</p><form data-form="forgot" novalidate>${emailField()}<button class="enter">ขอลิงก์ตั้งรหัสใหม่</button></form></div>`,
  sent: () => `<div class="gate">${toSignin}<h1 tabindex="-1">ตรวจอีเมลของคุณ</h1><p>ในระบบจริง ถ้า <b>${esc(gate.email)}</b> มีบัญชีอยู่ จะได้รับลิงก์ตั้งรหัสผ่านใหม่</p><p>เดโมนี้ไม่ได้ส่งอีเมลออกไป ใช้บัญชีทดลองเข้าได้เลย</p><button class="enter" data-act="gate" data-view="accounts">ใช้บัญชีทดลอง</button></div>`,
  accounts: () => {
    const account = (id, name, sub) => `<button data-act="pick" data-user="${id}">${avatar(name)}<span><b>${esc(name)}</b><span>${esc(sub)}</span></span></button>`;
    return `${toSignin}<h1 tabindex="-1">บัญชีทดลอง</h1><p>เลือกชื่อ แล้วระบบจะกรอกอีเมลและรหัสผ่านให้ ทุกบัญชีใช้รหัส <b>${DEMO_PASS}</b></p>
      <div class="accounts"><h2>พนักงานใหม่</h2>${db.people.map((p) => account(p.id, p.name, p.position)).join('')}
      <h2>ทีมงาน</h2>${Object.entries(STAFF).map(([k, [n, r]]) => account(k, n, L.MANAGERS[k] ? `${r}, ${L.MANAGERS[k].department}` : r)).join('')}</div>`;
  },
};
function login() {
  return `<div class="login"><div class="sky" aria-hidden="true"></div><img class="town" src="img/town.webp" alt=""><p class="horizon">ยินดีต้อนรับ<br>สู่บ้านหลังใหม่</p><button class="gold cue" data-act="more">ดูว่าระบบช่วยอะไรได้บ้าง</button>
    <img class="brand" src="logo.svg" alt="SUPALAI" width="190" height="43">
    <main class="signin">${GATE[gate.view]()}
      <small>ใช้ข้อมูลสมมติ ไม่ใช่ระบบทางการของ<span class="nb">ศุภาลัย</span> อย่ากรอกรหัสผ่านจริง</small></main></div>${landing()}`;
}
// บอกปัญหาไว้ใต้ช่องที่ต้องแก้ แล้วพาเคอร์เซอร์ไปที่ช่องนั้น
function refuse(field, text) { gate.error = { field, text }; render(); $(field).focus(); }
const badEmail = (email) => (!email ? 'กรอกอีเมลก่อน' : /^\S+@\S+\.\S+$/.test(email) ? '' : 'อีเมลยังไม่ครบ ตัวอย่าง name@example.com');
const HELPS = [
  ['home', 'รู้ว่าต้องทำอะไรต่อ', 'เปิดมาก็เห็นเรื่องที่รอคุณ พร้อมวันครบกำหนด'],
  ['review', 'รู้ว่างานค้างอยู่ที่ใคร', 'HR เห็นงานเลยกำหนดของทุกฝ่าย และกดเตือนได้ทันที'],
  ['chat', 'มีคนให้ถามตั้งแต่ก่อนวันแรก', 'ทักได้ทุกคน ทั้ง Buddy หัวหน้างาน HR และ IT'],
  ['day1', 'เช็กของได้ก่อนถึงวันแรก', 'ดูได้ว่าโน้ตบุ๊ก บัตรพนักงาน และโต๊ะพร้อมหรือยัง'],
];
const PATH = [
  ['14 วันก่อนเริ่มงาน', 'เซ็นสัญญาและส่งเอกสารจากที่บ้าน'], ['7 วันก่อนเริ่มงาน', 'ทีมเตรียมเครื่อง บัญชี และโต๊ะ ส่วน Buddy ทักมาก่อน'],
  ['วันแรก', 'มี Buddy มารับ ได้เจอทีม และรู้แผนทั้งวัน'], ['เดือนแรก', 'เรียนบทสั้น 4 บท แล้วคุยกับหัวหน้างาน'], ['วันที่ 119', 'หัวหน้างานยืนยันผล บ้านเสร็จพร้อมเข้าอยู่'],
];
const ROLES = [
  ['พนักงานใหม่', 'เซ็นสัญญา ส่งเอกสาร และถามเรื่องที่ไม่แน่ใจ'], ['HR', 'ดูแลทุกคนจากหน้าเดียว และรู้ทันทีเมื่อมีงานช้า'], ['IT', 'รู้ล่วงหน้าว่าต้องเตรียมเครื่องและบัญชีให้ใคร'],
  ['ธุรการ', 'เตรียมบัตรและโต๊ะให้ทันวันแรก'], ['เงินเดือน', 'รู้ว่าต้องตั้งข้อมูลเงินเดือนให้ใคร ก่อนวันไหน'], ['Buddy', 'ทักน้องใหม่ก่อนวันแรก และตอบคำถามได้เลย'], ['หัวหน้างาน', 'เตรียมแผนสัปดาห์แรก และประเมินเมื่อถึงเวลา'],
];
// ส่วนแนะนำระบบ อยู่ใต้หน้าเข้าสู่ระบบ
function landing() {
  return `<div class="landing" id="more"><section class="wrap intro"><div><h2>ได้งานแล้ว<br>ยังมีอีกหลายเรื่องให้เตรียม</h2><p>ระบบพาพนักงานใหม่ไปทีละขั้น จนผ่านทดลองงาน ทุกฝ่ายเห็นตรงกันว่าอะไรเสร็จแล้ว และกำลังรอใคร</p></div>
      <ul>${HELPS.map(([i, a, b]) => `<li>${svg(NAV_ICONS[i])}<div><b>${a}</b><p>${b}</p></div></li>`).join('')}</ul></section>
    <section class="path"><div class="wrap"><h2>บ้านเสร็จทีละส่วน ตามงานที่ทำเสร็จจริง</h2><ol>${L.STAGES.map((s, i) => `<li>${House.html(L.STAGES.map((_, j) => (j <= i ? 1 : 0)))}<span>${PATH[i][0]}</span><b>${s.title}</b><p>${PATH[i][1]}</p></li>`).join('')}</ol></div></section>
    <section class="wrap roles"><h2>เปิดมาแล้วเจองานของตัวเอง</h2><ul>${ROLES.map(([a, b]) => `<li><b>${a}</b><p>${b}</p></li>`).join('')}</ul><button class="gold" data-act="top">เข้าสู่ระบบเพื่อเริ่ม</button></section></div>`;
}

// ---------- พนักงานใหม่ ----------
function todos(p) {
  const n = daysLeft(p), docs = task(p, 'docs'), learn = task(p, 'learn'), back = L.DOCS.filter((d) => L.docState(p, d) === 'returned');
  return [
    !task(p, 'contract').doneOn && ['เซ็นสัญญาจ้าง', due(task(p, 'contract')), 'docs', 'เซ็นสัญญา'],
    back.length && [`ส่งใหม่: ${back.join(', ')}`, '<span class="bad">HR ส่งกลับมาให้แก้</span>', 'docs', 'ดูเหตุผล'],
    !docs.doneOn && !back.length && [`ส่งเอกสารอีก ${docs.list.length - docs.ticked.length} รายการ`, due(docs), 'docs', 'ส่งเอกสาร'],
    n <= 0 && !learn.doneOn && [`เรียนอีก ${learn.list.length - learn.ticked.length} บท`, due(learn), 'learn', learn.ticked.length ? 'เรียนต่อ' : 'เริ่มเรียน'],
  ].filter(Boolean);
}

const benefitDates = (p) => { const end = L.addDays(p.startDate, L.PROBATION_DAYS - 1); return [['ประกันสังคม', p.startDate], ['เงินเดือนรอบแรก', L.firstPay(p.startDate)], ['ประกันกลุ่ม', end], ['กองทุนสำรองเลี้ยงชีพ', end], ['ลาพักร้อน', L.addDays(p.startDate, 365)]]; };
const benefitRows = (list) => `<ul class="list">${list.map(([x, d]) => row(x, date(d), d <= db.today ? chip('ใช้ได้แล้ว', 'ok') : chip(`อีก ${L.daysBetween(db.today, d)} วัน`))).join('')}</ul>`;
const ABOUT = ['เรื่องไหนควรถามใคร', 'เงินเข้าทางไหน สวัสดิการเริ่มเมื่อไร', 'ลาป่วย ลากิจ หรือมาสาย ต้องบอกใคร', 'ดูแลรหัสผ่านและข้อมูลลูกค้าอย่างไร'];
// ส่วนล่างของหน้าแรก: วันสำคัญ คนที่ช่วยได้ บทเรียน สวัสดิการ
function hireMore(p) {
  const at = (key, title, text) => { const t = task(p, key); return !t.doneOn && t.due >= db.today && [t.due, title, text]; };
  const dates = [at('contract', 'วันสุดท้ายที่เซ็นสัญญาได้', 'วาดลายเซ็นหรือพิมพ์ชื่อก็ได้'), at('docs', 'วันสุดท้ายที่ส่งเอกสาร', 'ทยอยส่งทีละไฟล์ได้'),
    p.startDate >= db.today && [p.startDate, 'วันแรกของการทำงาน', 'เจอกัน 8.30 น. ที่ล็อบบี้'], at('learn', 'เรียนบทสั้นให้ครบ 4 บท', 'เรียนตอนไหนก็ได้ก่อนวันนี้'),
    at('month', 'คุยกับหัวหน้างาน', 'เล่าได้เลยว่าเดือนแรกเป็นอย่างไร'), at('evaluate', 'ครบกำหนดทดลองงาน', 'หัวหน้างานประเมินจาก 4 เรื่องที่บอกไว้ล่วงหน้า')].filter(Boolean).sort((a, b) => a[0].localeCompare(b[0])).slice(0, 4);
  const past = [['contract', 'เซ็นสัญญา'], ['orient', 'เริ่มงานวันแรก'], ['learn', 'เรียนครบ 4 บท'], ['evaluate', 'ผ่านทดลองงาน']].map(([k, x]) => [task(p, k), x]).filter(([t]) => t.doneOn).map(([t, x]) => [t.doneOn, x, 'เสร็จแล้ว']);
  const people = [['buddy', 'Buddy'], [p.managerId, 'หัวหน้างาน'], ['hr', 'HR']];
  const learn = task(p, 'learn'), open = daysLeft(p) <= 0;
  return `${p.profile ? '' : `<section class="card b-profile"><div><h2>เล่าให้ทีมรู้จักคุณ</h2><p class="note">ชื่อเล่น ที่อยู่ และคนที่ติดต่อได้เมื่อมีเหตุฉุกเฉิน ใช้เวลาไม่กี่นาที</p></div>${go('docs', 'กรอกข้อมูล', 'soft')}</section>`}<section class="card b-dates"><h2>${dates.length ? 'วันสำคัญของคุณ' : 'เส้นทางที่ผ่านมา'}</h2>${agenda(dates.length ? dates.map(([d, a, b]) => [d, a, bits(away(d), b)]) : past)}</section>
      <section class="card b-people"><h2>มีเรื่องอะไร ถามใครดี</h2><ul class="list">${people.map(([id, r]) => `<li>${avatar(STAFF[id][0])}<div><b>${topic(id)}</b><span>${bits(STAFF[id][0], r)}</span></div><button class="soft" data-act="chatWith" data-id="${id}" aria-label="ทัก${STAFF[id][0]}">ทัก</button></li>`).join('')}</ul><p class="after">${go('chat', 'ทักคนอื่น', 'soft')}</p></section>
      <section class="card b-learn"><h2>บทเรียนสั้น ${learn.ticked.length}/${learn.list.length}</h2><ul class="list">${L.LESSONS.map((x, i) => row(x, ABOUT[i], learn.ticked.includes(x) ? chip('จบแล้ว', 'ok') : open ? `<button class="soft" data-act="lesson" data-i="${i}">เริ่มเรียน</button>` : '')).join('')}</ul>${open ? '' : `<p class="note after">เปิดให้เรียนในวันแรก ${date(p.startDate)}</p>`}</section>
      <section class="card b-ben"><h2>สวัสดิการที่จะได้ใช้</h2>${benefitRows(benefitDates(p).slice(0, 4))}<p class="note after">เป็นวันที่สมมติ จนกว่า HR จะยืนยันนโยบาย</p></section>`;
}

// ชื่อเล่นทีมเห็นได้ ส่วนที่อยู่และผู้ติดต่อฉุกเฉินเห็นเฉพาะเจ้าตัวกับ HR
const PROFILE = [['nickname', 'ชื่อเล่น', 'เช่น ปาล์ม', 30], ['address', 'ที่อยู่ปัจจุบัน', 'เช่น 99/1 ถนนตัวอย่าง กรุงเทพฯ', 160], ['contact', 'ผู้ติดต่อฉุกเฉิน', 'ชื่อและนามสกุล', 60], ['relation', 'เกี่ยวข้องเป็น', 'เช่น แม่ พี่ เพื่อน', 30], ['phone', 'เบอร์โทรผู้ติดต่อ', 'เช่น 0800000000', 12]];
const called = (p) => `${esc(p.name)}${p.profile ? ` (${esc(p.profile.nickname)})` : ''}`;
const profileList = (p) => `<dl>${PROFILE.map(([k, x]) => `<dt>${x}</dt><dd>${esc(p.profile[k])}</dd>`).join('')}</dl>`;
let editing = false;
function profileCard(p) {
  return `<section class="card profile"><h2>ข้อมูลของคุณ</h2>${p.profile && !editing ? `${profileList(p)}<button class="soft" data-act="editProfile">แก้ไข</button>`
    : `<p class="note">ชื่อเล่นทีมเห็นได้ ส่วนที่อยู่และผู้ติดต่อฉุกเฉินเห็นเฉพาะ HR เดโมนี้ใช้ข้อมูลสมมติเท่านั้น</p><form data-form="profile"><div class="fields">${PROFILE.map(([k, x, hint, max]) => `<label>${x}<input name="${k}" maxlength="${max}" placeholder="${hint}" autocomplete="off" ${k === 'phone' ? 'inputmode="tel"' : ''} value="${esc(p.profile?.[k] || '')}" required></label>`).join('')}</div><button>บันทึกข้อมูล</button></form>`}</section>`;
}

const hire = {
  home(p) {
    const n = daysLeft(p), todo = todos(p), now = L.currentStage(p, db.today), next = L.pending([p], db.today).map((x) => x.t).find((t) => t.owner !== 'newhire'), prep = p.tasks.filter((t) => t.stage === 1 && t.key !== 'hello');
    const title = L.passed(p) ? `ยินดีด้วย${first(p)}<br>คุณผ่านแล้ว` : n > 0 ? `อีก ${n} วัน<br>เจอกันวันแรก` : n === 0 ? `ยินดีต้อนรับ${first(p)}<br>วันแรกของคุณ` : `วันที่ ${1 - n}<br>ของคุณกับทีม`;
    const last = db.chats.filter((m) => m.to === p.id).at(-1), from = contact(last?.from) || contact('buddy');
    const text = todo.length ? `เหลือ ${todo.length} เรื่องที่รอคุณ` : L.passed(p) ? 'ผ่านทดลองงานเรียบร้อย บ้านของคุณพร้อมเข้าอยู่' : 'คุณทำครบแล้ว ที่เหลือทีมดูแลให้';
    return `${stage(p, { title, text, button: todo[0] ? go(todo[0][2], todo[0][3], 'gold') : n >= 0 ? go('day1', 'ดูแผนวันแรก', 'gold') : go('benefits', 'ดูสวัสดิการของฉัน', 'gold') })}
      <div class="bento"><section class="card b-todo"><h2>สิ่งที่ต้องทำ</h2>${todo.length ? `<ul class="list">${todo.map(([a, b, page, label]) => row(a, b, go(page, label, 'soft'))).join('')}</ul>` : empty('ตอนนี้ไม่มีเรื่องที่ต้องทำ')}${next ? `<p class="after">ขั้นต่อไป <b>${L.OWNERS[next.owner]} ${next.title}</b> ${due(next)}</p>` : ''}</section>
      <section class="card dark b-chat"><h2>${esc(from.name)}</h2><p class="quote">${last ? esc(last.text) : 'Buddy ของคุณ ทักไปคุยก่อนได้เลย'}</p><button class="gold" data-act="chatWith" data-id="${from.id}">${last ? 'ตอบกลับ' : 'ส่งข้อความ'}</button></section>
      <section class="card b-prep"><h2>ทีมเตรียมให้แล้ว ${prep.filter((t) => t.doneOn).length}/${prep.length}</h2><ul class="prep">${prep.map((t) => `<li class="${t.doneOn ? 'ok' : ''}">${svg(t.doneOn ? NAV_ICONS.evaluate : NAV_ICONS.day1)}<b>${t.title}</b><span>${t.doneOn ? 'พร้อมแล้ว' : `${L.OWNERS[t.owner]} กำลังเตรียม`}</span></li>`).join('')}</ul></section>
      <section class="card sand b-mood"><h2>ช่วงนี้รู้สึกอย่างไร</h2><div class="moods">${L.MOODS.map((m, i) => `<button data-act="mood" data-stage="${now}" data-mood="${i}" aria-pressed="${p.moods[now] === i}">${face(i)}${m}</button>`).join('')}</div><p class="note">ไม่ตอบก็ได้ HR จะเห็นคำตอบ เพื่อช่วยดูแลคุณ</p></section>
      ${hireMore(p)}</div>`;
  },
  docs(p) {
    const c = task(p, 'contract'), d = task(p, 'docs');
    const text = { none: ['ยังไม่ส่ง', ''], sent: ['รอ HR ตรวจ', 'wait'], ok: ['ผ่านแล้ว', 'ok'], returned: ['ส่งใหม่', 'late'] };
    return `<h1>สัญญาและเอกสาร</h1>
      <div class="grid docs"><section class="card contract"><h2>สัญญาจ้างงาน</h2>
        <dl><dt>พนักงาน</dt><dd>${esc(p.name)}</dd><dt>ตำแหน่ง</dt><dd>${esc(p.position)}</dd><dt>หน่วยงาน</dt><dd>${boss(p).department}</dd><dt>หัวหน้างาน</dt><dd>${boss(p).name}</dd><dt>เริ่มงาน</dt><dd>${date(p.startDate)}</dd><dt>ทดลองงาน</dt><dd>${L.PROBATION_DAYS} วัน ถึง ${date(L.addDays(p.startDate, L.PROBATION_DAYS - 1))}</dd></dl>
        ${c.doneOn ? `${p.signature ? signature(p) : ''}<p class="good">เซ็นแล้ว ${date(c.doneOn)}</p>`
    : `<form data-form="sign"><label for="pad">วาดลายเซ็นในกรอบ</label><canvas id="pad"></canvas><label>หรือพิมพ์ชื่อและนามสกุล<input name="name" autocomplete="off" placeholder="${esc(p.name)}"></label><div class="actions"><button>เซ็นสัญญา</button><button type="button" class="soft" data-act="clearPad">ล้างลายเซ็น</button></div></form>`}</section>
      <section class="card"><h2>เอกสาร ${d.ticked.length}/${d.list.length}</h2><p class="note">PDF, JPG หรือ PNG ไม่เกิน 10 MB ส่งภายใน ${date(d.due)}</p>
        <ul class="list">${L.DOCS.map((x) => { const s = L.docState(p, x), f = p.files[x]; return row(x, s === 'returned' ? `<span class="bad">${esc(f.reason)}</span>` : f?.name ? `${esc(f.name)}, ${size(f.size)}` : s === 'none' ? 'ยังไม่มีไฟล์' : 'ส่งแล้ว', `${s === 'none' ? '' : chip(...text[s])}${s === 'ok' ? '' : `<label class="upload">${s === 'none' ? 'เลือกไฟล์' : 'เปลี่ยนไฟล์'}<input type="file" data-doc="${x}" accept=".pdf,.jpg,.jpeg,.png" aria-label="เลือกไฟล์${x}"></label>`}`); }).join('')}</ul></section></div>${profileCard(p)}`;
  },
  day1(p) {
    const plan = [['8.30', `เจอ${STAFF.buddy[0].split(' ')[0]} Buddy ของคุณ`, 'ที่ล็อบบี้ ไม่ต้องเดินหาเอง'], ['9.00', 'รับบัตรพนักงานและโน้ตบุ๊ก', 'IT ช่วยเข้าใช้งานครั้งแรก'], ['10.00', 'ปฐมนิเทศแบบสั้น', 'เรื่องที่เหลือเรียนเองได้ในเดือนแรก'], ['12.00', 'กินข้าวกับทีม', 'Buddy ไปด้วย'], ['13.30', 'คุยแผนสัปดาห์แรก', `กับ${boss(p).name} หัวหน้างานของคุณ`]];
    const items = [['laptop', 'โน้ตบุ๊ก'], ['account', 'อีเมลพนักงาน'], ['badge', 'บัตรพนักงานและโต๊ะ'], ['plan', 'แผนงานสัปดาห์แรก']];
    return `<h1>วันแรกของคุณ ${date(p.startDate)}</h1>
      <div class="grid"><section class="card"><h2>กำหนดการ</h2><ol class="plan-day">${plan.map(([h, a, b]) => `<li><time>${h}</time><div><b>${a}</b><span>${b}</span></div></li>`).join('')}</ol></section>
      <section class="card"><h2>ของที่รอคุณอยู่ ${items.filter(([k]) => task(p, k).doneOn).length}/${items.length}</h2><ul class="list">${items.map(([k, x]) => { const t = task(p, k); return row(x, t.note ? esc(t.note) : `ผู้ดูแล: ${L.OWNERS[t.owner]}`, t.doneOn ? chip('พร้อมแล้ว', 'ok') : chip('กำลังเตรียม')); }).join('')}</ul></section></div>`;
  },
  learn(p) {
    const t = task(p, 'learn'), open = me.open;
    if (daysLeft(p) > 0) return `<h1>บทเรียน</h1><section class="card">${empty(`เปิดให้เรียนวันแรก ${date(p.startDate)}`)}</section>`;
    if (open !== null && L.LESSONS[open]) {
      const l = LESSON[open], done = t.ticked.includes(L.LESSONS[open]);
      return `<button class="back" data-act="page" data-page="learn">กลับไปบทเรียนทั้งหมด</button><section class="card lesson"><h1>${L.LESSONS[open]}</h1>${l.read.map((x) => `<p>${x}</p>`).join('')}
        <h2>${l.q}</h2><div class="answers">${l.a.map((x, i) => `<button class="soft" data-act="quiz" data-i="${i}" ${done ? 'disabled' : ''}>${x}</button>`).join('')}</div>${done ? '<p class="good">เรียนบทนี้จบแล้ว</p>' : ''}</section>`;
    }
    return `<h1>บทเรียน ${t.ticked.length}/${t.list.length}</h1><p class="lead">บทละไม่กี่นาที เรียนตอนไหนก็ได้ภายใน ${date(t.due)}</p><div class="tiles">${L.LESSONS.map((x, i) => `<button data-act="lesson" data-i="${i}"><b>${x}</b>${t.ticked.includes(x) ? chip('จบแล้ว', 'ok') : chip('เริ่มเรียน', 'wait')}</button>`).join('')}</div>`;
  },
  benefits(p) {
    return `<h1>สวัสดิการของฉัน</h1><p class="lead">นับจากวันเริ่มงานของคุณ เป็นวันที่สมมติ จนกว่า HR จะยืนยันนโยบาย</p>
      <section class="card">${benefitRows(benefitDates(p))}</section>`;
  },
  chat: (p) => {
    const laptop = task(p, 'laptop');
    const faq = [['ต้องส่งเอกสารอะไรบ้าง', `ส่งอย่างละ 1 ไฟล์ในหน้าสัญญาและเอกสาร: ${L.DOCS.join(', ')}`], ['วันแรกต้องไปที่ไหน', `ล็อบบี้ เวลา 8.30 น. วันที่ ${date(p.startDate)}`],
      ['โน้ตบุ๊กพร้อมหรือยัง', laptop.doneOn ? 'พร้อมแล้ว รับได้ในวันแรก' : `IT กำลังเตรียม กำหนดเสร็จ ${date(laptop.due)}`], ['ทดลองงานดูจากอะไร', L.CRITERIA.join(', ')]];
    return chatPage(`<section class="card faq"><h2>คำตอบที่มีอยู่แล้ว</h2>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`);
  },
};

const signature = (p) => (p.signature.startsWith('data:image/png') ? `<img class="signature" src="${esc(p.signature)}" alt="ลายเซ็นของ${first(p)}">` : `<p class="signature">${esc(p.signature)}</p>`);

// ---------- ข้อความ ----------
// ทุกบัญชีทักกันได้หมด เป็นแชทตัวต่อตัว เห็นเฉพาะสองคนที่คุยกัน
const TOPICS = { buddy: 'เรื่องทั่วไปในที่ทำงาน', hr: 'สัญญา เอกสาร และสวัสดิการ', it: 'โน้ตบุ๊ก อีเมล และบัญชีใช้งาน', admin: 'บัตรพนักงานและโต๊ะทำงาน', payroll: 'เงินเดือนและบัญชีรับเงิน' };
const topic = (id) => TOPICS[id] || 'งานและเป้าหมาย';
function contact(id) {
  const p = person(id); if (p) return { id, name: p.name, role: p.position, about: `พนักงานใหม่ ${boss(p).department}` };
  if (!STAFF[id]) return null;
  const mine = person(me.user)?.managerId === id;
  return { id, name: STAFF[id][0], role: mine ? 'หัวหน้างานของคุณ' : STAFF[id][1], about: L.MANAGERS[id] ? L.MANAGERS[id].department : topic(id) };
}
// พนักงานใหม่เห็น Buddy กับหัวหน้าของตัวเองก่อน
function contacts() {
  const near = role() === 'newhire' ? ['buddy', person(me.user).managerId, 'hr'] : [];
  return [...new Set([...near, ...Object.keys(STAFF), ...db.people.map((p) => p.id)])].filter((id) => id !== me.user).map(contact);
}
const askers = () => (role() === 'newhire' ? [] : db.people.filter((p) => L.waiting(db.chats, me.user, p.id))); // พนักงานใหม่ที่รอคำตอบจากเรา
function thread(c) {
  const p = person(c.id), list = L.chatOf(db.chats, me.user, c.id);
  return `<section class="card thread"><button class="back" data-act="page" data-page="chat">กลับไปรายชื่อ</button><div class="with">${avatar(c.name)}<div><h2>${p && role() !== 'newhire' ? called(p) : esc(c.name)}</h2><span>${bits(esc(c.role), c.about)}</span></div></div><div class="messages">${list.map((m) => { const mine = m.from === me.user; return `<div class="msg ${mine ? 'mine' : ''}">${mine ? '' : avatar(c.name)}<div><p>${esc(m.text)}</p><span>${date(m.on)}</span></div></div>`; }).join('') || empty('ยังไม่มีข้อความ เริ่มทักก่อนได้เลย')}</div>
    <form class="compose" data-form="say" data-id="${c.id}"><input name="text" maxlength="300" aria-label="ข้อความถึง${esc(c.name)}" placeholder="พิมพ์ข้อความ" autocomplete="off" required><button>ส่ง</button></form></section>`;
}
function chatPage(extra = '') {
  const all = contacts(), now = all.find((c) => c.id === me.open), wait = askers().length;
  const last = (c) => db.chats.findLastIndex((m) => (m.from === me.user && m.to === c.id) || (m.from === c.id && m.to === me.user));
  const talked = all.filter((c) => last(c) >= 0).sort((a, b) => last(b) - last(a)), rest = all.filter((c) => !talked.includes(c));
  const item = (c, line) => `<button data-act="chatWith" data-id="${c.id}" data-find="${esc(`${c.name} ${c.role} ${c.about}`.toLowerCase())}" aria-pressed="${c === now}">${avatar(c.name)}<span><b>${esc(c.name)}</b><span>${line}</span></span>${askers().some((p) => p.id === c.id) ? '<i class="dot" title="รอคำตอบ"></i>' : ''}</button>`;
  const group = (title, list, line) => (list.length ? `<div class="group"><h2>${title}</h2>${list.map((c) => item(c, line(c))).join('')}</div>` : '');
  return `<h1>${wait ? `${wait} คนรอคำตอบ` : 'ข้อความ'}</h1><div class="inbox ${now ? 'open' : ''}"><div class="people"><form class="find" data-form="find" data-id="chat" role="search"><input type="search" name="q" autocomplete="off" aria-label="ค้นหาคนที่อยากทัก" placeholder="ค้นหาชื่อ ฝ่าย หรือเรื่อง"></form>
    ${group('คุยล่าสุด', talked, (c) => { const m = db.chats[last(c)]; return `${m.from === me.user ? 'คุณ: ' : ''}${esc(m.text)}`; })}${group(talked.length ? 'ทักคนอื่น' : 'ทักใครก็ได้', rest, (c) => `${esc(c.role)} · ${c.about}`)}<p class="empty none" role="status" hidden>ไม่พบใครตรงกับที่ค้นหา</p></div>
    <div class="talk">${now ? thread(now) : `<section class="card pick">${empty('เลือกคนที่อยากคุยด้วยจากรายชื่อ ข้อความเห็นเฉพาะคุณกับคนนั้น')}</section>`}${extra}</div></div>`;
}

// ---------- HR ----------
function hrHome() {
  const all = L.pending(db.people, db.today), late = all.filter((x) => x.late), todo = all.filter((x) => x.t.due <= db.today);
  const worried = db.people.filter((p) => L.latestMood(p) === 0 && !L.passed(p));
  const talks = db.people.filter(L.talking);
  const act = ({ p, t }) => (t.key === 'evaluate' && L.talking(p) ? chip('รอ HR คุย', 'wait') : t.key === 'verify' ? go('review', 'ตรวจเอกสาร', 'soft') : t.owner === 'hr' ? doneForm(p, t) : t.nudged ? chip('เตือนแล้ว') : `<button class="soft" data-act="nudge" data-id="${p.id}" data-key="${t.key}">เตือน${/^[A-Z]/.test(L.OWNERS[t.owner]) ? ' ' : ''}${L.OWNERS[t.owner]}</button>`);
  return `<div class="head"><div><h1>${late.length ? `${late[0].t.title.replace('เตรียม', '')}ของ${first(late[0].p)}เลยกำหนด ${L.daysBetween(late[0].t.due, db.today)} วัน` : talks.length ? `หัวหน้างานขอคุยเรื่อง${first(talks[0])}` : 'ทุกคนเป็นไปตามแผน'}</h1><p class="lead">พนักงานใหม่ ${db.people.length} คน${worried.length ? ` ${worried.map(first).join(' และ ')}บอกว่ากำลังกังวล` : ''}</p></div>${go('add', 'เพิ่มพนักงานใหม่', 'gold')}</div>
    ${person(L.PALM.id) ? '' : `<section class="incoming">${avatar(L.PALM.name)}<div><b>Manpower ส่งพนักงานใหม่มา 1 คน</b><span>${L.PALM.name}, ${L.PALM.position}, เริ่มงาน ${date(L.PALM.startDate)}</span></div><button class="gold" data-act="accept">รับเข้าระบบ</button></section>`}
    <section class="street" aria-label="พนักงานใหม่ทุกคน">${db.people.map((p) => { const l = lateTasks(p).length; return `<button data-act="open" data-id="${p.id}">${homeOf(p)}<span class="plate"><b>${esc(p.name)}</b><span>${when(p)}</span>${segments(p)}${l ? chip(`เลยกำหนด ${l} งาน`, 'late') : L.latestMood(p) === 0 && !L.passed(p) ? chip('กำลังกังวล', 'wait') : ''}</span></button>`; }).join('')}</section>
    ${talks.length ? `<section class="card strong"><h2>หัวหน้างานขอคุยเรื่องทดลองงาน</h2><ul class="list">${talks.map((p) => { const c = task(p, 'evaluate').concern; return row(esc(p.name), bits(boss(p).name, esc(c.reason)), `<form class="inline" data-form="answer" data-id="${p.id}"><input name="reply" aria-label="ผลที่คุยกันเรื่อง${first(p)}" placeholder="ผลที่คุยกัน" maxlength="160" required><button>บันทึก</button></form>`); }).join('')}</ul></section>` : ''}
    <section class="card"><h2>ต้องตามวันนี้</h2>${todo.length ? `<ul class="list">${todo.map((x) => row(x.t.title, bits(esc(x.p.name), `รอ${/^[A-Z]/.test(L.OWNERS[x.t.owner]) ? ' ' : ''}${L.OWNERS[x.t.owner]}`, due(x.t)), act(x))).join('')}</ul>` : empty('วันนี้ไม่มีงานที่ต้องตาม')}</section>
    ${hrMore(all)}`;
}
const FILTERS = { all: 'ทุกคน', before: 'ยังไม่เริ่มงาน', trial: 'กำลังทดลองงาน', late: 'มีงานเลยกำหนด', passed: 'ผ่านทดลองงานแล้ว' };
const phase = (p) => (L.passed(p) ? 'passed' : daysLeft(p) > 0 ? 'before' : 'trial');
// ส่วนล่างของภาพรวม: ตัวเลข ปฏิทิน งานแยกตามฝ่าย และรายชื่อที่ค้นหาได้
function hrMore(all) {
  const count = (x) => db.people.filter((p) => phase(p) === x).length;
  const files = db.people.reduce((a, p) => a + L.DOCS.filter((d) => L.docState(p, d) === 'sent').length, 0);
  const owners = Object.entries(L.OWNERS).map(([k, name]) => { const mine = all.filter((x) => x.t.owner === k); return [name, mine.length, mine.filter((x) => x.late).length, mine[0]]; }).sort((a, b) => b[2] - a[2] || b[1] - a[1]);
  return `${stats([['รอเริ่มงาน', count('before')], ['กำลังทดลองงาน', count('trial')], ['งานเลยกำหนด', all.filter((x) => x.late).length, 'late'], ['ไฟล์รอตรวจ', files, 'wait']])}
    <div class="grid"><section class="card"><h2>4 สัปดาห์ข้างหน้า</h2>${calendar()}</section>
    <section class="card"><h2>งานที่เหลือของแต่ละฝ่าย</h2><ul class="list tight">${owners.map(([name, n, late, next]) => row(name, n ? bits(next.t.title, first(next.p)) : 'ไม่มีงานเหลือ', `${late ? chip(`ช้า ${late}`, 'late') : ''}<strong class="count">${n}</strong>`)).join('')}</ul></section></div>
    <section class="card people-list"><h2>พนักงานใหม่ทุกคน</h2><form class="find" data-form="find" role="search"><label>ค้นหา<input type="search" name="q" autocomplete="off" placeholder="ชื่อ ตำแหน่ง หรือฝ่าย"></label><label>แสดง<select name="show">${Object.entries(FILTERS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label></form>
      <ul class="list">${db.people.map((p) => { const late = lateTasks(p).length; return `<li data-find="${esc(`${p.name} ${p.position} ${boss(p).department}`.toLowerCase())}" data-tags="${phase(p)}${late ? ' late' : ''}">${avatar(p.name)}<div><b>${esc(p.name)}</b><span>${bits(esc(p.position), boss(p).department, when(p))}</span></div>${late ? chip(`เลยกำหนด ${late} งาน`, 'late') : ''}<span class="done-of">เสร็จ ${p.tasks.filter((t) => t.doneOn).length}/${p.tasks.length} งาน</span><button class="soft" data-act="open" data-id="${p.id}" aria-label="ดูรายละเอียดของ${first(p)}">ดูรายละเอียด</button></li>`; }).join('')}</ul><p class="empty none" role="status" hidden>ไม่พบใครตรงกับที่ค้นหา ลองพิมพ์สั้นลง หรือเลือกแสดงทุกคน</p></section>`;
}
// กรองโดยซ่อนแถว ไม่วาดหน้าใหม่ จึงพิมพ์ต่อได้ลื่น
function applyFind() {
  const f = document.querySelector('.find'); if (!f) return;
  const q = f.elements.q.value.trim().toLowerCase(), show = f.elements.show?.value || 'all';
  const rows = [...document.querySelectorAll('[data-find]')];
  rows.forEach((el) => { el.hidden = !(el.dataset.find.includes(q) && (show === 'all' || (el.dataset.tags || '').split(' ').includes(show))); });
  document.querySelector('.none').hidden = rows.some((el) => !el.hidden);
}
function calendar() {
  const from = L.addDays(db.today, -new Date(db.today).getUTCDay()), days = Array.from({ length: 28 }, (_, i) => L.addDays(from, i));
  const own = (p, key, title, text) => { const t = task(p, key); return t.doneOn ? [] : [[t.due, title, text]]; };
  const events = db.people.flatMap((p) => [...own(p, 'verify', `ตรวจเอกสารของ${first(p)}ให้เสร็จ`, 'งานของ HR'), ...own(p, 'month', `${first(p)}คุยติดตามผลเดือนแรก`, `กับ${boss(p).name}`), [p.startDate, `${first(p)}เริ่มงานวันแรก`, `${esc(p.position)}`], ...own(p, 'evaluate', `${first(p)}ครบกำหนดทดลองงาน`, `${boss(p).name} เป็นคนประเมิน`)])
    .filter(([d]) => d >= db.today && d <= days[27]).sort((a, b) => a[0].localeCompare(b[0])).slice(0, 5);
  const has = new Set(events.map(([d]) => d));
  return `<div class="cal" aria-hidden="true">${['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'].map((x) => `<b>${x}</b>`).join('')}${days.map((d) => `<i class="${has.has(d) ? 'has' : ''} ${d === db.today ? 'now' : ''} ${d < db.today ? 'past' : ''}">${Number(d.slice(8))}</i>`).join('')}</div>${events.length ? agenda(events.map(([d, a, b]) => [d, a, bits(away(d), b)])) : empty('ช่วงนี้ยังไม่มีวันสำคัญ')}`;
}

function hrPerson(p) {
  const concern = task(p, 'evaluate').concern;
  return `<button class="back" data-act="page" data-page="home">กลับไปภาพรวม</button>
    ${stage(p, { title: esc(p.name), text: `${esc(p.position)}, ${boss(p).department}<br>หัวหน้างาน ${boss(p).name}<br>เริ่มงาน ${date(p.startDate)}, ${when(p)}`, button: `<button class="gold" data-act="chatWith" data-id="${p.id}">ส่งข้อความ</button>` })}
    <div class="grid wide"><div>${L.STAGES.map((s, i) => `<section class="card"><h2>${s.title}</h2><ul class="list">${p.tasks.filter((t) => t.stage === i).map((t) => row(t.title, bits(L.OWNERS[t.owner], due(t)), t.owner === 'hr' && !t.doneOn ? (t.key === 'verify' ? go('review', 'ตรวจเอกสาร', 'soft') : doneForm(p, t)) : t.doneOn ? chip('เสร็จ', 'ok') : '')).join('')}</ul></section>`).join('')}</div>
    <div><section class="card"><h2>ความรู้สึกแต่ละช่วง</h2><ul class="list">${L.STAGES.map((s, i) => row(s.name, p.moods[i] === undefined ? 'ยังไม่ตอบ' : L.MOODS[p.moods[i]], p.moods[i] === undefined ? '' : `<span class="mood m${p.moods[i]}">${face(p.moods[i])}</span>`)).join('')}</ul></section>
    ${concern ? `<section class="card"><h2>เรื่องที่หัวหน้างานขอคุย</h2><p>${esc(concern.reason)}</p><p class="note">${concern.reply ? `ผลที่คุยกัน: ${esc(concern.reply)}` : 'ยังไม่ได้บันทึกผล ตอบได้ในหน้าภาพรวม'}</p></section>` : ''}
    <section class="card"><h2>ข้อมูลที่กรอกเอง</h2>${p.profile ? profileList(p) : empty('ยังไม่ได้กรอก')}</section>
    ${p.signature ? `<section class="card"><h2>ลายเซ็นในสัญญา</h2>${signature(p)}</section>` : ''}
    <section class="card"><h2>เลื่อนวันเริ่มงาน</h2>${daysLeft(p) > 0 ? `<form data-form="move" data-id="${p.id}"><label>วันเริ่มงานใหม่<input type="date" name="date" value="${p.startDate}" min="${L.addDays(db.today, 1)}" required></label><button class="soft">เลื่อนวัน</button></form><p class="note">งานที่ยังไม่เสร็จขยับตามให้เอง</p>` : empty('เริ่มงานแล้ว จึงเลื่อนไม่ได้')}</section></div></div>`;
}

function hrReview() {
  const list = db.people.map((p) => [p, L.DOCS.filter((d) => L.docState(p, d) === 'sent')]).filter(([, d]) => d.length);
  const n = list.reduce((a, [, d]) => a + d.length, 0);
  return `<h1>${n ? `รอตรวจ ${n} ไฟล์` : 'ตรวจเอกสารครบแล้ว'}</h1>${list.map(([p, docs]) => `<section class="card"><h2>${esc(p.name)}</h2><ul class="list review">${docs.map((d) => { const f = p.files[d]; return row(d, f?.name ? `${esc(f.name)}, ${size(f.size)}` : 'ส่งแล้ว', `<div class="actions">${f?.name ? `<button class="soft" data-act="view" data-id="${p.id}" data-doc="${d}">เปิดไฟล์</button>` : ''}<button data-act="approve" data-id="${p.id}" data-doc="${d}">ผ่าน</button><details><summary>ส่งกลับ</summary><form data-form="return" data-id="${p.id}" data-doc="${d}"><input name="reason" aria-label="เหตุผลที่ส่งกลับ" placeholder="เช่น ภาพไม่ชัด" maxlength="120" required><button class="soft">ส่งกลับ</button></form></details></div>`); }).join('')}</ul></section>`).join('') || `<section class="card">${empty('เมื่อพนักงานใหม่ส่งไฟล์ รายการจะขึ้นที่นี่')}</section>`}`;
}

// เผื่อที่ให้คนที่ Manpower ส่งมาแต่ยังไม่ได้กดรับ
const free = (k) => L.vacancy(db.people, k) - (!person(L.PALM.id) && L.PALM.managerId === k ? 1 : 0);
function hrAdd() {
  return `<h1>เพิ่มพนักงานใหม่</h1><p class="lead">บันทึกแล้วทุกฝ่ายได้งานของตัวเองทันที และพนักงานใหม่เข้าสู่ระบบได้เลย</p>
    <section class="card narrow"><form data-form="add"><label>ชื่อและนามสกุล<input name="name" maxlength="60" autocomplete="off" required></label><label>ตำแหน่ง<input name="position" maxlength="60" required></label>
    <label>หัวหน้างาน<select name="managerId">${Object.entries(L.MANAGERS).map(([k, m]) => `<option value="${k}" ${free(k) < 1 ? 'disabled' : ''}>${m.name}, ${m.department} (${free(k) < 1 ? 'เต็มแล้ว' : `ว่าง ${free(k)}`})</option>`).join('')}</select></label>
    <label>วันเริ่มงาน<input type="date" name="startDate" min="${L.addDays(db.today, 1)}" value="${L.addDays(db.today, 14)}" required></label><button>เพิ่มพนักงาน</button></form></section>`;
}

// ---------- ฝ่ายสนับสนุนและหัวหน้างาน ----------
function doneForm(p, t) {
  const note = NOTES[t.key];
  return note ? `<form class="inline" data-form="done" data-id="${p.id}" data-key="${t.key}"><input name="note" aria-label="${note[0]}" placeholder="${note[0]} เช่น ${note[1]}" maxlength="60" required><button>เสร็จแล้ว</button></form>`
    : t.key === 'hello' ? `<button data-act="chatWith" data-id="${p.id}">ส่งข้อความ</button>` : `<button data-act="done" data-id="${p.id}" data-key="${t.key}">เสร็จแล้ว</button>`;
}
function team() {
  const list = L.pending(db.people, db.today).filter((x) => x.t.owner === me.user);
  const now = list.filter((x) => x.t.due <= db.today || x.t.nudged), later = list.filter((x) => !now.includes(x)), week = L.addDays(db.today, 7);
  const soon = later.filter((x) => x.t.due <= week), far = later.filter((x) => x.t.due > week), coming = db.people.filter((p) => daysLeft(p) > 0);
  const rows = (xs) => `<ul class="list">${xs.map(({ p, t }) => row(`${t.title}ให้${first(p)}`, bits(when(p), due(t), t.nudged && '<span class="bad">HR ขอให้รีบ</span>'), doneForm(p, t))).join('')}</ul>`;
  return `<h1>${now.length ? `มี ${now.length} งานที่ต้องทำตอนนี้` : 'วันนี้ไม่มีงานค้าง'}</h1>
    ${workStats(list, me.user)}
    ${now.length ? `<section class="card strong"><h2>ทำก่อน</h2>${rows(now)}</section>` : ''}
    <div class="grid wide"><div><section class="card"><h2>ภายใน 7 วันนี้</h2>${soon.length ? rows(soon) : empty('7 วันนี้ไม่มีงานเพิ่ม')}</section>
      ${far.length ? `<section class="card"><h2>หลังจากนั้น</h2>${rows(far)}</section>` : ''}</div>
    <div><section class="card"><h2>คนที่กำลังจะมา</h2>${coming.length ? `<ul class="list">${coming.map((p) => { const mine = p.tasks.filter((t) => t.owner === me.user && t.stage < 2); return `<li>${avatar(p.name)}<div><b>${esc(p.name)}</b><span>${bits(esc(p.position), when(p))}</span></div>${mine.every((t) => t.doneOn) ? chip('เตรียมครบแล้ว', 'ok') : chip(`เตรียมแล้ว ${mine.filter((t) => t.doneOn).length}/${mine.length}`, 'wait')}</li>`; }).join('')}</ul>` : empty('ยังไม่มีใครรอเริ่มงาน')}</section>
      ${history(db.people, me.user)}</div></div>`;
}
function workStats(list, owner) {
  const people = owner === 'manager' ? myTeam() : db.people;
  return stats([['เลยกำหนด', list.filter((x) => x.late).length, 'late'], ['ครบกำหนดวันนี้', list.filter((x) => x.t.due === db.today).length, 'wait'], ['งานที่เหลือ', list.length], ['ทำเสร็จแล้ว', people.flatMap((p) => p.tasks).filter((t) => t.owner === owner && t.doneOn).length]]);
}
// งานที่เสร็จแล้ว ใหม่สุดขึ้นก่อน เกิน 4 รายการพับไว้
function history(people, owner) {
  const done = people.flatMap((p) => p.tasks.filter((t) => t.owner === owner && t.doneOn).map((t) => ({ p, t }))).sort((a, b) => b.t.doneOn.localeCompare(a.t.doneOn));
  const list = (xs) => `<ul class="list">${xs.map(({ p, t }) => row(`${t.title}ให้${first(p)}`, due(t), t.doneOn === db.today && !['hello', 'evaluate'].includes(t.key) ? `<button class="soft" data-act="reopen" data-id="${p.id}" data-key="${t.key}">ยกเลิก</button>` : '')).join('')}</ul>`;
  return `<section class="card"><h2>ทำเสร็จแล้ว</h2>${done.length ? list(done.slice(0, 4)) : empty('งานที่ทำเสร็จจะมาอยู่ตรงนี้')}${done.length > 4 ? `<details><summary>ดูอีก ${done.length - 4} งาน</summary>${list(done.slice(4))}</details>` : ''}</section>`;
}
const myTeam = () => db.people.filter((p) => p.managerId === me.user);
function seats() {
  const h = L.headcount(db.people, me.user);
  return `<section class="card dark"><h2>อัตรากำลัง ${h.filled}/${h.quota}</h2><div class="seats" aria-hidden="true">${Array.from({ length: h.quota }, (_, i) => House.html(i < h.filled ? [1, 1, 1, 1, 1] : [0, 0, 0, 0, 0])).join('')}</div><p class="note">${h.open ? `ว่าง ${h.open} ตำแหน่ง จะนับว่าเต็มเมื่อพนักงานผ่านทดลองงาน` : 'เต็มทุกตำแหน่งแล้ว'}</p></section>`;
}
function managerHome() {
  const people = myTeam(), list = L.pending(people, db.today).filter((x) => x.t.owner === 'manager');
  const ready = people.filter((p) => !L.passed(p) && !L.talking(p) && L.canEvaluate(p, db.today));
  return `<h1>พนักงานใหม่ในทีม ${people.length} คน</h1><p class="lead">${L.MANAGERS[me.user].department}</p>${ready.length ? `<section class="card strong"><h2>ถึงเวลาประเมินทดลองงาน</h2><ul class="list">${ready.map((p) => { const t = task(p, 'evaluate'), n = L.daysBetween(db.today, t.due); return row(esc(p.name), bits(n > 0 && away(t.due), due(t)), go('evaluate', 'เปิดแบบประเมิน')); }).join('')}</ul></section>` : ''}${workStats(list, 'manager')}<div class="grid wide"><div>${people.map((p) => `<section class="card member">${homeOf(p)}<div><h2>${called(p)}</h2><p>${bits(esc(p.position), when(p))}</p>${segments(p)}${((ts) => (ts.length ? `<ul class="list">${ts.map((t) => row(t.title, due(t), doneForm(p, t))).join('')}</ul>` : (L.passed(p) ? empty('ผ่านทดลองงานแล้ว') : L.talking(p) ? chip('รอคุยกับ HR', 'wait') : L.canEvaluate(p, db.today) ? go('evaluate', 'ประเมินทดลองงาน') : empty('เตรียมครบแล้ว เหลือประเมินเมื่อถึงเวลา'))))(p.tasks.filter((t) => t.owner === 'manager' && t.key !== 'evaluate' && !t.doneOn))}</div></section>`).join('') || `<section class="card">${empty('เมื่อ HR เพิ่มพนักงานใหม่ในทีมนี้ ชื่อจะขึ้นที่นี่')}</section>`}<div class="grid"><section class="card"><h2>กำหนดที่ใกล้ถึง</h2>${list.length ? agenda(list.slice(0, 4).map(({ p, t }) => [t.due, `${t.title}ของ${first(p)}`, due(t)])) : empty('ยังไม่มีกำหนดที่ต้องเตรียม')}</section>${history(people, 'manager')}</div></div>${seats()}</div>`;
}
function managerEvaluate() {
  return `<h1>ประเมินทดลองงาน</h1><div class="grid wide"><div>${myTeam().map((p) => {
    const e = task(p, 'evaluate'), c = e.concern;
    const body = e.doneOn ? '<p class="good">ผ่านทดลองงานแล้ว</p>' : !L.canEvaluate(p, db.today) ? `<p>เปิดให้ประเมิน ${date(L.addDays(e.due, -L.EVALUATE_AHEAD))} ก่อนครบกำหนด ${L.EVALUATE_AHEAD} วัน</p>`
      : L.talking(p) ? `${chip('รอคุยกับ HR', 'wait')}<p class="after">${esc(c.reason)}</p><p class="note">ส่งให้ HR แล้ว ${date(c.on)} ตำแหน่งนี้ยังไม่นับว่าเต็ม และพนักงานใหม่ไม่เห็นข้อความนี้</p>`
      : `${c ? `<p class="told"><b>ผลที่คุยกับ HR</b> ${esc(c.reply)}</p>` : ''}<p>ครบกำหนด ${date(e.due)} เลือกข้อที่ทำได้ตามที่คาดไว้</p><div class="ticks">${e.list.map((x) => `<label><input type="checkbox" data-tick="evaluate" data-id="${p.id}" value="${x}" ${e.ticked.includes(x) ? 'checked' : ''}>${x}</label>`).join('')}</div><div class="actions"><button data-act="done" data-id="${p.id}" data-key="evaluate" ${e.ticked.length < e.list.length ? 'disabled' : ''}>ยืนยันว่าผ่าน</button></div>
        <form class="concern" data-form="concern" data-id="${p.id}"><label>ยังไม่พร้อมยืนยัน คุยกับ HR ก่อน<input name="reason" maxlength="160" placeholder="เช่น งานยังไม่ตามเป้า อยากขอคำแนะนำ" autocomplete="off" required></label><button class="soft">ส่งให้ HR</button></form>`;
    return `<section class="card member">${homeOf(p)}<div><h2>${esc(p.name)}</h2>${body}</div></section>`;
  }).join('') || `<section class="card">${empty('ยังไม่มีพนักงานใหม่ในทีมนี้')}</section>`}</div>${seats()}</div>`;
}

// ---------- โครงหน้า ----------
function shell(content) {
  const r = role(), n = unread();
  const count = { review: r === 'hr' ? db.people.reduce((a, p) => a + L.DOCS.filter((d) => L.docState(p, d) === 'sent').length, 0) : 0, chat: askers().length };
  const sub = r === 'newhire' ? person(me.user).position : STAFF[me.user][1];
  const wide = (r === 'newhire' && me.page === 'home') || (r === 'hr' && me.page === 'home');
  return `<div class="shell ${wide ? 'tall' : ''}"><header><img src="logo.svg" alt="SUPALAI" width="150" height="34"><nav aria-label="เมนู">${Object.entries(PAGES[r]).map(([k, v]) => `<button data-act="page" data-page="${k}" ${k === me.page ? 'aria-current="page"' : ''}>${svg(NAV_ICONS[k])}<span>${v}</span>${count[k] ? `<em>${count[k]}</em>` : ''}</button>`).join('')}</nav>
      <button class="round" data-act="bell" aria-expanded="${bell}" aria-label="การแจ้งเตือน ${n} รายการใหม่">${svg(NAV_ICONS.bell)}${n ? `<em>${n}</em>` : ''}</button>
      <button class="user" data-act="menu" aria-expanded="${menu}">${avatar(myName())}<span><b>${esc(myName())}</b><span>${esc(sub)}</span></span></button>
      ${bell ? `<div class="pop"><h2>การแจ้งเตือน</h2>${myEvents().slice(0, 8).map((e) => `<button data-act="page" data-page="${e.page}" ${e.chat ? `data-id="${e.chat}"` : ''}><b>${esc(e.text)}</b><span>${date(e.on)}</span></button>`).join('') || empty('ยังไม่มีการแจ้งเตือน')}</div>` : ''}
      ${menu ? '<div class="pop menu"><button data-act="presenter">เครื่องมือนำเสนอ (F2)</button><button data-act="logout">ออกจากระบบ</button></div>' : ''}</header>
    <main><p class="today">${new Date(db.today).toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</p>${content}</main><footer>ใช้ข้อมูลสมมติ ไม่ใช่ระบบทางการของ<span class="nb">ศุภาลัย</span></footer></div>`;
}

// วันที่ข้ามไปได้: 5 ช่วง และวันที่ระบบเตือนหัวหน้าให้ประเมิน
const JUMPS = [...L.STAGES.map((s) => [s.name, s.offset]), [`วันที่ ${L.PROBATION_DAYS - L.EVALUATE_AHEAD}`, L.PROBATION_DAYS - 1 - L.EVALUATE_AHEAD]].sort((a, b) => a[1] - b[1]);
// สำหรับคนนำเสนอเท่านั้น เปิดด้วย F2 หรือจากเมนูบัญชี
function presenterPanel() {
  const base = person(presenterBase) || person(me.user) || person(L.PALM.id) || db.people.at(-1);
  return `<b>ข้ามเวลา</b><select id="base" aria-label="นับจากวันเริ่มงานของ">${db.people.map((p) => `<option value="${p.id}" ${p === base ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
    ${JUMPS.map(([name, offset]) => { const d = L.addDays(base.startDate, offset); return `<button data-act="jump" data-day="${d}" ${d <= db.today ? 'disabled' : ''}>${name}</button>`; }).join('')}<button data-act="reset">เริ่มใหม่ทั้งหมด</button><button data-act="presenter">ปิด</button>`;
}
let presenterBase = null;

const VIEWS = {
  newhire: () => (hire[me.page] || hire.home)(person(me.user)),
  hr: () => (me.page === 'chat' ? chatPage() : me.page === 'review' ? hrReview() : me.page === 'add' ? hrAdd() : person(me.open) ? hrPerson(person(me.open)) : hrHome()),
  team: () => (me.page === 'chat' ? chatPage() : team()),
  manager: () => (me.page === 'chat' ? chatPage() : me.page === 'evaluate' ? managerEvaluate() : managerHome()),
};

// วาดหน้าใหม่โดยไม่ทำให้ข้อความที่กำลังพิมพ์หาย แม้ข้อมูลเปลี่ยนมาจากอีกแท็บ (หน้าเข้าสู่ระบบเก็บค่าไว้ใน gate แล้ว)
const fieldKey = (el) => { const f = el.closest('form'); return f && el.name ? [f.dataset.form, f.dataset.id, f.dataset.key, f.dataset.doc, el.name].join('|') : null; };
const fields = () => [...$('app').querySelectorAll('form [name]')];
function render() {
  if (me.user && !person(me.user) && !STAFF[me.user]) me = { user: null, page: 'home', open: null };
  const draft = new Map(fields().filter((el) => !el.closest('.signin')).map((el) => [fieldKey(el), el.value])), active = fieldKey(document.activeElement || document.body);
  const caret = active && document.activeElement.selectionStart;
  $('app').innerHTML = me.user ? shell(VIEWS[role()]()) : login();
  fields().forEach((el) => {
    const k = fieldKey(el);
    if (draft.has(k)) el.value = draft.get(k);
    if (k === active) { el.focus(); if (typeof caret === 'number') try { el.setSelectionRange(caret, caret); } catch { /* ช่องวันที่ไม่มีเคอร์เซอร์ */ } }
  });
  $('presenter').hidden = !presenter;
  $('presenter').innerHTML = presenter ? presenterPanel() : '';
  const box = document.querySelector('.messages'); if (box) box.scrollTop = box.scrollHeight;
  applyFind(); setupPad(); House.mount();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); sessionStorage.setItem(KEY, JSON.stringify(me)); } catch { toast('บันทึกไม่ได้ พื้นที่ของเบราว์เซอร์อาจเต็ม'); }
}

// ---------- ลายเซ็น ----------
let strokes = [];
function setupPad() {
  const c = $('pad'); if (!c) return;
  c.width = c.clientWidth; c.height = c.clientHeight;
  const g = c.getContext('2d'); g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#1d2a55';
  const drawAll = () => { g.clearRect(0, 0, c.width, c.height); strokes.forEach((s) => { g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }); };
  let on = false;
  c.onpointerdown = (e) => { on = true; c.setPointerCapture(e.pointerId); strokes.push([[e.offsetX, e.offsetY]]); };
  c.onpointermove = (e) => { if (on) { strokes.at(-1).push([e.offsetX, e.offsetY]); drawAll(); } };
  c.onpointerup = c.onpointercancel = () => { on = false; };
  drawAll();
}

let timer;
function toast(text) { $('toast').textContent = text; $('toast').classList.add('show'); clearTimeout(timer); timer = setTimeout(() => $('toast').classList.remove('show'), 3000); }

const open = (page, id = null) => { editing = false; me.page = page; me.open = id; scrollTo(0, 0); };
function addHire(h) { db.people = L.receive(db.people, h); presenterBase = h.id; announce(h); }

const calm = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
const actions = {
  login: (d) => { presenterBase = null; me = { user: d.user, page: 'home', open: null }; strokes = []; scrollTo(0, 0); },
  gate: (d) => { gate = { ...gate, view: d.view, error: null, show: false }; render(); (d.view === 'signin' || d.view === 'forgot' ? $('email') : document.querySelector('.signin h1')).focus(); },
  pick: (d) => { gate = { ...freshGate(), email: emailOf(d.user), pass: DEMO_PASS }; render(); document.querySelector('.enter').focus(); },
  showPass: () => { gate.show = !gate.show; render(); $('pass').focus(); },
  logout: () => { gate = freshGate(); me = { user: null, page: 'home', open: null }; menu = false; strokes = []; scrollTo(0, 0); },
  more: () => $('more').scrollIntoView({ behavior: calm() }), top: () => scrollTo({ top: 0, behavior: calm() }),
  page: (d) => open(d.page, d.id), open: (d) => open('home', d.id), chatWith: (d) => open('chat', d.id),
  bell: () => { bell = !bell; menu = false; if (bell) db.read = { ...db.read, [me.user]: db.events.at(-1)?.n || 0 }; },
  menu: () => { menu = !menu; bell = false; },
  presenter: () => { presenter = !presenter; menu = false; },
  accept: () => { addHire(L.PALM); toast('รับปาล์มแล้ว ทุกฝ่ายได้งานของตัวเอง'); },
  done: (d) => {
    db.people = L.complete(db.people, d.id, d.key, db.today);
    if (d.key === 'evaluate') { notify(d.id, 'ยินดีด้วย คุณผ่านทดลองงานแล้ว'); notify('hr', `${person(d.id).name} ผ่านทดลองงานแล้ว`); toast('บันทึกผลแล้ว อัตรากำลังอัปเดตแล้ว'); }
  },
  reopen: (d) => { db.people = L.reopen(db.people, d.id, d.key); },
  nudge: (d) => {
    const p = person(d.id), t = task(p, d.key);
    db.people = L.nudge(db.people, d.id, d.key);
    notify(ownerId(p, t), `HR ขอให้รีบ: ${t.title}${t.owner === 'newhire' ? '' : ` (${p.name})`}`, pageOf(t), false, chatFor(p, t)); toast('ส่งการเตือนแล้ว');
  },
  editProfile: () => { editing = true; },
  mood: (d) => { db.people = L.setMood(db.people, me.user, Number(d.stage), Number(d.mood)); if (d.mood === '0') notify('hr', `${myName()} กำลังกังวล ลองทักไปคุย`, 'chat', false, me.user); toast('บันทึกแล้ว'); },
  lesson: (d) => open('learn', Number(d.i)),
  quiz: (d) => {
    if (Number(d.i) !== LESSON[me.open].ok) return toast('ยังไม่ใช่ ลองอ่านอีกครั้งแล้วตอบใหม่');
    db.people = L.tick(db.people, me.user, 'learn', L.LESSONS[me.open], db.today); toast('ถูกต้อง เรียนบทนี้จบแล้ว');
  },
  clearPad: () => { strokes = []; },
  view: async (d) => {
    const tab = window.open('', '_blank'); // เปิดก่อนรออ่านไฟล์ ไม่อย่างนั้นเบราว์เซอร์จะบล็อก
    const blob = await store('readonly', (s) => s.get(`${d.id}/${d.doc}`)).catch(() => null);
    if (!blob) { tab?.close(); return toast('ไม่พบไฟล์ในเบราว์เซอร์นี้'); }
    if (tab) tab.location = URL.createObjectURL(blob);
  },
  approve: (d) => { db.people = L.review(db.people, d.id, d.doc, '', db.today); if (task(person(d.id), 'verify').doneOn) notify(d.id, 'เอกสารของคุณผ่านครบแล้ว', 'docs'); },
  jump: (d) => { db.today = d.day; db.people = L.advance(db.people, db.today); const n = remindAll(); toast(`วันนี้คือ ${date(db.today)}${n ? ` ระบบเตือน ${n} เรื่อง` : ''}`); },
  reset: () => { try { localStorage.removeItem(EMAIL_KEY); } catch { /* ไม่มีพื้นที่เก็บก็ไม่มีอะไรต้องลบ */ } gate = freshGate(); db = freshDb(); me = { user: null, page: 'home', open: null }; presenter = false; strokes = []; presenterBase = null; scrollTo(0, 0); store('readwrite', (s) => s.clear()).catch(() => {}); toast('กลับไปที่ข้อมูลเริ่มต้นแล้ว'); },
};

const forms = {
  signin: (d, v) => {
    if (gate.busy) return;
    const email = v.email.trim(), user = userByEmail(email), wrong = badEmail(email);
    if (wrong) return refuse('email', wrong);
    if (!v.pass) return refuse('pass', 'กรอกรหัสผ่านก่อน');
    if (!user || v.pass !== DEMO_PASS) return refuse('pass', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    try { if (gate.keep) localStorage.setItem(EMAIL_KEY, email); else localStorage.removeItem(EMAIL_KEY); } catch { /* จำอีเมลไม่ได้ แต่ยังเข้าได้ */ }
    const mine = gate = { ...gate, busy: true, error: null }; render();
    setTimeout(() => { if (gate !== mine) return; gate = freshGate(); actions.login({ user }); save(); render(); }, 700);
  },
  forgot: (d, v) => {
    const wrong = badEmail(v.email.trim()); if (wrong) return refuse('email', wrong);
    gate = { ...gate, email: v.email.trim(), view: 'sent', error: null }; render(); document.querySelector('.signin h1').focus();
  },
  find: () => false, // กรองทันทีที่พิมพ์อยู่แล้ว
  sign: (d, v) => {
    const drawn = strokes.reduce((a, s) => a + s.length, 0) > 8, name = v.name.trim();
    if (!drawn && name !== person(me.user).name) return toast('วาดลายเซ็น หรือพิมพ์ชื่อและนามสกุลให้ตรงกับในสัญญา');
    db.people = L.sign(db.people, me.user, drawn ? $('pad').toDataURL('image/png') : name, db.today); strokes = [];
    notify('hr', `${myName()} เซ็นสัญญาแล้ว`); toast('เซ็นสัญญาแล้ว'); return true;
  },
  say: (d, v) => {
    const text = v.text.trim(); if (!text || !contact(d.id)) return false;
    db = { ...db, ...L.say(db, me.user, d.id, text, db.today) };
    notify(d.id, `${myName()}: ${text.slice(0, 60)}`, 'chat', false, me.user); return true;
  },
  return: (d, v) => {
    const reason = v.reason.trim(); if (!reason) return false;
    db.people = L.review(db.people, d.id, d.doc, reason, db.today); notify(d.id, `${d.doc}ต้องส่งใหม่: ${reason}`, 'docs'); toast('ส่งกลับแล้ว'); return true;
  },
  add: (d, v) => {
    const name = v.name.trim().replace(/\s+/g, ' '), position = v.position.trim();
    if (!name || !position) return toast('กรอกชื่อและตำแหน่งก่อน');
    if (!v.managerId || free(v.managerId) < 1) return toast('ทีมนี้เต็มอัตรากำลังแล้ว เลือกหัวหน้างานคนอื่น');
    if (v.startDate <= db.today) return toast('เลือกวันเริ่มงานหลังจากวันนี้');
    const id = `EMP-${Math.max(104, ...db.people.map((p) => Number(p.id.slice(4)))) + 1}`; // 104 จองไว้ให้คนที่มาจาก Manpower
    addHire({ id, name, position, managerId: v.managerId, startDate: v.startDate, addedOn: db.today }); open('home', id); toast('เพิ่มแล้ว ทุกฝ่ายได้งานของตัวเอง'); return true;
  },
  done: (d, v) => { const note = v.note.trim(); if (!note) return false; db.people = L.complete(db.people, d.id, d.key, db.today, note); notify(d.id, `${task(person(d.id), d.key).title}เสร็จแล้ว`, 'day1'); return true; },
  profile: (d, v) => {
    const profile = Object.fromEntries(PROFILE.map(([k]) => [k, v[k].trim()])), phone = profile.phone.replace(/[\s-]/g, '');
    if (Object.values(profile).some((x) => !x)) return toast('กรอกให้ครบทุกช่องก่อน');
    if (!/^0\d{8,9}$/.test(phone)) return toast('เบอร์โทรต้องขึ้นต้นด้วย 0 และมี 9 หรือ 10 ตัว');
    db.people = L.setProfile(db.people, me.user, { ...profile, phone }); editing = false; notify('hr', `${myName()} กรอกข้อมูลส่วนตัวแล้ว`); toast('บันทึกแล้ว'); return true;
  },
  concern: (d, v) => {
    const reason = v.reason.trim(); if (!reason) return false;
    db.people = L.raise(db.people, d.id, reason, db.today); notify('hr', `${myName()} ขอคุยเรื่องทดลองงานของ${person(d.id).name}`); toast('ส่งให้ HR แล้ว'); return true;
  },
  answer: (d, v) => {
    const reply = v.reply.trim(); if (!reply) return false;
    db.people = L.answer(db.people, d.id, reply); notify(person(d.id).managerId, `HR บันทึกผลที่คุยเรื่อง${person(d.id).name}: ${reply}`, 'evaluate'); toast('บันทึกแล้ว หัวหน้างานประเมินต่อได้'); return true;
  },
  move: (d, v) => {
    if (v.date <= db.today) return toast('เลือกวันหลังจากวันนี้');
    db.people = L.receive(db.people, { id: d.id, startDate: v.date }); notify(d.id, `วันเริ่มงานเปลี่ยนเป็น ${date(v.date)}`); announce(person(d.id)); toast('เลื่อนวันเริ่มงานแล้ว'); return true;
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) { if ((bell || menu) && !e.target.closest('.pop')) { bell = menu = false; render(); } return; }
  const act = el.dataset.act;
  if (['view', 'more', 'top', 'gate', 'pick', 'showPass'].includes(act)) return actions[act](el.dataset);
  actions[act](el.dataset);
  if (act !== 'bell' && act !== 'menu') bell = menu = false;
  save(); render();
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (forms[e.target.dataset.form](e.target.dataset, Object.fromEntries(new FormData(e.target)))) { e.target.reset(); save(); render(); }
});
document.addEventListener('input', (e) => { if (e.target.closest('.find')) applyFind(); if (e.target.id === 'email' || e.target.id === 'pass') gate[e.target.id] = e.target.value; });
document.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.id === 'keep') gate.keep = el.checked;
  if (el.id === 'base') { presenterBase = el.value; render(); }
  if (el.dataset.tick) {
    db.people = L.tick(db.people, el.dataset.id, el.dataset.tick, el.value, db.today); save(); render();
    document.querySelector(`[data-tick][data-id="${el.dataset.id}"][value="${el.value}"]`)?.focus();
  }
  if (el.dataset.doc && el.files?.[0]) {
    const f = el.files[0], doc = el.dataset.doc, id = me.user;
    if (!FILE_TYPES.includes(f.type)) { el.value = ''; return toast('ใช้ได้เฉพาะไฟล์ PDF, JPG หรือ PNG'); }
    if (f.size > 10485760) { el.value = ''; return toast('ไฟล์ใหญ่เกิน 10 MB'); }
    try { await store('readwrite', (s) => s.put(f, `${id}/${doc}`)); } catch { el.value = ''; return toast('เก็บไฟล์ไม่ได้ ลองอีกครั้ง'); }
    db.people = L.attach(db.people, id, doc, { name: f.name, size: f.size }, db.today);
    if (task(person(id), 'docs').doneOn) notify('hr', `${person(id).name} ส่งเอกสารครบแล้ว รอตรวจ`, 'review');
    save(); render(); toast(`ส่ง${doc}แล้ว`);
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'F2') { e.preventDefault(); actions.presenter(); render(); }
  if (e.key === 'Escape' && (bell || menu)) { bell = menu = false; render(); }
});
// ข้อมูลเปลี่ยนจากอีกแท็บ
addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { db = JSON.parse(e.newValue); render(); } });
// เลื่อนลงแล้วแถบบนเป็นพื้นทึบ เนื้อหาจึงไม่ซ้อนกับโลโก้และเมนู
const stick = () => document.documentElement.classList.toggle('stuck', scrollY > 4);
addEventListener('scroll', stick, { passive: true }); stick();
// ชั้นภาพในหน้าเข้าสู่ระบบและบนเวทีขยับตามเมาส์คนละระยะ
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('pointermove', (e) => {
  const s = document.documentElement.style;
  s.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3)); s.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3));
});
render();
