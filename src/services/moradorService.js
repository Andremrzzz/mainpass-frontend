import * as http from './moradorHttp';

const driver = http; // sempre API real (MySQL); sem modo local/mock

export const listSolicitacoes = (...a) => driver.listSolicitacoes(...a);
export const countSolicitacoesPendentes = (...a) => driver.countSolicitacoesPendentes(...a);
export const aprovarSolicitacao = (...a) => driver.aprovarSolicitacao(...a);
export const recusarSolicitacao = (...a) => driver.recusarSolicitacao(...a);
export const emitirConvite = (...a) => driver.emitirConvite(...a);
export const listHistorico = (...a) => driver.listHistorico(...a);
export const listChat = (...a) => driver.listChat(...a);
export const sendChat = (...a) => driver.sendChat(...a);
export const markChatRead = (...a) => driver.markChatRead(...a);
export const listMeusChamados = (...a) => driver.listMeusChamados(...a);
export const abrirChamado = (...a) => driver.abrirChamado(...a);
