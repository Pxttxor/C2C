// บ้านของพนักงานใหม่ เป็นภาพเรนเดอร์จาก Blender (tools/house.py) วางซ้อนกันสองชั้น
// ชั้นล่าง = ส่วนที่เสร็จแล้ว ชั้นบน = ส่วนถัดไป เผยขึ้นจากพื้นตามงานที่ทำ
const House = (() => {
  const src = (k, yaw = 0, small = false) => `img/${small ? 's' : yaw ? 't' : 'h'}${k}${yaw ? `_${yaw}` : ''}.webp`;
  const at = (ratios) => { const k = ratios.findIndex((r) => r < 1); return k < 0 ? [5, 0] : [k, ratios[k]]; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const seen = {}, turned = {}; // สถานะล่าสุดที่เห็น และมุมที่หมุนไว้ ของแต่ละคน

  function html(ratios, { hero = '', label = '' } = {}) {
    const [k, p] = at(ratios), yaw = hero ? turned[hero] || 0 : 0;
    const img = (n, cls) => `<img class="${cls}" src="${src(n, yaw, !hero)}" alt="" draggable="false" decoding="sync">`;
    return `<div class="home3 ${hero ? 'turn' : ''}" ${hero ? `data-hero="${hero}" data-k="${k}" tabindex="0"` : ''} ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} style="--p:${p}">${img(k, 'under')}${p ? img(k + 1, 'over') : ''}</div>`;
  }

  function frame(el) {
    const k = Number(el.dataset.k), yaw = turned[el.dataset.hero] || 0;
    el.querySelector('.grow')?.remove();
    el.querySelector('.under').src = src(k, yaw);
    const over = el.querySelector('.over'); if (over) over.src = src(k + 1, yaw);
  }

  // หลังใหญ่: ก่อขึ้นเมื่อสถานะเปลี่ยน และลากหมุนได้ 13 มุม
  function mount() {
    const el = document.querySelector('.home3.turn'); if (!el) return;
    const id = el.dataset.hero, k = Number(el.dataset.k), from = seen[id] ?? 0, yaw = turned[id] || 0;
    seen[id] = k;
    if (from < k && !calm.matches) {
      const grow = new Image(); grow.className = 'grow'; grow.alt = ''; grow.src = src(k, yaw);
      el.querySelector('.under').src = src(from, yaw);
      grow.addEventListener('animationend', () => frame(el));
      grow.decode().then(() => el.append(grow), () => frame(el));
    }
    let x = null, start = 0, ready = false;
    const load = () => { if (!ready) { ready = true; for (let a = -48; a <= 48; a += 8) for (const n of [k, k + 1]) if (n <= 5 && a) new Image().src = src(n, a); } };
    const turn = (deg) => { const yaw = Math.max(-48, Math.min(48, Math.round(deg / 8) * 8)); if (yaw !== (turned[id] || 0)) { turned[id] = yaw; frame(el); } };
    el.onpointerenter = load; el.onfocus = load;
    el.onpointerdown = (e) => { load(); x = e.clientX; start = turned[id] || 0; el.setPointerCapture(e.pointerId); };
    el.onpointermove = (e) => { if (x !== null) turn(start - (e.clientX - x) * 0.22); };
    el.onpointerup = el.onpointercancel = () => { x = null; };
    el.onkeydown = (e) => { const d = { ArrowLeft: 8, ArrowRight: -8 }[e.key]; if (d) { e.preventDefault(); turn((turned[id] || 0) + d); } };
  }
  return { html, mount };
})();
