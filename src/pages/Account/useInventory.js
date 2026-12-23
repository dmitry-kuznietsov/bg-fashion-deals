import { useEffect, useMemo, useState } from 'react';
import { read, write } from '../../app/storage.js';
import { applyEdit, makeEdit, restoreEdits } from './inventory.js';

const key = 'dealpoint-demo-inventory-v1';

export function useInventory(products) {
  const [edits, setEdits] = useState(() => restoreEdits(read(key), products));
  useEffect(() => write(key, JSON.stringify(edits)), [edits]);

  const all = useMemo(() => products.map(p => applyEdit(p, edits[p.id])), [products, edits]);
  const visible = useMemo(() => all.filter(p => !p.hidden), [all]);

  function reset(id) {
    if (id === undefined) return setEdits({});
    setEdits(previous => {
      const next = { ...previous };
      delete next[id];
      return next;
    });
  }

  function save(changed) {
    const base = products.find(p => p.id === changed.id);
    if (!base) return 'missing';
    const { edit, error } = makeEdit(base, changed);
    if (error) return error;
    if (edit.hidden && visible.every(p => p.id === base.id)) return 'lastItem';
    if (Object.keys(edit).length) setEdits(previous => ({ ...previous, [base.id]: edit }));
    else reset(base.id);
  }

  return { all, products: visible, modifiedIds: new Set(Object.keys(edits)), save, reset };
}
