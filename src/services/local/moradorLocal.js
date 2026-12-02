import { getSession } from '../../auth';
import { ApiError } from '../api';
import { onlyDigits } from '../../utils/masks';
import { LOCAL_AMBIENTES, ambienteNome } from './inviteModel';
import { createConvite } from './conviteLocal';
import { findOfficialGuest } from './moradorConvidadoLocal';
import { latency, read } from './localDb';

/* -------------------------------------------------------------------------- */
/*  Painel do MORADOR (localStorage). Mesmas regras da API:                   */
/*  só vê/decide as solicitações dos SEUS convidados; decisão única;          */
/*  aprovar um acesso gera um convite que segue para a fila da portaria.      */
/* -------------------------------------------------------------------------- */

const KEY = 'mainpass.mock.solicitacoes'; // { seq, seeded: { [email]: true }, items: [...] }
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

const load = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    return v && Array.isArray(v.items) ? v : { seq: 0, seeded: {}, items: [] };
  } catch {
    return { seq: 0, seeded: {}, items: [] };
  }
};
const save = (store) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    throw new ApiError(500, 'Não foi possível salvar neste navegador.');
  }
};
const me = () => String(getSession()?.user?.email ?? '').toLowerCase();

/** Demonstração: o morador de teste (Carlos) já recebe dois pedidos da convidada Fernanda. */
const seedFor = (store, email) => {
  if (store.seeded[email] || email !== 'carlos.lima@email.com') return;
  store.seeded[email] = true;
  const now = Date.now();
  const base = { moradorEmail: email, status: 'pendente', guest: { id: 'fernanda@email.com', name: 'Fernanda Prado', email: 'fernanda@email.com', phone: '11987650001', cpf: '16899535009' } };
  store.items.push(
    { ...base, id: (store.seq += 1), type: 'acesso', ambienteId: 2, ambiente: ambienteNome(2), from: now + 2 * DAY, until: now + 2 * DAY + 6 * HOUR, motivo: 'Visita para o almoço de domingo.', createdAt: now - 2 * HOUR },
    { ...base, id: (store.seq += 1), type: 'renovacao', ambienteId: 1, ambiente: ambienteNome(1), from: now - DAY, until: now + 3 * DAY, motivo: 'Preciso de mais tempo para ajudar na mudança.', createdAt: now - 30 * 60 * 1000 }
  );
};

const view = ({ moradorEmail, ...s }) => ({ ...s, guest: { id: s.guest.id, name: s.guest.name, email: s.guest.email, phone: s.guest.phone } });

export async function listSolicitacoes(status) {
  await latency();
  const store = load();
  seedFor(store, me());
  save(store);
  return store.items
    .filter((s) => s.moradorEmail === me() && (!status || s.status === String(status).toLowerCase()))
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(view);
}

export async function countSolicitacoesPendentes() {
  const list = await listSolicitacoes('pendente');
  return list.length;
}

const pending = (store, id) => {
  const s = store.items.find((i) => i.id === Number(id));
  if (!s || s.moradorEmail !== me()) throw new ApiError(404, 'Solicitação não encontrada.'); // de outro morador = inexistente
  if (s.status !== 'pendente') throw new ApiError(409, 'Esta solicitação já foi respondida.');
  return s;
};

export async function aprovarSolicitacao(id, { ambienteId, validFrom, validUntil, usosMax } = {}) {
  await latency(250);
  const store = load();
  const s = pending(store, id);
  const now = Date.now();

  if (s.type === 'acesso') {
    const until = Number(validUntil ?? s.until);
    let from = Number(validFrom ?? s.from);
    if (!Number.isFinite(from) || from < now) from = now; // pedido antigo: começa na aprovação
    const guest = s.guest;
    const link = findOfficialGuest(guest.id);
    // Cria o convite (nasce pendente da portaria; o QR só sai quando ela aprovar)
    const convite = await createConvite({
      guestName: guest.name,
      guestCpf: link?.cpfRaw ?? guest.cpf,
      guestEmail: guest.email,
      guestPhone: onlyDigits(guest.phone),
      ambienteId: Number(ambienteId ?? s.ambienteId),
      validFrom: from,
      validUntil: until,
      usosMax: Number(usosMax) || 1,
      observacao: s.motivo,
    });
    s.conviteGeradoId = convite.id;
    s.ambienteId = Number(ambienteId ?? s.ambienteId);
    s.ambiente = ambienteNome(s.ambienteId);
    s.from = from;
    s.until = until;
  } else {
    const until = Number(validUntil ?? s.until);
    if (!Number.isFinite(until) || until <= now) throw new ApiError(400, 'Informe uma validade futura para a renovação.');
    s.until = until;
  }
  s.status = 'aprovada';
  s.decidedAt = now;
  save(store);
  return view(s);
}

export async function recusarSolicitacao(id, motivo) {
  await latency(200);
  const store = load();
  const s = pending(store, id);
  s.status = 'recusada';
  s.motivoRecusa = String(motivo ?? '').trim().slice(0, 255);
  s.decidedAt = Date.now();
  save(store);
  return view(s);
}

/** Emissão direta para um convidado OFICIAL do morador. */
export async function emitirConvite({ guestId, ambienteId, validFrom, validUntil, usosMax, observacao }) {
  const link = findOfficialGuest(guestId);
  if (!link) throw new ApiError(409, 'Este convidado não está na sua lista de convidados oficiais.');
  const c = await createConvite({
    guestName: link.name,
    guestCpf: link.cpfRaw,
    guestEmail: link.email,
    guestPhone: link.phone,
    ambienteId: ambienteId ? Number(ambienteId) : null,
    validFrom: validFrom ?? null,
    validUntil,
    usosMax: Number(usosMax) || 1,
    observacao,
  });
  return { id: c.id, guestName: link.name, status: 'PENDENTE_APROVACAO' };
}

/** Entradas do próprio morador + de visitantes que ele recebeu (logs locais da portaria). */
export async function listHistorico() {
  await latency();
  const user = getSession()?.user ?? {};
  const name = String(user.name ?? '').trim().toLowerCase();
  return read((db) =>
    db.accessLogs
      .filter((l) => l.direction === 'entrada' && (String(l.host ?? '').toLowerCase() === name || String(l.personName ?? '').toLowerCase() === name))
      .slice(0, 50)
      .map((l) => ({
        id: l.id,
        at: l.timestamp,
        person: l.personName,
        own: String(l.personName ?? '').toLowerCase() === name,
        place: l.unit || 'Portaria Principal',
        allowed: l.status === 'permitido',
        reason: l.reason || '',
      }))
  );
}
