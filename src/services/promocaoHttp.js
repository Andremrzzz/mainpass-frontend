import { request } from './api';

/* Portaria: GET /api/portaria/convidados?q=  |  POST /api/portaria/convidados/{id}/promover { bloco, unidade } */
export async function listConvidadosParaPromover(q = '') {
  const page = await request(`/api/portaria/convidados?size=20${q ? `&q=${encodeURIComponent(q)}` : ''}`);
  return (page?.content ?? []).map((u) => ({ id: u.id, name: u.nome, email: u.email, cpf: u.cpf ?? '', phone: u.telefone ?? '' }));
}

export async function promoverConvidado(id, { bloco, unidade }) {
  const u = await request(`/api/portaria/convidados/${id}/promover`, { method: 'POST', body: { bloco: String(bloco).trim(), unidade: String(unidade).trim() } });
  return { id: u.id, name: u.nome, email: u.email, bloco: u.bloco, unidade: u.unidade };
}
