// Runs before the page draws, so a saved night theme never flashes white.
try { if (localStorage.getItem('sp-theme') === 'night') document.documentElement.dataset.theme = 'night'; } catch (_) {}
