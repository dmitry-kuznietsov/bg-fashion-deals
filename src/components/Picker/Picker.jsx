import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { autoUpdate, flip, offset, shift, size, useFloating } from '@floating-ui/react-dom';
import { Check, ChevronDown } from 'lucide-react';
import './Picker.css';

export default function Picker({ name, label, value, choices, format, displayValue, onChange, align = 'start', className = '' }) {
  const id = useId();
  const [active, setActive] = useState(null);
  const open = active !== null;
  const search = useRef({ text: '', time: 0 });
  const selected = choices.indexOf(value);
  // Stay inside the modal's top layer. The fixed list can extend past its scrollable content.
  const { refs, floatingStyles, isPositioned } = useFloating({
    open, strategy: 'fixed', placement: 'bottom-' + align,
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(6), flip({ padding: 10, crossAxis: false }), shift({ padding: 10 }),
      size({ padding: 10, apply({ availableHeight, rects, elements }) {
        const style = elements.floating.style;
        style.width = ((align === 'end' || name === 'brand') ? Math.max(210, rects.reference.width) : rects.reference.width) + 'px';
        style.setProperty('--room', Math.max(0, availableHeight) + 'px');
      } }),
    ],
  });

  useEffect(() => {
    if (!open) {
      search.current.text = '';
      return;
    }
    function dismiss(event) {
      if (!refs.reference.current?.contains(event.target) && !refs.floating.current?.contains(event.target)) {
        setActive(null);
      }
    }
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('focusin', dismiss, true);
    return () => {
      document.removeEventListener('pointerdown', dismiss, true);
      document.removeEventListener('focusin', dismiss, true);
    };
  }, [open, refs]);

  useLayoutEffect(() => {
    const list = refs.floating.current;
    if (!list || !isPositioned || !open) return;
    const item = list.children[active];
    const top = item.offsetTop - 5;
    const bottom = item.offsetTop + item.offsetHeight + 5;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }, [active, isPositioned, open, refs]);

  function choose(index) {
    setActive(null);
    refs.reference.current.focus({ preventScroll: true });
    onChange(choices[index]);
  }

  function keyDown(e) {
    if (e.ctrlKey || e.metaKey) return;
    if (e.key === 'Tab') {
      setActive(null);
      return;
    }
    if (e.key === 'Escape' && open) setActive(null);
    else if (e.key === 'Enter' || e.key === ' ') {
      if (open) choose(active);
      else setActive(selected);
    } else if (e.key === 'ArrowDown') setActive(open ? Math.min(active + 1, choices.length - 1) : selected);
    else if (e.key === 'ArrowUp') setActive(open ? Math.max(active - 1, 0) : selected);
    else if (e.key === 'Home') setActive(0);
    else if (e.key === 'End') setActive(choices.length - 1);
    else if (e.key.length === 1) {
      const now = Date.now();
      const prefix = now - search.current.time < 650 ? search.current.text : '';
      const text = prefix + e.key.toLowerCase();
      search.current = { text, time: now };
      const index = choices.findIndex(item => format(item).toLowerCase().startsWith(text));
      if (index >= 0) setActive(index);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }

  return <>
    <button type="button" ref={refs.setReference} name={name} role="combobox"
      aria-label={label} aria-haspopup="listbox" aria-expanded={open}
      aria-controls={open ? id + '-list' : undefined}
      aria-activedescendant={open ? id + '-' + active : undefined}
      className={'picker ' + className} onKeyDown={keyDown}
      onClick={e => {
        e.currentTarget.focus({ preventScroll: true });
        setActive(open ? null : selected);
      }}>
      <span>{displayValue ?? format(value)}</span><ChevronDown aria-hidden="true" />
    </button>
    {open && <ul id={id + '-list'} role="listbox" aria-label={label}
      className="picker-list" ref={refs.setFloating} style={floatingStyles}
      onMouseDown={e => e.preventDefault()}>
      {choices.map((item, index) => (
        <li key={item} role="option" id={id + '-' + index} aria-selected={item === value}
          data-value={item} data-active={index === active} onClick={() => choose(index)}
          onPointerMove={e => { if (e.pointerType === 'mouse') setActive(index); }}>
          <span>{format(item)}</span>
          {item === value && <Check aria-hidden="true" />}
        </li>
      ))}
    </ul>}
  </>;
}
