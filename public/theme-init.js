// Sets the theme before the page paints: your saved choice, or else your device's setting.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem('mcc_collegiate_theme_v2');
  } catch (_e) {
    // Storage can be blocked; the device setting still works.
  }
  var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', dark);
})();
