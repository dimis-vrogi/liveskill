/* Runs before the page is drawn, so a chosen theme never flashes */
try { var t = localStorage.getItem('liveskill-theme'); if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t; } catch (e) { /* private window */ }
