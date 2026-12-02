/* -------------------------------------------------------------------------- */
/*  Configuração de ambiente (sem dependências, para evitar import circular)  */
/*                                                                            */
/*  .env do front:                                                            */
/*    VITE_API_URL=http://localhost:8080   (padrão: http://localhost:8080)       */
/*    VITE_AMBIENTE_ID=1                   (ambiente que a portaria controla) */
/*    VITE_PERFIL_MORADOR=USUARIO           (valor do enum Perfil dos moradores)*/
/* -------------------------------------------------------------------------- */

// Sem modo local/mock: todos os dados vêm do back-end (MySQL). localStorage guarda só a sessão JWT e preferências de UI.
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');

export const AMBIENTE_ID = Number(import.meta.env.VITE_AMBIENTE_ID) || null;
export const PERFIL_MORADOR = String(import.meta.env.VITE_PERFIL_MORADOR || 'USUARIO').toUpperCase();
