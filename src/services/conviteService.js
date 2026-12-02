import * as http from './conviteHttp';

/* -------------------------------------------------------------------------- */
/*  Serviço de convites do MORADOR (ponto único de acesso das telas)          */
/*   - conviteHttp.js        -> API REST (/api/convites)                      */
/*                                                                            */
/*  Todo convite novo nasce "pendente": o QR Code só existe depois que a      */
/*  portaria aprova (POST /api/portaria/convites/{id}/aprovar).               */
/* -------------------------------------------------------------------------- */

const driver = http; // sempre API real (MySQL); sem modo local/mock

export const listMeusConvites = (...a) => driver.listMeusConvites(...a);
export const createConvite = (...a) => driver.createConvite(...a);
export const cancelarConvite = (...a) => driver.cancelarConvite(...a);
export const listAmbientes = (...a) => driver.listAmbientes(...a);
