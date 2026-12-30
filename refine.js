'use strict';
// The header action turns solid once the hero's own action has left the screen.
// On phones the quick contact bar follows the same rule and yields to the contact section.
(() => {
  const hero = document.querySelector('.hero .actions');
  const contact = document.getElementById('contact');
  if (!('IntersectionObserver' in window)) { document.body.classList.add('past-hero'); return; }
  let first = true, last = false;
  const paint = () => {
    document.body.classList.toggle('past-hero', !first);
    document.body.classList.toggle('reach-on', !first && !last);
  };
  new IntersectionObserver(([e]) => { first = e.isIntersecting || e.boundingClientRect.top > 0; paint(); }, {rootMargin:'-80px 0px 0px'}).observe(hero);
  new IntersectionObserver(([e]) => { last = e.isIntersecting || e.boundingClientRect.top < 0; paint(); }).observe(contact);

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
