// A mesma versão do Lucide fornece o fallback local para conexões sem CDN.
export function initIcons() {
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/lucide@0.468.0/dist/umd/lucide.min.js';
  script.integrity = 'sha384-uTYyvsSSUZeaPhb5RbKlQa0zY/WpX/QHfvg2mczXyBQOpkWPEDy9lczyp+w7SKXu';
  script.crossOrigin = 'anonymous';
  script.referrerPolicy = 'no-referrer';
  const timer = setTimeout(useLocalIcons, 1500);
  script.onload = () => {
    clearTimeout(timer);
    window.lucide.createIcons({ attrs: { 'aria-hidden': 'true', focusable: 'false' } });
  };
  script.onerror = () => {
    clearTimeout(timer);
    useLocalIcons();
  };
  document.head.append(script);
}

function useLocalIcons() {
  const ns = 'http://www.w3.org/2000/svg';
  for (const slot of document.querySelectorAll('i[data-lucide]')) {
    const svg = document.createElementNS(ns, 'svg');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', 'assets/lucide.svg#' + slot.dataset.lucide);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.dataset.lucide = slot.dataset.lucide;
    svg.setAttribute('aria-hidden', 'true');
    svg.append(use);
    slot.replaceWith(svg);
  }
}
