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

test('ติ๊กเกณฑ์ครบยังไม่ผ่าน จนกว่าหัวหน้ากดยืนยัน แล้วอัตราจึงเต็ม', () => {
  const day = stop(4);
  let s = L.advance(withPalm(), day);
  for (const c of L.CRITERIA) s = L.tick(s, ID, 'evaluate', c, day);
  assert.deepEqual(L.headcount(s, 'EMP-010'), { quota: 6, filled: 5, open: 1 });
  s = L.complete(s, ID, 'evaluate', day);
  assert.deepEqual(L.headcount(s, 'EMP-010'), { quota: 6, filled: 6, open: 0 });
});

test('เปิดให้ประเมินก่อนครบกำหนด 7 วัน', () => {
  const p = withPalm().find((x) => x.id === ID);
  assert.equal(L.canEvaluate(p, '2027-05-22'), false);
  assert.equal(L.canEvaluate(p, '2027-05-23'), true);
});
