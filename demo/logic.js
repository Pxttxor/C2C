// กฎของระบบ ไม่ยุ่งกับหน้าจอ ใช้ได้ทั้งในเบราว์เซอร์และใน logic.test.js
(function (root) {
  const PROBATION_DAYS = 119; // นับวันเริ่มงานเป็นวันที่ 1
  const EVALUATE_AHEAD = 7; // เปิดให้ประเมินและเตือนหัวหน้าก่อนครบกำหนดกี่วัน
  const STAGES = [
    { name: 'D-14', title: 'สัญญาและเอกสาร', part: 'ฐานบ้าน', offset: -14 },
    { name: 'D-7', title: 'เตรียมต้อนรับ', part: 'ผนังและหลังคา', offset: -7 },
    { name: 'วันแรก', title: 'เริ่มงาน', part: 'ประตูและไฟ', offset: 0 },
    { name: 'เดือนแรก', title: 'อบรมและสวัสดิการ', part: 'สวน', offset: 13 },
    { name: 'วันที่ 119', title: 'ประเมินทดลองงาน', part: 'รถเข้าจอด พร้อมเข้าอยู่', offset: PROBATION_DAYS - 1 },
  ];
  const OWNERS = { newhire: 'พนักงานใหม่', hr: 'HR', it: 'IT', admin: 'ธุรการ', payroll: 'เงินเดือน', buddy: 'Buddy', manager: 'หัวหน้างาน' };
  const DOCS = ['บัตรประชาชน', 'ทะเบียนบ้าน', 'วุฒิการศึกษา', 'สมุดบัญชี', 'ใบรับรองแพทย์', 'รูปถ่าย', 'ลดหย่อนภาษี'];
  const LESSONS = ['รู้จักบริษัทและทีม', 'เงินเดือนและสวัสดิการ', 'วันลาและเวลาทำงาน', 'ความปลอดภัยของข้อมูล'];
  const MOODS = ['กังวล', 'เฉยๆ', 'ดี', 'ดีมาก'];
  const CRITERIA = ['ทำงานได้ตามเป้าหมาย', 'เรียนรู้ระบบงานได้ดี', 'ทำงานร่วมกับทีม', 'วินัยและการมาทำงาน'];
  const MANAGERS = {
    'EMP-010': { name: 'วิภา จันทร์ดี', department: 'ฝ่ายเทคโนโลยีสารสนเทศ', quota: 7, permanent: 5 },
    'EMP-020': { name: 'ธนา วัฒนะ', department: 'ฝ่ายการตลาด', quota: 6, permanent: 3 },
  };

  // offset = จำนวนวันนับจากวันเริ่มงาน, list = งานที่เสร็จเองเมื่อติ๊กครบทุกรายการ
  const TEMPLATE = [
    { key: 'contract', stage: 0, title: 'เซ็นสัญญาจ้าง', owner: 'newhire', offset: -10 },
    { key: 'docs', stage: 0, title: 'ส่งเอกสาร 7 รายการ', owner: 'newhire', offset: -10, list: DOCS },
    { key: 'verify', stage: 0, title: 'ตรวจเอกสาร', owner: 'hr', offset: -8 },
    { key: 'hello', stage: 1, title: 'ส่งข้อความทักทายน้องใหม่', owner: 'buddy', offset: -7 },
    { key: 'laptop', stage: 1, title: 'เตรียมโน้ตบุ๊ก', owner: 'it', offset: -5 },
    { key: 'account', stage: 1, title: 'เปิดอีเมลและบัญชีใช้งาน', owner: 'it', offset: -3 },
    { key: 'badge', stage: 1, title: 'ทำบัตรพนักงานและจัดโต๊ะ', owner: 'admin', offset: -3 },
    { key: 'payroll', stage: 1, title: 'ตั้งข้อมูลเงินเดือน', owner: 'payroll', offset: -3 },
    { key: 'plan', stage: 1, title: 'เตรียมแผนงานสัปดาห์แรก', owner: 'manager', offset: -2 },
    { key: 'orient', stage: 2, title: 'ต้อนรับและปฐมนิเทศ', owner: 'hr', offset: 0 },
    { key: 'tour', stage: 2, title: 'พาเดินรอบออฟฟิศและกินข้าวกลางวัน', owner: 'buddy', offset: 0 },
    { key: 'learn', stage: 3, title: 'เรียนบทสั้น 4 บท', owner: 'newhire', offset: 13, list: LESSONS },
    { key: 'month', stage: 3, title: 'คุยติดตามผลเดือนแรก', owner: 'manager', offset: 29 },
    { key: 'evaluate', stage: 4, title: 'ประเมินผ่านทดลองงาน', owner: 'manager', offset: PROBATION_DAYS - 1, list: CRITERIA },
  ];

  const START_TODAY = '2027-01-18'; // วันสมมติ คือ 14 วันก่อนปาล์มเริ่มงาน
  const PALM = { id: 'EMP-104', name: 'ปาล์ม ศรีวงศ์', email: 'palm@example.com', position: 'Frontend Developer', managerId: 'EMP-010', startDate: '2027-02-01' };

  const addDays = (iso, n) => new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10);
  const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
  const patchTask = (p, key, change) => ({ ...p, tasks: p.tasks.map((t) => (t.key === key ? { ...t, ...change } : t)) });
  const patch = (people, id, fn) => people.map((p) => (p.id === id ? fn(p) : p));

  // รับจาก Manpower: คนใหม่ได้เช็กลิสต์ คนเดิมอัปเดตข้อมูล และเลื่อนเฉพาะงานที่ยังไม่เสร็จ
  function receive(people, hire) {
    const old = people.find((p) => p.id === hire.id);
    // เพิ่มคนกระชั้นชิด: กำหนดส่งต้องไม่ย้อนไปก่อนวันที่เพิ่ม
    const from = hire.addedOn || old?.addedOn || '';
    const due = (t) => { const d = addDays(hire.startDate, t.offset); return d < from ? from : d; };
    if (!old) return [...people, { moods: {}, files: {}, signature: '', ...hire, tasks: TEMPLATE.map((t) => ({ ...t, due: due(t), doneOn: null, ticked: [] })) }];
    return patch(people, hire.id, (p) => ({ ...p, ...hire, tasks: p.tasks.map((t) => (t.doneOn || t.due === due(t) ? t : { ...t, due: due(t), warned: '' })) }));
  }

  // note = ข้อมูลที่ฝ่ายกรอกตอนทำเสร็จ เช่น หมายเลขเครื่องหรือเลขโต๊ะ พนักงานใหม่จะเห็นด้วย
  const complete = (people, id, key, today, note = '') => patch(people, id, (p) => patchTask(p, key, { doneOn: today, note }));
  const sign = (people, id, signature, today) => patch(complete(people, id, 'contract', today), id, (p) => ({ ...p, signature }));
  const reopen = (people, id, key) => patch(people, id, (p) => patchTask(p, key, { doneOn: null, note: '' }));

  // ติ๊กหรือเอาออกทีละรายการ ครบแล้วงานเสร็จเอง ยกเว้นการประเมินที่หัวหน้าต้องกดยืนยัน
  function tick(people, id, key, item, today) {
    return patch(people, id, (p) => {
      const t = p.tasks.find((x) => x.key === key);
      const ticked = t.ticked.includes(item) ? t.ticked.filter((x) => x !== item) : [...t.ticked, item];
      return patchTask(p, key, { ticked, doneOn: key !== 'evaluate' && ticked.length === t.list.length ? today : null });
    });
  }

  // HR เตือนฝ่ายที่รับผิดชอบ
  const nudge = (people, id, key) => patch(people, id, (p) => patchTask(p, key, { nudged: true }));

  // เตือนเองทุกวัน: ประเมินทดลองงานล่วงหน้า 7 วัน งานอื่น 2 วัน และอีกครั้งเมื่อเลยกำหนด เรื่องเดิมไม่เตือนซ้ำ
  function remind(people, today) {
    const alerts = [];
    const next = people.map((p) => ({ ...p, tasks: p.tasks.map((t) => {
      const left = daysBetween(today, t.due), kind = left < 0 ? 'late' : left <= (t.key === 'evaluate' ? EVALUATE_AHEAD : 2) ? 'soon' : '';
      if (t.doneOn || !kind || t.warned === kind || (t.key === 'evaluate' && talking(p))) return t;
      alerts.push({ p, t, left });
      return { ...t, warned: kind };
    }) }));
    return { people: next, alerts };
  }

  // หัวหน้ายังไม่พร้อมยืนยันว่าผ่าน: ส่งเหตุผลให้ HR คุยก่อน ระบบไม่ตัดสินแทนคน
  const raise = (people, id, reason, today) => patch(people, id, (p) => patchTask(p, 'evaluate', { concern: { reason, on: today, reply: '' } }));
  const answer = (people, id, reply) => patch(people, id, (p) => patchTask(p, 'evaluate', { concern: { ...p.tasks.find((t) => t.key === 'evaluate').concern, reply } }));
  const talking = (p) => { const t = p.tasks.find((x) => x.key === 'evaluate'); return Boolean(t.concern && !t.concern.reply && !t.doneOn); };

  // ข้อมูลที่ Manpower ไม่ได้ส่งมา พนักงานใหม่กรอกเอง ไม่นับเป็นงาน
  const setProfile = (people, id, profile) => patch(people, id, (p) => ({ ...p, profile }));

  // พนักงานใหม่บอกความรู้สึกได้ช่วงละหนึ่งครั้ง เปลี่ยนใจได้
  const setMood = (people, id, stage, mood) => patch(people, id, (p) => ({ ...p, moods: { ...p.moods, [stage]: mood } }));
  const latestMood = (p) => { const k = Object.keys(p.moods).sort().pop(); return k === undefined ? null : p.moods[k]; };

  // แชทตัวต่อตัว ใครทักใครก็ได้ from และ to เป็นรหัสบัญชี ข้อความแรกจาก Buddy ถึงพนักงานใหม่นับเป็นการทักทาย
  function say({ people, chats }, from, to, text, today) {
    const hello = from === 'buddy' && people.find((p) => p.id === to)?.tasks.find((t) => t.key === 'hello');
    return { people: hello && !hello.doneOn ? complete(people, to, 'hello', today) : people, chats: [...chats, { from, to, text, on: today }] };
  }
  const chatOf = (chats, a, b) => chats.filter((m) => (m.from === a && m.to === b) || (m.from === b && m.to === a));
  const waiting = (chats, me, other) => chatOf(chats, me, other).at(-1)?.from === other; // other รอคำตอบจาก me

  // เอกสาร: sent = รอ HR ตรวจ, ok = ผ่าน, returned = ต้องส่งใหม่
  function attach(people, id, doc, file, today) {
    return patch(people, id, (p) => {
      const ticked = [...new Set([...p.tasks.find((t) => t.key === 'docs').ticked, doc])];
      return { ...patchTask(p, 'docs', { ticked, doneOn: ticked.length === DOCS.length ? today : null }), files: { ...p.files, [doc]: { ...file, status: 'sent' } } };
    });
  }
  function review(people, id, doc, reason, today) {
    return patch(people, id, (p) => {
      const files = { ...p.files, [doc]: { ...p.files[doc], status: reason ? 'returned' : 'ok', reason } };
      if (reason) return { ...patchTask(patchTask(p, 'verify', { doneOn: null }), 'docs', { ticked: p.tasks.find((t) => t.key === 'docs').ticked.filter((x) => x !== doc), doneOn: null }), files };
      return { ...(DOCS.every((d) => files[d]?.status === 'ok') ? patchTask(p, 'verify', { doneOn: today }) : p), files };
    });
  }
  const docState = (p, doc) => p.files[doc]?.status || (!p.tasks.find((t) => t.key === 'docs').ticked.includes(doc) ? 'none' : p.tasks.find((t) => t.key === 'verify').doneOn ? 'ok' : 'sent');

  // เงินเดือนออกวันที่ 28 คนที่เริ่มงานวันที่ 28 เป็นต้นไปได้รอบแรกเดือนถัดไป
  const firstPay = (start) => (Number(start.slice(8)) < 28 ? start : addDays(`${start.slice(0, 7)}-28`, 7)).slice(0, 7) + '-28';

  // ช่วงล่าสุดที่คนนี้มาถึงแล้ว
  const currentStage = (p, today) => Math.max(0, STAGES.filter((s) => addDays(p.startDate, s.offset) <= today).length - 1);

  // ข้ามเวลาในเดโม: งานที่ครบกำหนดก่อนวันนั้นถือว่าทำแล้ว ยกเว้นงานที่ตั้งใจให้ติดเพื่อโชว์การเตือน
  function advance(people, today) {
    return people.map((p) => ({
      ...p,
      tasks: p.tasks.map((t) => {
        const stuck = p.stuck === t.key && today <= p.startDate;
        return t.doneOn || t.due >= today || stuck || t.concern ? t : { ...t, doneOn: t.due, ticked: t.list || [] };
      }),
      files: p.tasks.find((t) => t.key === 'verify').due < today ? Object.fromEntries(Object.entries(p.files).map(([d, f]) => [d, { ...f, status: 'ok' }])) : p.files,
    }));
  }

  const isOverdue = (t, today) => !t.doneOn && t.due < today;
  const passed = (p) => Boolean(p.tasks.find((t) => t.key === 'evaluate').doneOn);
  const canEvaluate = (p, today) => daysBetween(today, p.tasks.find((t) => t.key === 'evaluate').due) <= EVALUATE_AHEAD;

  function stageStatus(p, stage, today) {
    const tasks = p.tasks.filter((t) => t.stage === stage);
    const done = tasks.filter((t) => t.doneOn).length;
    const state = done === tasks.length ? 'done' : tasks.some((t) => isOverdue(t, today)) ? 'late'
      : done || addDays(p.startDate, STAGES[stage].offset) <= today ? 'doing' : 'later';
    return { state, done, total: tasks.length };
  }

  function pending(people, today) {
    return people.flatMap((p) => p.tasks.filter((t) => !t.doneOn).map((t) => ({ p, t, late: isOverdue(t, today) })))
      .sort((a, b) => a.t.due.localeCompare(b.t.due));
  }

  function headcount(people, managerId) {
    const m = MANAGERS[managerId];
    const filled = m.permanent + people.filter((p) => p.managerId === managerId && passed(p)).length;
    return { quota: m.quota, filled, open: m.quota - filled };
  }

  // ตำแหน่งที่ยังรับคนใหม่ได้ นับคนที่กำลังทดลองงานหรือรอเริ่มงานด้วย
  const vacancy = (people, managerId) => MANAGERS[managerId].quota - MANAGERS[managerId].permanent - people.filter((p) => p.managerId === managerId).length;

  function seed() {
    let s = receive([], { id: 'EMP-101', name: 'กานต์ ภูมิดี', email: 'karn@example.com', position: 'Content Creator', managerId: 'EMP-020', startDate: '2027-01-28', stuck: 'laptop', moods: { 0: 0 } });
    s = receive(s, { id: 'EMP-102', name: 'ฝน อารีย์', email: 'fon@example.com', position: 'Marketing Officer', managerId: 'EMP-020', startDate: '2026-12-28', profile: { nickname: 'ฝน', address: '99/1 ถนนตัวอย่าง กรุงเทพฯ', contact: 'อร อารีย์', relation: 'แม่', phone: '0800000000' }, moods: { 0: 2, 1: 2, 2: 3 } });
    return advance(s, START_TODAY);
  }

  const seedChats = () => [{ from: 'buddy', to: 'EMP-102', text: 'ยินดีต้อนรับนะฝน มีอะไรทักมาได้เลย', on: '2026-12-21' }, { from: 'EMP-102', to: 'hr', text: 'ประกันกลุ่มครอบคลุมค่าทำฟันไหมคะ', on: START_TODAY }];

  const api = { PROBATION_DAYS, EVALUATE_AHEAD, STAGES, OWNERS, DOCS, LESSONS, CRITERIA, MOODS, MANAGERS, START_TODAY, PALM, addDays, daysBetween,
    receive, complete, reopen, tick, nudge, remind, raise, answer, talking, setProfile, setMood, latestMood, sign, say, chatOf, waiting, attach, review, docState, firstPay, currentStage, advance, isOverdue, passed, canEvaluate, stageStatus, pending, headcount, vacancy, seed, seedChats };
  if (typeof module !== 'undefined') module.exports = api; else root.Onboarding = api;
})(globalThis);
