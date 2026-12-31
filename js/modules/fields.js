// 複数のモジュールで使う設定項目
export const size = (max, min = 12) => ({ key: 'size', type: 'range', tab: 'type', label: '文字サイズ', min, max, step: 1, unit: 'px' });
