// รัน: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./logic.js');
const T = L.START_TODAY, ID = L.PALM.id;
const task = (s, key, id = ID) => s.find((p) => p.id === id).tasks.find((t) => t.key === key);
const stop = (i) => L.addDays(L.PALM.startDate, L.STAGES[i].offset);
const withPalm = () => L.receive(L.seed(), L.PALM);

test('ส่งคนเดิมซ้ำ ไม่เกิดคนซ้ำและงานไม่หาย', () => {
  const s = L.complete(withPalm(), ID, 'contract', T);
  assert.deepEqual(L.receive(s, L.PALM), s);
});

test('วันที่ 119 นับวันเริ่มงานเป็นวันที่ 1', () => {
  assert.equal(task(withPalm(), 'evaluate').due, '2027-05-30');
});

test('เลื่อนวันเริ่มงาน ขยับเฉพาะงานที่ยังไม่เสร็จ', () => {
  const s = L.receive(L.complete(withPalm(), ID, 'contract', T), { ...L.PALM, startDate: '2027-02-08' });
  assert.equal(task(s, 'contract').due, '2027-01-22');
  assert.equal(task(s, 'docs').due, '2027-01-29');
});

test('ส่งเอกสารครบ 7 รายการ งานจึงเสร็จ เอาออกแล้วกลับเป็นไม่เสร็จ', () => {
  let s = withPalm();
  for (const d of L.DOCS.slice(1)) s = L.tick(s, ID, 'docs', d, T);
  assert.equal(task(s, 'docs').doneOn, null);
  s = L.tick(s, ID, 'docs', L.DOCS[0], T);
  assert.equal(task(s, 'docs').doneOn, T);
  assert.equal(task(L.tick(s, ID, 'docs', L.DOCS[0], T), 'docs').doneOn, null);
});

test('D-7: โน้ตบุ๊กของกานต์ติดอยู่ที่ IT คนอื่นไม่เลยกำหนด', () => {
  const late = L.pending(L.advance(withPalm(), stop(1)), stop(1)).filter((x) => x.late);
  assert.deepEqual(late.map((x) => [x.p.id, x.t.key]), [['EMP-101', 'laptop']]);
});

test('ติ๊กเกณฑ์ครบยังไม่ผ่าน จนกว่าหัวหน้ากดยืนยัน แล้วจึงนับในอัตรากำลัง', () => {
  const day = stop(4);
  let s = L.advance(withPalm(), day);
  for (const c of L.CRITERIA) s = L.tick(s, ID, 'evaluate', c, day);
  assert.deepEqual(L.headcount(s, 'EMP-010'), { quota: 7, filled: 5, open: 2 });
  s = L.complete(s, ID, 'evaluate', day);
  assert.deepEqual(L.headcount(s, 'EMP-010'), { quota: 7, filled: 6, open: 1 });
});

test('เปิดให้ประเมินก่อนครบกำหนด 7 วัน', () => {
  const p = withPalm().find((x) => x.id === ID);
  assert.equal(L.canEvaluate(p, '2027-05-22'), false);
  assert.equal(L.canEvaluate(p, '2027-05-23'), true);
});

test('ทักใครก็ได้แบบตัวต่อตัว คนอื่นไม่เห็น และข้อความแรกของ Buddy ปิดงานทักทาย', () => {
  let s = { people: L.setMood(withPalm(), ID, 0, 2), chats: [] };
  const hello = () => s.people.find((x) => x.id === ID).tasks.find((t) => t.key === 'hello').doneOn;
  s = L.say(s, ID, 'it', 'ขอจอเพิ่มได้ไหม', L.START_TODAY);
  s = L.say(s, 'it', 'admin', 'มีจอเหลือไหม', L.START_TODAY);
  s = L.say(s, 'buddy', 'hr', 'ปาล์มมาวันไหน', L.START_TODAY);
  assert.equal(hello(), null);
  assert.equal(L.waiting(s.chats, 'it', ID), true);
  assert.deepEqual(L.chatOf(s.chats, ID, 'hr'), []);
  assert.deepEqual(L.chatOf(s.chats, ID, 'admin'), []);
  s = L.say(s, 'it', ID, 'ได้ครับ', L.START_TODAY);
  assert.equal(L.waiting(s.chats, 'it', ID), false);
  assert.deepEqual(L.chatOf(s.chats, ID, 'it').map((m) => m.text), ['ขอจอเพิ่มได้ไหม', 'ได้ครับ']);
  s.people = L.receive(s.people, { id: ID, startDate: '2027-02-08' });
  s = L.say(s, 'buddy', ID, 'ยินดีต้อนรับ', L.START_TODAY);
  assert.equal(hello(), L.START_TODAY);
  assert.equal(L.latestMood(s.people.find((x) => x.id === ID)), 2);
});

test('เอกสารที่ถูกส่งกลับต้องส่งใหม่ และ HR ตรวจครบแล้วงานตรวจเสร็จเอง', () => {
  const at = L.START_TODAY, get = (s) => s.find((x) => x.id === ID), done = (s, k) => get(s).tasks.find((t) => t.key === k).doneOn;
  let s = withPalm();
  L.DOCS.forEach((d) => { s = L.attach(s, ID, d, { name: `${d}.pdf`, size: 1 }, at); });
  assert.equal(done(s, 'docs'), at);
  s = L.review(s, ID, L.DOCS[0], 'ภาพไม่ชัด', at);
  assert.equal(done(s, 'docs'), null);
  assert.equal(L.docState(get(s), L.DOCS[0]), 'returned');
  L.DOCS.slice(1).forEach((d) => { s = L.review(s, ID, d, '', at); });
  assert.equal(done(s, 'verify'), null);
  s = L.review(L.attach(s, ID, L.DOCS[0], { name: 'ใหม่.pdf', size: 1 }, at), ID, L.DOCS[0], '', at);
  assert.equal(done(s, 'docs'), at);
  assert.equal(done(s, 'verify'), at);
});

test('เพิ่มคนที่เริ่มงานพรุ่งนี้ ไม่มีงานไหนเลยกำหนดตั้งแต่วันแรก', () => {
  const s = L.receive([], { id: 'X', name: 'ก', managerId: 'EMP-010', startDate: L.addDays(L.START_TODAY, 1), addedOn: L.START_TODAY });
  assert.equal(L.pending(s, L.START_TODAY).some((x) => x.late), false);
  assert.equal(L.pending(L.receive(s, { id: 'X', startDate: L.addDays(L.START_TODAY, 2) }), L.START_TODAY).some((x) => x.late), false);
});

test('ช่วงปัจจุบันนับจากวันเริ่มงานของแต่ละคน', () => {
  const p = withPalm().find((x) => x.id === ID);
  assert.deepEqual(L.STAGES.map((_, i) => L.currentStage(p, stop(i))), [0, 1, 2, 3, 4]);
});

test('ตำแหน่งว่างลดลงทันทีที่รับคน แต่นับว่าเต็มเมื่อผ่านทดลองงาน', () => {
  const s = withPalm(), before = L.vacancy(L.seed(), 'EMP-010');
  assert.equal(L.vacancy(s, 'EMP-010'), before - 1);
  assert.equal(L.headcount(s, 'EMP-010').filled, L.MANAGERS['EMP-010'].permanent);
});

test('ยกเลิกงานที่ทำเสร็จ ข้อมูลที่กรอกไว้หายไปด้วย', () => {
  const s = L.reopen(L.complete(withPalm(), ID, 'laptop', L.START_TODAY, 'NB-0127'), ID, 'laptop');
  const t = s.find((p) => p.id === ID).tasks.find((x) => x.key === 'laptop');
  assert.equal(t.doneOn, null);
  assert.equal(t.note, '');
});

test('เงินเดือนรอบแรกไม่มาก่อนวันเริ่มงาน', () => {
  assert.deepEqual(['2027-02-01', '2027-01-28', '2027-01-30', '2027-12-31'].map(L.firstPay), ['2027-02-28', '2027-02-28', '2027-02-28', '2028-01-28']);
});

test('เตือนหัวหน้าก่อนประเมิน 7 วัน ไม่เตือนซ้ำ และเตือนอีกครั้งเมื่อเลยกำหนด', () => {
  const due = task(withPalm(), 'evaluate').due, evals = (r) => r.alerts.filter((a) => a.t.key === 'evaluate' && a.p.id === ID).map((a) => a.left);
  const at = (s, n) => L.remind(L.advance(s, L.addDays(due, n)), L.addDays(due, n));
  assert.deepEqual(evals(at(withPalm(), -8)), []);
  const first = at(withPalm(), -7);
  assert.deepEqual(evals(first), [7]);
  assert.deepEqual(evals(at(first.people, -3)), []);
  assert.deepEqual(evals(L.remind(first.people, L.addDays(due, 1))), [-1]);
});

test('เลื่อนวันเริ่มงานแล้ว เตือนใหม่ตามกำหนดใหม่', () => {
  const s = L.receive(L.remind(withPalm(), '2027-01-25').people, { ...L.PALM, startDate: '2027-02-08' });
  assert.equal(task(s, 'hello').warned, '');
});

test('หัวหน้าขอคุยกับ HR ตำแหน่งยังไม่เต็ม ข้ามเวลาแล้วไม่ผ่านเอง และยืนยันได้หลังคุย', () => {
  const day = L.addDays(stop(4), -7), full = L.MANAGERS['EMP-010'].permanent;
  let s = L.raise(L.advance(withPalm(), day), ID, 'งานยังไม่ตามเป้า', day);
  assert.equal(L.talking(s.find((p) => p.id === ID)), true);
  s = L.advance(s, L.addDays(stop(4), 5));
  assert.equal(L.headcount(s, 'EMP-010').filled, full);
  assert.deepEqual(L.remind(s, L.addDays(stop(4), 5)).alerts.filter((a) => a.t.key === 'evaluate' && a.p.id === ID), []);
  s = L.answer(s, ID, 'วางแผนช่วยแล้ว');
  assert.equal(L.talking(s.find((p) => p.id === ID)), false);
  assert.equal(L.headcount(L.complete(s, ID, 'evaluate', stop(4)), 'EMP-010').filled, full + 1);
});

test('ข้อมูลที่กรอกเองไม่นับเป็นงาน และไม่หายเมื่อ Manpower ส่งซ้ำ', () => {
  const s = L.receive(L.setProfile(withPalm(), ID, { nickname: 'ปาล์ม' }), L.PALM), p = s.find((x) => x.id === ID);
  assert.equal(p.profile.nickname, 'ปาล์ม');
  assert.equal(p.tasks.length, 14);
});
