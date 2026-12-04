/* -------------------------------------------------------------------------- */
/*  Configuração de ambiente (sem dependências, para evitar import circular)  */
/*                                                                            */
/*  .env do front:                                                            */
/*    VITE_API_URL=http://localhost:8080   (padrão: http://localhost:8080)       */
/*    VITE_PERFIL_MORADOR=USUARIO           (valor do enum Perfil dos moradores)*/
/* -------------------------------------------------------------------------- */

// Sem modo local/mock: todos os dados vêm do back-end (MySQL). localStorage guarda só a sessão JWT e preferências de UI.
// Dev: cai em http://localhost:8080. Build de producao SEM VITE_API_URL usa a mesma origem ('') em vez de localhost
// (assim a falta da variavel aparece como 404 na Vercel, e nao como tentativa de falar com o localhost do usuario).
const FALLBACK_API = import.meta.env.PROD ? '' : 'http://localhost:8080';
export const API_URL = (import.meta.env.VITE_API_URL || FALLBACK_API).replace(/\/+$/, '');

export const PERFIL_MORADOR = String(import.meta.env.VITE_PERFIL_MORADOR || 'USUARIO').toUpperCase();
