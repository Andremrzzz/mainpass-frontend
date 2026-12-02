import { request } from './api';
import { extractRole } from '../auth';

/* GET /api/me -> perfil e unidade lidos SEMPRE do banco (reflete a promoção feita pela portaria). */
export async function getMe() {
  const d = await request('/api/me');
  return {
    id: d.id,
    name: d.nome ?? '',
    email: d.email ?? '',
    cpf: d.cpf ?? '',
    phone: d.telefone ?? '',
    role: extractRole({ perfil: d.perfil }),
    bloco: d.bloco ?? '',
    unidade: d.unidade ?? '',
  };
}
