export class Showcase {
  constructor(root) {
    this.slides = [...root.querySelectorAll('[data-slide]')];
    this.current = root.querySelector('[data-hero-current]');
    this.meter = root.querySelector('.meter');
    this.description = root.querySelector('[data-description]');
    this.index = 0;
    root.querySelector('[data-hero-next]').addEventListener('click', () => this.move(1));
    root.querySelector('[data-hero-prev]').addEventListener('click', () => this.move(-1));
    root.querySelector('[data-hero-controls]').hidden = false;
  }

  move(direction) {
    const count = this.slides.length;
    this.slides[this.index].hidden = true;
    this.index = (this.index + direction + count) % count;
    const slide = this.slides[this.index];
    slide.classList.add('is-entering');
    slide.hidden = false;
    this.current.textContent = String(this.index + 1).padStart(2, '0');
    this.meter.style.setProperty('--progress', this.index * 100 + '%');
    this.description.textContent = [this.index + 1, 'de', count, slide.querySelector('img').alt].join(' ');
  }
}
