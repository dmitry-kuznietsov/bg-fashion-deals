import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import App from './app/App.jsx';
import { studioProducts } from './studio/products.js';

// Only generated product assets are part of the demo. No shop API, price archive or scraping.
const images = import.meta.glob('./studio/photos/*.webp', { eager: true, import: 'default' });
const products = studioProducts(name => images['./studio/photos/' + name + '.webp']);
createRoot(document.getElementById('root')).render(<React.StrictMode><App products={products} /></React.StrictMode>);
