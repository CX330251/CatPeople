/**
 * 图标库：柔和立体玩具风的内联 SVG。
 * 不使用外部 svg / fetch，保证 file:// 直接打开可用；图标不带渐变 ID，避免重复挂载冲突。
 */
(function (global) {
  'use strict';

  const ICONS = {
    coin:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="18.2" r="11.8" fill="#D89A25" opacity=".3"/>' +
        '<circle cx="16" cy="16" r="11.8" fill="#F6C453"/>' +
        '<circle cx="16" cy="16" r="11.8" fill="none" stroke="#E2A82F" stroke-width="1.4"/>' +
        '<circle cx="16" cy="16" r="8.4" fill="#FBE29B"/>' +
        '<path d="M7.6 10.8A10.4 10.4 0 0 1 13.4 5.8" fill="none" stroke="#FFF0C4" stroke-width="2" stroke-linecap="round"/>' +
        '<ellipse cx="16" cy="19.1" rx="4.1" ry="3.3" fill="#C98B20"/>' +
        '<ellipse cx="16" cy="18.7" rx="3.3" ry="2.6" fill="#DBA028"/>' +
        '<circle cx="11.7" cy="14.6" r="1.6" fill="#C98B20"/>' +
        '<circle cx="15" cy="12.6" r="1.6" fill="#C98B20"/>' +
        '<circle cx="18.7" cy="12.9" r="1.6" fill="#C98B20"/>' +
        '<circle cx="21.8" cy="15.5" r="1.6" fill="#C98B20"/>' +
      '</svg>',

    credit:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M10.4 19.4 8 29l6-2.7 1.6-5.4Z" fill="#E37B6B"/>' +
        '<path d="M21.6 19.4 24 29l-6-2.7-1.6-5.4Z" fill="#F08C7A"/>' +
        '<circle cx="16" cy="15.2" r="9.4" fill="#6F5BD0" opacity=".28"/>' +
        '<circle cx="16" cy="13.8" r="9.2" fill="#9D89F2"/>' +
        '<circle cx="16" cy="13.8" r="6.9" fill="#B9AAFF"/>' +
        '<circle cx="16" cy="13.8" r="6.9" fill="none" stroke="#8A75E2" stroke-width="1"/>' +
        '<path d="M16 8.7l1.55 3.14 3.46.5-2.5 2.44.59 3.45L16 16.6l-3.1 1.63.59-3.45-2.5-2.44 3.46-.5Z" fill="#FFF7E1"/>' +
        '<path d="M8.9 9.2a8 8 0 0 1 3.9-2.6" fill="none" stroke="#DCD3FF" stroke-width="1.8" stroke-linecap="round"/>' +
        '<circle cx="26.2" cy="6.6" r="1.5" fill="#F6C453"/>' +
        '<circle cx="5.6" cy="19.4" r="1.1" fill="#F6C453" opacity=".9"/>' +
      '</svg>',

    stamina:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M10.2 9.4 8.2 4.2l5.6 3.1Z" fill="#5FAE8C"/>' +
        '<path d="M21.8 9.4 23.8 4.2l-5.6 3.1Z" fill="#5FAE8C"/>' +
        '<rect x="5.4" y="7" width="21.2" height="18.6" rx="6.4" fill="#63B492" opacity=".25"/>' +
        '<rect x="5.4" y="6.2" width="21.2" height="18.6" rx="6.4" fill="#8FD3B4"/>' +
        '<rect x="7.4" y="8.2" width="17.2" height="14.6" rx="4.6" fill="#A9E3C8"/>' +
        '<rect x="8.8" y="9.6" width="14.4" height="4.6" rx="2.3" fill="#C9F0DD"/>' +
        '<path d="M17.6 11.8 12.2 18.6h3.6l-1 4.5 5.6-7h-3.6l1-4.3Z" fill="#FFFBE8"/>' +
      '</svg>',

    work:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<ellipse cx="14.8" cy="20.2" rx="6.8" ry="5.8" fill="#FFF3DF"/>' +
        '<circle cx="7.6" cy="14" r="3.15" fill="#FFF3DF"/>' +
        '<circle cx="12.4" cy="10.6" r="3.15" fill="#FFF3DF"/>' +
        '<circle cx="18.4" cy="10.6" r="3.15" fill="#FFF3DF"/>' +
        '<circle cx="23.2" cy="14" r="3.15" fill="#FFF3DF"/>' +
        '<ellipse cx="14.8" cy="20.5" rx="3.7" ry="3" fill="#F7B0A0"/>' +
        '<circle cx="8.3" cy="14.8" r="1.5" fill="#F7B0A0"/>' +
        '<circle cx="12.7" cy="12" r="1.5" fill="#F7B0A0"/>' +
        '<circle cx="18.1" cy="12" r="1.5" fill="#F7B0A0"/>' +
        '<circle cx="22.5" cy="14.8" r="1.5" fill="#F7B0A0"/>' +
        '<circle cx="25" cy="22.4" r="4.4" fill="#D89A25" opacity=".55"/>' +
        '<circle cx="24.6" cy="21.2" r="4.4" fill="#F6C453"/>' +
        '<circle cx="24.6" cy="21.2" r="2.5" fill="#FBE29B"/>' +
      '</svg>',

    shop:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<ellipse cx="16" cy="28.4" rx="10.4" ry="2.2" fill="#D9A876" opacity=".18"/>' +
        '<rect x="7" y="13.6" width="18" height="13.6" rx="3.2" fill="#FFF2DE" stroke="#EFD7B7" stroke-width="1"/>' +
        '<rect x="13.1" y="19.2" width="5.8" height="8" rx="2.2" fill="#8FD3B4"/>' +
        '<path d="M16 19.6v7.4" stroke="#6DBC97" stroke-width="1"/>' +
        '<circle cx="17.6" cy="23.4" r=".85" fill="#FFF7EA"/>' +
        '<path d="M4.6 12.2h22.8l-1.7-5.1a2.3 2.3 0 0 0-2.2-1.6H8.5a2.3 2.3 0 0 0-2.2 1.6Z" fill="#F08C7A"/>' +
        '<rect x="9.2" y="6.4" width="2.9" height="5.8" rx="1.2" fill="#FFF4E2"/>' +
        '<rect x="14.6" y="6.4" width="2.9" height="5.8" rx="1.2" fill="#FFF4E2"/>' +
        '<rect x="20" y="6.4" width="2.9" height="5.8" rx="1.2" fill="#FFF4E2"/>' +
        '<path d="M4.6 12.2h22.8" stroke="#E37B6B" stroke-width="1.1" stroke-linecap="round" opacity=".65"/>' +
      '</svg>',

    cattery:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<ellipse cx="16" cy="28.2" rx="10.2" ry="2.2" fill="#D9A876" opacity=".18"/>' +
        '<path d="M5.8 14.8c0-1 .4-1.9 1.2-2.6L16 4.6l9 7.6c.8.7 1.2 1.6 1.2 2.6v10.6a2.2 2.2 0 0 1-2.2 2.2H8a2.2 2.2 0 0 1-2.2-2.2Z" fill="#FFF2DE" stroke="#EFD7B7" stroke-width="1"/>' +
        '<path d="M7.8 12.6 9 3.8l5.6 4Z" fill="#F08C7A"/>' +
        '<path d="M24.2 12.6 23 3.8l-5.6 4Z" fill="#F08C7A"/>' +
        '<path d="M6.4 13.4c2.6 1.4 6 2.2 9.6 2.2s7-.8 9.6-2.2" fill="none" stroke="#F08C7A" stroke-width="1.4" opacity=".55"/>' +
        '<circle cx="16" cy="15.8" r="2.6" fill="#A9C7F2"/>' +
        '<path d="M16 13.2v5.2M13.4 15.8h5.2" stroke="#FFF7EA" stroke-width="1" opacity=".9"/>' +
        '<rect x="13" y="18.8" width="6" height="8.2" rx="3" fill="#8FD3B4"/>' +
        '<circle cx="17.4" cy="23" r=".8" fill="#FFF7EA"/>' +
      '</svg>',

    collection:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<rect x="5" y="7.6" width="22" height="18.6" rx="3.4" fill="#A997F2"/>' +
        '<path d="M7.4 9.6h7.2c.9 0 1.6.7 1.6 1.6v12.6H9.4a2 2 0 0 1-2-2Z" fill="#FFF7EA"/>' +
        '<path d="M24.6 9.6h-7.2c-.9 0-1.6.7-1.6 1.6v12.6h6.8a2 2 0 0 0 2-2Z" fill="#FFF7EA"/>' +
        '<path d="M16 11.2v12.6" stroke="#E6D3B9" stroke-width="1.1"/>' +
        '<ellipse cx="11.6" cy="19" rx="2.6" ry="2.2" fill="#D8C9FF"/>' +
        '<circle cx="9.4" cy="16.4" r="1" fill="#D8C9FF"/>' +
        '<circle cx="11.8" cy="15.2" r="1" fill="#D8C9FF"/>' +
        '<circle cx="14.2" cy="16.4" r="1" fill="#D8C9FF"/>' +
        '<path d="M19.4 14.2h3.2M19.4 17h3.2M19.4 19.8h2.2" stroke="#D9C4A8" stroke-width="1.2" stroke-linecap="round"/>' +
        '<path d="M21.4 7.6v6l2-1.5 2 1.5v-6Z" fill="#F08C7A"/>' +
      '</svg>',

    import:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<rect x="6.2" y="4.8" width="19.6" height="21.4" rx="4" fill="#FFF7EA" stroke="#EFD7B7" stroke-width="1"/>' +
        '<rect x="9.4" y="8.6" width="12.4" height="2.2" rx="1.1" fill="#E6D3B9"/>' +
        '<rect x="9.4" y="12.4" width="8.6" height="2.2" rx="1.1" fill="#EFDFC9"/>' +
        '<rect x="9.4" y="16.2" width="10.6" height="2.2" rx="1.1" fill="#EFDFC9"/>' +
        '<circle cx="22.6" cy="21.8" r="6.2" fill="#D89A25" opacity=".28"/>' +
        '<circle cx="22.6" cy="20.8" r="6.2" fill="#F5A34D"/>' +
        '<path d="M22.6 17.2v6.1m0 0-2.3-2.3m2.3 2.3 2.3-2.3" fill="none" stroke="#FFF7EA" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',

    help:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M9.6 5.6 7.7 1.8l5.8 2.7Z" fill="#F08C7A"/>' +
        '<path d="M22.4 5.6l1.9-3.8-5.8 2.7Z" fill="#F08C7A"/>' +
        '<path d="M6.2 10.4c0-3.1 2.5-5.6 5.6-5.6h8.4c3.1 0 5.6 2.5 5.6 5.6v6.8c0 3.1-2.5 5.6-5.6 5.6h-5.7l-4.9 3.9v-4.4c-2-1-3.4-3-3.4-5.1Z" fill="#FFF7EA" stroke="#EFD7B7" stroke-width="1"/>' +
        '<path d="M13.1 9.7a3.1 3.1 0 1 1 4.4 3c-.8.4-1.4 1-1.4 2v.5" fill="none" stroke="#EF8A70" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="16.1" cy="18.2" r="1.3" fill="#EF8A70"/>' +
      '</svg>',

    fish:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<ellipse cx="17.6" cy="17" rx="9.6" ry="6.2" fill="#F8C07B"/>' +
        '<path d="M9.4 17 3.8 11.4l1.6 5.6-1.6 5.6Z" fill="#F2A46B"/>' +
        '<path d="M14 13.6c2.4 1.2 4.6 1.2 7 0" fill="none" stroke="#FFE0B4" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M13.4 20.2c1.8 1.2 3.4 1.8 5.4 2" fill="none" stroke="#EBA35F" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>' +
        '<circle cx="22.4" cy="15.6" r="1.35" fill="#5B3B26"/>' +
        '<circle cx="22.8" cy="15.2" r=".5" fill="#FFF7EA"/>' +
        '<path d="M17.4 21.4c2.6.4 5-.2 7.2-1.6" fill="none" stroke="#E9A15B" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>' +
      '</svg>',

    yarn:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<ellipse cx="16" cy="28.2" rx="10" ry="2.1" fill="#D9A876" opacity=".16"/>' +
        '<circle cx="16" cy="16.2" r="10.4" fill="#A8CFF5"/>' +
        '<circle cx="16" cy="16.2" r="10.4" fill="none" stroke="#8AB9E8" stroke-width="1.1"/>' +
        '<path d="M7 12.8c4.6 2 13 2 18-1.2M5.9 17.6c5.2 3.4 14.2 3.4 20.2.6M9 22.8c3.8 2.4 10 2.4 14 0M12.4 6.6c-2.2 4.8-2.2 14.4 0 19.2M19.6 6.2c2.4 5 2.4 15 0 20" fill="none" stroke="#7FB2E6" stroke-width="1.25" stroke-linecap="round"/>' +
        '<ellipse cx="11.8" cy="11.2" rx="2.6" ry="1.7" fill="#E7F3FF" opacity=".85" transform="rotate(-26 11.8 11.2)"/>' +
        '<path d="M24.6 22.2c3 1.4 3.8 3.6 2.2 5.6" fill="none" stroke="#A8CFF5" stroke-width="2.1" stroke-linecap="round"/>' +
      '</svg>',

    scratcher:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<ellipse cx="16" cy="28" rx="10.6" ry="2.1" fill="#D9A876" opacity=".16"/>' +
        '<path d="M6.2 26.2 11.4 8.2a2 2 0 0 1 2-1.4h5.2a2 2 0 0 1 2 1.4l5.2 18Z" fill="#E3B77F"/>' +
        '<path d="M9.2 26.2 13.4 9.4h5.2l4.2 16.8Z" fill="#F6D9AE"/>' +
        '<path d="M12 13h8M11.4 16.4h9.2M10.8 19.8h10.4M10.2 23.2h11.6" fill="none" stroke="#D7AC74" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>' +
        '<path d="M23.4 16.4h2.8v2" fill="none" stroke="#B99C7F" stroke-width=".9"/>' +
        '<circle cx="24.8" cy="21.4" r="3.2" fill="#9CC9F2"/>' +
        '<circle cx="23.8" cy="20.4" r=".9" fill="#E7F3FF" opacity=".9"/>' +
      '</svg>',

    bed:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<ellipse cx="16" cy="26.4" rx="12.6" ry="3.8" fill="#D9A876" opacity=".16"/>' +
        '<ellipse cx="16" cy="23" rx="12.6" ry="5.4" fill="#F6C08A"/>' +
        '<ellipse cx="16" cy="21" rx="10.4" ry="4.2" fill="#FFE4C4"/>' +
        '<ellipse cx="16" cy="20.2" rx="7.2" ry="3" fill="#FFF3E2"/>' +
        '<circle cx="16" cy="15" r="4.6" fill="#F6B86E"/>' +
        '<path d="M12.2 11.4 11.4 8l3.2 1.6M19.8 11.4 20.6 8l-3.2 1.6" fill="#F6B86E"/>' +
        '<path d="M12.4 9.4 12 7.7l1.7.9M19.6 9.4l.4-1.7-1.7.9" fill="#F6A3A3"/>' +
        '<ellipse cx="14.4" cy="14.8" rx=".8" ry="1.05" fill="#4B3527"/>' +
        '<ellipse cx="17.6" cy="14.8" rx=".8" ry="1.05" fill="#4B3527"/>' +
        '<path d="M15.2 17q.8.7 1.6 0" fill="none" stroke="#E98B8B" stroke-width=".9" stroke-linecap="round"/>' +
        '<path d="M7.2 21.4c2.4-1 4.6-1.2 6.4-.8M24.8 21.4c-2.4-1-4.6-1.2-6.4-.8" fill="none" stroke="#EBAE74" stroke-width="1" stroke-linecap="round" opacity=".8"/>' +
      '</svg>',

    catOrange:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="17.4" r="9.6" fill="#F8BE74"/>' +
        '<path d="M7.6 11.8 6.4 5.2l5.6 3.4M24.4 11.8 25.6 5.2l-5.6 3.4" fill="#F8BE74"/>' +
        '<path d="M8.9 10.4 8.2 7.2l2.6 1.6M23.1 10.4l.7-3.2-2.6 1.6" fill="#F6A3A3"/>' +
        '<path d="M13.2 6.6c.7-1 1.6-1 2.2-.2M17.4 6.4c.7-.9 1.6-.8 2.2.2" fill="none" stroke="#E9A15B" stroke-width="1.2" stroke-linecap="round"/>' +
        '<ellipse cx="12.8" cy="16.8" rx="1.2" ry="1.55" fill="#4B3527"/>' +
        '<ellipse cx="19.2" cy="16.8" rx="1.2" ry="1.55" fill="#4B3527"/>' +
        '<circle cx="13.2" cy="16.2" r=".42" fill="#FFF8EE"/>' +
        '<circle cx="19.6" cy="16.2" r=".42" fill="#FFF8EE"/>' +
        '<circle cx="10.2" cy="19.8" r="1.5" fill="#F6A3A3" opacity=".4"/>' +
        '<circle cx="21.8" cy="19.8" r="1.5" fill="#F6A3A3" opacity=".4"/>' +
        '<ellipse cx="16" cy="19.8" rx="3.4" ry="2.4" fill="#FFF7E9"/>' +
        '<path d="M15 19q1-.7 2 0-.6 1.3-1 1.3-.4 0-1-1.3Z" fill="#E98B8B"/>' +
        '<path d="M16 20.3q0 1-1.3 1M16 20.3q0 1 1.3 1" fill="none" stroke="#8A5C43" stroke-width=".75" stroke-linecap="round"/>' +
      '</svg>',

    catBlack:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="17.4" r="9.6" fill="#635C6E"/>' +
        '<path d="M7.6 11.8 6.4 5.2l5.6 3.4M24.4 11.8 25.6 5.2l-5.6 3.4" fill="#635C6E"/>' +
        '<path d="M8.9 10.4 8.2 7.2l2.6 1.6M23.1 10.4l.7-3.2-2.6 1.6" fill="#C98B9A"/>' +
        '<path d="M10.6 9.4c2.2-.8 3.4-.8 4.2-.2" fill="none" stroke="#7E7688" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>' +
        '<ellipse cx="12.8" cy="16.6" rx="1.5" ry="1.8" fill="#F6C453"/>' +
        '<ellipse cx="19.2" cy="16.6" rx="1.5" ry="1.8" fill="#F6C453"/>' +
        '<ellipse cx="12.8" cy="16.6" rx=".55" ry="1.5" fill="#332C36"/>' +
        '<ellipse cx="19.2" cy="16.6" rx=".55" ry="1.5" fill="#332C36"/>' +
        '<ellipse cx="16" cy="19.8" rx="3.4" ry="2.4" fill="#8A8296"/>' +
        '<path d="M15 19q1-.7 2 0-.6 1.3-1 1.3-.4 0-1-1.3Z" fill="#E98B8B"/>' +
        '<path d="M16 20.3q0 1-1.3 1M16 20.3q0 1 1.3 1" fill="none" stroke="#4A4452" stroke-width=".75" stroke-linecap="round"/>' +
        '<path d="M11.4 9.8c1.4-1.2 2.6-1.6 3.6-1.4" fill="none" stroke="#8C8498" stroke-width="1.1" stroke-linecap="round" opacity=".9"/>' +
      '</svg>',

    catCream:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="17.4" r="9.6" fill="#FFF1DC"/>' +
        '<path d="M7.6 11.8 6.4 5.2l5.6 3.4M24.4 11.8 25.6 5.2l-5.6 3.4" fill="#FFF1DC"/>' +
        '<path d="M8.9 10.4 8.2 7.2l2.6 1.6M23.1 10.4l.7-3.2-2.6 1.6" fill="#F6B0A6"/>' +
        '<ellipse cx="20.6" cy="13.2" rx="2.7" ry="3.3" fill="#F3C98B" transform="rotate(24 20.6 13.2)"/>' +
        '<ellipse cx="11.2" cy="21.4" rx="2.2" ry="2.6" fill="#F3C98B" opacity=".8" transform="rotate(-18 11.2 21.4)"/>' +
        '<ellipse cx="12.8" cy="16.8" rx="1.2" ry="1.55" fill="#4B3527"/>' +
        '<ellipse cx="19.2" cy="16.8" rx="1.2" ry="1.55" fill="#4B3527"/>' +
        '<circle cx="13.2" cy="16.2" r=".42" fill="#FFF8EE"/>' +
        '<circle cx="19.6" cy="16.2" r=".42" fill="#FFF8EE"/>' +
        '<circle cx="10.2" cy="19.8" r="1.5" fill="#F6A3A3" opacity=".42"/>' +
        '<circle cx="21.8" cy="19.8" r="1.5" fill="#F6A3A3" opacity=".42"/>' +
        '<ellipse cx="16" cy="19.8" rx="3.2" ry="2.2" fill="#FFF9F0"/>' +
        '<path d="M15 19q1-.7 2 0-.6 1.3-1 1.3-.4 0-1-1.3Z" fill="#E98B8B"/>' +
        '<path d="M16 20.3q0 1-1.3 1M16 20.3q0 1 1.3 1" fill="none" stroke="#A98C70" stroke-width=".75" stroke-linecap="round"/>' +
      '</svg>',

    catGold:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<circle cx="16" cy="17.4" r="9.6" fill="#F2C15B"/>' +
        '<path d="M7.6 11.8 6.4 5.2l5.6 3.4M24.4 11.8 25.6 5.2l-5.6 3.4" fill="#F2C15B"/>' +
        '<path d="M8.9 10.4 8.2 7.2l2.6 1.6M23.1 10.4l.7-3.2-2.6 1.6" fill="#F0A9A0"/>' +
        '<path d="M13.4 8.4q.9-1.2 2-.2M17.2 8.2q.9-1.1 2 .1" fill="none" stroke="#D9A034" stroke-width="1.2" stroke-linecap="round"/>' +
        '<ellipse cx="12.8" cy="16.6" rx="1.2" ry="1.55" fill="#4B3527"/>' +
        '<ellipse cx="19.2" cy="16.6" rx="1.2" ry="1.55" fill="#4B3527"/>' +
        '<circle cx="13.2" cy="16" r=".42" fill="#FFF8EE"/>' +
        '<circle cx="19.6" cy="16" r=".42" fill="#FFF8EE"/>' +
        '<circle cx="10.2" cy="19.8" r="1.5" fill="#F6A3A3" opacity=".4"/>' +
        '<circle cx="21.8" cy="19.8" r="1.5" fill="#F6A3A3" opacity=".4"/>' +
        '<ellipse cx="16" cy="19.6" rx="3.6" ry="2.5" fill="#FFF6E4"/>' +
        '<path d="M15 18.8q1-.7 2 0-.6 1.3-1 1.3-.4 0-1-1.3Z" fill="#E98B8B"/>' +
        '<path d="M16 20.1q0 1-1.3 1M16 20.1q0 1 1.3 1" fill="none" stroke="#9A7440" stroke-width=".75" stroke-linecap="round"/>' +
        '<path d="M16 4.4l.7 1.6 1.7.2-1.3 1.2.4 1.7-1.5-.9-1.5.9.4-1.7-1.3-1.2 1.7-.2Z" fill="#FFF3C8" opacity=".9"/>' +
      '</svg>',

    foodBowl:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<ellipse cx="16" cy="27" rx="9.6" ry="2" fill="#D9A876" opacity=".16"/>' +
        '<path d="M5.6 15.8h20.8l-1.8 7a4 4 0 0 1-3.9 3H11.3a4 4 0 0 1-3.9-3Z" fill="#F08C7A"/>' +
        '<path d="M7.4 15.8h17.2l-1.2 4.8H8.6Z" fill="#FFD9C6" opacity=".55"/>' +
        '<ellipse cx="16" cy="15.4" rx="9.2" ry="3.2" fill="#B96B4E"/>' +
        '<circle cx="12.4" cy="14.6" r="1.7" fill="#8A5A34"/>' +
        '<circle cx="16.6" cy="14" r="1.8" fill="#A06B3E"/>' +
        '<circle cx="20.2" cy="15" r="1.6" fill="#8A5A34"/>' +
        '<circle cx="14.4" cy="16.4" r="1.5" fill="#A06B3E"/>' +
      '</svg>',

    medicine:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<ellipse cx="16" cy="27.6" rx="8.4" ry="1.8" fill="#D9A876" opacity=".16"/>' +
        '<rect x="11.2" y="4.4" width="9.6" height="4" rx="2" fill="#8FD3B4"/>' +
        '<rect x="8.8" y="8.2" width="14.4" height="18.6" rx="4.4" fill="#FFF7EA" stroke="#EFD7B7" stroke-width="1"/>' +
        '<rect x="8.8" y="12.8" width="14.4" height="3.6" fill="#A8D8C4" opacity=".65"/>' +
        '<path d="M16 17.2v8M12 21.2h8" fill="none" stroke="#F08C7A" stroke-width="2.2" stroke-linecap="round"/>' +
        '<circle cx="11.4" cy="10.6" r=".8" fill="#FFE7D6"/>' +
      '</svg>',

    toyBall:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<ellipse cx="16" cy="27.2" rx="9" ry="1.9" fill="#D9A876" opacity=".16"/>' +
        '<circle cx="16" cy="16.6" r="10.4" fill="#F6C453"/>' +
        '<circle cx="16" cy="16.6" r="10.4" fill="none" stroke="#E2A82F" stroke-width="1"/>' +
        '<circle cx="16" cy="16.6" r="7.4" fill="#FFE29B"/>' +
        '<ellipse cx="16" cy="19" rx="3.2" ry="2.6" fill="#D89A25"/>' +
        '<circle cx="11.4" cy="14.4" r="1.5" fill="#D89A25"/>' +
        '<circle cx="14.4" cy="12.2" r="1.5" fill="#D89A25"/>' +
        '<circle cx="17.6" cy="12.2" r="1.5" fill="#D89A25"/>' +
        '<circle cx="20.6" cy="14.4" r="1.5" fill="#D89A25"/>' +
        '<ellipse cx="12.2" cy="20.2" rx="2.2" ry="1.2" fill="#FFF3C8" opacity=".75" transform="rotate(-30 12.2 20.2)"/>' +
      '</svg>',

    dress:
      '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<path d="M16 8.8V7.4a1.9 1.9 0 1 1 1.9 1.9" fill="none" stroke="#C2A88D" stroke-width="1.3" stroke-linecap="round"/>' +
        '<path d="M16 9.2 9.4 13.4h13.2Z" fill="none" stroke="#C2A88D" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="M11.8 13.4h8.4l-1.4 2.6 4.2 12.2H9l4.2-12.2Z" fill="#F4A9C4"/>' +
        '<path d="M12.6 13.4h6.8l-.9 2.2h-5Z" fill="#FFD0E1"/>' +
        '<path d="M16 15.8v12.2" fill="none" stroke="#E58EAE" stroke-width="1" opacity=".8"/>' +
        '<circle cx="12.5" cy="19.6" r=".75" fill="#FFF7EA"/>' +
        '<circle cx="19.5" cy="22.6" r=".75" fill="#FFF7EA"/>' +
      '</svg>'
  };

  function get(name) {
    return ICONS[name] || '';
  }

  function mount(root) {
    if (!root || !root.querySelectorAll) return;
    const nodes = root.querySelectorAll('[data-icon]');
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const name = node.getAttribute('data-icon');
      if (ICONS[name]) node.innerHTML = ICONS[name];
    }
  }

  global.Icons = {
    get: get,
    mount: mount,
    names: Object.keys(ICONS)
  };
})(window);
