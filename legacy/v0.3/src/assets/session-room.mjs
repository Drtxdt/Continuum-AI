// The four frames share one fixed camera and scene. Revision 2 changes only the monitor reflection.
export function roomSvg(frame='1436',revision=1,key='room'){
 const id=key.replace(/[^a-z0-9-]/gi,''),occupied=frame==='1426',reflection=frame==='1436'&&revision===2,time={1426:'14:26:08',1433:'14:33:41',1436:'14:36:12'}[frame]||'14:36:12';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" role="img" aria-label="实验室 B 的固定机位存档，${time}"><defs>
 <linearGradient id="${id}-wall" x2="0" y2="1"><stop stop-color="#aaa99f"/><stop offset="1" stop-color="#777d79"/></linearGradient>
 <linearGradient id="${id}-floor" x2=".8" y2="1"><stop stop-color="#858981"/><stop offset="1" stop-color="#414b49"/></linearGradient>
 <linearGradient id="${id}-desk" x2="0" y2="1"><stop stop-color="#adb1a6"/><stop offset="1" stop-color="#6b7770"/></linearGradient>
 <linearGradient id="${id}-screen" x2="1" y2="1"><stop stop-color="#293a3b"/><stop offset=".5" stop-color="#405452"/><stop offset="1" stop-color="#182e30"/></linearGradient>
 <radialGradient id="${id}-vignette"><stop offset=".45" stop-color="#121c1b" stop-opacity="0"/><stop offset="1" stop-color="#111b1a" stop-opacity=".58"/></radialGradient>
 <filter id="${id}-grain"><feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" seed="4827"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".11"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter>
 <pattern id="${id}-lines" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0H4" stroke="#0e2424" stroke-opacity=".1"/></pattern>
 </defs><g filter="url(#${id}-grain)">
 <path fill="url(#${id}-wall)" d="M0 0H1200V720H0z"/><path fill="#797e77" d="M0 0L209 112V459L0 594z"/>
 <path fill="#bbc0b5" d="M0 0H1200L1023 111H209z"/><path fill="#8d958b" d="M1200 0L1023 111V459L1200 579z"/>
 <path fill="url(#${id}-floor)" d="M0 594L209 459H1023L1200 579V720H0z"/>
 <path d="M209 111V459H1023V111M0 590L209 455H1023L1200 575" fill="none" stroke="#4c5b55" stroke-width="5"/>
 <path d="M288 459L108 720M495 459L439 720M702 459L767 720M909 459L1106 720M105 526H1123M0 636H1200" fill="none" stroke="#404f4b" stroke-width="2" opacity=".45"/>
 <path d="M394 17H782L742 43H429z" fill="#d6d9c6" stroke="#899085" stroke-width="5"/><path d="M425 25H744" stroke="#f4f1d7" stroke-width="8"/>
 <rect x="249" y="168" width="176" height="287" fill="#4f605b"/><path d="M259 181H411V451H259z" fill="#969e90" stroke="#b0b4a5" stroke-width="3"/><path d="M273 196H397V324H273z" fill="#7a8780"/><rect x="382" y="339" width="19" height="6" rx="3" fill="#d3d1bb"/>
 <rect x="466" y="201" width="118" height="77" fill="#9fa99b" stroke="#626f67" stroke-width="3"/><path d="M479 217H566M479 230H549M479 243H556M479 256H524" stroke="#65766b" stroke-width="2" opacity=".7"/>
 <path d="M866 165H980V275H866z" fill="#626f68" stroke="#a5ad9d" stroke-width="6"/><path d="M873 172H973V269H873z" fill="#74827a"/><path d="M923 172V269M873 220H973" stroke="#b2b7a6" stroke-width="4"/>
 <rect x="842" y="408" width="123" height="40" rx="2" fill="#9ba394"/><path d="M853 413V442M866 413V442M879 413V442M892 413V442M905 413V442M918 413V442M931 413V442M944 413V442" stroke="#65766c" stroke-width="4"/>
 <ellipse cx="665" cy="560" rx="249" ry="39" fill="#243a35" opacity=".22"/>
 <path d="M478 407L825 404L954 495L382 504z" fill="url(#${id}-desk)" stroke="#465d53" stroke-width="3"/><path d="M382 504L954 495V510L382 519z" fill="#6c7a6e"/>
 <path d="M404 517V647H421V517M919 510V609H936V509M492 420V535M813 420V535" stroke="#334a42" stroke-width="11" fill="none"/>
 <path d="M681 417L734 416L745 431L665 434z" fill="#273d36"/><path d="M704 366V418" stroke="#253b35" stroke-width="10"/>
 <path d="M644 300L771 298L777 384L641 388z" fill="#182c2a" stroke="#556c60" stroke-width="5"/><path d="M650 307L765 306L770 378L648 382z" fill="url(#${id}-screen)"/>
 <path d="M659 318H701M659 325H745M659 333H729M659 341H716" stroke="#aec1ad" stroke-width="1.5" opacity=".65"/>
 ${reflection?'<g fill="#101e20" opacity=".89"><ellipse cx="716" cy="337" rx="9" ry="12"/><path d="M698 376V359Q699 346 716 347Q735 347 737 364L740 378z"/></g>':''}
 <path d="M659 444L751 442L773 456L649 459z" fill="#3b5047"/><path d="M666 447L747 445M658 452L757 450" stroke="#728278" stroke-width="2"/>
 <ellipse cx="533" cy="453" rx="17" ry="5" fill="#2f4840" opacity=".4"/><path d="M522 422L524 449Q533 456 542 449L545 422" fill="#c6c6ac"/><ellipse cx="533.5" cy="422" rx="11.5" ry="4" fill="#56695c" stroke="#cfceb7" stroke-width="3"/><path d="M544 428Q560 425 554 440Q551 444 543 442" fill="none" stroke="#c3c5ad" stroke-width="4"/>
 <path d="M795 447L846 441L871 457L819 464z" fill="#d5d2b6"/><path d="M813 449L842 446M817 453L850 450" stroke="#788677" stroke-width="1"/>
 <path d="M603 575L609 631M609 628L556 654M609 628L657 654M609 628L612 674" stroke="#293e38" stroke-width="9"/><path d="M551 650V660M654 651V661M609 671V682" stroke="#21352f" stroke-width="12"/>
 <path d="M562 537L636 531L666 564Q616 592 553 570z" fill="#384d44" stroke="#253f35" stroke-width="5"/>
 <path d="M564 535L555 469Q593 451 635 465L642 532" fill="#40564b" stroke="#2a4238" stroke-width="6"/>
 ${occupied?'<g><path d="M570 556L572 611L550 637L570 642L596 613L603 557M621 556L628 609L647 630L670 629L649 600L646 553" fill="#2e3f3e"/><path d="M570 551L564 475Q571 451 597 449Q625 447 642 473L650 551Q608 568 570 551" fill="#777e72"/><ellipse cx="602" cy="427" rx="22" ry="29" fill="#968e79"/><path d="M580 423Q575 395 603 395Q631 398 623 430L617 414L592 413L584 435" fill="#303f39"/><path d="M574 479L555 489L538 446M636 481L656 485L684 459" fill="none" stroke="#858a79" stroke-width="15" stroke-linecap="round"/></g>':''}
 <path d="M758 386Q792 442 828 459Q844 467 833 509L842 546" stroke="#293e38" stroke-width="3" fill="none"/>
 <rect width="1200" height="720" fill="url(#${id}-lines)"/><rect width="1200" height="720" fill="url(#${id}-vignette)"/>
 </g><g fill="#e0e4d8" font-family="monospace" font-size="19" opacity=".8"><text x="37" y="46">LAB B · FIXED 02</text><text x="37" y="681">2026-11-24 ${time}</text><text x="1030" y="681">004827</text></g></svg>`;
}
