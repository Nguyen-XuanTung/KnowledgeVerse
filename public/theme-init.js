(function () {
  try {
    var saved = localStorage.getItem('kv_theme');
    var theme =
      saved === 'dark' || saved === 'light' || saved === 'paper'
        ? saved
        : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    document.documentElement.setAttribute('data-theme', theme);
  } catch {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
