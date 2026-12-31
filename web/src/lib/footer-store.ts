import { createFooterStore } from 'smithui';

// A display preference only: whether the footer is hidden.
export const FOOTER_STORAGE_KEY = 'footerCollapsed';

export const footerStore = createFooterStore(FOOTER_STORAGE_KEY);
