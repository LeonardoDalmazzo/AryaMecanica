import { Gallery } from './components/gallery.js?v=2.0.0';
import { Showcase } from './components/showcase.js?v=2.0.0';

function initServices() {
  const group = document.querySelector('[data-services]');
  const photo = document.querySelector('[data-service-image]');
  const caption = document.querySelector('[data-service-caption]');
  const followHash = () => {
    const selected = document.getElementById(location.hash.slice(1));
    if (!group.contains(selected) || !selected.matches('details')) return;
    selected.open = true;
    selected.scrollIntoView({ block: 'start' });
  };
  group.addEventListener('toggle', ({ target }) => {
    if (!target.open) return;
    photo.srcset = target.dataset.photoSet;
    photo.src = target.dataset.photoSrc;
    caption.textContent = target.dataset.caption;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      photo.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 360 });
    }
  }, true);
  window.addEventListener('hashchange', followHash);
  // A mesma âncora não dispara hashchange ao voltar a um serviço fechado.
  document.querySelector('.footer').addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link && link.hash && link.hash === location.hash) followHash();
  });
  followHash();
}

function initVideo() {
  const trigger = document.querySelector('[data-play]');
  const dialog = document.querySelector('[data-video]');
  const video = dialog.querySelector('video');
  if (!dialog.showModal || !video.canPlayType('video/mp4')) return;
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    if (!video.src) video.src = trigger.href;
    video.play().catch(() => { /* Os controles nativos permitem iniciar a reprodução. */ });
  });
  dialog.querySelector('[data-stop]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    video.pause();
    trigger.focus({ preventScroll: true });
  });
}

// O navegador pode antecipar imagens lazy a várias telas de distância.
// As molduras reservam o espaço e os links permanecem no fluxo.
function deferImages() {
  const groups = document.querySelectorAll('[data-defer-images]');
  const reveal = group => group.removeAttribute('data-defer-images');
  if (!('IntersectionObserver' in window)) {
    groups.forEach(reveal);
    return;
  }
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      reveal(target);
      observer.unobserve(target);
    }
  }, { rootMargin: '600px 0px' });
  groups.forEach(group => observer.observe(group));
}

deferImages();
new Showcase(document.querySelector('#home'));
new Gallery(document.querySelector('[data-gallery]'));
initServices();
initVideo();
