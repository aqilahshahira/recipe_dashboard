import type { Item } from '../types';

export function ItemIcon({ item, size = 22 }: { item: Item; size?: number }) {
  if (!item.icon) return null;
  return <img className="ic" src={item.icon} width={size} height={size} alt="" />;
}
