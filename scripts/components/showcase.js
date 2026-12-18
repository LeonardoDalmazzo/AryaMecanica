export class Showcase {
  constructor(root) {
    this.slides = [...root.querySelectorAll('[data-slide]')];
    this.current = root.querySelector('[data-hero-current]');
    this.meter = root.querySelector('.meter');
    this.description = root.querySelector('[data-description]');
    this.index = 0;
    this.active = this.slides[0];
    root.querySelector('[data-hero-next]').addEventListener('click', () => this.move(1));
    root.querySelector('[data-hero-prev]').addEventListener('click', () => this.move(-1));
    root.querySelector('[data-hero-controls]').hidden = false;
  }

  async move(direction) {
    const count = this.slides.length;
    this.index = (this.index + direction + count) % count;
    const slide = this.slides[this.index];
    if (slide === this.active) return;

    const image = slide.querySelector('img');
    image.loading = 'eager';
    try {
      await image.decode();
    } catch {
      if (slide === this.slides[this.index]) {
        this.description.textContent = 'Não foi possível carregar este destaque.';
      }
      return;
    }

    // Uma nova navegação pode ter ocorrido durante a leitura da imagem.
    if (slide !== this.slides[this.index] || slide === this.active) return;
    slide.parentElement.dataset.navigated = '';
    this.active.hidden = true;
    slide.hidden = false;
    this.active = slide;
    this.current.textContent = String(this.index + 1).padStart(2, '0');
    this.meter.style.setProperty('--progress', this.index * 100 + '%');
    this.description.textContent = [this.index + 1, 'de', count, image.alt].join(' ');
  }
}
