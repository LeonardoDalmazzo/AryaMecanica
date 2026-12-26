export class Autoplay {
  constructor(controls, duration, { prepare, advance }) {
    this.prepare = prepare;
    this.toggle = controls.querySelector('[data-hero-toggle]');
    this.holds = new Set(['viewport']);
    // A barra é o próprio relógio. Pausar preserva o tempo restante.
    this.progress = controls.querySelector('[data-hero-progress]').animate(
      [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
      { duration, fill: 'both' }
    );
    this.transitioning = false;
    this.progress.pause();
    this.progress.onfinish = () => {
      if (this.available && this.progress.playState === 'finished') advance();
    };

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.setEnabled(!motion.matches);
    motion.addEventListener('change', () => {
      if (motion.matches) this.setEnabled(false);
    });
    this.toggle.addEventListener('click', () => {
      this.holds.delete('keyboard');
      this.setEnabled(!this.enabled);
    });
  }

  get available() {
    return this.enabled && !this.holds.size;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.toggle.toggleAttribute('data-playing', enabled);
    this.toggle.setAttribute('aria-label', enabled
      ? 'Pausar reprodução automática' : 'Iniciar reprodução automática');
    this.sync();
  }

  hold(reason, paused) {
    if (paused) this.holds.add(reason);
    else this.holds.delete(reason);
    this.sync();
  }

  sync() {
    if (!this.available || this.transitioning) {
      this.progress.pause();
      return;
    }
    this.prepare();
    this.progress.play();
  }

  setTransitioning(active) {
    this.transitioning = active;
    if (active) this.progress.currentTime = 0;
    this.sync();
  }

  observe(root, stage, controls) {
    const observer = new IntersectionObserver(entries => {
      this.hold('viewport', !entries[entries.length - 1].isIntersecting);
    });
    observer.observe(root);
    const visibility = () => this.hold('tab', document.hidden);
    document.addEventListener('visibilitychange', visibility);
    visibility();

    for (const area of [stage, controls]) {
      area.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') this.hold('hover', true);
      });
      area.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse') this.hold('hover', false);
      });
    }
    controls.addEventListener('pointerdown', () => this.hold('keyboard', false));
    controls.addEventListener('focusin', event => {
      if (event.target.matches(':focus-visible')) this.hold('keyboard', true);
    });
    controls.addEventListener('focusout', event => {
      if (!controls.contains(event.relatedTarget)) this.hold('keyboard', false);
    });
  }
}
