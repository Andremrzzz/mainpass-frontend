import { getSession } from '../../auth';
import { ApiError } from '../api';
import { isValidCpf, isValidEmail, onlyDigits } from '../../utils/masks';
import { latency, read } from './localDb';

/* -------------------------------------------------------------------------- */
/*  Convidados oficiais do MORADOR (localStorage, modo sem back end)          */
/*  Espelha as regras da API (validação, conflitos, vínculo único).           */
/* -------------------------------------------------------------------------- */

const LINKS_KEY = 'mainpass.mock.morador-convidados'; // { [emailDoMorador]: [vínculo] }
const USERS_KEY = 'mainpass.mock.users'; // mesmas contas locais do cadastro público (auth.js)
const STAFF_EMAILS = ['porteiro@mainpass.com', 'admin@mainpass.com'];

const load = (key, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new ApiError(500, 'Não foi possível salvar neste navegador.');
  }
};

const me = () => String(getSession()?.user?.email ?? '').toLowerCase();

const nameFromEmail = (email) => {
  const raw = email.split('@')[0].replace(/[._+\-\d]+/g, ' ').trim();
  const name = raw.split(/\s+/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join(' ');
  return name.length >= 3 ? name : 'Convidado';
};

const maskCpf = (d) => `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
const tempPassword = () => {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  return Array.from({ length: 12 }, () => a[Math.floor(Math.random() * a.length)]).join('');
};

/** Vínculo oficial do morador logado por id (= e-mail no modo local). */
export const findOfficialGuest = (guestId) => (load(LINKS_KEY, {})[me()] ?? []).find((l) => l.guestId === guestId) ?? null;

export async function listConvidadosOficiais() {
  await latency();
  const all = load(LINKS_KEY, {});
  return [...(all[me()] ?? [])].sort((a, b) => b.linkedAt - a.linkedAt);
}

export async function cadastrarConvidado({ email, cpf, phone }) {
  await latency(250);
  const mail = String(email).trim().toLowerCase();
  const cpfD = onlyDigits(cpf);
  const phoneD = onlyDigits(phone);

  if (!isValidEmail(mail)) throw new ApiError(400, 'E-mail inválido.', { email: 'E-mail inválido.' });
  if (!isValidCpf(cpfD)) throw new ApiError(400, 'CPF inválido.', { cpf: 'CPF inválido.' });
  if (phoneD.length < 10 || phoneD.length > 11 || Number(phoneD.slice(0, 2)) < 11) {
    throw new ApiError(400, 'Telefone inválido: informe DDD + 8 ou 9 dígitos.', { phone: 'Telefone inválido.' });
  }

  // Quem já existe com este e-mail/CPF? (moradores do condomínio, equipe, contas locais)
  const residents = read((db) => db.residents ?? []);
  const asResident = residents.find((r) => String(r.email).toLowerCase() === mail || onlyDigits(r.cpf) === cpfD);
  if (asResident || STAFF_EMAILS.includes(mail)) {
    throw new ApiError(409, 'Este e-mail/CPF pertence a um usuário que não é convidado (morador, porteiro ou administrador).');
  }
  const users = load(USERS_KEY, []);
  const byMail = users.find((u) => u.email === mail);
  const byCpf = users.find((u) => u.cpf && onlyDigits(u.cpf) === cpfD);
  if (byMail && byCpf && byMail !== byCpf) throw new ApiError(409, 'E-mail e CPF pertencem a cadastros diferentes.');
  const existing = byMail ?? byCpf;
  if (existing && existing.cpf && onlyDigits(existing.cpf) !== cpfD) {
    throw new ApiError(409, 'O CPF informado não confere com o cadastro deste e-mail.');
  }

  let accountCreated = false;
  let temporaryPassword = null;
  let guest = existing;
  if (!guest) {
    temporaryPassword = tempPassword();
    guest = { email: mail, cpf: cpfD, password: temporaryPassword, role: 'ROLE_CONVIDADO', name: nameFromEmail(mail), phone: phoneD };
    users.push(guest);
    accountCreated = true;
  } else {
    guest.cpf = guest.cpf || cpfD;
    guest.phone = guest.phone || phoneD;
  }

  const all = load(LINKS_KEY, {});
  const mine = all[me()] ?? [];
  if (mine.some((l) => l.email === guest.email)) throw new ApiError(409, 'Este convidado já está vinculado a você.');

  const link = {
    id: Date.now(),
    guestId: guest.email,
    name: guest.name,
    email: guest.email,
    cpf: maskCpf(cpfD),
    cpfFull: cpfD,
    cpfRaw: cpfD, // só no modo local: necessário para emitir convites a este convidado
    phone: guest.phone || phoneD,
    linkedAt: Date.now(),
  };
  all[me()] = [...mine, link];
  save(USERS_KEY, users);
  save(LINKS_KEY, all);
  return { guest: link, accountCreated, temporaryPassword };
}
