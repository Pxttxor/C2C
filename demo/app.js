const L = Onboarding;
const KEY = 'onboarding-demo-v2';
const ROLES = { hr: 'HR', newhire: 'พนักงานใหม่', team: 'ฝ่ายที่เกี่ยวข้อง', manager: 'หัวหน้างาน' };
const TEAMS = ['it', 'admin', 'payroll', 'buddy'];
const app = document.getElementById('app');
const fresh = () => ({ people: L.seed(), today: L.START_TODAY, role: 'hr', open: null, hireId: 'EMP-101', team: 'it', managerId: 'EMP-010' });

let state;
try { state = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { state = fresh(); }

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const date = (iso) => new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });
const person = (id) => state.people.find((p) => p.id === id);
const task = (p, key) => p.tasks.find((t) => t.key === key);
const boss = (p) => L.MANAGERS[p.managerId];
const options = (list, now) => list.map(([v, text]) => `<option value="${v}" ${v === now ? 'selected' : ''}>${esc(text)}</option>`).join('');
const picker = (id, label, list, now) => `<label class="as">${label}<select id="${id}">${options(list, now)}</select></label>`;

function when(p) {
  const n = L.daysBetween(state.today, p.startDate);
  return L.passed(p) ? 'ผ่านทดลองงานแล้ว' : n > 0 ? `เริ่มงานอีก ${n} วัน` : `วันที่ ${1 - n} จาก ${L.PROBATION_DAYS}`;
}

function dueText(t) {
  if (t.doneOn) return `<span class="good">เสร็จแล้ว</span> ${date(t.doneOn)}`;
  const n = L.daysBetween(state.today, t.due);
  return n < 0 ? `<span class="bad">เลยกำหนด ${-n} วัน</span>` : n === 0 ? '<b>ครบกำหนดวันนี้</b>' : `กำหนด ${date(t.due)}`;
}

function row(p, t, { act = false, who = false } = {}) {
  const data = `data-id="${p.id}" data-key="${t.key}"`;
  const button = !act ? '' : t.doneOn ? `<button class="text" data-act="reopen" ${data}>ยกเลิก</button>` : `<button data-act="done" ${data}>ทำเสร็จแล้ว</button>`;
  return `<div class="row ${t.doneOn ? 'done' : ''}"><div><b>${t.title}</b><small>${who ? `${esc(p.name)} (${when(p)})` : L.OWNERS[t.owner]} · ${dueText(t)}</small></div>${button}</div>`;
}

const ticks = (p, key) => `<div class="ticks">${task(p, key).list.map((x) => `<label><input type="checkbox" data-tick="${key}" data-id="${p.id}" value="${x}" ${task(p, key).ticked.includes(x) ? 'checked' : ''}>${x}</label>`).join('')}</div>`;

// ---------- HR: เห็นทุกคนและทุกช่วงในจอเดียว ----------
function hr() {
  const waiting = L.pending(state.people, state.today);
  const late = waiting.filter((x) => x.late);
  const cell = (p, i) => {
    const s = L.stageStatus(p, i, state.today);
    return `<td><div class="cell ${s.state}"><b>${{ done: 'ครบแล้ว', late: 'เลยกำหนด', doing: 'กำลังทำ', later: 'ยังไม่ถึง' }[s.state]}</b>${s.done}/${s.total} งาน</div></td>`;
  };
  const todo = waiting.filter((x) => x.t.due <= state.today);
  const palm = person(L.PALM.id);
  return `<h1>${late.length ? `มี ${late.length} งานที่ต้องรีบตาม` : 'ทุกงานเป็นไปตามกำหนด'}</h1><p class="lead">ดูแลพนักงานใหม่ ${state.people.length} คน</p>
  <section class="box scroll"><table><thead><tr><th>พนักงานใหม่</th>${L.STAGES.map((s) => `<th>${s.name}<br>${s.title}</th>`).join('')}</tr></thead>
    <tbody>${state.people.map((p) => `<tr><td><button class="text" data-act="open" data-id="${p.id}">${esc(p.name)}</button><small>${when(p)}</small></td>${L.STAGES.map((_, i) => cell(p, i)).join('')}</tr>`).join('')}</tbody></table></section>
  <div class="cols"><section class="box"><h2>งานที่ต้องตามวันนี้</h2>${todo.length ? todo.map(({ p, t }) => `<div class="row"><div><b>${t.title}</b><small>${esc(p.name)} · รอ ${L.OWNERS[t.owner]} · ${dueText(t)}</small></div>${t.owner === 'hr' ? `<button data-act="done" data-id="${p.id}" data-key="${t.key}">ทำเสร็จแล้ว</button>` : ''}</div>`).join('') : '<p>วันนี้ไม่มีงานที่ต้องตาม</p>'}</section>
  <aside class="sim"><h2>ตัวจำลอง Manpower</h2>${palm ? `<label>เลื่อนวันเริ่มงานของปาล์ม<input type="date" id="start" value="${palm.startDate}" min="${state.today}"></label>
    <button class="line" data-act="move" ${palm.startDate <= state.today ? 'disabled' : ''}>ส่งวันเริ่มงานใหม่</button>${palm.startDate <= state.today ? '<small>ปาล์มเริ่มงานแล้ว จึงเลื่อนไม่ได้</small>' : ''}`
    : '<p>HR กดรับปาล์มใน Manpower แล้วส่งข้อมูลมาที่ระบบนี้</p><button data-act="send">รับปาล์มเข้าระบบ</button>'}</aside></div>`;
}

function detail(p) {
  return `<button class="text" data-act="back">กลับไปหน้ารวม</button><h1>${esc(p.name)}</h1>
  <p class="lead">${esc(p.position)} · ${boss(p).department} · หัวหน้างาน ${boss(p).name} · ${when(p)} (${date(p.startDate)})</p>
  ${L.STAGES.map((s, i) => `<section class="box"><h2>${s.name} ${s.title}</h2>${p.tasks.filter((t) => t.stage === i).map((t) => row(p, t, { act: t.owner === 'hr' })).join('')}</section>`).join('')}`;
}

// ---------- พนักงานใหม่: บอกแค่สิ่งที่ต้องรู้ตอนนี้ ----------
function newHire() {
  const p = person(state.hireId);
  const n = L.daysBetween(state.today, p.startDate);
  const title = L.passed(p) ? 'ยินดีด้วย คุณผ่านทดลองงานแล้ว' : n > 0 ? `อีก ${n} วัน เจอกันวันแรก` : n === 0 ? 'ยินดีต้อนรับสู่วันแรก' : `วันนี้เป็นวันที่ ${1 - n} ของคุณ`;
  const contract = task(p, 'contract'), docs = task(p, 'docs'), hello = task(p, 'hello');
  let focus;
  if (!contract.doneOn) focus = `<h2>เริ่มจากเซ็นสัญญาจ้าง</h2><p>อ่านและเซ็นในหน้านี้ได้เลย ไม่ต้องพิมพ์หรือสแกน ภายใน ${date(contract.due)}</p><button data-act="done" data-id="${p.id}" data-key="contract">เซ็นสัญญา (จำลอง)</button>`;
  else if (n > 0 && !task(p, 'verify').doneOn) focus = `<h2>เอกสารที่ต้องส่ง ${docs.ticked.length} จาก ${docs.list.length}</h2><p>ส่งอย่างละ 1 ไฟล์ให้ HR ภายใน ${date(docs.due)} ในเดโมให้กดเลือกแทนการแนบไฟล์</p>${ticks(p, 'docs')}${docs.doneOn ? '<p class="good">ส่งครบแล้ว รอ HR ตรวจ</p>' : ''}`;
  else if (n > 0) focus = `<h2>คุณส่งครบทุกอย่างแล้ว</h2><p>ที่เหลือทีมกำลังเตรียมให้ ดูความคืบหน้าได้ด้านข้าง</p>${hello.doneOn ? `<p class="quote">“สวัสดี เราเป็นบัดดี้ของคุณนะ วันแรกเจอกันที่ล็อบบี้ 8.30 น.”</p><small>ข้อความจากบัดดี้ (ตัวอย่าง)</small>` : '<small>บัดดี้ของคุณจะส่งข้อความมาทักทายเร็วๆ นี้</small>'}`;
  else if (n === 0) focus = `<h2>วันนี้ทำอะไรบ้าง</h2>${[['8.30', 'เจอบัดดี้ที่ล็อบบี้'], ['9.00', 'รับบัตรพนักงานและโน้ตบุ๊ก'], ['10.00', 'ปฐมนิเทศแบบสั้น'], ['12.00', 'กินข้าวกับทีม'], ['13.30', 'คุยแผนสัปดาห์แรกกับหัวหน้า']].map(([h, x]) => `<div class="row"><b>${h} น.</b><div>${x}</div></div>`).join('')}<small>กำหนดการตัวอย่าง</small>`;
  else focus = `<h2>เรียนรู้ทีละบท ${task(p, 'learn').ticked.length} จาก ${L.LESSONS.length}</h2><p>แบ่งเป็นบทสั้นๆ เรียนตอนไหนก็ได้ในเดือนแรก</p>${ticks(p, 'learn')}`;

  const ready = p.tasks.filter((t) => t.stage === 1 && t.owner !== 'buddy');
  const payday = L.addDays(`${p.startDate.slice(0, 7)}-28`, 0);
  const benefits = [['เงินเดือนรอบแรก', payday], ['ประกันสังคม', p.startDate], ['ประกันกลุ่ม', task(p, 'evaluate').due], ['กองทุนสำรองเลี้ยงชีพ', task(p, 'evaluate').due], ['ลาพักร้อน', L.addDays(p.startDate, 365)]];
  const side = n >= 0
    ? `<section class="box"><h2>ทีมเตรียมอะไรให้คุณ</h2>${ready.map((t) => `<div class="row"><div>${t.title}<small>${L.OWNERS[t.owner]}</small></div><span class="${t.doneOn ? 'good' : ''}">${t.doneOn ? 'พร้อมแล้ว' : 'กำลังเตรียม'}</span></div>`).join('')}</section>`
    : `<section class="box"><h2>สวัสดิการของฉัน</h2>${benefits.map(([x, d]) => `<div class="row"><div>${x}<small>${d <= state.today ? 'ใช้ได้แล้ว' : `เริ่ม ${date(d)}`}</small></div></div>`).join('')}<small>วันที่ตัวอย่าง ต้องใช้นโยบายจริงจาก HR</small></section>`;
  return `${picker('hire', 'ดูในฐานะ', state.people.map((x) => [x.id, x.name]), p.id)}<h1>${title}</h1><p class="lead">${esc(p.name)} · ${esc(p.position)} · เริ่มงาน ${date(p.startDate)}</p>
  <div class="cols"><section class="box focus">${focus}</section><aside>${side}</aside></div>`;
}

// ---------- IT ธุรการ เงินเดือน Buddy: คิวงานของฝ่ายตัวเอง ----------
function team() {
  const list = L.pending(state.people, state.today).filter((x) => x.t.owner === state.team);
  const done = state.people.flatMap((p) => p.tasks.filter((t) => t.owner === state.team && t.doneOn).map((t) => ({ p, t })))
    .sort((a, b) => b.t.doneOn.localeCompare(a.t.doneOn)).slice(0, 5);
  return `${picker('team', 'ฝ่าย', TEAMS.map((k) => [k, L.OWNERS[k]]), state.team)}<h1>งานของฝ่าย ${L.OWNERS[state.team]}</h1><p class="lead">${list.length ? `${list.length} งาน เรียงตามกำหนด` : 'ไม่มีงานค้าง'}</p>
  ${list.length ? `<section class="box focus">${list.map(({ p, t }) => row(p, t, { act: true, who: true })).join('')}</section>` : ''}
  ${done.length ? `<section class="box"><h2>เพิ่งเสร็จ</h2>${done.map(({ p, t }) => row(p, t, { act: t.doneOn === state.today, who: true })).join('')}</section>` : ''}`;
}

// ---------- หัวหน้างาน ----------
function manager() {
  const people = state.people.filter((p) => p.managerId === state.managerId);
  const m = L.MANAGERS[state.managerId], h = L.headcount(state.people, state.managerId);
  const card = (p) => {
    const e = task(p, 'evaluate');
    const evaluation = e.doneOn ? '<p class="good">ผ่านทดลองงานแล้ว</p>' : L.canEvaluate(p, state.today)
      ? `<p>ครบกำหนด ${date(e.due)} เลือกข้อที่ทำได้ตามที่คาดไว้</p>${ticks(p, 'evaluate')}<div class="actions"><button data-act="done" data-id="${p.id}" data-key="evaluate" ${e.ticked.length < e.list.length ? 'disabled' : ''}>ยืนยันว่าผ่านทดลองงาน</button></div><small>ถ้าไม่ครบทุกข้อ ให้คุยกับ HR ก่อนตัดสินใจ</small>`
        : `<small>ระบบจะเตือนให้ประเมินวันที่ ${date(L.addDays(e.due, -7))} ก่อนครบกำหนด 7 วัน</small>`;
    return `<section class="box focus"><h2>${esc(p.name)}</h2><small>${esc(p.position)} · ${when(p)}</small>${p.tasks.filter((t) => t.owner === 'manager' && t.key !== 'evaluate').map((t) => row(p, t, { act: true })).join('')}<h2 class="actions">ประเมินทดลองงาน</h2>${evaluation}</section>`;
  };
  return `${picker('manager', 'ดูในฐานะ', Object.entries(L.MANAGERS).map(([k, x]) => [k, x.name]), state.managerId)}<h1>พนักงานใหม่ในทีม</h1><p class="lead">${m.department}</p>
  <div class="cols"><div>${people.map(card).join('') || '<section class="box">ยังไม่มีพนักงานใหม่ในทีมนี้</section>'}</div>
  <aside class="box"><h2>อัตรากำลังของฝ่าย</h2><div class="count"><span><b>${h.filled}/${h.quota}</b>เต็มแล้ว</span><span><b>${h.open}</b>ยังไม่เต็ม</span></div><div class="seats">${Array.from({ length: h.quota }, (_, i) => `<i class="${i < h.filled ? '' : 'empty'}"></i>`).join('')}</div><small class="actions">นับว่าเต็มเมื่อพนักงานผ่านทดลองงาน</small></aside></div>`;
}

function timeline() {
  const start = (person(L.PALM.id) || L.PALM).startDate;
  const stops = L.STAGES.map((s) => ({ ...s, day: L.addDays(start, s.offset) }));
  const here = stops.filter((s) => s.day <= state.today).length - 1;
  document.getElementById('time').innerHTML = `<div><small>วันนี้ในเดโม</small><div class="now">${date(state.today)}</div></div>
    <ol class="stops" aria-label="ข้ามเวลาตามเส้นทางของปาล์ม">${stops.map((s, i) => `<li class="${i <= here ? 'past' : ''} ${i === here ? 'here' : ''}"><button data-act="jump" data-day="${s.day}" ${s.day <= state.today ? 'disabled' : ''}>${s.name}</button></li>`).join('')}</ol>`;
}

function render() {
  document.getElementById('roles').innerHTML = Object.entries(ROLES).map(([k, v]) => `<button data-act="role" data-role="${k}" ${k === state.role ? 'aria-current="page"' : ''}>${v}</button>`).join('');
  timeline();
  app.innerHTML = { hr: () => (person(state.open) ? detail(person(state.open)) : hr()), newhire: newHire, team, manager }[state.role]();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* เปิดได้แม้เบราว์เซอร์ไม่ให้บันทึก */ }
}

let timer;
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text; el.classList.add('show');
  clearTimeout(timer); timer = setTimeout(() => el.classList.remove('show'), 3500);
}

function addPalm() { state.people = L.receive(state.people, L.PALM); state.hireId = L.PALM.id; }

const actions = {
  role: (d) => { state.role = d.role; state.open = null; scrollTo(0, 0); },
  open: (d) => { state.open = d.id; scrollTo(0, 0); },
  back: () => { state.open = null; },
  reset: () => { state = fresh(); toast('กลับไปที่ข้อมูลเริ่มต้นแล้ว'); },
  done: (d) => { state.people = L.complete(state.people, d.id, d.key, state.today); if (d.key === 'evaluate') toast('ผ่านทดลองงานแล้ว อัตรากำลังของฝ่ายอัปเดตแล้ว'); },
  reopen: (d) => { state.people = L.reopen(state.people, d.id, d.key); },
  send: () => { addPalm(); toast('รับปาล์มแล้ว แจกงาน 14 งานให้ทุกฝ่ายแล้ว'); },
  jump: (d) => {
    if (!person(L.PALM.id)) addPalm();
    state.today = d.day;
    state.people = L.advance(state.people, state.today);
    toast(`ข้ามไปวันที่ ${date(state.today)} งานที่ถึงกำหนดก่อนหน้านี้ถือว่าทำแล้ว`);
  },
  move: () => {
    const startDate = document.getElementById('start').value;
    if (!startDate || startDate <= state.today) return toast('เลือกวันเริ่มงานหลังจากวันนี้');
    state.people = L.receive(state.people, { id: L.PALM.id, startDate });
    toast(`ปาล์มเริ่มงาน ${date(startDate)} งานที่ยังไม่เสร็จขยับตามแล้ว`);
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el) { actions[el.dataset.act](el.dataset); render(); }
});
document.addEventListener('change', (e) => {
  const { id, value, dataset } = e.target;
  if (dataset.tick) {
    state.people = L.tick(state.people, dataset.id, dataset.tick, value, state.today);
    render();
    document.querySelector(`[data-tick="${dataset.tick}"][data-id="${dataset.id}"][value="${value}"]`)?.focus();
  }
  const field = { hire: 'hireId', team: 'team', manager: 'managerId' }[id];
  if (field) { state[field] = value; render(); document.getElementById(id).focus(); }
});
render();
