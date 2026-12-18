import { Navigation } from './scripts/components/navigation.js';
import { initContactForm } from './scripts/components/contact.js';
import { initIcons } from './scripts/core/icons.js';
import { initEvents } from './scripts/core/events.js';

initIcons();
new Navigation(document.querySelector('.masthead'));
initContactForm(document.querySelector('[data-contact-form]'));
initEvents();
document.querySelector('[data-year]').textContent = new Date().getFullYear();
