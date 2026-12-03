import { initAlboViewer } from './scripts/albo-viewer';
import { initBackButton } from './scripts/back-button';
import { initFlipCards } from './scripts/flip-cards';
import { initForm } from './scripts/form';
import { initHeader } from './scripts/header';
import { initScrollAnimations } from './scripts/scroll-animations';

/* ============================= */
/* UI COMPONENTS                 */
/* ============================= */

initFlipCards();
initHeader();
initBackButton();
initAlboViewer();

/* ============================= */
/* FORMS                         */
/* ============================= */

initForm();

/* ============================= */
/* ANIMATIONS                    */
/* ============================= */

initScrollAnimations();
