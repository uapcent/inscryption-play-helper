import { useState } from 'react';
import { FileText, Images, Sheet } from 'lucide-react';
import { CARDS_PER_SHEET } from '../data';
import { exportImages } from '../exportImages';
import { CARD_SIZES, exportPrintPdf } from '../printPdf';
import { printListCsv } from '../printList';
import { downloadBlob, useStore } from '../store';
import type { ResolvedCard } from '../types';
import { PageHeader } from '../layout/PageHeader';
import type { PrintTotals } from '../totals';

interface Props {
  cards: ResolvedCard[];
  totals: PrintTotals;
  onEdit: (id: string) => void;
}

export function PrintView({ cards, totals: t, onEdit }: Props) {
  const { state, images } = useStore();
  const [exporting, setExporting] = useState<string | null>(null);
  const [pdfSize, setPdfSize] = useState(CARD_SIZES[0].id);
  const lang = state.language;
  const langLabel = lang === 'en' ? 'English' : 'Spanish';
  const stamp = () => new Date().toISOString().slice(0, 10);

  const runPdf = async () => {
    const size = CARD_SIZES.find((s) => s.id === pdfSize)!;
    const freeNote = t.freeSlots
      ? `\n\nThe last sheet has ${t.freeSlots} empty ${t.freeSlots === 1 ? 'slot' : 'slots'}. Cancel to add ${t.freeSlots === 1 ? 'a copy' : 'copies'} first, or OK to leave ${t.freeSlots === 1 ? 'it' : 'them'} blank.`
      : '';
    if (!confirm(`Build the print PDF (${langLabel}, ${size.w} × ${size.h} mm, A4 9-up for Imprenta Soriano) into exports/pdf-${lang}/?${freeNote}`)) return;
    try {
      const res = await exportPrintPdf(cards, lang, state.variant, images, size, setExporting);
      const lines = [
        `Wrote ${res.file}: ${res.cards} cards on ${res.sheets} sheets (${res.sheets * 2} pages, fronts odd / backs even).`,
        `exports/pdf-${lang}/pedido.txt has the notes for the order's "Mostrador" field.`,
      ];
      if (res.missing.length) lines.push(`Skipped, no art yet: ${res.missing.join(', ')}.`);
      alert(lines.join('\n'));
    } catch (err) {
      alert(`Couldn't build the PDF: ${(err as Error).message}`);
    } finally {
      setExporting(null);
    }
  };

  const runImages = async () => {
    if (!confirm(`Export print images in ${langLabel} to exports/${lang}/ in the project folder? This replaces the previous ${langLabel} export.`)) return;
    try {
      const res = await exportImages(cards, lang, state.variant, images, (done, total) => setExporting(`Exporting ${done}/${total}…`));
      const lines = [`Exported to exports/${lang}/: ${res.fronts} fronts (${res.copies} copies to print), ${res.backs} backs and print-list.csv.`];
      if (res.untranslated) lines.push(`${res.untranslated} cards kept their Spanish art (hand-drawn or plain uploads).`);
      if (res.missing.length) lines.push(`No art yet: ${res.missing.join(', ')}.`);
      alert(lines.join('\n'));
    } catch (err) {
      alert(`Couldn't export: ${(err as Error).message}`);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="page print">
      <PageHeader title="Print and export" subtitle={`Everything with at least one copy, in ${langLabel}. Filters on the Cards page don't apply here.`} />

      <div className="page-body">
        <div className="stats">
          <div className="stat-card">
            <span>Cards to print</span>
            <b>{t.total}</b>
            {t.presetDiff !== 0 && <small className={t.presetDiff > 0 ? 'warn' : 'ok'}>{t.presetDiff > 0 ? '+' : ''}{t.presetDiff} compared with the card lists</small>}
          </div>
          <div className="stat-card">
            <span>Different cards</span>
            <b>{t.different}</b>
          </div>
          <div className="stat-card">
            <span>Sheets</span>
            <b>{t.sheets}</b>
            <small className={t.freeSlots ? 'warn' : ''}>
              {CARDS_PER_SHEET} per page, double-sided{t.freeSlots > 0 && ` · ${t.freeSlots} empty ${t.freeSlots === 1 ? 'slot' : 'slots'} left on the last one, free to fill`}
            </small>
          </div>
          <div className="stat-card">
            <span>Not verified yet</span>
            <b>{t.unverified}</b>
          </div>
        </div>

        <section className="panel">
          <h2>Export</h2>
          <div className="export-row">
            <label className="setting inline">
              <span>Card size</span>
              <select value={pdfSize} disabled={!!exporting} onChange={(e) => setPdfSize(e.target.value)}>
                {CARD_SIZES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
          </div>
          <div className="export-options">
            <button type="button" className="export primary" disabled={!!exporting} onClick={runPdf}>
              <FileText size={22} />
              <b>Print PDF</b>
              <small>A4, 9 cards per sheet with bleed and cut marks. Fronts on odd pages, backs on even pages.</small>
            </button>
            <button type="button" className="export" disabled={!!exporting} onClick={runImages}>
              <Images size={22} />
              <b>Images</b>
              <small>One print-ready PNG per front and back, into exports/{lang}/ in the project.</small>
            </button>
            <button type="button" className="export" disabled={!!exporting} onClick={() => downloadBlob(printListCsv(cards, images), `inscryption-print-list-${stamp()}.csv`)}>
              <Sheet size={22} />
              <b>CSV list</b>
              <small>The list of cards and copies, for a spreadsheet.</small>
            </button>
          </div>
          {exporting && <p className="muted">{exporting}</p>}
        </section>

        {(t.noArt.length > 0 || (lang === 'en' && t.untranslated.length > 0)) && (
          <section className="panel">
            <h2>Check before printing</h2>
            {t.noArt.length > 0 && (
              <div className="check-row warn">
                <b>{t.noArt.length} cards have no art</b> and are left out of the PDF:{' '}
                {t.noArt.map((r, i) => (
                  <span key={r.card.id}>{i > 0 && ', '}<button type="button" className="link" onClick={() => onEdit(r.card.id)}>{r.card.name}</button></span>
                ))}
              </div>
            )}
            {lang === 'en' && t.untranslated.length > 0 && (
              <div className="check-row">
                <b>{t.untranslatedCopies} copies stay in Spanish</b> ({t.untranslated.length} cards): hand-drawn art and plain uploads have the title painted in.
              </div>
            )}
          </section>
        )}

        <div className="panels-2">
          <section className="panel">
            <h2>By art style</h2>
            <table className="mini-table">
              <tbody>
                {t.byStyle.map((s) => <tr key={s.id}><th>{s.label}</th><td>{s.copies}</td></tr>)}
                <tr className={t.noArtCopies ? 'warn' : ''}><th>No art</th><td>{t.noArtCopies}</td></tr>
              </tbody>
            </table>
          </section>
          <section className="panel">
            <h2>By back</h2>
            <table className="mini-table">
              <tbody>
                {t.byBack.map(([k, n]) => <tr key={k}><th>{k}</th><td>{n}</td></tr>)}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </div>
  );
}
