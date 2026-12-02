import { getLocalAccount, getRoleOverride, getSession } from '../../auth';
import { latency, read } from './localDb';

/* Modo local: monta o /me a partir da sessão + promoções da portaria + cadastro de moradores. */
export async function getMe() {
  await latency(60);
  const session = getSession();
  const email = String(session?.user?.email ?? '').toLowerCase();
  const override = getRoleOverride(email);
  const account = getLocalAccount(email);
  const role = override?.role ?? account?.role ?? session?.role ?? null;
  const resident = read((db) => db.residents.find((r) => String(r.email).toLowerCase() === email));

  // Morador de demonstração sem cadastro no condomínio: mesma unidade usada na criação de convites
  const isMorador = role === 'ROLE_USER';
  return {
    id: email,
    name: account?.name ?? session?.user?.name ?? '',
    email,
    cpf: account?.cpf || resident?.cpf || '',
    phone: account?.phone || resident?.telefone || '',
    role,
    bloco: override?.bloco ?? resident?.bloco ?? (isMorador ? 'B' : ''),
    unidade: override?.unidade ?? resident?.unidade ?? (isMorador ? '42' : ''),
  };
}
