// Ícones em SVG (traço), no lugar de emoji
const S = (p, extra='') => `<svg viewBox="0 0 24 24" width="${p||18}" height="${p||18}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px" ${extra}>`;
const ICONS = {
  jogar: (s)=>`${S(s)}<rect x="3" y="4" width="10" height="14" rx="2"/><path d="M9 7.5h4a2 2 0 0 1 2 2V19a2 2 0 0 0 2 2h1"/></svg>`,
  arena: (s)=>`${S(s)}<path d="M4 4l7 7-7 7"/><path d="M20 4l-7 7 7 7"/></svg>`,
  torneios: (s)=>`${S(s)}<path d="M7 4h10v4a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/><path d="M12 13v4M9 20h6"/></svg>`,
  ranking: (s)=>`${S(s)}<path d="M5 20V10M12 20V4M19 20v-7"/></svg>`,
  usuario: (s)=>`${S(s)}<circle cx="12" cy="8" r="3.4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`,
  legal: (s)=>`${S(s)}<path d="M12 4v16M6 8h12M6 8l-3 6h6L6 8zM18 8l-3 6h6l-3-6z"/></svg>`,
  folha: (s)=>`${S(s)}<path d="M5 19c0-8 6-13 14-13 0 8-5 14-13 14H5z"/><path d="M5 19c2-4 5-7 9-9"/></svg>`,
  gente: (s)=>`${S(s)}<circle cx="9" cy="9" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><path d="M16 6.5a3 3 0 0 1 0 5.5M18 19a5.5 5.5 0 0 0-3-5"/></svg>`,
  menu: (s)=>`${S(s)}<path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  maçã: (s)=>`${S(s)}<path d="M15 4c-1.2.2-2 1.4-2 2.6 0 .6.2 1.1.5 1.5 1.2-.2 2.1-1.4 2.1-2.6 0-.6-.2-1.1-.6-1.5z"/><path d="M12 8.5c-3 0-5 2.3-5 5.4 0 3.4 2.2 6.1 5 6.1s5-2.7 5-6.1c0-3.1-2-5.4-5-5.4z"/></svg>`,
  play: (s)=>`${S(s)}<path d="M6 4l12 8-12 8V4z"/></svg>`,
  truco: (s)=>`${S(s)}<rect x="4" y="3" width="11" height="16" rx="2"/><path d="M9.5 7.5l1.5 3-1.5 3-1.5-3 1.5-3z"/><path d="M17 6h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9"/></svg>`,
  mineiro: (s)=>`${S(s)}<rect x="4" y="3" width="11" height="16" rx="2"/><path d="M9.5 7c-1.6 1.6-1.6 4 0 5.6 1.6-1.6 1.6-4 0-5.6z"/><path d="M17 6h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9"/></svg>`,
  cacheta: (s)=>`${S(s)}<rect x="3" y="5" width="7" height="14" rx="1.6"/><rect x="14" y="5" width="7" height="14" rx="1.6"/><path d="M6.5 9h.01M6.5 12h.01M17.5 9h.01M17.5 15h.01"/></svg>`,
  domino: (s)=>`${S(s)}<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M12 6v12"/><circle cx="7.5" cy="10" r=".9" fill="currentColor"/><circle cx="7.5" cy="14" r=".9" fill="currentColor"/><circle cx="16.5" cy="12" r=".9" fill="currentColor"/></svg>`,
  fichas: (s)=>`${S(s)}<circle cx="9" cy="12" r="5"/><path d="M14 7.5a5 5 0 0 1 0 9"/><path d="M9 9.5v5M7 12h4"/></svg>`,
  voltar: (s)=>`${S(s)}<path d="M14 6l-6 6 6 6"/></svg>`,
  trofeu: (s)=>`${S(s)}<path d="M7 4h10v4a5 5 0 0 1-10 0V4z"/><path d="M12 13v4M9 20h6"/></svg>`
};
export function icone(nome, size=18){
  const f = ICONS[nome] || ICONS.jogar;
  return f(size);
}
