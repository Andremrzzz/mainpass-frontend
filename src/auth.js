/* -------------------------------------------------------------------------- */
/*  MainPass - módulo de autenticação (sessão JWT, roles e login via API)        */
/*                                                                            */
/*  ATENÇÃO: o controle de acesso no front-end é apenas experiência de uso.   */
/*  A autorização real (RBAC) precisa ser aplicada pela API em cada endpoint. */
/* -------------------------------------------------------------------------- */

import { API_URL } from './services/env';

export const ROLES = {
  USER: 'ROLE_USER',
  CONVIDADO: 'ROLE_CONVIDADO',
  PORTEIRO: 'ROLE_PORTEIRO',
  ADMIN: 'ROLE_ADMIN',
};

// Rota inicial de cada perfil após o login
export const ROLE_HOME = {
  [ROLES.USER]: '/dashboard',
  [ROLES.CONVIDADO]: '/convidado',
  [ROLES.PORTEIRO]: '/portaria',
  [ROLES.ADMIN]: '/admin',
};

export const getHomeRoute = (role) => ROLE_HOME[role] ?? null;

const STORAGE_KEYS = {
  token: 'mainpass.token',
  role: 'mainpass.role',
  user: 'mainpass.user',
};

export class AuthError extends Error {
  constructor(code, message) {
    super(message || code);
    this.name = 'AuthError';
    this.code = code; // 'INVALID_CREDENTIALS' | 'SERVER_ERROR'
  }
}

/* -------------------------------------------------------------------------- */
/*  JWT                                                                       */
/* -------------------------------------------------------------------------- */
const encodeSegment = (obj) => {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const decodeSegment = (segment) => {
  const b64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '='));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
};

// Lê o payload do JWT (sem validar assinatura: isso é papel do back-end)
export const decodeJwt = (token) => {
  try {
    const parts = String(token).split('.');
    if (parts.length !== 3) return null;
    return decodeSegment(parts[1]);
  } catch (err) {
    return null;
  }
};

/* -------------------------------------------------------------------------- */
/*  Roles                                                                     */
/* -------------------------------------------------------------------------- */
// Perfis do back-end (enum Perfil) -> roles do front-end
const PERFIL_ALIASES = {
  OPERADOR: 'PORTEIRO',
  MORADOR: 'USER',
  USUARIO: 'USER',
};

const normalizeRole = (value) => {
  const raw = value && typeof value === 'object' ? value.authority : value;
  if (typeof raw !== 'string') return null;
  const bare = raw.trim().toUpperCase().replace(/^ROLE_/, '');
  const role = `ROLE_${PERFIL_ALIASES[bare] ?? bare}`;
  return Object.values(ROLES).includes(role) ? role : null;
};

const ROLE_PRIORITY = [ROLES.ADMIN, ROLES.PORTEIRO, ROLES.USER, ROLES.CONVIDADO];

// Aceita { role }, { roles: [...] } ou { authorities: [...] } (resposta da API ou claims do JWT)
export const extractRole = (source) => {
  if (!source) return null;
  const list = [
    source.perfil, // claim do JwtService do Spring Boot
    source.role,
    ...(Array.isArray(source.roles) ? source.roles : [source.roles]),
    ...(Array.isArray(source.authorities) ? source.authorities : [source.authorities]),
  ];
  const found = new Set(list.map(normalizeRole).filter(Boolean));
  return ROLE_PRIORITY.find((r) => found.has(r)) ?? null;
};

// Detecta a role na resposta da API e, se não vier, nos claims do token
export const resolveRole = (data) =>
  extractRole(data) ?? extractRole(decodeJwt(data?.token));

/* -------------------------------------------------------------------------- */
/*  Sessão (localStorage)                                                     */
/* -------------------------------------------------------------------------- */
export const saveSession = ({ token, role, user }) => {
  try {
    localStorage.setItem(STORAGE_KEYS.token, token);
    localStorage.setItem(STORAGE_KEYS.role, role);
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user ?? null));
    return true;
  } catch (err) {
    return false;
  }
};

export const clearSession = () => {
  try {
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
  } catch (err) {
    /* armazenamento indisponível: nada a limpar */
  }
};

// Retorna { token, role, user } ou null (sem sessão, expirada ou com role desconhecida)
export const getSession = () => {
  try {
    const token = localStorage.getItem(STORAGE_KEYS.token);
    if (!token) return null;

    const claims = decodeJwt(token);
    if (claims?.exp && claims.exp * 1000 <= Date.now()) {
      clearSession();
      return null;
    }

    // A role vem preferencialmente do token; o valor salvo é apenas fallback
    const role = extractRole(claims) ?? normalizeRole(localStorage.getItem(STORAGE_KEYS.role));
    if (!role) {
      clearSession();
      return null;
    }

    const user = JSON.parse(localStorage.getItem(STORAGE_KEYS.user) || 'null');
    return { token, role, user };
  } catch (err) {
    return null;
  }
};

/* -------------------------------------------------------------------------- */
/*  Login real (Spring Boot)                                                  */
/*                                                                            */
/*  POST /api/auth/login  ->  { token, tipo, expiraEmSegundos }               */
/*  A role e o usuário vêm das claims do JWT: sub (e-mail), perfil e,         */
/*  opcionalmente, nome. Usa fetch direto (e não request()) porque um 401     */
/*  aqui significa "credenciais inválidas", não "sessão expirada".            */
/* -------------------------------------------------------------------------- */

// Corpo esperado pelo LoginRequest do back-end. Ajuste aqui se os nomes forem outros.
// `login` = e-mail OU CPF (com ou sem máscara); `email` é mantido por compatibilidade com DTOs antigos.
const buildLoginPayload = (login, password) => {
  const id = String(login ?? '').trim();
  return { login: id, email: id, senha: password };
};

// Mensagem real devolvida pelo back-end ({mensagem} | {message} | {error} | {detail})
const serverMessage = async (res) => {
  const body = await res.json().catch(() => null);
  const msg = body?.mensagem ?? body?.message ?? body?.detail ?? body?.error;
  return typeof msg === 'string' && msg.trim() ? msg : null;
};

const nameFromEmail = (email) =>
  String(email || '')
    .split('@')[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

const authenticateApi = async (login, password) => {
  let res;
  try {
    res = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(buildLoginPayload(login, password)),
    });
  } catch (err) {
    throw new AuthError('SERVER_ERROR', 'Não foi possível conectar à API.');
  }

  if (!res.ok) {
    const msg = await serverMessage(res);
    if (res.status === 401 || res.status === 403) throw new AuthError('INVALID_CREDENTIALS', msg || undefined);
    throw new AuthError('SERVER_ERROR', msg ? `${msg} (HTTP ${res.status})` : `Falha no login (HTTP ${res.status}).`);
  }

  const data = await res.json().catch(() => null);
  if (!data?.token) throw new AuthError('SERVER_ERROR', 'Resposta de login inválida.');

  const claims = decodeJwt(data.token);
  const email = claims?.sub ?? login;
  return {
    token: data.token,
    role: extractRole(claims), // null => a tela de login avisa "perfil não reconhecido"
    user: { name: claims?.nome ?? claims?.name ?? nameFromEmail(email), email },
  };
};

/**
 * Autentica com e-mail ou CPF (já normalizado: e-mail em minúsculas ou só dígitos).
 * Retorna { token, role, user } ou lança AuthError('INVALID_CREDENTIALS' | 'SERVER_ERROR').
 */
export const authenticate = (login, password) => authenticateApi(login, password);

/**
 * Adota na sessão o perfil que o servidor informa em /api/me (ex.: CONVIDADO promovido a MORADOR).
 * API real: pede um token novo em POST /api/auth/refresh (o antigo carrega o perfil do login).
 * Retorna a nova role (ou null se não conseguiu).
 */
export const adoptRole = async (role) => {
  const session = getSession();
  if (!session || !role) return null;

  let token;
  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.token}`, Accept: 'application/json' },
    });
    if (!res.ok) return null;
    token = (await res.json().catch(() => null))?.token;
  } catch {
    return null;
  }
  if (!token) return null;

  const newRole = extractRole(decodeJwt(token)) ?? role;
  return saveSession({ token, role: newRole, user: session.user }) ? newRole : null;
};

/* -------------------------------------------------------------------------- */
/*  Cadastro (auto-cadastro)                                                  */
/*                                                                            */
/*  REGRA: toda conta criada por aqui é CONVIDADO. O cliente não escolhe o    */
/*  perfil (não existe esse parâmetro) e o back-end também fixa CONVIDADO.    */
/*  Conta de Morador só é criada pelo porteiro (Gestão de Moradores).         */
/*                                                                            */
/*  POST /api/auth/cadastro  { nome, email, senha, cpf, telefone }  ->  201   */
/*  { id, nome, email, perfil: "CONVIDADO" } | 409 EMAIL_EM_USO/CPF_EM_USO   */
/*  | 400 validação (CPF com 11 dígitos, telefone DDD + 8/9 díg.)  */
/* -------------------------------------------------------------------------- */
const registerApi = async ({ name, email, cpf, phone, password }) => {
  let res;
  try {
    res = await fetch(`${API_URL}/api/auth/cadastro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        nome: String(name).trim(),
        email: String(email).trim().toLowerCase(),
        senha: password,
        cpf: String(cpf ?? '').replace(/\D/g, ''),
        telefone: String(phone ?? '').replace(/\D/g, ''),
      }),
    });
  } catch {
    throw new AuthError('SERVER_ERROR', 'Não foi possível conectar à API.');
  }
  if (res.status === 409) {
    const body = await res.json().catch(() => null);
    throw new AuthError(body?.codigo === 'CPF_EM_USO' ? 'CPF_IN_USE' : 'EMAIL_IN_USE', body?.mensagem);
  }
  if (res.status === 400) {
    const body = await res.json().catch(() => null);
    throw new AuthError('INVALID_DATA', body?.mensagem);
  }
  if (!res.ok) throw new AuthError('SERVER_ERROR', `Falha no cadastro (HTTP ${res.status}).`);
  return res.json().catch(() => ({}));
};

export const register = ({ name, email, cpf, phone, password }) => registerApi({ name, email, cpf, phone, password });
