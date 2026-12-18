(function () {
  var choice = "system";
  try {
    var saved = localStorage.getItem("mierkhat.theme");
    if (saved === "light" || saved === "dark") choice = saved;
  } catch (e) {}
  var theme = "light";
  if (choice === "light" || choice === "dark") {
    theme = choice;
  } else {
    try {
      if (typeof matchMedia === "function") {
        var query = matchMedia("(prefers-color-scheme: dark)");
        if (query && query.matches) theme = "dark";
      }
    } catch (e) {}
  }
  var root = document.documentElement;
  if (root) {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
  }
  try {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#000000" : "#DEDEDE");
  } catch (e) {}
})();
