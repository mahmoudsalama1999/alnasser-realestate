'use strict';
// The header action turns solid once the hero's own action has left the screen.
(() => {
  const hero = document.querySelector('.hero .actions');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      document.body.classList.toggle('past-hero', !e.isIntersecting && e.boundingClientRect.top <= 0);
    }, {rootMargin:'-80px 0px 0px'}).observe(hero);
  } else document.body.classList.add('past-hero');

  // A link to a principle opens it, so old shared links still land on the text.
  const open = () => {
    const row = location.hash && document.getElementById(location.hash.slice(1));
    if (row && row.matches('details')) { row.open = true; row.scrollIntoView(); }
  };
  addEventListener('hashchange', open);
  open();
})();

// On phones all five principles start closed, so the whole list is visible at once.
if (matchMedia('(max-width: 740px)').matches && !location.hash) {
  document.querySelector('.rule-row[open]')?.removeAttribute('open');
}
