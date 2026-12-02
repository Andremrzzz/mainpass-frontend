import { request } from './api';

/* -------------------------------------------------------------------------- */
/*  Driver HTTP do Convidado (API real, dados do MySQL)                       */
/*    GET  /api/convidado/perfil | /qrcodes | /entradas                       */
/*    GET/POST /api/convidado/mensagens, PUT /api/convidado/mensagens/lidas   */
/*  Chat: só existe com morador vinculado (vínculo oficial ou convite ativo). */
/*  Sem morador, a lista vem vazia e o envio retorna 409 SEM_MORADOR.         */
/* -------------------------------------------------------------------------- */

const POLL_MS = 5000;
const PREFS_KEY = 'mainpass.convidado.prefs';
const DEFAULT_PREFS = { somNotificacao: true, avisoVisual: true, ocultarDadosSensiveis: false };

const readPrefs = () => {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') };
  } catch {
    return { ...DEFAULT_PREFS };
  }
};

const ms = (iso) => (iso ? new Date(iso).getTime() : null);

const toQr = (c) => ({
  id: String(c.conviteId),
  token: c.token ?? '',
  ambiente: c.ambienteNome || 'Todos os ambientes', // convite sem ambiente vale em qualquer um
  local: '',
  validFrom: ms(c.dataInicio),
  validUntil: ms(c.dataFim),
  usos: c.usos ?? 0,
  usosMax: c.usosMax ?? 1,
  aprovacao: c.status === 'PENDENTE_APROVACAO' ? 'pendente' : c.status === 'RECUSADO' ? 'recusado' : undefined,
  canceladoEm: c.status === 'CANCELADO' ? Date.now() : undefined,
});

const toEntrada = (e) => {
  const ok = e.resultado === 'AUTORIZADO';
  const expirada = !ok && /EXPIR/i.test(e.motivoRecusa || '');
  return {
    id: String(e.id),
    timestamp: ms(e.dataHora),
    ambiente: e.ambienteNome || 'Portaria',
    status: ok ? 'autorizada' : expirada ? 'expirada' : 'negada',
    motivo: ok ? '' : String(e.motivoRecusa || '').replace(/_/g, ' ').toLowerCase(),
    codigo: '',
  };
};

export const getConvidado = async () => {
  const [p, qrs, entradas] = await Promise.all([
    request('/api/convidado/perfil'),
    request('/api/convidado/qrcodes'),
    request('/api/convidado/entradas'),
  ]);
  const list = (d) => (Array.isArray(d) ? d : d?.content ?? []);
  return {
    perfil: {
      nome: p.nome,
      email: p.email,
      telefone: p.telefone || '',
      tipoDocumento: p.tipoDocumento || 'CPF',
      documento: p.documento || '',
      anfitriao: p.anfitriao || null,
      convite: p.convite ? { motivo: p.convite.observacao, inicio: ms(p.convite.inicio), fim: ms(p.convite.fim) } : null,
      preferencias: readPrefs(),
    },
    qrcodes: list(qrs).map(toQr),
    entradas: list(entradas).map(toEntrada),
  };
};

export const updatePreferencias = async (patch) => {
  const next = { ...readPrefs(), ...patch };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    /* sem storage: vale só nesta sessão */
  }
  return next;
};

const toMsg = (m) => ({ id: m.id, from: m.from, text: m.text, ts: ms(m.ts), status: m.lida ? 'read' : 'delivered', lida: m.from === 'guest' ? true : !!m.lida });

export const listMensagens = async () => {
  const d = await request('/api/convidado/mensagens');
  return (Array.isArray(d) ? d : []).map(toMsg);
};

export const enviarMensagem = async (text) =>
  toMsg(await request('/api/convidado/mensagens', { method: 'POST', body: { texto: text } }));

export const marcarMensagensLidas = () => request('/api/convidado/mensagens/lidas', { method: 'PUT' }).catch(() => {});

export const subscribeMensagens = (cb) => {
  const timer = setInterval(() => {
    listMensagens().then(cb, () => {});
  }, POLL_MS);
  return () => clearInterval(timer);
};

/* --------------------------- Pedidos ao morador --------------------------- */
// Renovação de um convite existente: POST /api/convidado/convites/{id}/solicitar-renovacao
// (grava a solicitação no MySQL, na fila "Solicitações de Acesso" do morador responsável)
export const solicitarRenovacao = (conviteId, { motivo, novaDataFim } = {}) =>
  request(`/api/convidado/convites/${conviteId}/solicitar-renovacao`, {
    method: 'POST',
    body: { ...(motivo ? { motivo } : {}), ...(novaDataFim ? { novaDataFim: new Date(novaDataFim).toISOString() } : {}) },
  });

// Sem convite anterior: novo pedido de acesso ao anfitrião vinculado: POST /api/convidado/solicitacoes
export const solicitarAcesso = ({ moradorId, dataInicio, dataFim, motivo }) =>
  request('/api/convidado/solicitacoes', {
    method: 'POST',
    body: {
      moradorId: Number(moradorId),
      dataInicio: new Date(dataInicio).toISOString(),
      dataFim: new Date(dataFim).toISOString(),
      ...(motivo ? { motivo } : {}),
    },
  });
