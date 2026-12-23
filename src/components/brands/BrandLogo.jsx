import styles from './BrandLogo.module.css';

export default function BrandLogo({ brand }) {
  return <span className={styles.mark} data-brand={brand}>
    {brand === 'ORVIK' && <svg viewBox="0 0 42 36" aria-hidden="true">
      <path d="M0 33 16 2h10L10 33Zm15 0L28 8l13 25H31l-3-7-3 7Z" />
    </svg>}
    {brand === 'KIVO' && <svg viewBox="0 0 36 36" aria-hidden="true">
      <path d="M14 0h8v9l6-6 6 6-7 5h9v8h-9l7 6-6 6-6-7v9h-8v-9l-6 7-6-6 7-6H0v-8h9L2 9l6-6 6 6Z" />
    </svg>}
    {brand === 'Arvo Studio' ? <>Arvo <small>Studio</small></> : brand}
  </span>;
}
