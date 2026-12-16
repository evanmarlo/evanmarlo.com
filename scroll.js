// Keep the address bar clean: in-page links (href="#...") scroll to their section
// without adding "#section" to the URL. Links from other pages (e.g. "../#projects"
// on the BDP page) still land on the right section; the "#..." is then removed.
(function () {
  document.addEventListener('click', function (e) {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = document.getElementById(link.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView(); // smooth, via scroll-behavior in style.css
  });

  // Arrived from another page with a "#section"? Let the browser jump there, then tidy the URL.
  if (location.hash) {
    window.addEventListener('load', function () {
      history.replaceState(null, '', location.pathname + location.search);
    });
  }
})();
