import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { CARD_GROUPS } from '../src/content.ts';
import { type GroupData, inPlay, partCards, partCopies, pickByName, pileCopies, playSections, storageSections } from '../src/piles.ts';

const groups = JSON.parse(fs.readFileSync(new URL('../src/data/cards.json', import.meta.url), 'utf8')) as GroupData[];
const total = (id: string) => groups.find((g) => g.id === id)!.cards.reduce((n, c) => n + c.qty, 0);
const GAMES = [{ kaycee: false, pelts: false }, { kaycee: true, pelts: false }, { kaycee: true, pelts: true }];

test('every card group has its words, and every word a group', () => {
  assert.deepEqual(new Set(CARD_GROUPS.map((m) => m.id)), new Set(groups.map((g) => g.id)));
});

for (const { kaycee, pelts } of GAMES) {
  test(`for play (kaycee ${kaycee}, pelts ${pelts}) every printed card goes in exactly one place`, () => {
    const placed = new Map<string, number>();
    for (const s of playSections(kaycee, pelts)) {
      for (const pile of s.piles) {
        assert.ok(pile.parts.length > 0, pile.id);
        for (const part of pile.parts) {
          const cards = partCards(part, groups);
          assert.ok(cards.length > 0, `${pile.id} takes nothing from ${part.group}`);
          if (part.cards) assert.equal(cards.length, part.cards.length, `${pile.id} names a card ${part.group} doesn't have`);
          assert.ok(partCopies(part, groups) <= cards.reduce((n, c) => n + c.qty, 0), pile.id);
          if (pile.id !== 'box:death') assert.equal(inPlay(part.group, kaycee, pelts), s.id !== 'box', `${part.group} in ${s.id}`);
          placed.set(part.group, (placed.get(part.group) ?? 0) + partCopies(part, groups));
        }
      }
    }
    for (const g of groups) assert.equal(placed.get(g.id), total(g.id), g.id);
  });
}

test('for play, the ids are unique and the expansions not played leave their piles out', () => {
  for (const { kaycee, pelts } of GAMES) {
    const ids = playSections(kaycee, pelts).flatMap((s) => s.piles.map((p) => p.id));
    assert.equal(new Set(ids).size, ids.length);
  }
  const base = playSections(false, false).flatMap((s) => s.id === 'box' ? [] : s.piles.map((p) => p.id));
  assert.ok(!base.includes('totems') && !base.includes('pelts') && base.includes('draw'));
  assert.deepEqual(playSections(true, true).find((s) => s.id === 'box')!.piles.map((p) => p.id), ['box:death']);
});

test('for storage, every group is in its own expansion once', () => {
  const sections = storageSections();
  const seen = sections.flatMap((s) => s.piles.flatMap((p) => p.parts.map((part) => {
    assert.ok(part.group.startsWith(`${s.id}:`), part.group);
    return part.group;
  })));
  assert.deepEqual([...seen].sort(), groups.map((g) => g.id).sort());
  const all = sections.flatMap((s) => s.piles).reduce((n, p) => n + pileCopies(p, groups), 0);
  assert.equal(all, 369);
});

test('cards that share a back with a bigger pile are picked out by name', () => {
  // Kaycee's creatures share the base creatures' back: stored by expansion, they're picked out by name.
  const backOf = (card: string, group: string) => (group.endsWith(':creatures') ? 'common' : `back-of-${group}`);
  const marked = pickByName(storageSections(), groups, backOf);
  assert.deepEqual(marked.get('store:kaycee:creatures'), [{ back: 'common', copies: 46 }]);
  assert.equal(marked.get('store:base:creatures'), undefined);
  assert.equal(marked.get('store:base:items'), undefined);
  // In play they all go to the draw pile, so none of the creatures is picked out.
  assert.ok(!pickByName(playSections(true, true), groups, backOf).get('draw')?.some((x) => x.back === 'common'));
});
