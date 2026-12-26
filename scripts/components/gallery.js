import { emit } from '../core/events.js?v=2.0.0';

export class Gallery {
  constructor(dialog) {
    if (!dialog?.showModal) return;
    this.dialog = dialog;
    this.photos = [...document.querySelectorAll('#trabalho a[data-photo]')];
    this.image = dialog.querySelector('img');
    this.caption = dialog.querySelector('figcaption');
    this.current = dialog.querySelector('[data-current]');
    const close = dialog.querySelector('[data-close]');

    this.photos.forEach((link, index) => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        this.opener = link;
        this.show(index);
        dialog.showModal();
        close.focus({ preventScroll: true });
        emit('gallery_open', link);
      });
    });

    dialog.querySelector('[data-prev]').addEventListener('click', () => this.show(this.index - 1));
    dialog.querySelector('[data-next]').addEventListener('click', () => this.show(this.index + 1));
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => this.opener?.focus({ preventScroll: true }));
    dialog.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === 'ArrowLeft') this.show(this.index - 1);
      if (event.key === 'ArrowRight') this.show(this.index + 1);
    });
    this.bindSwipe();
  }

  show(index) {
    const count = this.photos.length;
    this.index = (index + count) % count;
    const link = this.photos[this.index];
    this.image.src = link.href;
    this.image.alt = link.querySelector('img').alt;
    this.caption.textContent = this.image.alt;
    this.current.textContent = String(this.index + 1).padStart(2, '0');
  }

  bindSwipe() {
    let start;
    this.dialog.addEventListener('touchstart', event => {
      start = event.target === this.image && event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    this.dialog.addEventListener('touchend', event => {
      if (!start || event.touches.length || window.visualViewport?.scale > 1) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) >= 48 && Math.abs(dx) > 2 * Math.abs(dy)) {
        this.show(this.index + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });
  }
}
