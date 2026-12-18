export class Navigation {
  constructor(header) {
    this.header = header;
    this.toggle = header.querySelector('[data-menu-toggle]');
    this.nav = header.querySelector('nav');
    this.links = [...this.nav.querySelectorAll('a')];
    this.desktop = matchMedia('(min-width: 64rem)');

    this.toggle.hidden = false;
    this.toggle.addEventListener('click', () => this.setOpen(!this.open));
    this.desktop.addEventListener('change', () => this.setOpen(false, false));
    this.header.addEventListener('keydown', event => this.keydown(event));
    this.nav.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || !this.open) return;
      this.setOpen(false, false);
      const target = document.getElementById(link.hash.slice(1));
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    });
    document.addEventListener('pointerdown', event => {
      if (this.open && !this.header.contains(event.target)) this.setOpen(false, false);
    });
    this.header.addEventListener('focusout', event => {
      if (this.open && event.relatedTarget && !this.header.contains(event.relatedTarget)) this.setOpen(false, false);
    });
    this.header.classList.add('ready');
    this.setOpen(false, false);
    this.trackPosition();
  }

  setOpen(open, restore = true) {
    this.open = open;
    this.nav.inert = !open && !this.desktop.matches;
    this.header.classList.toggle('menu-open', open);
    this.toggle.setAttribute('aria-expanded', String(open));
    this.toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (open) this.links[0].focus({ preventScroll: true });
    else if (restore) this.toggle.focus({ preventScroll: true });
  }

  keydown(event) {
    if (!this.open) return;
    if (event.key === 'Escape') this.setOpen(false);
    if (event.key !== 'Tab') return;
    const first = this.links[0];
    if (event.shiftKey && event.target === first) {
      event.preventDefault();
      this.toggle.focus();
    } else if (!event.shiftKey && event.target === this.toggle) {
      event.preventDefault();
      first.focus();
    }
  }

  trackPosition() {
    const sections = this.links.map(link => document.getElementById(link.hash.slice(1)));
    let frame;
    let active;
    const update = () => {
      frame = null;
      this.header.classList.toggle('scrolled', scrollY > 12);
      const limit = this.header.offsetHeight + innerHeight * .22;
      const current = sections.reduce((last, section, i) =>
        section?.getBoundingClientRect().top <= limit ? this.links[i] : last, null);
      if (current === active) return;
      active?.removeAttribute('aria-current');
      current?.setAttribute('aria-current', 'location');
      active = current;
    };
    const schedule = () => { frame ??= requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
  }
}
