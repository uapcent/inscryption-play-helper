import { useCallback, useMemo, useState } from 'react';
import { CARDS, resolveCard } from './data';
import { StoreContext, useAppStore } from './store';
import { CardEditor } from './components/CardEditor';
import { ExtrasView } from './components/ExtrasView';
import { GeneratorView } from './generator/GeneratorView';
import { DeathCardView } from './generator/DeathCardView';
import { AccuracyView } from './generator/AccuracyView';
import { isDeathCard } from './generator/deathFaces';
import { SidebarContext } from './layout/sidebarContext';
import { Sidebar, type View } from './layout/Sidebar';
import { DeckView } from './views/DeckView';
import { NO_FILTERS, visibleOrder, type Filters } from './views/filters';
import { PrintView } from './views/PrintView';
import { RulesView } from './views/RulesView';
import { printTotals } from './totals';

/** Layout preferences that only matter in this browser. */
function usePref<T extends string>(key: string, fallback: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try { return (localStorage.getItem(key) as T) ?? fallback; } catch { return fallback; }
  });
  const set = useCallback((v: T) => {
    setValue(v);
    try { localStorage.setItem(key, v); } catch { /* private mode: keep it for this session */ }
  }, [key]);
  return [value, set];
}

export default function App() {
  const store = useAppStore();
  const { state, images } = store;
  const [view, setView] = useState<View>('deck');
  const [sidebar, setSidebar] = usePref<'open' | 'hidden'>('ui.sidebar', 'open');
  const [deckMode, setDeckMode] = usePref<'grid' | 'list'>('ui.deckMode', 'grid');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [editing, setEditing] = useState<string | null>(null);
  const [genTarget, setGenTarget] = useState<string | null>(null);
  const [deathTarget, setDeathTarget] = useState<string | null>(null);

  const resolved = useMemo(() => [...CARDS, ...state.customCards].map((c) => resolveCard(c, state)), [state]);
  const totals = useMemo(() => printTotals(resolved, images), [resolved, images]);
  const order = useMemo(() => visibleOrder(resolved, filters), [resolved, filters]);

  const editingCard = editing ? resolved.find((r) => r.card.id === editing) : undefined;
  const nav = useCallback(
    (dir: -1 | 1) => {
      if (!order.length) return;
      const i = order.indexOf(editing ?? '');
      setEditing(order[i < 0 ? 0 : (i + dir + order.length) % order.length]);
    },
    [order, editing],
  );
  const closeEditor = useCallback(() => setEditing(null), []);
  const sidebarCtx = useMemo(() => ({ open: sidebar === 'open', show: () => setSidebar('open') }), [sidebar, setSidebar]);

  if (!store.loaded) return <p className="empty">Loading…</p>;

  const goTo = (v: View) => {
    setView(v);
    if (v !== 'deck' && v !== 'print') setEditing(null);
  };

  return (
    <StoreContext.Provider value={store}>
      <SidebarContext.Provider value={sidebarCtx}>
        <div className={`app ${sidebar === 'open' ? '' : 'no-sidebar'} ${editingCard ? 'with-editor' : ''}`}>
          {sidebar === 'open' && <Sidebar view={view} onView={goTo} onHide={() => setSidebar('hidden')} printCount={totals.total} />}

          <main className="workspace">
            {view === 'deck' ? (
              <DeckView
                cards={resolved}
                totals={totals}
                filters={filters}
                onFilters={setFilters}
                mode={deckMode}
                onMode={setDeckMode}
                editingId={editing}
                onEdit={setEditing}
                onGoPrint={() => goTo('print')}
              />
            ) : view === 'print' ? (
              <PrintView cards={resolved} totals={totals} onEdit={setEditing} />
            ) : view === 'generator' ? (
              <GeneratorView cards={resolved} targetId={genTarget} onTargetChange={setGenTarget} />
            ) : view === 'deathcards' ? (
              <DeathCardView cards={resolved} targetId={deathTarget} onTargetChange={setDeathTarget} />
            ) : view === 'extras' ? (
              <ExtrasView />
            ) : view === 'rules' ? (
              <RulesView />
            ) : (
              <AccuracyView />
            )}
          </main>

          {editingCard && (
            <CardEditor
              r={editingCard}
              onClose={closeEditor}
              onNav={nav}
              onGenerate={(id) => {
                setEditing(null);
                if (isDeathCard(editingCard)) { setDeathTarget(id); goTo('deathcards'); } else { setGenTarget(id); goTo('generator'); }
              }}
            />
          )}
        </div>
      </SidebarContext.Provider>
    </StoreContext.Provider>
  );
}
