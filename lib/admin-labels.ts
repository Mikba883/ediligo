// Etichette condivise tra pagine (server) e componenti (client) dell'admin.
export const TAG_LABEL = { da_lavorare: "Da lavorare", da_ricontattare: "Da ricontattare", win: "Win", lost: "Lost" } as const;

const SOURCE_LABEL: Record<string, string> = {
  consulenza: "Consulenza",
  valuta: "Valutazione",
  "area-chat": "Chat area",
  "in-arrivo": "Pagina in arrivo",
};
export const sourceLabel = (s: string | null) => (s ? (SOURCE_LABEL[s] ?? s) : "—");
