// Case study section bar: a pill slides to the section you are in, a thin line shows how far along you are
function caseBar(root) {
  const labels = Array.from(root.querySelectorAll('.cs-section .cs-label'));
  if (!labels.length || document.querySelector('.cs-bar')) return;
  const header = document.querySelector('header.site');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  const bar = document.createElement('nav');
  bar.className = 'cs-bar';
  bar.setAttribute('aria-label', 'Case study sections');
  const track = document.createElement('div');
  track.className = 'cs-bar-track';
  const pill = document.createElement('div');
  pill.className = 'cs-pill';
  const line = document.createElement('div');
  line.className = 'cs-progress';
  track.append(pill);

  const items = labels.map((label) => {
    const section = label.closest('.cs-section');
    const number = label.querySelector('.cs-num').textContent;
    const link = document.createElement('a');
    const num = document.createElement('span');
    section.id = section.id || 'section-' + number;
    num.textContent = number;
    link.href = '#' + section.id;
    link.append(num, label.dataset.nav || label.querySelector('h2').textContent);
    link.addEventListener('click', (e) => {
      e.preventDefault();
      section.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    });
    track.append(link);
    return { section, link };
  });
  bar.append(track, line);
  items[0].section.parentElement.before(bar);

  let current = -1;
  let queued = false;
  function place() {
    const { link } = items[current];
    pill.style.width = link.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + link.offsetLeft + 'px)';
    track.scrollTo({ left: link.offsetLeft - (track.clientWidth - link.offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' });
  }
  function update() {
    queued = false;
    const mark = window.innerHeight * 0.4;
    let now = 0;
    items.forEach(({ section }, i) => { if (section.getBoundingClientRect().top <= mark) now = i; });
    const start = items[0].section.getBoundingClientRect().top;
    const end = items[items.length - 1].section.getBoundingClientRect().bottom;
    const done = Math.max(0, Math.min(1, (mark - start) / (end - start)));
    line.style.transform = 'scaleX(' + done.toFixed(4) + ')';
    if (now === current) return;
    current = now;
    items.forEach(({ link }, i) => {
      link.classList.toggle('on', i === now);
      if (i === now) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
    });
    place();
  }
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }
  function measure() {
    document.documentElement.style.setProperty('--head', header.offsetHeight + 'px');
    update();
    place();
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  if (document.fonts) document.fonts.ready.then(measure);
  measure();
}

// Case study motion: blocks rise in as you reach them, grids follow one by one,
// and the opening line and big questions light up word by word with the scroll
const caseMotion = (function () {
  const blocks = [];
  const lines = [];
  let queued = false;

  function splitWords(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (!part.trim()) { frag.append(part); return; }
        const word = document.createElement('span');
        word.className = 'cs-word';
        word.textContent = part;
        frag.append(word);
      });
      node.replaceWith(frag);
    });
    return Array.from(el.querySelectorAll('.cs-word'));
  }

  function update() {
    queued = false;
    const vh = window.innerHeight;
    const atEnd = window.scrollY + vh >= document.documentElement.scrollHeight - 4;
    for (let i = blocks.length - 1; i >= 0; i--) {
      if (atEnd || blocks[i].getBoundingClientRect().top < vh * 0.88) {
        blocks[i].classList.add('in');
        blocks.splice(i, 1);
      }
    }
    lines.forEach(({ el, words }) => {
      const top = el.getBoundingClientRect().top;
      // starts lighting near the bottom of the screen, fully lit just past the middle
      const p = atEnd ? 1 : Math.max(0, Math.min(1, (vh * 0.86 - top) / (vh * 0.4)));
      words.forEach((w, i) => {
        const lit = Math.max(0, Math.min(1, p * (words.length + 3) - i));
        w.style.opacity = (0.16 + 0.84 * lit).toFixed(2);
      });
    });
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  return function (root) {
    const sections = root.querySelectorAll('.cs-section:not(.cs-live)');
    if (!sections.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const kids = '.stat-card, .persona-card, .quote-card, .affinity-note, .journey-step, .hmw-card, .voice-msg, .term-row, .bar-row, .pt-themes > div, .shot, .conclusion-list > li, tbody > tr';
    sections.forEach((section, n) => {
      section.classList.add('cs-live');
      Array.from(section.children).forEach((block) => {
        if (block.matches('.cs-question') || (n === 0 && block.matches('.cs-label + .cs-lead'))) {
          lines.push({ el: block, words: splitWords(block) });
          return;
        }
        block.classList.add('cs-block');
        blocks.push(block);
        block.querySelectorAll(kids).forEach((kid, i) => {
          kid.classList.add('cs-kid');
          kid.style.setProperty('--i', Math.min(i, 9));
        });
      });
    });

    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', queue);
    update();
  };
})();

function initRevealAndCarousels(root) {
  root = root || document;
  caseBar(root);
  caseMotion(root);

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });

    root.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  } else {
    root.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
  }

  root.querySelectorAll('[data-carousel]').forEach((carouselRoot) => {
    const track = carouselRoot.querySelector('.carousel-track');
    const slides = Array.from(track.children);

    if (slides.length <= 1) {
      carouselRoot.classList.add('single');
      return;
    }

    const nav = document.createElement('div');
    nav.className = 'carousel-nav';

    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'carousel-btn carousel-prev';
    prev.setAttribute('aria-label', 'Previous image');
    prev.textContent = '←';

    const dots = document.createElement('div');
    dots.className = 'carousel-dots';
    const dotEls = slides.map((slide, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', 'Go to image ' + (i + 1));
      dot.addEventListener('click', () => goTo(i));
      dots.appendChild(dot);
      return dot;
    });

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'carousel-btn carousel-next';
    next.setAttribute('aria-label', 'Next image');
    next.textContent = '→';

    nav.append(prev, dots, next);
    carouselRoot.appendChild(nav);

    let current = 0;
    function goTo(i) {
      current = Math.max(0, Math.min(slides.length - 1, i));
      slides[current].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    prev.addEventListener('click', () => goTo(current - 1));
    next.addEventListener('click', () => goTo(current + 1));

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
          const idx = slides.indexOf(entry.target);
          if (idx !== -1) {
            current = idx;
            dotEls.forEach((d, i) => d.classList.toggle('active', i === idx));
          }
        }
      });
    }, { root: track, threshold: [0.6] });
    slides.forEach((s) => io.observe(s));
  });
}

window.initRevealAndCarousels = initRevealAndCarousels;
initRevealAndCarousels(document);

// mailto links do nothing for visitors without a desktop mail app, so also copy the address
function showEmailToast(message) {
  let toast = document.querySelector('.email-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'email-toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._hide);
  toast._hide = setTimeout(() => toast.classList.remove('show'), 3200);
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).then(() => true, () => legacyCopy(text));
  }
  return Promise.resolve(legacyCopy(text));
}

function legacyCopy(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed; opacity:0; pointer-events:none;';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
  area.remove();
  return ok;
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="mailto:"]');
  if (!link) return;
  const address = link.getAttribute('href').slice(7);
  copyText(address).then((copied) => {
    showEmailToast(copied ? 'Email copied: ' + address : 'Email: ' + address);
  });
});

// Prototype flow demos: a cursor taps through each phone's screens
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const cursorSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2.5 L4 19.5 L8.6 15.2 L11.6 21.8 L14.6 20.4 L11.7 13.9 L18 13.9 Z" fill="#14181f" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  document.querySelectorAll('[data-proto-demo]').forEach((phone) => {
    const screens = Array.from(phone.querySelectorAll('img'));
    if (reduce || screens.length < 2) return;

    const cursor = document.createElement('span');
    cursor.className = 'proto-cursor';
    cursor.innerHTML = cursorSvg;
    phone.appendChild(cursor);
    const moveTo = (x, y) => { cursor.style.left = x + '%'; cursor.style.top = y + '%'; };
    const press = async () => {
      cursor.classList.remove('press');
      void cursor.offsetWidth;
      cursor.classList.add('press');
      await wait(550);
      cursor.classList.remove('press');
    };

    let i = 0;
    const step = async () => {
      const screen = screens[i];
      await wait(1300);
      if (screen.dataset.tap) {
        const [x, y] = screen.dataset.tap.split(' ').map(Number);
        cursor.classList.add('show');
        moveTo(x, y);
        await wait(800);
        await press();
      } else if (screen.dataset.swipe) {
        const [x1, y1, x2, y2] = screen.dataset.swipe.split(' ').map(Number);
        cursor.classList.add('show');
        moveTo(x1, y1);
        await wait(800);
        cursor.classList.add('press', 'dragging');
        moveTo(x2, y2);
        await wait(950);
        cursor.classList.remove('press', 'dragging');
      } else {
        cursor.classList.remove('show');
        await wait(1200);
      }
      screen.classList.remove('active');
      i = (i + 1) % screens.length;
      screens[i].classList.add('active');
      step();
    };
    step();
  });
})();

// Contact dropdown in the nav: opens on hover via CSS; on touch screens a tap toggles it.
// Close it on an outside tap, on Escape, or after picking an option.
(function () {
  const menus = Array.from(document.querySelectorAll('.nav-contact'));
  if (!menus.length) return;
  const setOpen = (m, open) => {
    m.classList.toggle('open', open);
    m.querySelector('.nav-contact-btn').setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  menus.forEach((m) => {
    m.querySelector('.nav-contact-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(m, !m.classList.contains('open'));
    });
  });
  document.addEventListener('click', (e) => {
    menus.forEach((m) => {
      if (!m.contains(e.target) || e.target.closest('.nav-menu a')) setOpen(m, false);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    menus.forEach((m) => {
      if (m.classList.contains('open') || m.contains(document.activeElement)) {
        setOpen(m, false);
        m.querySelector('.nav-contact-btn').blur();
      }
    });
  });
})();
