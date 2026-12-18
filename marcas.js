// Sem suporte ao diálogo, os modelos permanecem disponíveis em details.
for (const button of document.querySelectorAll('[data-models-open]')) {
  const dialog = document.getElementById(button.dataset.modelsOpen);
  if (!dialog?.showModal) continue;
  const details = button.closest('article').querySelector('details');
  dialog.querySelector('.models__content').append(details.querySelector('ul'));
  details.remove();
  button.hidden = false;
  button.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => button.focus({ preventScroll: true }));
}
