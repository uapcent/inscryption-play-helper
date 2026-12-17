import { useRef, type ReactNode } from 'react';
import {
  BookOpen, Check, Crosshair, Download, FileStack, FolderOpen, Hammer, Layers, MoreHorizontal, PanelLeftClose,
  Printer, RotateCcw, Save, Settings, Skull, Upload,
} from 'lucide-react';
import { PRESETS, STYLES } from '../data';
import { downloadBlob, useStore } from '../store';
import type { Language, PresetId, StyleId, Variant } from '../types';
import { Popover } from './Popover';

export type View = 'deck' | 'generator' | 'deathcards' | 'accuracy' | 'print' | 'extras' | 'rules';

const NAV: { section: string; items: { id: View; label: string; icon: ReactNode; hint: string }[] }[] = [
  {
    section: 'Deck',
    items: [{ id: 'deck', label: 'Cards', icon: <Layers size={17} />, hint: 'Every card: copies, art style and art' }],
  },
  {
    section: 'Workshop',
    items: [
      { id: 'generator', label: 'Card generator', icon: <Hammer size={17} />, hint: 'Make pixel-art cards from the game textures' },
      { id: 'deathcards', label: 'Death cards', icon: <Skull size={17} />, hint: 'Faces from the game parts, stats from other cards' },
      { id: 'accuracy', label: 'Accuracy', icon: <Crosshair size={17} />, hint: "How closely the generator rebuilds vladde's cards" },
    ],
  },
  {
    section: 'Print',
    items: [
      { id: 'print', label: 'Print and export', icon: <Printer size={17} />, hint: 'Totals, print PDF, images and CSV' },
      { id: 'extras', label: 'Extras', icon: <FileStack size={17} />, hint: 'Sigil patches and stat numbers' },
    ],
  },
  {
    section: 'Play',
    items: [{ id: 'rules', label: 'Rules', icon: <BookOpen size={17} />, hint: "CrypticCrafter's rules, sigils and items" }],
  },
];

interface Props {
  view: View;
  onView: (v: View) => void;
  onHide: () => void;
  /** Cards that will be printed, shown next to "Print and export". */
  printCount: number;
}

export function Sidebar({ view, onView, onHide, printCount }: Props) {
  return (
    <nav className="sidebar" aria-label="Main">
      <div className="brand">
        <div>
          <b>Inscryption</b>
          <span>print planner</span>
        </div>
        <button type="button" className="icon-btn" onClick={onHide} title="Hide the sidebar" aria-label="Hide the sidebar">
          <PanelLeftClose size={18} />
        </button>
      </div>

      {NAV.map((g) => (
        <div key={g.section} className="nav-group">
          <h2>{g.section}</h2>
          {g.items.map((it) => (
            <button key={it.id} type="button" className={`nav-item ${view === it.id ? 'on' : ''}`} onClick={() => onView(it.id)} title={it.hint}>
              {it.icon}
              <span>{it.label}</span>
              {it.id === 'print' && <small>{printCount}</small>}
            </button>
          ))}
        </div>
      ))}

      <div className="sidebar-foot">
        <SettingsButton />
        <SaveStatus />
      </div>
    </nav>
  );
}

const PRESET_HINT = "Which card lists set the number of copies. CrypticCrafter's board game, Kaycee's Mod cards, and the Reddit (ES) pack.";

function SettingsButton() {
  const store = useStore();
  const { state } = store;
  return (
    <Popover
      placement="right-up"
      className="settings"
      trigger={(open, toggle) => (
        <button type="button" className={`nav-item ${open ? 'on' : ''}`} onClick={toggle} aria-expanded={open}>
          <Settings size={17} /><span>Settings</span>
        </button>
      )}
    >
      {() => (
        <>
          <h3>Settings</h3>
          <label className="setting">
            <span>Card lists</span>
            <select value={state.preset} onChange={(e) => store.setPreset(e.target.value as PresetId)}>
              {PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <small>{PRESET_HINT} Any card can still be changed by hand.</small>
          </label>
          <label className="setting">
            <span>Preferred art style</span>
            <select value={state.preferredStyle} onChange={(e) => store.setPreferredStyle(e.target.value as StyleId)}>
              {STYLES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <small>Every card uses this style when it has art in it; the other style fills the gaps.</small>
          </label>
          <label className="setting">
            <span>Card language</span>
            <select value={state.language} onChange={(e) => store.setLanguage(e.target.value as Language)}>
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
            <small>Titles of pixel-art cards. Hand-drawn cards have their Spanish title painted in.</small>
          </label>
          <label className="setting">
            <span>Pixel art edges</span>
            <select value={state.variant} onChange={(e) => store.setVariant(e.target.value as Variant)}>
              <option value="border">Filled corners (for printing)</option>
              <option value="regular">Rough edges, as in the game</option>
            </select>
            <small>Filled corners leave no white gaps when the cards are cut.</small>
          </label>
        </>
      )}
    </Popover>
  );
}

/** Save state of the project memory, plus the less common data actions. */
function SaveStatus() {
  const store = useStore();
  const importRef = useRef<HTMLInputElement>(null);
  const { unsaved, savedAt } = store.memory;
  const changed = Object.keys(store.state.overrides).length;
  const stamp = () => new Date().toISOString().slice(0, 10);

  const save = async () => {
    try { await store.saveToMemory(); } catch (err) { alert(`Couldn't save: ${(err as Error).message}\nIs the app running with npm run dev?`); }
  };

  return (
    <div className="save-status">
      <button
        type="button"
        className={`nav-item save-main ${unsaved ? 'unsaved' : ''}`}
        onClick={save}
        title={`Saves everything into the project folder (data/memory)${savedAt ? `\nLast saved ${new Date(savedAt).toLocaleString()}` : ''}`}
      >
        {unsaved ? <Save size={17} /> : <Check size={17} />}
        <span>{unsaved ? 'Save changes' : 'Saved'}</span>
      </button>
      <Popover
        placement="right-up"
        className="menu"
        trigger={(open, toggle) => (
          <button type="button" className={`icon-btn ${open ? 'on' : ''}`} onClick={toggle} aria-label="More save options" title="More save options">
            <MoreHorizontal size={17} />
          </button>
        )}
      >
        {(close) => (
          <>
            <button
              type="button"
              disabled={!savedAt}
              onClick={async () => {
                close();
                if (!confirm('Load the copy saved in the project? This replaces your current changes in this browser.')) return;
                try { await store.loadFromMemory(); } catch (err) { alert(`Couldn't load: ${(err as Error).message}`); }
              }}
            >
              <FolderOpen size={16} /> Load saved copy
            </button>
            <button type="button" onClick={async () => { close(); downloadBlob(await store.exportJson(), `inscryption-cards-${stamp()}.json`); }}>
              <Download size={16} /> Export to a file
            </button>
            <button type="button" onClick={() => { close(); importRef.current?.click(); }}>
              <Upload size={16} /> Import a file
            </button>
            <hr />
            <button
              type="button"
              className="danger"
              disabled={!changed}
              onClick={() => { close(); if (confirm(`Reset all ${changed} changed cards to the spreadsheet defaults?`)) store.resetAll(); }}
            >
              <RotateCcw size={16} /> Reset all cards
            </button>
          </>
        )}
      </Popover>
      <input
        ref={importRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f || !confirm('Importing replaces all your current changes and uploaded images. Continue?')) return;
          try { await store.importJson(f); } catch (err) { alert(`Couldn't import: ${(err as Error).message}`); }
        }}
      />
    </div>
  );
}
