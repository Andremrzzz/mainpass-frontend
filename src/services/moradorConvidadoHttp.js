import { request } from './api';

/* -------------------------------------------------------------------------- */
/*  Convidados oficiais do MORADOR (API REST)                                 */
/*    GET  /api/morador/convidados   lista os convidados vinculados           */
/*    POST /api/morador/convidados   { email, cpf, telefone } -> 201          */
/*                                                                            */
/*  O morador NUNCA é enviado: o back end o obtém do token.                   */
/*  Erros: 400 CPF_INVALIDO/TELEFONE_INVALIDO, 409 CONVIDADO_JA_VINCULADO,    */
/*  DADOS_DIVERGENTES, USUARIO_NAO_CONVIDADO (mensagem pronta em `mensagem`). */
/* -------------------------------------------------------------------------- */

const digits = (v) => String(v ?? '').replace(/\D/g, '');
const toMs = (v) => {
  const t = v == null ? NaN : typeof v === 'number' ? v * (v < 1e11 ? 1000 : 1) : Date.parse(v);
  return Number.isNaN(t) ? null : t;
};

const toGuest = (v) => ({
  id: v.vinculoId ?? v.convidadoId,
  guestId: v.convidadoId,
  name: v.nome ?? '',
  email: v.email ?? '',
  cpfFull: digits(v.cpfCompleto), // CPF completo, só do próprio morador (pré-preenche o convite)
  cpf: v.cpf ?? '', // já vem parcialmente oculto (***.123.456-**)
  phone: digits(v.telefone),
  linkedAt: toMs(v.vinculadoEm),
});

export async function listConvidadosOficiais() {
  const data = await request('/api/morador/convidados');
  return (Array.isArray(data) ? data : (data?.content ?? [])).map(toGuest);
}

export async function cadastrarConvidado({ email, cpf, phone }) {
  const data = await request('/api/morador/convidados', {
    method: 'POST',
    body: { email: String(email).trim().toLowerCase(), cpf: digits(cpf), telefone: digits(phone) },
  });
  return {
    guest: toGuest(data?.convidado ?? {}),
    accountCreated: Boolean(data?.contaCriada),
    temporaryPassword: data?.senhaProvisoria ?? null, // só na criação da conta, uma única vez
  };
}
