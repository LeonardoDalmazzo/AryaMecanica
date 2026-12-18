const success = 'Mensagem enviada com sucesso.';
const failure = 'Não foi possível confirmar o envio. Tente novamente ou fale pelo WhatsApp.';

export function initContactForm(form) {
  if (!form) return;
  const status = form.querySelector('[data-form-status]');
  const submit = form.querySelector('button[type="submit"]');

  function report(message, state) {
    status.textContent = message;
    status.classList.toggle('is-success', state === 'success');
    status.classList.toggle('is-error', state === 'error');
  }

  // Retorno do POST nativo quando o PHP responde com redirecionamento 303.
  const url = new URL(location.href);
  const result = url.searchParams.get('contato');
  if (result === 'sucesso' || result === 'erro') {
    const panel = form.closest('details');
    if (panel) panel.open = true;
    if (result === 'sucesso') report(success, 'success');
    else report(failure, 'error');
    url.searchParams.delete('contato');
    if (url.hash === '#contato-' + result) url.hash = '#contato';
    history.replaceState(history.state, '', url);
  }

  if (!window.fetch) return;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    report('Enviando mensagem…');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        mode: 'same-origin',
        redirect: 'error',
        body: new FormData(form),
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        signal: controller.signal,
      });
      const payload = await response.json();
      if (response.ok && payload.success === true) {
        form.reset();
        report(payload.message || success, 'success');
      } else {
        report(payload.message || failure, 'error');
      }
    } catch {
      report(failure, 'error');
    } finally {
      clearTimeout(timeout);
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
    }
  });
}
