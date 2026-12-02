import * as http from './convidadoHttp';


const driver = http; // sempre API real (MySQL); sem modo local/mock

export const getConvidado = (...a) => driver.getConvidado(...a);
export const updatePreferencias = (...a) => driver.updatePreferencias(...a);

export const listMensagens = (...a) => driver.listMensagens(...a);
export const enviarMensagem = (...a) => driver.enviarMensagem(...a);
export const marcarMensagensLidas = (...a) => driver.marcarMensagensLidas(...a);
export const subscribeMensagens = (...a) => driver.subscribeMensagens(...a);
export const solicitarRenovacao = (...a) => driver.solicitarRenovacao(...a);
export const solicitarAcesso = (...a) => driver.solicitarAcesso(...a);
