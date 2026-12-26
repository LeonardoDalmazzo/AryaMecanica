import { Autoplay } from './autoplay.js?v=2.0.0';

const timing = { dwell: 5000, transition: 800 };
const swipeDistance = 40;

export class Showcase {
  constructor(root) {
    this.stage = root.querySelector('.showcase');
    this.stage.style.setProperty('--bike-duration', timing.transition + 'ms');
    this.slides = [...this.stage.querySelectorAll('[data-slide]')];
    this.current = root.querySelector('[data-hero-current]');
    this.description = root.querySelector('[data-description]');
    this.index = 0;
    this.target = 0;

    const controls = root.querySelector('[data-hero-controls]');
    this.autoplay = new Autoplay(controls, timing.dwell, {
      prepare: () => this.loadImage((this.index + 1) % this.slides.length),
      advance: () => this.move(1, true)
    });
    // A primeira imagem mantém prioridade antes de antecipar a próxima.
    const first = this.slides[0].querySelector('img');
    if (!first.complete) {
      this.autoplay.hold('initial', true);
      const ready = () => this.autoplay.hold('initial', false);
      first.addEventListener('load', ready, { once: true });
      first.addEventListener('error', ready, { once: true });
    }
    this.autoplay.observe(root, this.stage, controls);
    controls.querySelector('[data-hero-next]').addEventListener('click', () => this.move(1));
    controls.querySelector('[data-hero-prev]').addEventListener('click', () => this.move(-1));
    controls.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      this.move(event.key === 'ArrowRight' ? 1 : -1);
    });
    this.bindSwipe();
    controls.hidden = false;
  }

  loadImage(index) {
    const image = this.slides[index].querySelector('img');
    if (image.loading === 'lazy') image.loading = 'eager';
    return image;
  }

  bindSwipe() {
    let start;
    this.stage.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
      this.autoplay.hold('touch', true);
    }, { passive: true });

    const finish = event => {
      if (event.touches.length) return;
      if (start && event.type === 'touchend') {
        const end = event.changedTouches[0];
        const dx = end.clientX - start.clientX;
        const dy = end.clientY - start.clientY;
        if (Math.abs(dx) >= swipeDistance && Math.abs(dx) > Math.abs(dy)) {
          this.move(dx < 0 ? 1 : -1);
        }
      }
      start = null;
      this.autoplay.hold('touch', false);
    };
    this.stage.addEventListener('touchend', finish);
    this.stage.addEventListener('touchcancel', finish);
  }

  async move(direction, automatic = false) {
    const count = this.slides.length;
    this.target = (this.target + direction + count) % count;
    this.automatic = automatic;
    if (this.autoplay.transitioning) return;

    this.autoplay.setTransitioning(true);
    // Cliques rápidos atualizam o destino sem sobrepor transições.
    while (this.index !== this.target) {
      const next = this.target;
      const slide = this.slides[next];
      const image = this.loadImage(next);
      try {
        await image.decode();
      } catch {
        if (next !== this.target) continue;
        this.target = this.index;
        this.description.textContent = 'Não foi possível carregar este destaque.';
        break;
      }

      if (next !== this.target) continue;
      if (this.automatic && !this.autoplay.available) {
        this.target = this.index;
        break;
      }
      this.stage.dataset.navigated = '';
      this.slides[this.index].hidden = true;
      slide.hidden = false;
      this.index = next;
      this.current.textContent = String(next + 1).padStart(2, '0');
      if (!this.automatic) {
        this.description.textContent = [next + 1, 'de', count, image.alt].join(' ');
      }
      // Com movimento reduzido, não há transições a aguardar.
      await Promise.allSettled(slide.getAnimations().map(animation => animation.finished));
    }
    this.autoplay.setTransitioning(false);
  }
}
