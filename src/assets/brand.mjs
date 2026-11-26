import release from './img/release-35.webp';
import researchLab from './img/research-lab.webp';
import datacenter from './img/datacenter.webp';
import architecture from './img/customer-architecture.webp';
import logistics from './img/customer-logistics.webp';
import context from './img/research-context.webp';
import safety from './img/safety-review.webp';
import developer from './img/developer-workspace.webp';
import publishing from './img/customer-publishing.webp';
import evaluation from './img/model-evaluation.webp';
export const IMAGES={release,researchLab,datacenter,architecture,logistics,context,safety,developer,publishing,evaluation};

export function logoSvg(size=28){
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8.8 28.9C3.8 23.9 3.8 15.8 8.8 10.8s13.1-5 18.1 0l12.3 12.3c5 5 5 13.1 0 18.1s-13.1 5-18.1 0L8.8 28.9Z" transform="translate(0 -2)"/><path d="M14.7 29.6c-3.5-3.5-3.5-9.2 0-12.7s9.2-3.5 12.7 0l5.9 5.9c3.5 3.5 3.5 9.2 0 12.7s-9.2 3.5-12.7 0l-5.9-5.9Z" transform="translate(0 -2)"/><path d="m12.3 14.4 22.5 22.5"/></g></svg>`;
}
const P={plus:'M12 5v14M5 12h14',send:'M12 19V5M6 11l6-6 6 6',arrow:'M5 12h14M13 6l6 6-6 6',stop:'M7 7h10v10H7z',menu:'M4 6h16M4 12h16M4 18h16',close:'m6 6 12 12M6 18 18 6',chevron:'m8 10 4 4 4-4',panel:'M4 4h16v16H4zM9 4v16',edit:'m15 4 5 5M4 20l4-1L20 7l-3-3L5 16l-1 4',trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15',copy:'M8 8h12v13H8zM16 8V3H3v13h5',refresh:'M20 7v5h-5M4 17v-5h5M5 8a8 8 0 0 1 13-3l2 3M19 16a8 8 0 0 1-13 3l-2-3',share:'M12 16V3m-4 4 4-4 4 4M6 11H3v10h18V11h-3',spark:'m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3',lock:'M6 10h12v11H6zM8 10V6a4 4 0 0 1 8 0v4',user:'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21v-3a8 8 0 0 1 16 0v3',check:'m4 12 5 5L20 6',download:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1 1-3',help:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9 9a3 3 0 1 1 5 2l-2 2v1M12 17h.01',chat:'M4 5h16v11H9l-5 4z',pin:'M9 3h6l-1 6 4 4H6l4-4zM12 13v8',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 5 5',mic:'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3',clip:'M15 7l-6 6a2 2 0 0 0 3 3l7-7a4 4 0 0 0-6-6l-7 7a6 6 0 0 0 9 9l5-5',globe:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',up:'M7 10v11H3V10h4m0 1 5-8h2l-1 6h6l2 2-1 8-2 2H7',down:'M7 14V3H3v11h4m0-1 5 8h2l-1-6h6l2-2-1-8-2-2H7'};
export const icon=(n,c='')=>`<svg class="icon ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]||P.spark}"/></svg>`;
export const EYE_FAVICON=`data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#111"/><path d="M4 16s5-8 12-8 12 8 12 8-5 8-12 8S4 16 4 16z" fill="#eee"/><circle cx="16" cy="16" r="4.5" fill="#600"/><circle cx="16" cy="16" r="1.8" fill="#000"/></svg>')}`;
export const LOGO_FAVICON=`data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="#242824"/><g fill="none" stroke="#f8f8f5" stroke-width="3.6" stroke-linecap="round"><path d="M10 28c-5-5-5-12 0-17s12-5 17 0l11 11c5 5 5 12 0 17s-12 5-17 0z"/><path d="m13 14 21 21"/></g></svg>')}`;
