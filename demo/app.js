const L = Onboarding;
const KEY = 'onboarding-demo-v4';
const $ = (id) => document.getElementById(id);

// db ใช้ร่วมกันทุกแท็บ (localStorage) ส่วน me เป็นของแท็บนี้ (sessionStorage) จึงเปิดสองบัญชีพร้อมกันได้
const STAFF = {
  hr: ['ศิริพร ใจงาม', 'HR'], it: ['อนุชา ทองดี', 'IT'], admin: ['มาลี สุขใจ', 'ธุรการ'], payroll: ['สมชาย รักดี', 'เงินเดือน'], buddy: ['นัท พรหมมา', 'Buddy'],
  'EMP-010': [L.MANAGERS['EMP-010'].name, 'หัวหน้างาน'], 'EMP-020': [L.MANAGERS['EMP-020'].name, 'หัวหน้างาน'],
};
const freshDb = () => ({ people: L.seed(), today: L.START_TODAY, events: [], read: {} });
const read = (store, key, fallback) => { try { return JSON.parse(store.getItem(key)) || fallback; } catch { return fallback; } };
let db = read(localStorage, KEY, null) || freshDb();
let me = read(sessionStorage, KEY, null) || { user: null, page: 'home', open: null };
let bell = false, menu = false, presenter = false;

const PAGES = {
  newhire: { home: 'หน้าแรก', docs: 'สัญญาและเอกสาร', day1: 'วันแรก', learn: 'บทเรียน', benefits: 'สวัสดิการ', chat: 'ข้อความ' },
  hr: { home: 'ภาพรวม', review: 'ตรวจเอกสาร', chat: 'ข้อความ', add: 'เพิ่มพนักงานใหม่' },
  team: { home: 'งานของฉัน' }, buddy: { home: 'งานของฉัน', chat: 'ข้อความ' },
  manager: { home: 'ทีมของฉัน', evaluate: 'ประเมินทดลองงาน' },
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
const role = () => (!me.user ? null : person(me.user) ? 'newhire' : L.MANAGERS[me.user] ? 'manager' : ['hr', 'buddy'].includes(me.user) ? me.user : 'team');
const myName = () => person(me.user)?.name || STAFF[me.user][0];
const avatar = (name, cls = '') => `<span class="avatar ${cls}" aria-hidden="true">${esc([...name].find((c) => /[ก-ฮA-Za-z]/.test(c)) || '?')}</span>`;
const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const go = (page, text, cls = '') => `<button class="${cls}" data-act="page" data-page="${page}">${text}</button>`;
const chip = (text, tone = '') => `<span class="chip ${tone}">${text}</span>`;
const row = (title, sub, end = '') => `<li><div><b>${title}</b><span>${sub}</span></div>${end}</li>`;
const empty = (text) => `<p class="empty">${text}</p>`;

function when(p) {
  const n = daysLeft(p);
  return L.passed(p) ? 'ผ่านทดลองงานแล้ว' : n > 0 ? `เริ่มงานอีก ${n} วัน` : `วันที่ ${1 - n} จาก ${L.PROBATION_DAYS}`;
}
function due(t) {
  if (t.doneOn) return `<span class="good">เสร็จ ${date(t.doneOn)}${t.note ? ` (${esc(t.note)})` : ''}</span>`;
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
const files = new Promise((ok, no) => {
  const r = indexedDB.open(KEY, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('files');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
files.catch(() => {});
const store = async (mode, fn) => { const s = (await files).transaction('files', mode).objectStore('files'); return new Promise((ok, no) => { const r = fn(s); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png']; // ไม่รับ HTML หรือ SVG เพราะเปิดแล้วรันสคริปต์ได้

// ---------- แจ้งเตือน ----------
function notify(to, text, page = 'home') {
  if (to !== me.user) db.events = [...db.events, { to, text, page, on: db.today, n: (db.events.at(-1)?.n || 0) + 1 }].slice(-120);
}
const myEvents = () => db.events.filter((e) => e.to === me.user).reverse();
const unread = () => myEvents().filter((e) => e.n > (db.read[me.user] || 0)).length;
function announce(p) {
  ['it', 'admin', 'payroll', 'buddy'].forEach((k) => notify(k, `มีงานใหม่ เตรียมต้อนรับ${p.name}`));
  notify(p.managerId, `${p.name} จะเข้าทีมคุณ ${date(p.startDate)}`);
}

// ---------- เข้าสู่ระบบ ----------
function login() {
  const account = (id, name, sub) => `<button data-act="login" data-user="${id}">${avatar(name)}<span><b>${esc(name)}</b><span>${esc(sub)}</span></span></button>`;
  return `<div class="login"><div class="sky" aria-hidden="true"></div><img class="town" src="img/town.webp" alt=""><p class="horizon">ยินดีต้อนรับ<br>สู่บ้านหลังใหม่</p>
    <img class="brand" src="logo.svg" alt="SUPALAI" width="190" height="43">
    <main class="signin"><h1>เข้าสู่ระบบ</h1><p>เลือกบัญชีของคุณ</p>
      <div class="accounts"><h2>พนักงานใหม่</h2>${db.people.map((p) => account(p.id, p.name, p.position)).join('')}
      <h2>ทีมงาน</h2>${Object.entries(STAFF).map(([k, [n, r]]) => account(k, n, L.MANAGERS[k] ? `${r}, ${L.MANAGERS[k].department}` : r)).join('')}</div>
      <small>แนวคิดของนักศึกษา ใช้ข้อมูลสมมติ ไม่ใช่ระบบทางการของ<span class="nb">ศุภาลัย</span></small></main></div>`;
}

// ---------- พนักงานใหม่ ----------
function todos(p) {
  const n = daysLeft(p), docs = task(p, 'docs'), learn = task(p, 'learn'), back = L.DOCS.filter((d) => L.docState(p, d) === 'returned');
  return [
    !task(p, 'contract').doneOn && ['เซ็นสัญญาจ้าง', due(task(p, 'contract')), 'docs', 'เซ็นสัญญา'],
    back.length && [`ส่งใหม่: ${back.join(', ')}`, '<span class="bad">HR ส่งกลับมาให้แก้</span>', 'docs', 'ดูเหตุผล'],
    !docs.doneOn && !back.length && [`ส่งเอกสารอีก ${docs.list.length - docs.ticked.length} รายการ`, due(docs), 'docs', 'ส่งเอกสาร'],
    n <= 0 && !learn.doneOn && [`เรียนอีก ${learn.list.length - learn.ticked.length} บท`, due(learn), 'learn', 'เรียนต่อ'],
  ].filter(Boolean);
}

const hire = {
  home(p) {
    const n = daysLeft(p), todo = todos(p), now = L.currentStage(p, db.today), next = L.pending([p], db.today).map((x) => x.t).find((t) => t.owner !== 'newhire'), prep = p.tasks.filter((t) => t.stage === 1 && t.key !== 'hello');
    const title = L.passed(p) ? `ยินดีด้วย${first(p)}<br>ผ่านทดลองงานแล้ว` : n > 0 ? `อีก ${n} วัน<br>เจอกันวันแรก` : n === 0 ? `ยินดีต้อนรับ${first(p)}<br>วันนี้วันแรกของคุณ` : `วันที่ ${1 - n}<br>ของคุณกับทีม`;
    const last = p.messages.at(-1);
    const text = todo.length ? `เหลือ ${todo.length} เรื่องที่รอคุณ` : L.passed(p) ? 'บ้านของคุณเสร็จสมบูรณ์ ขอบคุณที่มาเป็นทีมเดียวกัน' : 'คุณทำครบแล้ว ที่เหลือทีมดูแลให้';
    return `${stage(p, { title, text, button: todo[0] ? go(todo[0][2], todo[0][3], 'gold') : n >= 0 ? go('day1', 'ดูแผนวันแรก', 'gold') : go('benefits', 'ดูสวัสดิการของฉัน', 'gold') })}
      <div class="bento"><section class="card b-todo"><h2>สิ่งที่ต้องทำ</h2>${todo.length ? `<ul class="list">${todo.map(([a, b, page, label]) => row(a, b, go(page, label, 'soft'))).join('')}</ul>` : empty('ไม่มีงานค้างของคุณ')}${next ? `<p>ต่อไป <b>${next.title}</b> โดย ${L.OWNERS[next.owner]} ${due(next)}</p>` : ''}</section>
      <section class="card dark b-chat"><h2>${last ? esc(who(last.from, p)[0]) : STAFF.buddy[0]}</h2><p class="quote">${last ? esc(last.text) : 'Buddy ของคุณ ทักไปคุยก่อนได้เลย'}</p>${go('chat', last ? 'ตอบกลับ' : 'ส่งข้อความ', 'gold')}</section>
      <section class="card b-prep"><h2>ทีมเตรียมให้แล้ว ${prep.filter((t) => t.doneOn).length}/${prep.length}</h2><ul class="prep">${prep.map((t) => `<li class="${t.doneOn ? 'ok' : ''}">${svg(t.doneOn ? NAV_ICONS.evaluate : NAV_ICONS.day1)}<b>${t.title}</b><span>${t.doneOn ? 'พร้อมแล้ว' : `${L.OWNERS[t.owner]} กำลังเตรียม`}</span></li>`).join('')}</ul></section>
      <section class="card sand b-mood"><h2>ช่วงนี้รู้สึกอย่างไร</h2><div class="moods">${L.MOODS.map((m, i) => `<button data-act="mood" data-stage="${now}" data-mood="${i}" aria-pressed="${p.moods[now] === i}">${face(i)}${m}</button>`).join('')}</div><p class="note">ไม่ตอบก็ได้ HR จะเห็นคำตอบ เพื่อช่วยดูแลคุณ</p></section></div>`;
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
        <ul class="list">${L.DOCS.map((x) => { const s = L.docState(p, x), f = p.files[x]; return row(x, s === 'returned' ? `<span class="bad">${esc(f.reason)}</span>` : f?.name ? `${esc(f.name)}, ${size(f.size)}` : s === 'none' ? 'ยังไม่มีไฟล์' : 'ส่งแล้ว', `${s === 'none' ? '' : chip(...text[s])}${s === 'ok' ? '' : `<label class="upload">${s === 'none' ? 'เลือกไฟล์' : 'เปลี่ยนไฟล์'}<input type="file" data-doc="${x}" accept=".pdf,.jpg,.jpeg,.png" aria-label="เลือกไฟล์${x}"></label>`}`); }).join('')}</ul></section></div>`;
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
    const end = L.addDays(p.startDate, L.PROBATION_DAYS - 1);
    const list = [['ประกันสังคม', p.startDate], ['เงินเดือนรอบแรก', `${p.startDate.slice(0, 7)}-28`], ['ประกันกลุ่ม', end], ['กองทุนสำรองเลี้ยงชีพ', end], ['ลาพักร้อน', L.addDays(p.startDate, 365)]];
    return `<h1>สวัสดิการของฉัน</h1><p class="lead">วันที่คำนวณจากวันเริ่มงานของคุณ เป็นตัวเลขสมมติจนกว่า HR จะยืนยันนโยบาย</p>
      <section class="card"><ul class="list">${list.map(([x, d]) => row(x, date(d), d <= db.today ? chip('ใช้ได้แล้ว', 'ok') : chip(`อีก ${L.daysBetween(db.today, d)} วัน`))).join('')}</ul></section>`;
  },
  chat: (p) => {
    const laptop = task(p, 'laptop');
    const faq = [['ต้องส่งเอกสารอะไรบ้าง', `ส่งอย่างละ 1 ไฟล์ในหน้าสัญญาและเอกสาร: ${L.DOCS.join(', ')}`], ['วันแรกต้องไปที่ไหน', `ล็อบบี้ เวลา 8.30 น. วันที่ ${date(p.startDate)}`],
      ['โน้ตบุ๊กพร้อมหรือยัง', laptop.doneOn ? 'พร้อมแล้ว รับได้ในวันแรก' : `IT กำลังเตรียม กำหนดเสร็จ ${date(laptop.due)}`], ['ทดลองงานดูจากอะไร', L.CRITERIA.join(', ')]];
    return `<h1>ข้อความ</h1><div class="grid chat-page">${thread(p)}<section class="card"><h2>คำตอบที่มีอยู่แล้ว</h2>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section></div>`;
  },
};

const signature = (p) => (p.signature.startsWith('data:image/png') ? `<img class="signature" src="${esc(p.signature)}" alt="ลายเซ็นของ${first(p)}">` : `<p class="signature">${esc(p.signature)}</p>`);

// ---------- ข้อความ ----------
const who = (from, p) => (from === 'newhire' ? [p.name, 'พนักงานใหม่'] : STAFF[from]);
function thread(p) {
  const mine = role() === 'newhire' ? 'newhire' : me.user;
  return `<section class="card thread"><h2>${role() === 'newhire' ? `${STAFF.buddy[0].split(' ')[0]} (Buddy) และ HR` : esc(p.name)}</h2><div class="messages">${p.messages.map((m) => `<div class="msg ${m.from === mine ? 'mine' : ''}">${m.from === mine ? '' : avatar(who(m.from, p)[0])}<div><p>${esc(m.text)}</p><span>${m.from === mine ? '' : `${esc(who(m.from, p)[0])}, `}${date(m.on)}</span></div></div>`).join('') || empty('ยังไม่มีข้อความ เริ่มทักก่อนได้เลย')}</div>
    <form class="compose" data-form="say" data-id="${p.id}"><input name="text" maxlength="300" aria-label="ข้อความ" placeholder="พิมพ์ข้อความ" autocomplete="off" required><button>ส่ง</button></form></section>`;
}
function staffChat() {
  const list = [...db.people].sort((a, b) => L.waiting(b) - L.waiting(a));
  const p = person(me.open) || list[0], wait = list.filter(L.waiting).length;
  return `<h1>${wait ? `${wait} คนรอคำตอบ` : 'ข้อความ'}</h1><div class="inbox"><div class="people">${list.map((x) => `<button data-act="chatWith" data-id="${x.id}" aria-pressed="${x === p}">${avatar(x.name)}<span><b>${esc(x.name)}</b><span>${x.messages.length ? esc(x.messages.at(-1).text) : 'ยังไม่มีข้อความ'}</span></span>${L.waiting(x) ? '<i class="dot" title="รอคำตอบ"></i>' : ''}</button>`).join('')}</div>${thread(p)}</div>`;
}

// ---------- HR ----------
function hrHome() {
  const all = L.pending(db.people, db.today), late = all.filter((x) => x.late), todo = all.filter((x) => x.t.due <= db.today);
  const worried = db.people.filter((p) => L.latestMood(p) === 0 && !L.passed(p));
  const act = ({ p, t }) => (t.key === 'verify' ? go('review', 'ตรวจเอกสาร', 'soft') : t.owner === 'hr' ? doneForm(p, t) : t.nudged ? chip('เตือนแล้ว') : `<button class="soft" data-act="nudge" data-id="${p.id}" data-key="${t.key}">เตือน${/^[A-Z]/.test(L.OWNERS[t.owner]) ? ' ' : ''}${L.OWNERS[t.owner]}</button>`);
  return `<div class="head"><div><h1>${late.length ? `${late[0].t.title.replace('เตรียม', '')}ของ${first(late[0].p)}เลยกำหนด ${L.daysBetween(late[0].t.due, db.today)} วัน` : 'ทุกคนไปตามแผน'}</h1><p class="lead">พนักงานใหม่ ${db.people.length} คน${worried.length ? ` ${worried.map(first).join(' และ ')}บอกว่ากำลังกังวล` : ''}</p></div>${go('add', 'เพิ่มพนักงานใหม่', 'gold')}</div>
    ${person(L.PALM.id) ? '' : `<section class="incoming">${avatar(L.PALM.name)}<div><b>Manpower ส่งพนักงานใหม่มา 1 คน</b><span>${L.PALM.name}, ${L.PALM.position}, เริ่มงาน ${date(L.PALM.startDate)}</span></div><button class="gold" data-act="accept">รับเข้าระบบ</button></section>`}
    <section class="street" aria-label="พนักงานใหม่ทุกคน">${db.people.map((p) => { const l = lateTasks(p).length; return `<button data-act="open" data-id="${p.id}">${homeOf(p)}<span class="plate"><b>${esc(p.name)}</b><span>${when(p)}</span>${segments(p)}${l ? chip(`เลยกำหนด ${l} งาน`, 'late') : L.latestMood(p) === 0 ? chip('กำลังกังวล', 'wait') : ''}</span></button>`; }).join('')}</section>
    <section class="card"><h2>ต้องตามวันนี้</h2>${todo.length ? `<ul class="list">${todo.map((x) => row(x.t.title, `${esc(x.p.name)}, รอ${/^[A-Z]/.test(L.OWNERS[x.t.owner]) ? ' ' : ''}${L.OWNERS[x.t.owner]}, ${due(x.t)}`, act(x))).join('')}</ul>` : empty('วันนี้ไม่มีงานที่ต้องตาม')}</section>`;
}

function hrPerson(p) {
  return `<button class="back" data-act="page" data-page="home">กลับไปภาพรวม</button>
    ${stage(p, { title: esc(p.name), text: `${esc(p.position)}, ${boss(p).department}<br>หัวหน้างาน ${boss(p).name}<br>เริ่มงาน ${date(p.startDate)}, ${when(p)}`, button: `<button class="gold" data-act="chatWith" data-id="${p.id}">ส่งข้อความ</button>` })}
    <div class="grid wide"><div>${L.STAGES.map((s, i) => `<section class="card"><h2>${s.title}</h2><ul class="list">${p.tasks.filter((t) => t.stage === i).map((t) => row(t.title, `${L.OWNERS[t.owner]}, ${due(t)}`, t.owner === 'hr' && !t.doneOn ? (t.key === 'verify' ? go('review', 'ตรวจเอกสาร', 'soft') : doneForm(p, t)) : t.doneOn ? chip('เสร็จ', 'ok') : '')).join('')}</ul></section>`).join('')}</div>
    <div><section class="card"><h2>ความรู้สึกแต่ละช่วง</h2><ul class="list">${L.STAGES.map((s, i) => row(s.name, p.moods[i] === undefined ? 'ยังไม่ตอบ' : L.MOODS[p.moods[i]], p.moods[i] === undefined ? '' : `<span class="mood m${p.moods[i]}">${face(p.moods[i])}</span>`)).join('')}</ul></section>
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
  const now = list.filter((x) => x.t.due <= db.today || x.t.nudged), later = list.filter((x) => !now.includes(x));
  const done = db.people.flatMap((p) => p.tasks.filter((t) => t.owner === me.user && t.doneOn).map((t) => ({ p, t }))).sort((a, b) => b.t.doneOn.localeCompare(a.t.doneOn)).slice(0, 5);
  const rows = (xs) => `<ul class="list">${xs.map(({ p, t }) => row(`${t.title}ให้${first(p)}`, `${when(p)}, ${due(t)}${t.nudged ? ' <span class="bad">HR ขอให้รีบ</span>' : ''}`, doneForm(p, t))).join('')}</ul>`;
  return `<h1>${now.length ? `มี ${now.length} งานที่ต้องทำตอนนี้` : 'วันนี้ไม่มีงานค้าง'}</h1>
    ${now.length ? `<section class="card strong"><h2>ทำก่อน</h2>${rows(now)}</section>` : ''}<section class="card"><h2>งานถัดไป</h2>${later.length ? rows(later) : empty('ยังไม่มีงานถัดไป')}</section>
    <section class="card"><h2>เพิ่งเสร็จ</h2>${done.length ? `<ul class="list">${done.map(({ p, t }) => row(`${t.title}ให้${first(p)}`, due(t), t.doneOn === db.today && t.key !== 'hello' ? `<button class="soft" data-act="reopen" data-id="${p.id}" data-key="${t.key}">ยกเลิก</button>` : '')).join('')}</ul>` : empty('ยังไม่มี')}</section>`;
}
const myTeam = () => db.people.filter((p) => p.managerId === me.user);
function seats() {
  const h = L.headcount(db.people, me.user);
  return `<section class="card dark"><h2>อัตรากำลัง ${h.filled}/${h.quota}</h2><div class="seats" aria-hidden="true">${Array.from({ length: h.quota }, (_, i) => House.html(i < h.filled ? [1, 1, 1, 1, 1] : [0, 0, 0, 0, 0])).join('')}</div><p class="note">${h.open ? `ว่าง ${h.open} ตำแหน่ง จะนับว่าเต็มเมื่อพนักงานผ่านทดลองงาน` : 'เต็มทุกตำแหน่งแล้ว'}</p></section>`;
}
function managerHome() {
  const people = myTeam();
  return `<h1>พนักงานใหม่ในทีม ${people.length} คน</h1><p class="lead">${L.MANAGERS[me.user].department}</p><div class="grid wide"><div>${people.map((p) => `<section class="card member">${homeOf(p)}<div><h2>${esc(p.name)}</h2><p>${esc(p.position)}, ${when(p)}</p>${segments(p)}<ul class="list">${p.tasks.filter((t) => t.owner === 'manager' && t.key !== 'evaluate').map((t) => row(t.title, due(t), t.doneOn ? '' : doneForm(p, t))).join('')}</ul></div></section>`).join('') || `<section class="card">${empty('เมื่อ HR เพิ่มพนักงานใหม่ในทีมนี้ ชื่อจะขึ้นที่นี่')}</section>`}</div>${seats()}</div>`;
}
function managerEvaluate() {
  return `<h1>ประเมินทดลองงาน</h1><div class="grid wide"><div>${myTeam().map((p) => {
    const e = task(p, 'evaluate');
    const body = e.doneOn ? '<p class="good">ผ่านทดลองงานแล้ว</p>' : !L.canEvaluate(p, db.today) ? `<p>เปิดให้ประเมิน ${date(L.addDays(e.due, -7))} ก่อนครบกำหนด 7 วัน</p>`
      : `<p>ครบกำหนด ${date(e.due)} เลือกข้อที่ทำได้ตามที่คาดไว้</p><div class="ticks">${e.list.map((x) => `<label><input type="checkbox" data-tick="evaluate" data-id="${p.id}" value="${x}" ${e.ticked.includes(x) ? 'checked' : ''}>${x}</label>`).join('')}</div><div class="actions"><button data-act="done" data-id="${p.id}" data-key="evaluate" ${e.ticked.length < e.list.length ? 'disabled' : ''}>ยืนยันว่าผ่าน</button><button class="soft" data-act="consult" data-id="${p.id}">ขอคุยกับ HR</button></div>`;
    return `<section class="card member">${homeOf(p)}<div><h2>${esc(p.name)}</h2>${body}</div></section>`;
  }).join('') || `<section class="card">${empty('ยังไม่มีพนักงานใหม่ในทีมนี้')}</section>`}</div>${seats()}</div>`;
}

// ---------- โครงหน้า ----------
function shell(content) {
  const r = role(), n = unread();
  const count = { review: r === 'hr' ? db.people.reduce((a, p) => a + L.DOCS.filter((d) => L.docState(p, d) === 'sent').length, 0) : 0, chat: r !== 'newhire' ? db.people.filter(L.waiting).length : 0 };
  const sub = r === 'newhire' ? person(me.user).position : STAFF[me.user][1];
  const wide = (r === 'newhire' && me.page === 'home') || (r === 'hr' && me.page === 'home');
  return `<div class="shell ${wide ? 'tall' : ''}"><header><img src="logo.svg" alt="SUPALAI" width="150" height="34"><nav aria-label="เมนู">${Object.entries(PAGES[r]).map(([k, v]) => `<button data-act="page" data-page="${k}" ${k === me.page ? 'aria-current="page"' : ''}>${svg(NAV_ICONS[k])}<span>${v}</span>${count[k] ? `<em>${count[k]}</em>` : ''}</button>`).join('')}</nav>
      <button class="round" data-act="bell" aria-expanded="${bell}" aria-label="การแจ้งเตือน ${n} รายการใหม่">${svg(NAV_ICONS.bell)}${n ? `<em>${n}</em>` : ''}</button>
      <button class="user" data-act="menu" aria-expanded="${menu}">${avatar(myName())}<span><b>${esc(myName())}</b><span>${esc(sub)}</span></span></button>
      ${bell ? `<div class="pop"><h2>การแจ้งเตือน</h2>${myEvents().slice(0, 8).map((e) => `<button data-act="page" data-page="${e.page}"><b>${esc(e.text)}</b><span>${date(e.on)}</span></button>`).join('') || empty('ยังไม่มีการแจ้งเตือน')}</div>` : ''}
      ${menu ? '<div class="pop menu"><button data-act="presenter">เครื่องมือนำเสนอ (F2)</button><button data-act="logout">ออกจากระบบ</button></div>' : ''}</header>
    <main><p class="today">${new Date(db.today).toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</p>${content}</main><footer>แนวคิดของนักศึกษา ใช้ข้อมูลสมมติ ไม่ใช่ระบบทางการของ<span class="nb">ศุภาลัย</span></footer></div>`;
}

// สำหรับคนนำเสนอเท่านั้น เปิดด้วย F2 หรือจากเมนูบัญชี
function presenterPanel() {
  const base = person(presenterBase) || person(me.user) || person(L.PALM.id) || db.people.at(-1);
  return `<b>ข้ามเวลา</b><select id="base" aria-label="นับจากวันเริ่มงานของ">${db.people.map((p) => `<option value="${p.id}" ${p === base ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
    ${L.STAGES.map((s) => { const d = L.addDays(base.startDate, s.offset); return `<button data-act="jump" data-day="${d}" ${d <= db.today ? 'disabled' : ''}>${s.name}</button>`; }).join('')}<button data-act="reset">เริ่มใหม่ทั้งหมด</button><button data-act="presenter">ปิด</button>`;
}
let presenterBase = null;

const VIEWS = {
  newhire: () => (hire[me.page] || hire.home)(person(me.user)),
  hr: () => (me.page === 'chat' ? staffChat() : me.page === 'review' ? hrReview() : me.page === 'add' ? hrAdd() : person(me.open) ? hrPerson(person(me.open)) : hrHome()),
  buddy: () => (me.page === 'chat' ? staffChat() : team()), team,
  manager: () => (me.page === 'evaluate' ? managerEvaluate() : managerHome()),
};

// วาดหน้าใหม่โดยไม่ทำให้ข้อความที่กำลังพิมพ์หาย แม้ข้อมูลเปลี่ยนมาจากอีกแท็บ
const fieldKey = (el) => { const f = el.closest('form'); return f && el.name ? [f.dataset.form, f.dataset.id, f.dataset.key, f.dataset.doc, el.name].join('|') : null; };
const fields = () => [...$('app').querySelectorAll('form [name]')];
function render() {
  if (me.user && !person(me.user) && !STAFF[me.user]) me = { user: null, page: 'home', open: null };
  const draft = new Map(fields().map((el) => [fieldKey(el), el.value])), active = fieldKey(document.activeElement || document.body);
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
  setupPad(); House.mount();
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

const open = (page, id = null) => { me.page = page; me.open = id; scrollTo(0, 0); };
function addHire(h) { db.people = L.receive(db.people, h); presenterBase = h.id; announce(h); }

const actions = {
  login: (d) => { presenterBase = null; me = { user: d.user, page: 'home', open: null }; strokes = []; scrollTo(0, 0); },
  logout: () => { me = { user: null, page: 'home', open: null }; menu = false; strokes = []; },
  page: (d) => open(d.page), open: (d) => open('home', d.id), chatWith: (d) => open('chat', d.id),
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
    notify(t.owner === 'newhire' ? p.id : t.owner === 'manager' ? p.managerId : t.owner, `HR ขอให้รีบ: ${t.title}${t.owner === 'newhire' ? '' : ` (${p.name})`}`, t.owner === 'newhire' ? 'docs' : 'home'); toast('ส่งการเตือนแล้ว');
  },
  consult: (d) => { notify('hr', `${myName()} ขอคุยเรื่องทดลองงานของ${person(d.id).name}`); toast('แจ้ง HR แล้ว'); },
  mood: (d) => { db.people = L.setMood(db.people, me.user, Number(d.stage), Number(d.mood)); if (d.mood === '0') notify('hr', `${myName()} กำลังกังวล ลองทักไปคุย`, 'chat'); toast('บันทึกแล้ว'); },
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
  jump: (d) => { db.today = d.day; db.people = L.advance(db.people, db.today); toast(`วันนี้คือ ${date(db.today)}`); },
  reset: () => { db = freshDb(); me = { user: null, page: 'home', open: null }; presenter = false; strokes = []; presenterBase = null; store('readwrite', (s) => s.clear()).catch(() => {}); toast('กลับไปที่ข้อมูลเริ่มต้นแล้ว'); },
};

const forms = {
  sign: (d, v) => {
    const drawn = strokes.reduce((a, s) => a + s.length, 0) > 8, name = v.name.trim();
    if (!drawn && name !== person(me.user).name) return toast('วาดลายเซ็น หรือพิมพ์ชื่อและนามสกุลให้ตรงกับในสัญญา');
    db.people = L.sign(db.people, me.user, drawn ? $('pad').toDataURL('image/png') : name, db.today); strokes = [];
    notify('hr', `${myName()} เซ็นสัญญาแล้ว`); toast('เซ็นสัญญาแล้ว'); return true;
  },
  say: (d, v) => {
    const p = person(d.id), from = role() === 'newhire' ? 'newhire' : me.user, text = v.text.trim();
    if (!text) return false;
    db.people = L.say(db.people, d.id, from, text, db.today);
    (from === 'newhire' ? ['hr', 'buddy'] : [p.id]).forEach((to) => notify(to, `${myName()}: ${text.slice(0, 60)}`, 'chat')); return true;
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
  move: (d, v) => {
    if (v.date <= db.today) return toast('เลือกวันหลังจากวันนี้');
    db.people = L.receive(db.people, { id: d.id, startDate: v.date }); notify(d.id, `วันเริ่มงานเปลี่ยนเป็น ${date(v.date)}`); announce(person(d.id)); toast('เลื่อนวันเริ่มงานแล้ว'); return true;
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) { if ((bell || menu) && !e.target.closest('.pop')) { bell = menu = false; render(); } return; }
  const act = el.dataset.act;
  if (act === 'view') return actions.view(el.dataset);
  actions[act](el.dataset);
  if (act !== 'bell' && act !== 'menu') bell = menu = false;
  save(); render();
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (forms[e.target.dataset.form](e.target.dataset, Object.fromEntries(new FormData(e.target)))) { e.target.reset(); save(); render(); }
});
document.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.id === 'base') { presenterBase = el.value; render(); }
  if (el.dataset.tick) {
    db.people = L.tick(db.people, el.dataset.id, el.dataset.tick, el.value, db.today); save(); render();
    document.querySelector(`[data-tick][data-id="${el.dataset.id}"][value="${el.value}"]`)?.focus();
  }
  if (el.dataset.doc && el.files?.[0]) {
    const f = el.files[0], doc = el.dataset.doc, id = me.user;
    if (!FILE_TYPES.includes(f.type)) { el.value = ''; return toast('ใช้ได้เฉพาะไฟล์ PDF, JPG หรือ PNG'); }
    if (f.size > 10485760) { el.value = ''; return toast('ไฟล์ใหญ่เกิน 10 MB'); }
    try { await store('readwrite', (s) => s.put(f, `${id}/${doc}`)); } catch { return toast('เก็บไฟล์ไม่ได้ ลองอีกครั้ง'); }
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
