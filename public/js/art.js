// Original line illustrations, used until real product photos are added.
(function () {
  const S = 'fill="none" stroke="#17181a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"';
  const A = "#c4824f", B = "#4a4c52", W = "#fff";

  const shapes = {
    cable: `<circle cx="60" cy="62" r="38" ${S}/><circle cx="60" cy="62" r="28" fill="none" stroke="${B}" stroke-width="9"/><circle cx="60" cy="62" r="17" ${S}/><path d="M88 88c8 8 14 10 22 8" ${S}/><path d="M108 93l9 2" stroke="${A}" stroke-width="7" stroke-linecap="round"/>`,
    switch: `<rect x="28" y="18" width="64" height="84" rx="10" fill="${W}"/><rect x="28" y="18" width="64" height="84" rx="10" ${S}/><rect x="44" y="34" width="32" height="52" rx="6" ${S}/><path d="M45 60h30" ${S}/><circle cx="60" cy="47" r="4" fill="${A}"/>`,
    socket: `<rect x="22" y="22" width="76" height="76" rx="12" fill="${W}"/><rect x="22" y="22" width="76" height="76" rx="12" ${S}/><circle cx="60" cy="60" r="25" ${S}/><circle cx="60" cy="48" r="4.5" fill="${B}"/><circle cx="49" cy="68" r="4" fill="${B}"/><circle cx="71" cy="68" r="4" fill="${B}"/>`,
    fan: `<g class="spin"><path d="M60 60C52 38 56 16 70 18s8 30-10 42z" fill="${B}"/><path d="M60 60c23-4 43 6 39 19s-32 2-39-19z" fill="${B}"/><path d="M60 60C45 78 25 87 18 75s20-24 42-15z" fill="${B}"/></g><circle cx="60" cy="60" r="12" fill="${A}"/><circle cx="60" cy="60" r="12" ${S}/>`,
    bulb: `<circle cx="60" cy="50" r="28" fill="${A}" opacity=".35"/><path d="M60 20c-18 0-30 13-30 29 0 12 8 18 12 24 2 3 3 6 3 9h30c0-3 1-6 3-9 4-6 12-12 12-24 0-16-12-29-30-29z" ${S}/><path d="M47 92h26M50 102h20" ${S}/><path d="M50 50l10 12 10-12M60 62v20" ${S}/>`,
    panel: `<rect x="18" y="40" width="84" height="34" rx="17" fill="${A}" opacity=".35"/><rect x="18" y="40" width="84" height="34" rx="17" ${S}/><path d="M30 57h60" stroke="${A}" stroke-width="8" stroke-linecap="round"/><path d="M36 88l-5 12M60 88v14M84 88l5 12" ${S}/>`,
    mcb: `<rect x="38" y="16" width="44" height="88" rx="6" fill="${W}"/><rect x="38" y="16" width="44" height="88" rx="6" ${S}/><path d="M38 38h44M38 82h44" ${S}/><rect x="50" y="48" width="20" height="24" rx="4" fill="${B}"/><circle cx="60" cy="27" r="3.5" fill="${A}"/><circle cx="60" cy="93" r="3.5" fill="${A}"/>`,
    box: `<rect x="14" y="28" width="92" height="64" rx="8" fill="${W}"/><rect x="14" y="28" width="92" height="64" rx="8" ${S}/><path d="M26 45v30M40 45v30M54 45v30M68 45v30" stroke="${B}" stroke-width="8"/><path d="M85 48v24" stroke="${A}" stroke-width="8" stroke-linecap="round"/>`,
    heater: `<rect x="34" y="14" width="52" height="78" rx="22" fill="${W}"/><rect x="34" y="14" width="52" height="78" rx="22" ${S}/><circle cx="60" cy="68" r="9" fill="${A}"/><path d="M48 92v14M72 92v14M48 34h24" ${S}/>`,
    kettle: `<path d="M38 36h40l8 58H30z" fill="${W}"/><path d="M38 36h40l8 58H30zM38 36l-14-8M80 46c22 2 22 32 3 34M44 28h28M30 102h56" ${S}/><path d="M44 78h28" stroke="${A}" stroke-width="7" stroke-linecap="round"/>`,
    mixer: `<path d="M42 18h36l-5 44H47z" fill="${A}" opacity=".35"/><path d="M42 18h36l-5 44H47zM38 102h44l-7-40H45zM78 28c12 2 12 18-3 22" ${S}/><circle cx="60" cy="83" r="7" fill="${B}"/>`,
    iron: `<path d="M16 82c4-24 22-38 48-38h28l12 38z" fill="${W}"/><path d="M16 82c4-24 22-38 48-38h28l12 38zM16 94h88M52 44c0-16 34-18 40 0" ${S}/><circle cx="70" cy="64" r="7" fill="${A}"/>`
  };

  window.art = (type) =>
    `<svg class="art art-${type}" viewBox="0 0 120 120" aria-hidden="true">${shapes[type] || shapes.bulb}</svg>`;

  const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  window.icons = {
    cart: ic('<path d="M3 4h2l2.4 11h10.8L21 7H6"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>'),
    heart: ic('<path d="M12 20s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.4C20 15.3 12 20 12 20z"/>'),
    menu: ic('<path d="M4 7h16M4 12h16M4 17h10"/>'),
    x: ic('<path d="M6 6l12 12M18 6 6 18"/>'),
    truck: ic('<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>'),
    shield: ic('<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z"/><path d="m9 12 2 2 4-4"/>'),
    wrench: ic('<path d="M14.5 6a4 4 0 0 0-5 5L4 16.5 7.500 20l5.500-5.500a4 4 0 0 0 5-5L15 12l-3-3z"/>'),
    doc: ic('<path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"/>'),
    chat: ic('<path d="M4 5h16v11H9l-5 4z"/>')
  };
})();
