import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ContactsMessages } from './ContactsMessages.js';

const es: DeepPartialWithRequiredObjects<ContactsMessages> = {
  ngo: 'Asociación de voluntarios',
  registered: 'Registrada con el número MV/VVS/1-900/90-34343 el 02/10/2009',
  bankAccount: 'Cuenta bancaria',
  generalContact: 'Contactos generales',
  board: 'Junta directiva',
  mobileApps: 'Aplicaciones móviles para Android e iOS',
  boardMemebers: 'Miembros de la junta directiva',
  president: 'Presidente',
  vicepresident: 'Vicepresidente',
  secretary: 'Secretario',
};

export default es;
