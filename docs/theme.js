/* Applied before the first paint so the saved theme never flashes.
   Dark is the house default. */
(function () {
  var t = 'dark';
  try { t = localStorage.getItem('smith.theme') === 'light' ? 'light' : 'dark'; } catch (e) {}
  document.documentElement.setAttribute('data-theme', t);
  document.documentElement.style.colorScheme = t;
})();
