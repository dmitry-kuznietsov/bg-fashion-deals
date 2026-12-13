# DEALHUB. — Bulgaria fashion deals

A responsive fashion-deals discovery interface for Bulgaria, with Bulgarian, English and Russian UI.

## Current stage

- Responsive homepage matching the approved airy marketplace direction.
- BG / EN / RU language switcher; language preference is stored in the browser.
- Search, category and brand filters, 50%+ discount filter.
- Favourites saved in localStorage.
- Account and alert modal explaining that server-side accounts and email delivery are not connected yet.
- Demo products are clearly labelled. Their prices and discounts are illustrative, not live offers.

## Run locally

1. Install Node.js 20 or newer.
2. Run npm install.
3. Run npm run dev.

## Deployment

The GitHub Actions workflow deploys the Vite build to GitHub Pages. In repository Settings → Pages, select GitHub Actions as the build and deployment source.

## Before live launch

- Connect a database and authentication for user accounts and cross-device favourites.
- Add a scheduled server-side import pipeline for each permitted product source.
- Validate prices, availability, sizes, timestamps and product URLs before publication.
- Review each source website's terms, robots policy, database rights and image reuse permissions. Do not bypass login, CAPTCHA or technical restrictions.
- Implement price history and alert delivery.
- Replace all demo product data with verified live source records.

The public storefront does not yet collect orders, process payments or provide merchant checkout.