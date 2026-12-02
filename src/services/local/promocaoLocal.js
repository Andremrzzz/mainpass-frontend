import { getLocalAccount, getRoleOverride, setRoleOverride } from '../../auth';
import { ApiError } from '../api';
import { latency, nextId, transaction } from './localDb';

/* Modo local: candidatos = contas locais CONVIDADO (cadastro público) + a convidada de demonstração. */
const USERS_KEY = 'mainpass.mock.users';
const DEMO = [{ email: 'fernanda@email.com', name: 'Fernanda Prado', cpf: '16899535009', phone: '11987650001', role: 'ROLE_CONVIDADO' }];

const candidates = () => {
  let local = [];
  try {
    local = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
  } catch {
    local = [];
  }
  return [...DEMO, ...local]
    .filter((u) => u.role === 'ROLE_CONVIDADO' && !getRoleOverride(u.email)) // já promovidos saem da lista
    .map((u) => ({ id: u.email, name: u.name, email: u.email, cpf: u.cpf ? `***.${u.cpf.slice(3, 6)}.${u.cpf.slice(6, 9)}-**` : '', phone: u.phone ?? '' }));
};

export async function listConvidadosParaPromover(q = '') {
  await latency();
  const term = String(q).trim().toLowerCase();
  const digits = term.replace(/\D/g, '');
  return candidates().filter((u) => !term || u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term) || (digits.length >= 3 && u.cpf.replace(/\D/g, '').includes(digits)));
}

export async function promoverConvidado(id, { bloco, unidade }) {
  await latency(250);
  const email = String(id).toLowerCase();
  const account = getLocalAccount(email);
  if (!account || account.role !== 'ROLE_CONVIDADO' || getRoleOverride(email)) {
    throw new ApiError(409, 'Somente convidados podem ser promovidos a morador.');
  }
  if (!String(bloco).trim() || !String(unidade).trim()) throw new ApiError(400, 'Informe bloco e unidade.', { bloco: !String(bloco).trim() ? 'Informe o bloco.' : undefined, unidade: !String(unidade).trim() ? 'Informe a unidade.' : undefined });
  setRoleOverride(email, { role: 'ROLE_USER', bloco: String(bloco).trim(), unidade: String(unidade).trim() });
  // Cadastro do condomínio: passa a constar na lista de moradores da portaria
  transaction((db) => {
    if (!db.residents.some((r) => String(r.email).toLowerCase() === email)) {
      db.residents.unshift({ id: nextId(db, 'residents'), nome: account.name, cpf: account.cpf || '', email, telefone: account.phone || '', bloco: String(bloco).trim(), unidade: String(unidade).trim(), status: 'ativo' });
    }
  });
  return { id: email, name: account.name, email, bloco: String(bloco).trim(), unidade: String(unidade).trim() };
}
