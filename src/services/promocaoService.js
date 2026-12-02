import * as http from './promocaoHttp';

const driver = http; // sempre API real (MySQL); sem modo local/mock

export const listConvidadosParaPromover = (...a) => driver.listConvidadosParaPromover(...a);
export const promoverConvidado = (...a) => driver.promoverConvidado(...a);
