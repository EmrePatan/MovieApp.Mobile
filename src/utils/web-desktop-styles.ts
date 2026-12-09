import { Platform } from 'react-native';

const STYLE_ELEMENT_ID = 'movie-cave-desktop-web-styles';
const FOCUS_RING = 'rgba(210, 164, 81, 0.75)';

/**
 * Mouse and keyboard polish that React Native has no style props for: hover states, a
 * keyboard focus ring and a ring around a focused text field's frame. Injected once as a
 * stylesheet. Only wide screens with a real pointer get hover; touch layouts are untouched.
 */
export const DESKTOP_WEB_CSS = `
@media (min-width: 1024px) and (hover: hover) {
  [role="button"]:not([aria-disabled="true"]):hover,
  a[href]:hover {
    filter: brightness(1.14);
    transition: filter 120ms ease;
  }
}

/* Screens scroll inside the content column, so a native scrollbar would sit in the middle of the window. */
@media (min-width: 1024px) {
  * {
    scrollbar-width: none;
  }
  *::-webkit-scrollbar {
    display: none;
  }
}

[role="button"]:focus-visible,
a[href]:focus-visible,
[role="tab"]:focus-visible {
  outline: 2px solid ${FOCUS_RING};
  outline-offset: 2px;
}

input:focus,
textarea:focus {
  outline: none;
}

div:has(> input:focus-visible:not([data-own-ring])),
div:has(> textarea:focus-visible:not([data-own-ring])) {
  box-shadow: 0 0 0 2px ${FOCUS_RING};
}

input[data-own-ring]:focus-visible,
textarea[data-own-ring]:focus-visible {
  box-shadow: 0 0 0 2px ${FOCUS_RING};
}
`;

/** Call once at startup. Native platforms and static rendering (no `document`) are left alone. */
export function installWebDesktopStyles(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return;
  }
  if (document.getElementById(STYLE_ELEMENT_ID)) {
    return;
  }

  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = DESKTOP_WEB_CSS;
  document.head.appendChild(style);
}
