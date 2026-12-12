/**
 * Field validation for the contact form.
 *
 * Native constraints (`required`, `minlength`, `type="email"`) do the checking and the
 * browser blocks an invalid submit and focuses the first bad field. This module adds the
 * Italian messages, the name/email rules the browser can't express, and keeps ARIA in
 * step with the CSS `:user-invalid` state so errors only show after interaction.
 */

type FailureKey = 'required' | 'short' | 'invalid';
type Control = HTMLInputElement | HTMLTextAreaElement;

const ANNOUNCE_DELAY_MS = 500;
const FALLBACK_MESSAGE = 'Errore: controlla questo campo.';
const NAME_PATTERN = /^[\p{L}\p{M}\s.'’-]+$/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Every message starts with "Errore:" so the state is never carried by colour alone.
const MESSAGES: Record<string, Partial<Record<FailureKey, string>>> = {
  name: {
    required: 'Errore: inserisci il tuo nome.',
    short: 'Errore: il nome deve avere almeno {min} caratteri.',
    invalid: 'Errore: usa solo lettere, spazi, punti, apostrofi e trattini.',
  },
  email: {
    required: 'Errore: inserisci la tua email.',
    invalid: 'Errore: inserisci un indirizzo nel formato tu@esempio.com.',
  },
  message: {
    required: 'Errore: scrivi il tuo messaggio.',
    short: 'Errore: il messaggio deve avere almeno {min} caratteri.',
  },
};

/* ==========================================
   RULES
========================================== */

/** Only fields that point at an error element (`data-error`) are validated here. */
const isValidated = (target: EventTarget | null): target is Control =>
  (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) &&
  target.dataset.error !== undefined;

/** Returns which rule the field's current value breaks, or null when it passes. */
const failureKey = (field: Control): FailureKey | null => {
  const value = field.value.trim();
  if (field.validity.valueMissing || !value) return 'required';
  if (value.length < field.minLength) return 'short';
  if (field.validity.typeMismatch) return 'invalid';
  if (field.name === 'name' && !NAME_PATTERN.test(value)) return 'invalid';
  if (field.name === 'email' && !EMAIL_PATTERN.test(value)) return 'invalid';
  return null;
};

const messageFor = (field: Control, key: FailureKey): string =>
  (MESSAGES[field.name]?.[key] ?? FALLBACK_MESSAGE).replace('{min}', String(field.minLength));

/** Sets the field's custom validity to its Italian message, so the bubble and inline text match. */
const checkField = (field: Control): void => {
  field.setCustomValidity('');
  const key = failureKey(field);
  field.setCustomValidity(key ? messageFor(field, key) : '');
};

/* ==========================================
   ARIA SYNC
========================================== */

/** Label text as a screen reader reads it: decorative (aria-hidden) parts removed. */
const spokenLabel = (label: HTMLLabelElement): string => {
  const copy = label.cloneNode(true) as HTMLLabelElement;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove());
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
};

/** Lists the field's error id in aria-describedby only while the error is shown. */
const linkError = (field: Control, shown: boolean): void => {
  const errorId = field.dataset.error;
  if (!errorId) return;
  const ids = (field.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length) field.setAttribute('aria-describedby', ids.join(' '));
  else field.removeAttribute('aria-describedby');
};

const createAnnouncer = (): HTMLElement => {
  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);
  return announcer;
};

/* ==========================================
   INIT
========================================== */

export function initFieldValidation(form: HTMLFormElement): void {
  const announcer = createAnnouncer();
  const flagged = new WeakSet<Control>();
  const announced = new WeakSet<Control>();
  let announceTimer: number | undefined;
  let announcedField: Control | undefined;

  const cancelAnnouncement = () => {
    window.clearTimeout(announceTimer);
    announcer.textContent = '';
  };

  // Announce a blur error once, after the screen reader has read the newly focused field.
  const announceError = (field: Control) => {
    const label = field.labels?.[0] ? `${spokenLabel(field.labels[0])}: ` : '';
    cancelAnnouncement();
    announcedField = field;
    announceTimer = window.setTimeout(() => {
      announcer.textContent = label + field.validationMessage;
    }, ANNOUNCE_DELAY_MS);
  };

  const showInvalid = (field: Control) => {
    const error = document.getElementById(field.dataset.error ?? '');
    if (error) error.textContent = field.validationMessage;
    field.setAttribute('aria-invalid', 'true');
    linkError(field, true);
    flagged.add(field);
  };

  const clearInvalid = (field: Control) => {
    flagged.delete(field);
    announced.delete(field);
    field.setAttribute('aria-invalid', 'false');
    linkError(field, false);
    if (announcedField === field) cancelAnnouncement();
  };

  // Mirror the visual :user-invalid state into aria-invalid and aria-describedby.
  const syncAria = (field: Control) => {
    if (field.matches(':user-invalid')) showInvalid(field);
    else clearInvalid(field);
  };

  const syncAndAnnounce = (field: Control) => {
    if (field.matches(':user-invalid') && !announced.has(field)) {
      announceError(field);
      announced.add(field);
    }
    syncAria(field);
  };

  const validatedFields = () => [...form.elements].filter(isValidated);

  const refreshAll = () => {
    validatedFields().forEach((field) => {
      checkField(field);
      syncAria(field);
    });
  };

  form.addEventListener('input', (event) => {
    if (!isValidated(event.target)) return;
    checkField(event.target);
    syncAria(event.target);
  });

  // Leaving a field shows its error (CSS decides whether the user interacted with it).
  form.addEventListener('focusout', (event) => {
    if (isValidated(event.target)) syncAndAnnounce(event.target);
  });

  form.addEventListener('change', (event) => {
    if (!isValidated(event.target)) return;
    checkField(event.target);
    syncAndAnnounce(event.target);
  });

  // A failed submit fires 'invalid' on every bad field, touched or not. Focus lands on the
  // first one, which reads its error, so these are not announced a second time.
  form.addEventListener(
    'invalid',
    (event) => {
      if (!isValidated(event.target)) return;
      announced.add(event.target);
      syncAria(event.target);
    },
    true,
  );

  // Reset clears :user-invalid after the event, so refresh afterwards.
  form.addEventListener('reset', () => setTimeout(refreshAll));

  refreshAll();
}
