import { Navigation } from './scripts/components/navigation.js?v=2.0.0';
import { initContactForm } from './scripts/components/contact.js?v=2.0.0';
import { initIcons } from './scripts/core/icons.js?v=2.0.0';
import { initEvents } from './scripts/core/events.js?v=2.0.0';

initIcons();
new Navigation(document.querySelector('.masthead'));
initContactForm(document.querySelector('[data-contact-form]'));
initEvents();
document.querySelector('[data-year]').textContent = new Date().getFullYear();
