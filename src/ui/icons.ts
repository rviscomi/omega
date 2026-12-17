import { UpgradeableShipType } from '../game/types';

function svg(body: string, cls = 'icon'): string {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const ICONS = {
  starFilled: `<svg class="icon icon--star" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  starEmpty: svg(
    '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    'icon icon--star-empty',
  ),
  crystal: svg('<polygon points="12 2 19 9 12 22 5 9 12 2"/><path d="M5 9h14"/>'),
  credits: svg('<circle cx="12" cy="12" r="9"/><path d="M9 9h6v6H9z"/>'),
  play: svg('<polygon points="6 4 20 12 6 20 6 4"/>'),
  pause: svg('<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'),
  fastForward: svg('<polygon points="4 5 13 12 4 19 4 5"/><polygon points="13 5 22 12 13 19 13 5"/>'),
  settings: svg(
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  ),
  back: svg('<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>'),
  blossom: svg(
    '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>',
  ),
  hangar: svg('<path d="M3 10l9-6 9 6v10H3V10z"/><path d="M9 20v-6h6v6"/>'),
  map: svg('<circle cx="6" cy="18" r="2.5"/><circle cx="12" cy="6" r="2.5"/><circle cx="18" cy="14" r="2.5"/><path d="M7.5 16l3.5-8M14 7.5l2.8 4.5"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  skull: svg('<path d="M12 3a7 7 0 0 0-7 7c0 2.6 1.4 4.8 3 6v3h8v-3c1.6-1.2 3-3.4 3-6a7 7 0 0 0-7-7z"/><circle cx="9.5" cy="10.5" r="1"/><circle cx="14.5" cy="10.5" r="1"/>'),
  close: svg('<path d="M18 6L6 18M6 6l12 12"/>'),
  infinity: svg('<path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"/>'),
};

export function shipIcon(type: UpgradeableShipType): string {
  switch (type) {
    case 'flagship':
      return svg('<polygon points="21 12 10 5 3 8 6 12 3 16 10 19 21 12"/><circle cx="12" cy="12" r="2"/>');
    case 'fighter_carrier':
      return svg('<polygon points="20 12 6 5 10 12 6 19 20 12"/>');
    case 'interceptor_carrier':
      return svg('<polygon points="21 12 9 4 5 9 9 12 5 15 9 20 21 12"/>');
    case 'bomber_carrier':
      return svg('<polygon points="19 9 19 15 12 20 5 17 4 12 5 7 12 4 19 9"/>');
    case 'mining_carrier':
      return svg('<path d="M19 7v4h-6v2h6v4l-13 2-2-7 2-7 13 2z"/>');
    case 'artillery':
      return svg('<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>');
    case 'tesla':
      return svg('<polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2"/>');
  }
}
