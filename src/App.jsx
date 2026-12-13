import { useEffect, useMemo, useState } from 'react';

const ASSET = 'https://images.unsplash.com/';

const products = [
  {
    id: 'nike-air-force',
    brand: 'NIKE',
    name: "Air Force 1 '07",
    category: 'shoes',
    price: 89.99,
    oldPrice: 149.99,
    discount: 40,
    image: ASSET + 'photo-1552346154-21d32810aba3?w=900&auto=format&fit=crop&q=85',
  },
  {
    id: 'adidas-hoodie',
    brand: 'ADIDAS',
    name: 'Trefoil Hoodie',
    category: 'clothing',
    price: 64.99,
    oldPrice: 99.99,
    discount: 35,
    image: ASSET + 'photo-1556821840-3a63f95609a7?w=900&auto=format&fit=crop&q=85',
  },
  {
    id: 'levis-501',
    brand: "LEVI'S",
    name: '501 Original Jeans',
    category: 'clothing',
    price: 49.99,
    oldPrice: 99.99,
    discount: 50,
    image: ASSET + 'photo-1542272604-787c3835535d?w=900&auto=format&fit=crop&q=85',
  },
  {
    id: 'puma-roma',
    brand: 'PUMA',
    name: 'Roma Sneakers',
    category: 'shoes',
    price: 54.99,
    oldPrice: 99.99,
    discount: 45,
    image: ASSET + 'photo-1600185365483-26d7a4cc7519?w=900&auto=format&fit=crop&q=85',
  },
  {
    id: 'guess-bag',
    brand: 'GUESS',
    name: 'Everyday Shoulder Bag',
    category: 'accessories',
    price: 59.99,
    oldPrice: 119.99,
    discount: 50,
    image: ASSET + 'photo-1584917865442-de89df76afd3?w=900&auto=format&fit=crop&q=85',
  },
  {
    id: 'newbalance-2002',
    brand: 'NEW BALANCE',
    name: '2002R Sneakers',
    category: 'sport',
    price: 79.99,
    oldPrice: 129.99,
    discount: 38,
    image: ASSET + 'photo-1525966222134-fcfa99b8ae77',
  },
];

const copy = {
  bg: {
    topLeft: 'Бестселъри марки. Големи намаления.',
    topRight: 'Откривай оферти от магазини в България',
    search: 'Търси марка, продукт или категория...',
    women: 'ЖЕНИ',
    men: 'МЪЖЕ',
    shoes: 'ОБУВКИ',
    accessories: 'АКСЕСОАРИ',
    brands: 'БРАНДОВЕ',
    sale: 'SALE',
    eyebrow: 'УМНО ПАЗАРУВАНЕ · ЛЮБИМИ МАРКИ',
    heroOne: 'Стилни находки.',
    heroTwo: 'По-добри цени.',
    heroText: 'Любимите марки с големи отстъпки.',
    explore: 'Разгледай офертите',
    categories: 'Популярни категории',
    allCategories: 'Всички категории',
    featured: 'Избрани оферти',
    featuredText: 'Подбрани предложения от популярни марки',
    all: 'Всички',
    clothing: 'ДРЕХИ',
    sport: 'СПОРТ',
    glasses: 'ОЧИЛА',
    watches: 'ЧАСОВНИЦИ',
    discount50: '-50%+',
    viewAll: 'Виж всички',
    brandStrip: 'МАРКИ, КОИТО ОБИЧАМЕ',
    brandStripHint: 'Откривай предложения по любимите си марки',
    categoryNotes: { shoes: 'ГРАДСКИ РИТЪМ', clothing: 'НОВ СЕЗОН', accessories: 'ДЕТАЙЛИТЕ ИМАТ ЗНАЧЕНИЕ', sport: 'В ДВИЖЕНИЕ', glasses: 'СЛЪНЧЕВО НАСТРОЕНИЕ', watches: 'ВРЕМЕ ЗА КЛАСИКА' },
    demo: 'ДЕМО',
    demoNotice: 'Демонстрационни оферти — цените и отстъпките са примерни, не са актуални предложения от магазини.',
    demoSource: 'Примерна оферта',
    profileTitle: 'Следи любимите си марки.',
    profileText: 'Запазвай предложения и подготви известия за нови намаления.',
    createProfile: 'Създай профил',
    direct: 'Директно към магазина',
    noCheckout: 'Покупката се извършва при търговеца',
    curated: 'Оферти на едно място',
    follow: 'Следвай ни',
    noResults: 'Няма предложения, които отговарят на търсенето.',
    reset: 'Изчисти филтрите',
    favorites: 'Запазени',
    favoritesOnly: 'Показваш запазените предложения',
    emptyFavorites: 'Все още нямаш запазени предложения. Натисни сърцето на продукт, за да го добавиш тук.',
    accountTitle: 'Личен профил и известия',
    accountText: 'Профилите и изпращането на имейл известия ще бъдат активирани след свързване на сървър и база данни. Засега избраните продукти се пазят локално в този браузър.',
    close: 'Разбрах',
    sourcePending: 'Източникът ще бъде добавен',
    added: 'Запазено',
    removed: 'Премахнато',
  },
  en: {
    topLeft: 'Best-loved brands. Better prices.',
    topRight: 'Discover deals from stores in Bulgaria',
    search: 'Search for a brand, product or category...',
    women: 'WOMEN',
    men: 'MEN',
    shoes: 'SHOES',
    accessories: 'ACCESSORIES',
    brands: 'BRANDS',
    sale: 'SALE',
    eyebrow: 'SMART SHOPPING · FAVOURITE BRANDS',
    heroOne: 'Great style.',
    heroTwo: 'Better prices.',
    heroText: 'Discover discounts on the brands you love.',
    explore: 'Explore deals',
    categories: 'Popular categories',
    allCategories: 'All categories',
    featured: 'Featured deals',
    featuredText: 'A selection of popular fashion brands',
    all: 'All',
    clothing: 'CLOTHING',
    sport: 'SPORT',
    glasses: 'SUNGLASSES',
    watches: 'WATCHES',
    discount50: '-50%+',
    viewAll: 'View all',
    brandStrip: 'BRANDS WE LOVE',
    brandStripHint: 'Explore offers from the labels on your list',
    categoryNotes: { shoes: 'CITY ESSENTIALS', clothing: 'NEW SEASON', accessories: 'THE FINISHING TOUCH', sport: 'ON THE MOVE', glasses: 'SUNNY STATE OF MIND', watches: 'TIMELESS PICKS' },
    demo: 'DEMO',
    demoNotice: 'Demo offers — prices and discounts are examples, not current store offers.',
    demoSource: 'Example offer',
    profileTitle: 'Follow your favourite brands.',
    profileText: 'Save items and get ready for alerts when new deals arrive.',
    createProfile: 'Create an account',
    direct: 'Go directly to the store',
    noCheckout: 'Purchases are made with the retailer',
    curated: 'Deals in one place',
    follow: 'Follow us',
    noResults: 'No offers match your search.',
    reset: 'Clear filters',
    favorites: 'Saved',
    favoritesOnly: 'Showing saved offers',
    emptyFavorites: 'You have no saved offers yet. Tap the heart on a product to save it here.',
    accountTitle: 'Account and alerts',
    accountText: 'Accounts and email alerts will be enabled after the server and database are connected. For now, saved products stay in this browser.',
    close: 'Got it',
    sourcePending: 'Source will be added',
    added: 'Saved',
    removed: 'Removed',
  },
  ru: {
    topLeft: 'Любимые бренды. Выгодные цены.',
    topRight: 'Находи предложения магазинов Болгарии',
    search: 'Поиск бренда, товара или категории...',
    women: 'ЖЕНЩИНЫ',
    men: 'МУЖЧИНЫ',
    shoes: 'ОБУВЬ',
    accessories: 'АКСЕССУАРЫ',
    brands: 'БРЕНДЫ',
    sale: 'SALE',
    eyebrow: 'УМНЫЕ ПОКУПКИ · ЛЮБИМЫЕ БРЕНДЫ',
    heroOne: 'Стильные находки.',
    heroTwo: 'Выгодные цены.',
    heroText: 'Скидки на бренды, которые ты любишь.',
    explore: 'Смотреть предложения',
    categories: 'Популярные категории',
    allCategories: 'Все категории',
    featured: 'Интересные предложения',
    featuredText: 'Подборка популярных модных брендов',
    all: 'Все',
    clothing: 'ОДЕЖДА',
    sport: 'СПОРТ',
    glasses: 'ОЧКИ',
    watches: 'ЧАСЫ',
    discount50: '-50%+',
    viewAll: 'Смотреть все',
    brandStrip: 'БРЕНДЫ, КОТОРЫЕ МЫ ЛЮБИМ',
    brandStripHint: 'Ищи предложения любимых марок',
    categoryNotes: { shoes: 'ГОРОДСКОЙ РИТМ', clothing: 'НОВЫЙ СЕЗОН', accessories: 'ВАЖНЫЕ ДЕТАЛИ', sport: 'В ДВИЖЕНИИ', glasses: 'СОЛНЕЧНОЕ НАСТРОЕНИЕ', watches: 'ВНЕ ВРЕМЕНИ' },
    demo: 'ДЕМО',
    demoNotice: 'Демонстрационные предложения — цены и скидки примерные, это не актуальные предложения магазинов.',
    demoSource: 'Пример предложения',
    profileTitle: 'Следи за любимыми брендами.',
    profileText: 'Сохраняй товары и готовься получать уведомления о новых скидках.',
    createProfile: 'Создать профиль',
    direct: 'Переход напрямую в магазин',
    noCheckout: 'Покупка оформляется у продавца',
    curated: 'Предложения в одном месте',
    follow: 'Мы в соцсетях',
    noResults: 'По этому запросу предложений нет.',
    reset: 'Сбросить фильтры',
    favorites: 'Избранное',
    favoritesOnly: 'Показаны сохранённые предложения',
    emptyFavorites: 'Пока нет сохранённых товаров. Нажми на сердечко, чтобы добавить товар в избранное.',
    accountTitle: 'Профиль и уведомления',
    accountText: 'Аккаунты и email-уведомления появятся после подключения сервера и базы данных. Пока избранное хранится в этом браузере.',
    close: 'Понятно',
    sourcePending: 'Источник будет добавлен',
    added: 'Добавлено',
    removed: 'Удалено',
  },
};

const categoryItems = [
  { id: 'shoes', image: ASSET + 'photo-1542291026-7eec264c27ff?w=1200&auto=format&fit=crop&q=88' },
  { id: 'clothing', image: ASSET + 'photo-1598033129183-c4f50c736f10?w=1200&auto=format&fit=crop&q=88' },
  { id: 'sport', image: ASSET + 'photo-1552674605-db6ffd4facb5?w=1000&auto=format&fit=crop&q=88' },
  { id: 'accessories', image: ASSET + 'photo-1584917865442-de89df76afd3?w=1000&auto=format&fit=crop&q=88' },
];

function Icon({ name, filled = false }) {
  const common = { width: 21, height: 21, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'heart') return <svg {...common} fill={filled ? 'currentColor' : 'none'}><path d="M20.8 4.9a5.5 5.5 0 0 0-7.8 0L12 5.9l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.3 1-1a5.5 5.5 0 0 0 0-7.8Z" /></svg>;
  if (name === 'user') return <svg {...common}><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/></svg>;
  if (name === 'search') return <svg {...common}><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>;
  if (name === 'arrow') return <svg {...common}><path d="M4 12h15M13 5l7 7-7 7"/></svg>;
  if (name === 'truck') return <svg {...common}><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7" cy="19" r="1.5"/><circle cx="18" cy="19" r="1.5"/></svg>;
  if (name === 'refresh') return <svg {...common}><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 1M4 17l2 1a7 7 0 0 0 12.5-3"/></svg>;
  if (name === 'shield') return <svg {...common}><path d="M12 3 20 6v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/></svg>;
  return null;
}

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem('dealhub-favourites') || '[]');
  } catch {
    return [];
  }
}

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('dealhub-language') || 'bg');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [brand, setBrand] = useState('all');
  const [only50, setOnly50] = useState(false);
  const [favourites, setFavourites] = useState(readSaved);
  const [showFavourites, setShowFavourites] = useState(false);
  const [modal, setModal] = useState(false);
  const t = copy[lang] || copy.bg;

  useEffect(() => {
    localStorage.setItem('dealhub-language', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('dealhub-favourites', JSON.stringify(favourites));
  }, [favourites]);

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesQuery = (product.brand + ' ' + product.name).toLowerCase().includes(query.trim().toLowerCase());
    const matchesCategory = category === 'all' || product.category === category;
    const matchesBrand = brand === 'all' || product.brand.toLowerCase().includes(brand.toLowerCase());
    const matchesDiscount = !only50 || product.discount >= 50;
    const matchesFavourites = !showFavourites || favourites.includes(product.id);
    return matchesQuery && matchesCategory && matchesBrand && matchesDiscount && matchesFavourites;
  }), [query, category, brand, only50, showFavourites, favourites]);

  const toggleFavourite = (id) => {
    setFavourites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const setCategoryFilter = (id) => {
    setCategory(id);
    setBrand('all');
    setShowFavourites(false);
    document.getElementById('offers')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setBrand('all');
    setOnly50(false);
    setShowFavourites(false);
  };

  const brandFilters = ['all', 'NIKE', 'ADIDAS', 'PUMA', "LEVI'S", 'GUESS', 'NEW BALANCE'];
  const categoryName = (id) => {
    const names = {
      shoes: t.shoes,
      clothing: t.clothing,
      accessories: t.accessories,
      sport: t.sport,
      glasses: t.glasses,
      watches: t.watches,
      all: t.all,
    };
    return names[id] || id;
  };

  return (
    <div className="site-shell">
      <div className="topline">
        <div className="container topline-inner">
          <span>{t.topLeft}</span>
          <span>{t.topRight}</span>
        </div>
      </div>

      <header className="header container">
        <a className="logo" href="#" aria-label="DEALHUB home">DEAL<span>HUB.</span></a>
        <label className="searchbox">
          <Icon name="search" />
          <input value={query} onChange={(event) => { setQuery(event.target.value); setShowFavourites(false); }} placeholder={t.search} />
          {query && <button className="clear-search" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
        </label>
        <div className="header-actions">
          <div className="languages" aria-label="Language">
            {['bg', 'en', 'ru'].map((value) => (
              <button key={value} className={lang === value ? 'language active' : 'language'} onClick={() => setLang(value)}>{value.toUpperCase()}</button>
            ))}
          </div>
          <button className={showFavourites ? 'icon-button selected' : 'icon-button'} onClick={() => { setShowFavourites(!showFavourites); setCategory('all'); setBrand('all'); setOnly50(false); }} aria-label={t.favorites}>
            <Icon name="heart" filled={showFavourites} />
          </button>
          <button className="icon-button" onClick={() => setModal(true)} aria-label={t.accountTitle}>
            <Icon name="user" />
          </button>
        </div>
      </header>

      <nav className="main-nav container">
        <button onClick={() => setCategoryFilter('clothing')}>{t.women}</button>
        <button onClick={() => setCategoryFilter('clothing')}>{t.men}</button>
        <button onClick={() => setCategoryFilter('shoes')}>{t.shoes}</button>
        <button onClick={() => setCategoryFilter('accessories')}>{t.accessories}</button>
        <button onClick={() => { setCategory('all'); setBrand('all'); setShowFavourites(false); document.getElementById('offers')?.scrollIntoView({ behavior: 'smooth' }); }}>{t.brands}</button>
        <button className="sale-link" onClick={() => { setOnly50(true); setCategory('all'); setShowFavourites(false); document.getElementById('offers')?.scrollIntoView({ behavior: 'smooth' }); }}>{t.sale}</button>
      </nav>

      <main className="container">
        <section className="hero hybrid-hero">
          <div className="hero-copy">
            <span className="eyebrow">{t.eyebrow}</span>
            <h1>{t.heroOne}<br /><em>{t.heroTwo}</em></h1>
            <p>{t.heroText}</p>
            <label className="hero-search">
              <Icon name="search" />
              <input value={query} onChange={(event) => { setQuery(event.target.value); setShowFavourites(false); }} placeholder={t.search} />
              <button aria-label={t.explore} onClick={() => document.getElementById('offers')?.scrollIntoView({ behavior: 'smooth' })}><Icon name="arrow" /></button>
            </label>
            <div className="hero-quicklinks">
              {['shoes', 'clothing', 'sport', 'accessories'].map((id) => (
                <button key={id} onClick={() => setCategoryFilter(id)}>{categoryName(id)}</button>
              ))}
            </div>
            <div className="hero-proof">
              <span className="proof-mark"><Icon name="shield" /></span>
              <span><strong>{lang === 'ru' ? 'Любимые бренды' : lang === 'bg' ? 'Любими марки' : 'Favourite brands'}</strong><small>{lang === 'ru' ? 'Предложения в одном месте' : lang === 'bg' ? 'Оферти на едно място' : 'Deals gathered in one place'}</small></span>
              <b>DEALHUB.</b>
            </div>
          </div>
          <div className="hero-visual" role="img" aria-label="Fashion editorial campaign">
            <img src={ASSET + 'photo-1539109136881-3be0616acf4b?w=1500&auto=format&fit=crop&q=88'} alt="" />
          </div>
          <div className="hero-tag"><span>{lang === "bg" ? "ДО" : lang === "ru" ? "ДО" : "UP TO"}</span><strong>-70%</strong><small>{lang === 'ru' ? 'на избранные товары' : lang === 'bg' ? 'на избрани оферти' : 'selected deals'}</small></div>
        </section>

        <section className="brand-strip" aria-label="Featured brands">
          <div className="brand-marquee" aria-label="Choose a brand">
            <div className="brand-track">
              <div className="brand-set">
                {[
                  { name: 'NIKE', slug: 'nike' }, { name: 'adidas', slug: 'adidas' },
                  { name: 'PUMA', slug: 'puma' }, { name: "LEVI'S", slug: 'levis' },
                  { name: 'GUESS', slug: 'guess' }, { name: 'NEW BALANCE', slug: 'newbalance' },
                ].map(({ name, slug }) => (
                  <button className="brand-logo-button" key={name} aria-label={name} onClick={() => { setBrand(name.toUpperCase()); setCategory('all'); setShowFavourites(false); document.getElementById('offers')?.scrollIntoView({ behavior: 'smooth' }); }}>
                    <img src={'https://cdn.simpleicons.org/' + slug + '/FFFFFF'} alt={name} loading="lazy" />
                  </button>
                ))}
              </div>
              <div className="brand-set" aria-hidden="true">
                {[
                  { name: 'NIKE', slug: 'nike' }, { name: 'adidas', slug: 'adidas' },
                  { name: 'PUMA', slug: 'puma' }, { name: "LEVI'S", slug: 'levis' },
                  { name: 'GUESS', slug: 'guess' }, { name: 'NEW BALANCE', slug: 'newbalance' },
                ].map(({ name, slug }) => <span className="brand-logo-mark" key={name}><img src={'https://cdn.simpleicons.org/' + slug + '/FFFFFF'} alt="" loading="lazy" /></span>)}
              </div>
            </div>
          </div>
        </section>

        <section className="offers-section hybrid-offers" id="offers">
          <div className="offers-heading">
            <div>
              <p className="section-kicker">THE LATEST FINDS</p>
              <h2>{showFavourites ? t.favorites : (lang === 'ru' ? 'Популярные предложения' : lang === 'bg' ? 'Популярни оферти' : 'Popular deals')}</h2>
              <p className="section-subtitle">{showFavourites ? t.favoritesOnly : t.featuredText}</p>
            </div>
            <div className="filter-row">
              {brandFilters.map((item) => (
                <button key={item} className={brand === item ? 'filter-chip active' : 'filter-chip'} onClick={() => { setBrand(item); setCategory('all'); setShowFavourites(false); }}>
                  {item === 'all' ? t.all : item}
                </button>
              ))}
              <button className={only50 ? 'filter-chip discount-chip active' : 'filter-chip discount-chip'} onClick={() => setOnly50(!only50)}>{t.discount50}</button>
            </div>
          </div>

          <p className="demo-notice"><span>{t.demo}</span>{t.demoNotice}</p>

          {visibleProducts.length ? (
            <div className="product-grid">
              {visibleProducts.map((product) => (
                <article className="product-card" key={product.id}>
                  <div className="product-image-wrap">
                    <img src={product.image} alt={product.brand + ' ' + product.name} loading="lazy" />
                    <span className="discount-label">-{product.discount}%</span>
                    <span className="demo-label">{t.demo}</span>
                    <button className={favourites.includes(product.id) ? 'favourite-button saved' : 'favourite-button'} onClick={() => toggleFavourite(product.id)} aria-label={favourites.includes(product.id) ? t.removed : t.added}>
                      <Icon name="heart" filled={favourites.includes(product.id)} />
                    </button>
                  </div>
                  <div className="product-info">
                    <div className="product-brand">{product.brand}</div>
                    <h3>{product.name}</h3>
                    <div className="price-line">
                      <strong>{product.price.toFixed(2).replace('.', ',')} €</strong>
                      <del>{product.oldPrice.toFixed(2).replace('.', ',')} €</del>
                      <span className="price-discount">-{product.discount}%</span>
                    </div>
                    <div className="product-foot"><span>{t.demoSource}</span><span className="source-pending">{t.sourcePending}</span></div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-heart"><Icon name="heart" /></div>
              <h3>{showFavourites ? t.favorites : t.noResults}</h3>
              <p>{showFavourites ? t.emptyFavorites : t.noResults}</p>
              <button className="secondary-button" onClick={resetFilters}>{t.reset}</button>
            </div>
          )}
          <div className="offers-bottom"><button className="dark-button" onClick={resetFilters}>{t.viewAll}<Icon name="arrow" /></button></div>
        </section>

        <section className="editorial-promo">
          <div className="editorial-image"><img src={ASSET + 'photo-1441986300917-64674bd600d8?w=1400&auto=format&fit=crop&q=88'} alt="" loading="lazy" /></div>
          <div className="editorial-copy">
            <p className="section-kicker">SMART FINDS · BETTER PRICES</p>
            <h2>{lang === 'ru' ? 'Больше любимых брендов. Меньше лишних трат.' : lang === 'bg' ? 'Повече любими марки. По-малко разходи.' : 'More brands you love. Less to spend.'}</h2>
            <p>{lang === 'ru' ? 'Сравнивай предложения, находи скидки и переходи прямо в магазин продавца.' : lang === 'bg' ? 'Сравнявай оферти, откривай намаления и продължи директно към магазина.' : 'Discover offers, compare prices and continue directly to the retailer.'}</p>
            <div className="promo-stat"><strong>-50%</strong><span>{lang === 'ru' ? 'Фильтр больших скидок уже в каталоге' : lang === 'bg' ? 'Филтър за големи намаления в каталога' : 'Use the 50%+ discount filter in the catalogue'}</span></div>
            <button className="dark-button" onClick={() => { setOnly50(true); setCategory('all'); setBrand('all'); setShowFavourites(false); document.getElementById('offers')?.scrollIntoView({ behavior: 'smooth' }); }}>{lang === 'ru' ? 'Смотреть скидки' : lang === 'bg' ? 'Виж офертите' : 'Explore deals'}<Icon name="arrow" /></button>
          </div>
        </section>

        <section className="categories-section">
          <div className="section-heading">
            <div><p className="section-kicker">DISCOVER YOUR STYLE</p><h2>{t.categories}</h2></div>
            <button className="text-link" onClick={() => setCategoryFilter('all')}>{t.allCategories}</button>
          </div>
          <div className="category-grid">
            {categoryItems.map((item) => (
              <button key={item.id} className={category === item.id ? 'category-card active' : 'category-card'} onClick={() => setCategoryFilter(item.id)}>
                <img src={item.image} alt="" loading="lazy" />
                <span className="category-caption"><small>{t.categoryNotes[item.id]}</small><strong>{categoryName(item.id)}</strong></span>
              </button>
            ))}
          </div>
        </section>

        <section className="signup-banner">
          <div className="signup-copy">
            <p className="section-kicker">YOUR NEXT GREAT FIND</p>
            <h2>{t.profileTitle}</h2>
            <p>{t.profileText}</p>
          </div>
          <button className="dark-button" onClick={() => setModal(true)}>{t.createProfile}<Icon name="arrow" /></button>
          <div className="signup-image" aria-hidden="true"><img src={ASSET + 'photo-1606760227091-3dd870d97f1d?w=700&auto=format&fit=crop&q=85'} alt="" loading="lazy" /></div>
        </section>
      </main>

      <footer className="footer-wrap">
        <div className="footer container">
          <div className="footer-brand">
            <a className="logo footer-logo" href="#">DEAL<span>HUB.</span></a>
            <p>{lang === 'ru' ? 'Любимые бренды и выгодные предложения в одном месте.' : lang === 'bg' ? 'Любими марки и изгодни оферти на едно място.' : 'Favourite brands and better deals, gathered in one place.'}</p>
          </div>
          <div className="footer-column"><strong>{lang === 'ru' ? 'Каталог' : lang === 'bg' ? 'Каталог' : 'Explore'}</strong><button onClick={() => setCategoryFilter('shoes')}>{t.shoes}</button><button onClick={() => setCategoryFilter('clothing')}>{t.clothing}</button><button onClick={() => setCategoryFilter('accessories')}>{t.accessories}</button><button onClick={() => { setOnly50(true); document.getElementById('offers')?.scrollIntoView({ behavior: 'smooth' }); }}>{t.discount50}</button></div>
          <div className="footer-column"><strong>{lang === 'ru' ? 'DEALHUB' : 'DEALHUB'}</strong><button onClick={() => setModal(true)}>{t.accountTitle}</button><button onClick={() => { setShowFavourites(true); document.getElementById('offers')?.scrollIntoView({ behavior: 'smooth' }); }}>{t.favorites}</button><span>BG / EN / RU</span></div>
          <div className="footer-column footer-support"><strong>{lang === 'ru' ? 'Важно знать' : lang === 'bg' ? 'Важно' : 'Good to know'}</strong><span>{t.direct}</span><span>{t.noCheckout}</span><span>{lang === 'ru' ? 'Цены пока демонстрационные' : lang === 'bg' ? 'Цените са демонстрационни' : 'Demo prices for now'}</span></div>
        </div>
        <div className="bottom-note container"><span>© 2026 DEALHUB. · Bulgaria</span><span>BG / EN / RU · Demo interface — live prices are not connected yet</span></div>
      </footer>

      {modal && (
        <div className="modal-backdrop" role="presentation" onClick={() => setModal(false)}>
          <div className="account-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setModal(false)} aria-label="Close">×</button>
            <div className="modal-mark"><Icon name="user" /></div>
            <p className="section-kicker">DEALHUB. ACCOUNT</p>
            <h2 id="modal-title">{t.accountTitle}</h2>
            <p>{t.accountText}</p>
            <button className="primary-button" onClick={() => setModal(false)}>{t.close}</button>
          </div>
        </div>
      )}
    </div>
  );
}