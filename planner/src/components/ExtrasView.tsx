import { PageHeader } from '../layout/PageHeader';

/** Printable extras that aren't cards (copied from the pack's extras/ folder by `npm run assets`). */
const EXTRAS = [
  {
    file: 'inscryption.sigil_patches.v2.pdf',
    title: 'Sigil patches',
    text: 'Sigils as stitched patches. Slip one into the sleeve of a card that gains a sigil (Amorphous, totems).',
  },
  {
    file: 'inscryption.numbers.v1.pdf',
    title: 'Stat numbers',
    text: 'Attack and health numbers in black, red and green, for cards whose stats change (Reborn, Ouroboros).',
  },
];

export function ExtrasView() {
  const url = (file: string) => `${import.meta.env.BASE_URL}extras/${file}`;
  return (
    <div className="page">
      <PageHeader title="Extras" subtitle="Sheets to print alongside the cards (A4 landscape, normal paper). The pieces go loose inside a card's sleeve." />
      <div className="page-body extras">
        <ul>
          {EXTRAS.map((x) => (
            <li key={x.file}>
              <div>
                <b>{x.title}</b>
                <span className="muted">{x.text}</span>
              </div>
              <a href={url(x.file)} target="_blank" rel="noreferrer">Open</a>
              <a href={url(x.file)} download={x.file}>Download PDF</a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
