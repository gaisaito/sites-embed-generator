import text from './text.js';
import guide from './guide.js';
import organize from './organize.js';
import number from './number.js';
import material from './material.js';

export const groups = [
  { id: 'text', name: '文字', items: text },
  { id: 'guide', name: '案内', items: guide },
  { id: 'organize', name: '整理', items: organize },
  { id: 'number', name: '数値', items: number },
  { id: 'material', name: '素材', items: material },
];
export const modules = Object.fromEntries(groups.flatMap((g) => g.items).map((m) => [m.id, m]));

