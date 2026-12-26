const social = new Map([
  ['instagram.com', 'instagram'],
  ['facebook.com', 'facebook'],
  ['youtube.com', 'youtube'],
]);

// Apenas metadados da interface. Nunca inclua URLs, textos livres ou campos do formulário.
export function emit(event, source, method) {
  const detail = {
    event,
    page_type: document.body.dataset.page,
    placement: source.closest('[data-placement]')?.dataset.placement
      || source.closest('section')?.id || 'site',
  };
  const service = source.closest('[data-service]')?.dataset.service;
  if (service) detail.service_name = service;
  if (method) detail.contact_method = method;
  if (source.dataset.ctaLabel) detail.cta_label = source.dataset.ctaLabel;
  window.dispatchEvent(new CustomEvent('arya:interaction', { detail }));
}

function trackClick(event) {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented) return;
  if (link.protocol === 'tel:') return emit('phone_click', link, 'phone');
  if (link.protocol !== 'https:') return;

  const host = link.hostname.replace(/^www\./, '');
  if (host === 'wa.me') {
    emit('whatsapp_click', link, 'whatsapp');
    if (link.hasAttribute('data-schedule')) emit('schedule_click', link, 'whatsapp');
  } else if (social.has(host)) {
    emit('social_click', link, social.get(host));
  } else if (['google.com', 'google.com.br'].includes(host) && link.pathname.startsWith('/maps/dir/')) {
    emit('directions_click', link, 'google_maps');
  }
}

export function initEvents() {
  document.addEventListener('click', trackClick);
  document.addEventListener('auxclick', event => {
    if (event.button === 1) trackClick(event);
  });

  // O navegador também agenda toggle para um details já aberto no HTML.
  const opened = new Set(document.querySelectorAll('details[open]'));
  document.addEventListener('toggle', ({ target }) => {
    if (!target.open) return opened.delete(target);
    if (opened.has(target)) return;
    opened.add(target);
    if (target.matches('#servicos details[name="services"][data-service]')) {
      emit('service_view', target);
    } else if (target.matches('#duvidas details')) {
      emit('faq_open', target);
    }
  }, true);
}
