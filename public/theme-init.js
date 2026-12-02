(function () {
  try {
    var t = localStorage.getItem('mcc_collegiate_theme_v2');
    if (t === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('mcc_collegiate_theme_v2', 'dark');
    }
  } catch (_e) {
    document.documentElement.classList.add('dark');
  }
})();


