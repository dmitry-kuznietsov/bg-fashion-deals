import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { catalogUrl } from '../../app/routes.js';
import { useShop } from '../../app/ShopContext.js';
import { collections } from '../../assets/collections.js';
import { department } from '../../catalog/categories.js';
import { navigationMenus } from '../../catalog/navigation.js';
import styles from './CategoryMenu.module.css';

function Categories({ menu, contentRef, leaving, entering, onEntered }) {
  const { t } = useShop();
  return <div ref={contentRef} className={styles.content}
    data-leaving={leaving || undefined} data-entering={entering || undefined}
    inert={leaving ? '' : undefined} aria-hidden={leaving || undefined}
    onAnimationEnd={entering ? e => { if (e.target === e.currentTarget) onEntered(); } : undefined}>
    <a className={styles.feature} href={catalogUrl(menu.params)}>
      <img src={collections[menu.key].image} alt="" />
      <strong>{t[menu.key]}</strong>
      <span>{t.allOffers}</span>
    </a>
    {menu.groups.map(({ key, gender, category, categories }) => (
      <div key={key} className={styles.section} data-group={key}>
        <a className={styles.heading} href={catalogUrl({ gender, category })}>{t[key]}</a>
        {categories.map(({ name, count }) => (
          <a key={name} className={styles.link} href={catalogUrl({ gender, category: name })}>
            {t[name]}<span aria-hidden="true">{count}</span>
          </a>
        ))}
      </div>
    ))}
  </div>;
}

function MenuPanel({ menu, previous, onEntered, open, id }) {
  const panel = useRef(null);
  const contentRef = useRef(null);
  useLayoutEffect(() => {
    if (!menu) return;
    const element = panel.current;
    const content = contentRef.current;
    const measure = () => element.style.setProperty('--menu-height', content.offsetHeight + 'px');
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [menu]);

  // Keep the last contents during the closing transition, without leaving focusable links.
  return <div id={id} ref={panel} className={styles.panel} data-open={open}
    aria-hidden={!open} inert={open ? undefined : ''}>
    <div className={styles.frame}>
      {menu && <Categories key={menu.key} menu={menu} contentRef={contentRef}
        entering={!!previous} onEntered={onEntered} />}
      {previous && <Categories key={previous.key} menu={previous} leaving />}
    </div>
  </div>;
}

export default function CategoryMenu({ active }) {
  const { t, products } = useShop();
  const menus = useMemo(() => navigationMenus(products), [products]);
  const [selected, setSelected] = useState(null);
  const [previous, setPrevious] = useState(null);
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const timer = useRef(null);
  const id = useId();

  function display(key) {
    clearTimeout(timer.current);
    if (key && key !== selected) {
      const animate = open && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setPrevious(animate ? selected : null);
      setSelected(key);
    }
    setOpen(!!key);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) return;
    const menu = root.current;
    function outside(event) {
      if (!menu.contains(event.target)) display(null);
    }
    function escape(event) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      if (menu.contains(document.activeElement)) {
        menu.querySelector('[aria-expanded="true"]')?.focus();
      }
      display(null);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    document.addEventListener('focusin', outside);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  function hover(event, key) {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(timer.current);
    // Keep the current menu while the pointer crosses adjacent labels diagonally.
    if ((open && key === selected) || (!open && !key)) return;
    const delay = !key ? 190 : open ? 100 : 55;
    timer.current = setTimeout(() => display(key), delay);
  }

  function focusPanel(key) {
    display(key);
    requestAnimationFrame(() => document.getElementById(id)?.querySelector('a')?.focus());
  }

  return <div ref={root} className={styles.desktop}
    onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={event => hover(event, null)}
    onKeyDown={event => {
      if (event.key === 'Tab' && event.shiftKey && event.target === root.current.querySelector('[data-open=true] a')) {
        event.preventDefault();
        root.current.querySelector('[aria-expanded=true]')?.focus();
      }
    }}
    onClick={event => { if (event.target.closest('a')) display(null); }}>
    {menus.map(({ key, params }) => {
      const expanded = open && selected === key;
      return <div key={key} className={styles.trigger + ' nav-action'} data-section={key}
        data-active={key === active.gender || key === department(active.category)}
        onPointerEnter={event => hover(event, key)}
        onPointerLeave={() => clearTimeout(timer.current)}
        onKeyDown={event => {
          if (event.key === 'ArrowDown' || (expanded && event.key === 'Tab' && !event.shiftKey && event.target.tagName === 'BUTTON')) {
            event.preventDefault();
            focusPanel(key);
          }
        }}>
        <a href={catalogUrl(params)}>{t[key]}</a>
        <button type="button" aria-label={t[key] + ' · ' + (params.gender ? t.category : t.gender)}
          aria-expanded={expanded} aria-controls={id} onClick={() => display(expanded ? null : key)}>
          <ChevronDown aria-hidden="true" />
        </button>
      </div>;
    })}
    <MenuPanel id={id} open={open} menu={menus.find(menu => menu.key === selected)}
      previous={menus.find(menu => menu.key === previous)} onEntered={() => setPrevious(null)} />
  </div>;
}
