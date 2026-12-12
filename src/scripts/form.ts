import { initFieldValidation } from './form-validation';

/**
 * Configuration & Constants
 */
const CONFIG = {
  LOCK_KEY: 'desh_art_form_lock',
  SUCCESS_KEY: 'desh_art_form_submitted',
  LOCK_DURATION_MS: 5 * 60 * 1000,
  MIN_FILL_TIME_SECONDS: 3,
  MAX_MESSAGE_LENGTH: 5000,
};

interface ContactFormData {
  name: string;
  email: string;
  message: string;
  'bot-field': string;
  submission_speed: number;
}

/* ==========================================
   FORM INITIALIZATION
========================================== */

export function initForm(): void {
  let formLoadTime = Date.now();

  /**
   * DOM Elements (check if exist)
   */
  const contactForm = document.getElementById('contact-form') as HTMLFormElement | null;
  const submitButton = document.getElementById('submit-btn') as HTMLButtonElement | null;
  const statusDiv = document.getElementById('form-status') as HTMLDivElement | null;
  const successScreen = document.getElementById('form-success') as HTMLDivElement | null;

  // Exit early if form or required elements do not exist
  if (!contactForm || !submitButton || !statusDiv || !successScreen) {
    console.warn('Contact form script loaded, but no form found on this page.');
    return;
  }

  const nameField = contactForm.querySelector<HTMLInputElement>('#name');
  const emailField = contactForm.querySelector<HTMLInputElement>('#email');
  const messageField = contactForm.querySelector<HTMLTextAreaElement>('#message');

  if (!nameField || !emailField || !messageField) {
    console.warn('Contact form fields not found — script will not initialize.');
    return;
  }

  const counterEl = contactForm.querySelector<HTMLDivElement>('.char-counter');
  const successHeading = successScreen.querySelector<HTMLHeadingElement>('h2');

  // Messages and ARIA state for each field; the browser blocks an invalid submit.
  initFieldValidation(contactForm);

  /**
   * Helpers
   */
  const hasSubmitted = () => {
    const submittedAt = localStorage.getItem(CONFIG.SUCCESS_KEY);
    if (!submittedAt) return false;

    if (Date.now() - +submittedAt > CONFIG.LOCK_DURATION_MS) {
      localStorage.removeItem(CONFIG.SUCCESS_KEY);
      return false;
    }

    return true;
  };

  const getRemainingLockTime = () => {
    const last = localStorage.getItem(CONFIG.LOCK_KEY);
    if (!last) return 0;
    return Math.max(0, CONFIG.LOCK_DURATION_MS - (Date.now() - +last));
  };

  /**
   * UI State
   */
  const showSuccessUI = () => {
    contactForm.style.display = 'none';
    successScreen.hidden = false;
    successScreen.classList.add('active');
    statusDiv.textContent = '';
    statusDiv.className = '';
  };

  // After a submission the form disappears, so focus moves to the success heading.
  const showSuccessAndFocus = () => {
    showSuccessUI();
    successHeading?.focus();
  };

  const showFormUI = () => {
    contactForm.style.display = '';
    successScreen.hidden = true;
    successScreen.classList.remove('active');
  };

  const updateStatus = (msg: string, type: 'error' | 'success') => {
    statusDiv.textContent = msg;
    statusDiv.className = '';
    statusDiv.classList.add('active', type);
  };

  const updateCounter = () => {
    if (!counterEl) return;
    const len = messageField.value.length;
    counterEl.textContent = `${len} / ${CONFIG.MAX_MESSAGE_LENGTH}`;
    counterEl.classList.toggle('warning', len > CONFIG.MAX_MESSAGE_LENGTH * 0.9);
  };

  /**
   * Fake success (bot protection)
   */
  const fakeSuccess = () => {
    localStorage.setItem(CONFIG.SUCCESS_KEY, Date.now().toString());
    showSuccessAndFocus();
  };

  /**
   * Submit
   */
  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();

    const formData = new FormData(contactForm);
    const botField = formData.get('bot-field') as string;

    if (botField) {
      fakeSuccess();
      return;
    }

    const timeToFill = (Date.now() - formLoadTime) / 1000;

    if (timeToFill < CONFIG.MIN_FILL_TIME_SECONDS) {
      fakeSuccess();
      return;
    }

    if (getRemainingLockTime() > 0) {
      updateStatus('Attendi prima di inviare di nuovo.', 'error');
      return;
    }

    // Plain text goes out as typed; whatever renders it must escape it.
    const data: ContactFormData = {
      name: nameField.value.trim(),
      email: emailField.value.trim(),
      message: messageField.value.trim(),
      'bot-field': '',
      submission_speed: timeToFill,
    };

    updateStatus('Invio in corso...', 'success');
    submitButton.disabled = true;
    submitButton.classList.add('loading');

    try {
      const res = await fetch(
        'https://jeovlal67gzoep6nlct2nn6sym0hyxwy.lambda-url.eu-south-1.on.aws',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        },
      );

      if (!res.ok) throw new Error();

      localStorage.setItem(CONFIG.LOCK_KEY, Date.now().toString());
      localStorage.setItem(CONFIG.SUCCESS_KEY, Date.now().toString());

      contactForm.reset();
      updateCounter();
      showSuccessAndFocus();
      formLoadTime = Date.now();
    } catch {
      updateStatus('Invio non riuscito. Riprova.', 'error');
    } finally {
      if (!hasSubmitted()) {
        submitButton.disabled = false;
        submitButton.classList.remove('loading');
      }
    }
  };

  /**
   * Events & init
   */
  messageField.addEventListener('input', updateCounter);
  contactForm.addEventListener('submit', handleSubmit);

  if (hasSubmitted()) {
    showSuccessUI();
  } else {
    showFormUI();
  }

  updateCounter();
}
