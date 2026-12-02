/* -------------------------------------------------------------------------- */
/*  Constantes de interface compartilhadas pelo dashboard                     */
/* -------------------------------------------------------------------------- */

// Anel de foco padrão (acessibilidade por teclado)
export const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-900';

// Menu lateral do MORADOR
export const MENU_ITEMS = [
  { key: 'passes', label: 'Meus Passes & Unidade', icon: 'fa-ticket' },
  { key: 'convidados', label: 'Meus Convidados', icon: 'fa-user-group' },
  { key: 'solicitacoes', label: 'Solicitações de Acesso', icon: 'fa-inbox' },
  { key: 'chat', label: 'Chat com Convidados', icon: 'fa-comments' },
  { key: 'historico', label: 'Histórico de Acessos', icon: 'fa-clock-rotate-left' },
  { key: 'suporte', label: 'Chamados / Suporte', icon: 'fa-headset' },
  { key: 'perfil', label: 'Dados do Perfil', icon: 'fa-user' },
];

// Menu do porteiro: o item "passes" vira "Histórico de Entradas" (mesma chave, outra tela)
// e "Histórico de Acessos" (mock pessoal do morador) não se aplica.
export const PORTEIRO_MENU_ITEMS = [
  { key: 'passes', label: 'Histórico de Entradas', icon: 'fa-clock-rotate-left' },
  { key: 'perfil', label: 'Dados do Perfil', icon: 'fa-user' },
  { key: 'ajuda', label: 'Regras & Ajuda', icon: 'fa-circle-question' },
];

// badges: { [key]: número } (ex.: { solicitacoes: 3 } mostra a contagem de pendências no item)
export const menuItemsFor = (isPorteiro, badges = {}) =>
  isPorteiro ? PORTEIRO_MENU_ITEMS : MENU_ITEMS.map((i) => (badges[i.key] > 0 ? { ...i, badge: badges[i.key] } : i));

// Seções do menu que já possuem tela; as demais exibem aviso de "em breve"
export const AVAILABLE_MENUS = ['passes', 'convidados', 'solicitacoes', 'chat', 'historico', 'suporte', 'perfil'];

// Aparência de cada status de passe
export const STATUS = {
  valido: {
    label: 'Válido',
    badge: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20',
    dot: 'bg-emerald-400',
    bar: 'bg-emerald-500',
  },
  pendente: {
    label: 'Aguardando portaria',
    badge: 'bg-amber-500/10 text-amber-400 ring-amber-500/20',
    dot: 'bg-amber-400',
    bar: 'bg-amber-500',
  },
  expirado: {
    label: 'Expirado',
    badge: 'bg-rose-500/10 text-rose-400 ring-rose-500/20',
    dot: 'bg-rose-400',
    bar: 'bg-rose-500/70',
  },
  recusado: {
    label: 'Recusado',
    badge: 'bg-rose-500/10 text-rose-400 ring-rose-500/20',
    dot: 'bg-rose-400',
    bar: 'bg-rose-500/70',
  },
  cancelado: {
    label: 'Cancelado',
    badge: 'bg-white/[0.04] text-slate-300 ring-white/[0.08]',
    dot: 'bg-slate-400',
    bar: 'bg-slate-500/70',
  },
  utilizado: {
    label: 'Utilizado',
    badge: 'bg-white/[0.04] text-slate-300 ring-white/[0.08]',
    dot: 'bg-slate-400',
    bar: 'bg-slate-500/70',
  },
};

// Abas de filtro da lista de passes
export const PASS_TABS = [
  { key: 'todos', label: 'Todos' },
  { key: 'valido', label: 'Válidos' },
  { key: 'pendente', label: 'Aguardando' },
  { key: 'recusado', label: 'Recusados' },
  { key: 'expirado', label: 'Expirados' },
];
