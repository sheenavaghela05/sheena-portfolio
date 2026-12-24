(function () {
  var body = document.body;
  var hero = document.querySelector('.hm-hero');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canObserve = 'IntersectionObserver' in window;
  var loaded = false;

  setTimeout(function () {
    loaded = true;
    body.classList.add('is-loaded');
    if (hero) hero.classList.add('hero-in');
  }, 60);

  if (!canObserve || reduce) {
    document.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('is-visible'); });
    return;
  }

  // replay the hero animation every time the visitor scrolls back up to it
  if (hero) {
    new IntersectionObserver(function (entries) {
      hero.classList.toggle('hero-in', loaded && entries[0].isIntersecting);
    }, { threshold: 0.25 }).observe(hero);
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('[data-reveal]').forEach(function (el) { io.observe(el); });
})();

/* Arriving from another page at index.html#work: line up again once fonts have settled the layout */
(function () {
  if (location.hash !== '#work') return;
  var work = document.getElementById('work');
  if (!work) return;
  var touched = false;
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (e) {
    window.addEventListener(e, function () { touched = true; }, { once: true, passive: true });
  });
  function align() { if (!touched) work.scrollIntoView({ behavior: 'instant', block: 'start' }); }
  /* keep it lined up while the page settles, unless the visitor starts scrolling */
  var root = document.documentElement;
  root.style.scrollBehavior = 'auto';
  align();
  var timer = setInterval(align, 100);
  window.addEventListener('load', function () {
    var ready = document.fonts ? document.fonts.ready : Promise.resolve();
    ready.then(function () {
      setTimeout(function () { clearInterval(timer); align(); root.style.scrollBehavior = ''; }, 600);
    });
  });
})();
