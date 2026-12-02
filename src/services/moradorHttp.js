import { request } from './api';

/* -------------------------------------------------------------------------- */
/*  Painel do MORADOR (API REST). O morador é sempre o dono do token.         */
/*    GET  /api/morador/solicitacoes[?status=]   fila de pedidos dos convidados */
/*    GET  /api/morador/solicitacoes/contagem    { pendentes }  (badge)         */
/*    POST /api/morador/solicitacoes/{id}/aprovar  { ambienteId?, dataInicio?,  */
/*         dataFim?, usosMax?, usosAdicionais? }   (edita antes de aprovar)     */
/*    POST /api/morador/solicitacoes/{id}/recusar  { motivo? }                  */
/*    POST /api/morador/convites   emissão direta para convidado oficial        */
/*    GET  /api/morador/historico?page=&size=                                   */
/* -------------------------------------------------------------------------- */

const toMs = (v) => {
  const t = v == null ? NaN : Date.parse(v);
  return Number.isNaN(t) ? null : t;
};
const iso = (ms) => (Number.isFinite(ms) ? new Date(ms).toISOString() : undefined);

const toRequest = (s) => ({
  id: s.id,
  type: s.tipo === 'RENOVACAO' ? 'renovacao' : 'acesso',
  status: String(s.status).toLowerCase(), // pendente | aprovada | recusada
  guest: { id: s.convidadoId, name: s.convidadoNome ?? '', email: s.convidadoEmail ?? '', phone: s.convidadoTelefone ?? '' },
  conviteId: s.conviteId ?? null,
  ambienteId: s.ambienteId ?? null,
  ambiente: s.ambienteNome ?? '',
  from: toMs(s.dataInicio),
  until: toMs(s.dataFim),
  motivo: s.motivo ?? '',
  motivoRecusa: s.motivoRecusa ?? '',
  createdAt: toMs(s.criadoEm),
  decidedAt: toMs(s.decididoEm),
});

export async function listSolicitacoes(status) {
  const q = status ? `?status=${String(status).toUpperCase()}` : '';
  const data = await request(`/api/morador/solicitacoes${q}`);
  return (Array.isArray(data) ? data : []).map(toRequest);
}

export async function countSolicitacoesPendentes() {
  const data = await request('/api/morador/solicitacoes/contagem');
  return Number(data?.pendentes ?? 0);
}

export async function aprovarSolicitacao(id, { ambienteId, validFrom, validUntil, usosMax, usosAdicionais } = {}) {
  const body = {};
  if (ambienteId) body.ambienteId = Number(ambienteId);
  if (validFrom) body.dataInicio = iso(validFrom);
  if (validUntil) body.dataFim = iso(validUntil);
  if (usosMax) body.usosMax = Number(usosMax);
  if (usosAdicionais) body.usosAdicionais = Number(usosAdicionais);
  return toRequest(await request(`/api/morador/solicitacoes/${id}/aprovar`, { method: 'POST', body }));
}

export async function recusarSolicitacao(id, motivo) {
  return toRequest(await request(`/api/morador/solicitacoes/${id}/recusar`, {
    method: 'POST',
    body: motivo ? { motivo: String(motivo).trim() } : {},
  }));
}

/** guestId = convidadoId do convidado OFICIAL. O convite nasce pendente da portaria. */
export async function emitirConvite({ guestId, ambienteId, validFrom, validUntil, usosMax, observacao }) {
  const c = await request('/api/morador/convites', {
    method: 'POST',
    body: {
      convidadoId: Number(guestId),
      ambienteId: Number(ambienteId),
      dataInicio: iso(validFrom),
      dataFim: iso(validUntil),
      usosMax: usosMax ? Number(usosMax) : undefined,
      observacao: observacao ? String(observacao).trim() : undefined,
    },
  });
  return { id: c.id, guestName: c.convidadoNome ?? '', status: c.status };
}

export async function listHistorico() {
  const page = await request('/api/morador/historico?size=50');
  return (page?.content ?? []).map((r) => ({
    id: r.id,
    at: toMs(r.dataHora),
    person: r.pessoa ?? '—',
    own: Boolean(r.propria),
    place: r.ambiente ?? '—',
    allowed: r.resultado === 'AUTORIZADO',
    reason: r.motivo ?? '',
  }));
}

/* ------------------------ Chat com convidados (MySQL) ---------------------- */
// GET/POST /api/morador/chat/{convidadoId}, PUT .../lidas. `from`: 'guest' = mensagem do próprio morador; 'host' = do convidado.
const toChatMsg = (m) => ({ id: m.id, mine: m.from === 'guest', text: m.text, ts: m.ts ? new Date(m.ts).getTime() : 0, lida: !!m.lida });

export async function listChat(convidadoId) {
  const d = await request(`/api/morador/chat/${convidadoId}`);
  return (Array.isArray(d) ? d : []).map(toChatMsg);
}

export async function sendChat(convidadoId, text) {
  return toChatMsg(await request(`/api/morador/chat/${convidadoId}`, { method: 'POST', body: { texto: text } }));
}

export const markChatRead = (convidadoId) =>
  request(`/api/morador/chat/${convidadoId}/lidas`, { method: 'PUT' }).catch(() => {});

/* ------------------------- Chamados / Suporte (MySQL) ---------------------- */
// Mesma tabela/endpoints da aba "Chamados / Suporte" da portaria:
//   POST /api/chamados {assunto, mensagem}   GET /api/chamados/meus
const toChamado = (c) => ({
  id: c.id,
  assunto: c.assunto,
  mensagem: c.mensagem,
  status: String(c.status).toUpperCase() === 'RESOLVIDO' ? 'resolvido' : 'aberto',
  criadoEm: c.criadoEm ? new Date(c.criadoEm).getTime() : 0,
  resolvidoEm: c.resolvidoEm ? new Date(c.resolvidoEm).getTime() : null,
});

export async function listMeusChamados() {
  const d = await request('/api/chamados/meus');
  return (Array.isArray(d) ? d : []).map(toChamado);
}

export async function abrirChamado({ assunto, mensagem }) {
  return toChamado(await request('/api/chamados', { method: 'POST', body: { assunto, mensagem } }));
}
