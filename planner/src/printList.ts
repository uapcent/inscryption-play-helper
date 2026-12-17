import { refLabel, styleLabel } from './data';
import type { ResolvedCard } from './types';

export function printListCsv(cards: ResolvedCard[], images: { id: string; name: string }[]) {
  const names = Object.fromEntries(images.map((i) => [i.id, i.name]));
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const header = ['Card', 'Nombre', 'Type', 'Pile', 'Copies', 'Style', 'Front image', 'Back image', 'Verified', 'My notes'];
  const lines = cards
    .filter((r) => r.qty > 0)
    .map((r) =>
      [
        r.card.name, r.card.nameEs, r.card.type, r.card.pile, r.qty, styleLabel(r.style),
        refLabel(r.front, names) || '(none)', refLabel(r.back, names), r.verified ? 'yes' : 'no', r.note,
      ]
        .map(esc)
        .join(','),
    );
  return new Blob(['﻿' + [header.map(esc).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
}
