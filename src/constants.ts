export const TYPE_NAMES = [
  'Block',
  'Equipment',
  'Material',
  'Processing facility',
  'Storage facility',
  'Usable',
  'Utility facility',
] as const;
export const TYPE_EQUIPMENT = 1;
export const TYPE_MATERIAL = 2;
export const LEVELS = [1, 2, 3, 4, 5] as const;
export const PALETTE = ['#2A78D6', '#EB6834', '#1BAF7A', '#EDA100', '#E87BA4', '#008300', '#6250D6', '#00A0B0', '#9B6B3F'];
export const NETWORK_LIMITS = [8, 12, 20];
export const SPECTRUM = [
  { min: 0, max: 0, label: 'Never used as ingredient', color: 'var(--bar)' },
  { min: 1, max: 1, label: '1 recipe', color: '#93B0D9' },
  { min: 2, max: 5, label: '2–5 recipes', color: '#5F86BA' },
  { min: 6, max: 20, label: '6–20 recipes', color: '#2A78D6' },
  { min: 21, max: Infinity, label: '21+ recipes', color: '#1F3A5F' },
];
