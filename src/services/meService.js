import * as http from './meHttp';

const driver = http; // sempre API real (MySQL); sem modo local/mock

/** Sessão/perfil atual: { id, name, email, cpf, phone, role, bloco, unidade } (role no formato ROLE_*). */
export const getMe = (...a) => driver.getMe(...a);
