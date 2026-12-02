import * as http from './moradorConvidadoHttp';

const driver = http; // sempre API real (MySQL); sem modo local/mock

export const listConvidadosOficiais = (...a) => driver.listConvidadosOficiais(...a);
export const cadastrarConvidado = (...a) => driver.cadastrarConvidado(...a);
