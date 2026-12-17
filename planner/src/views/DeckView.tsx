import { useMemo, useState } from 'react';
import { ArrowRight, Eye, EyeOff, LayoutGrid, List, SlidersHorizontal } from 'lucide-react';
import { PILES, SOURCES, TYPES } from '../data';
import { ART_FILTERS, NO_FILTERS, matches, type Filters } from './filters';
import { useStore } from '../store';
import type { ResolvedCard } from '../types';
import { CardTile } from '../components/CardTile';
import { PrintList } from '../components/PrintList';
import { PageHeader } from '../layout/PageHeader';
import { Popover } from '../layout/Popover';
import type { PrintTotals } from '../totals';

interface Props {
  cards: ResolvedCard[];
  totals: PrintTotals;
  filters: Filters;
  onFilters: (f: Filters) => void;
  mode: 'grid' | 'list';
  onMode: (m: 'grid' | 'list') => void;
  editingId: string | null;
  onEdit: (id: string) => void;
  onGoPrint: () => void;
}

export function DeckView({ cards, totals, filters, onFilters, mode, onMode, editingId, onEdit, onGoPrint }: Props) {
  const store = useStore();
  const [showBacks, setShowBacks] = useState(false);
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => onFilters({ ...filters, [k]: v });

  const matching = useMemo(() => cards.filter((r) => matches(r, filters)), [cards, filters]);
  const visible = filters.type ? matching.filter((r) => r.card.type === filters.type) : matching;
  const typeCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of matching) m.set(r.card.type, (m.get(r.card.type) ?? 0) + 1);
    return m;
  }, [matching]);
  const groups = useMemo(() => {
    const m = new Map<string, ResolvedCard[]>();
    for (const r of visible) m.set(r.card.type, [...(m.get(r.card.type) ?? []), r]);
    return [...m];
  }, [visible]);

  const changedCount = Object.keys(store.state.overrides).length;
  const active = [filters.pile, filters.source, filters.art, filters.hideZero, filters.unverified, filters.changed].filter(Boolean).length;

  return (
    <div className="page deck">
      <PageHeader
        title="Cards"
        subtitle={<>Pick how many copies of each card to print and which art to use. Click a card to edit it.</>}
      />

      <div className="toolbar">
        <input type="search" className="search" placeholder="Search by name, nombre or notes" value={filters.q} onChange={(e) => set('q', e.target.value)} />
        <Popover
          placement="below"
          className="filters-pop"
          trigger={(open, toggle) => (
            <button type="button" className={`btn ${open || active ? 'on' : ''}`} onClick={toggle} aria-expanded={open}>
              <SlidersHorizontal size={16} /> Filters{active > 0 && <span className="count-pill">{active}</span>}
            </button>
          )}
        >
          {() => (
            <>
              <label className="setting">
                <span>Art</span>
                <select value={filters.art} onChange={(e) => set('art', e.target.value)}>
                  <option value="">Any art</option>
                  {ART_FILTERS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
                </select>
              </label>
              <label className="setting">
                <span>Source</span>
                <select value={filters.source} onChange={(e) => set('source', e.target.value)}>
                  <option value="">All sources</option>
                  {SOURCES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label className="setting">
                <span>Pile</span>
                <select value={filters.pile} onChange={(e) => set('pile', e.target.value)}>
                  <option value="">All piles</option>
                  {PILES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label className="check"><input type="checkbox" checked={filters.hideZero} onChange={(e) => set('hideZero', e.target.checked)} />Only cards with copies</label>
              <label className="check"><input type="checkbox" checked={filters.unverified} onChange={(e) => set('unverified', e.target.checked)} />Not verified yet</label>
              <label className="check"><input type="checkbox" checked={filters.changed} onChange={(e) => set('changed', e.target.checked)} />Changed by me ({changedCount})</label>
              {active > 0 && (
                <button type="button" className="link" onClick={() => onFilters({ ...NO_FILTERS, q: filters.q, type: filters.type })}>Clear filters</button>
              )}
            </>
          )}
        </Popover>
        <span className="toolbar-count">{visible.length} of {cards.length} cards</span>
        {mode === 'grid' && (
          <button type="button" className={`btn ${showBacks ? 'on' : ''}`} onClick={() => setShowBacks((b) => !b)} title="Show the backs of all cards">
            {showBacks ? <EyeOff size={16} /> : <Eye size={16} />} Backs
          </button>
        )}
        <div className="segmented" role="radiogroup" aria-label="Layout">
          <button type="button" role="radio" aria-checked={mode === 'grid'} className={mode === 'grid' ? 'on' : ''} onClick={() => onMode('grid')} title="Grid">
            <LayoutGrid size={16} />
          </button>
          <button type="button" role="radio" aria-checked={mode === 'list'} className={mode === 'list' ? 'on' : ''} onClick={() => onMode('list')} title="List">
            <List size={16} />
          </button>
        </div>
      </div>

      <div className="type-chips" role="tablist" aria-label="Card type">
        <button type="button" role="tab" aria-selected={!filters.type} className={!filters.type ? 'on' : ''} onClick={() => set('type', '')}>
          All <small>{matching.length}</small>
        </button>
        {TYPES.filter((t) => typeCounts.has(t) || filters.type === t).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={filters.type === t} className={filters.type === t ? 'on' : ''} onClick={() => set('type', filters.type === t ? '' : t)}>
            {t} <small>{typeCounts.get(t) ?? 0}</small>
          </button>
        ))}
      </div>

      <div className="page-body">
        {visible.length === 0 ? (
          <p className="empty">No cards match. <button type="button" className="link" onClick={() => onFilters(NO_FILTERS)}>Clear search and filters</button></p>
        ) : mode === 'list' ? (
          <PrintList cards={visible} onEdit={onEdit} editingId={editingId} />
        ) : (
          groups.map(([type, rs]) => (
            <section key={type} className="group">
              <h2>{type} <small>{rs.reduce((s, r) => s + r.qty, 0)} copies · {rs.length} cards</small></h2>
              <div className="grid">
                {rs.map((r) => <CardTile key={r.card.id} r={r} showBacks={showBacks} onEdit={onEdit} selected={r.card.id === editingId} />)}
                <button type="button" className="tile tile-new" onClick={() => onEdit(store.addCustomCard(type))} title={`Create your own ${type.toLowerCase()} card`}>
                  <span className="tile-new-art"><b>+</b>New card</span>
                  <span className="muted small">{type}</span>
                </button>
              </div>
            </section>
          ))
        )}
      </div>

      <footer className="deck-foot">
        <span>
          <b>{totals.total}</b> cards to print · <b>{totals.sheets}</b> sheets
          {totals.freeSlots > 0 && <em className="warn"> · {totals.freeSlots} empty {totals.freeSlots === 1 ? 'slot' : 'slots'} on the last sheet</em>}
          {totals.noArt.length > 0 && <em className="warn"> · {totals.noArt.length} without art</em>}
        </span>
        <button type="button" className="btn" onClick={onGoPrint}>Print and export <ArrowRight size={16} /></button>
      </footer>
    </div>
  );
}
