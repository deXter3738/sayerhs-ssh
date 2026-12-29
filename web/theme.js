// Runs before the page draws, so a saved night theme never flashes white and phones never flash the command.
(function () {
  var d = document.documentElement, n = navigator, ua = n.userAgent || '';
  try { if (localStorage.getItem('sp-theme') === 'night') d.dataset.theme = 'night'; } catch (_) {}
  // iPads can report themselves as Macs, so touch decides
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && n.maxTouchPoints > 1)) d.dataset.os = 'phone';
  else if (/Windows/i.test(ua)) d.dataset.os = 'win';
})();
