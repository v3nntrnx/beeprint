// Runs in <head> before first paint so users whose OS prefers a dark theme get
// the dark UI immediately (no light flash). A saved explicit choice wins.
// Mirrors STORAGE_KEYS.theme in app.js; keep the key name in sync.
(function () {
  var root = document.documentElement;
  var saved;
  try {
    saved = localStorage.getItem("bssPlannerTheme");
  } catch (error) {
    saved = null;
  }
  var prefersDark = false;
  try {
    prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  } catch (error) {
    prefersDark = false;
  }
  root.dataset.theme = saved === "dark" || (saved !== "light" && prefersDark) ? "dark" : "light";
})();
