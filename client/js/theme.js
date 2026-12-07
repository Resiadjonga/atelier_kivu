(() => {
  const button = document.querySelector('#theme-toggle');
  const root = document.documentElement;
  if (!button) return;
  const saved = localStorage.getItem('atelier-kivu-theme');
  let dark = saved === 'dark';
  function applyTheme() {
    root.dataset.theme = dark ? 'dark' : 'light';
    button.setAttribute('aria-pressed', String(dark));
    button.setAttribute('aria-label', dark ? 'Activer le thème clair' : 'Activer le thème sombre');
    button.querySelector('.theme-icon').textContent = dark ? '☀' : '☾';
    button.querySelector('.theme-label').textContent = dark ? 'Mode clair' : 'Mode sombre';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#111820' : '#1a252f';
  }
  applyTheme();
  button.addEventListener('click', () => {
    dark = !dark;
    localStorage.setItem('atelier-kivu-theme', dark ? 'dark' : 'light');
    applyTheme();
  });
})();
