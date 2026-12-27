// ไอคอนของ 5 ช่วง และหน้าแสดงความรู้สึก
const ICONS = {
  0: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>',
  1: '<path d="M5 6h14v9H5zM3 19h18"/>',
  2: '<path d="M7 21V3h10v18M4 21h16M14 12v1"/>',
  3: '<path d="M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14"/>',
  4: '<path d="M6 21V4h12l-3 4 3 4H6"/>',
};
const icon = (i) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[i]}</svg>`;

const face = (mood) => `<svg class="face" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><path d="M14 15v2M26 15v2M13 ${[28, 26, 24, 23][mood]}q7 ${[-7, 0, 5, 9][mood]} 14 0"/></svg>`;
