import { APIError } from 'payload';

/**
 * Erro de regra de negócio exposto ao cliente com status 4xx.
 * Sem isso, o Payload converte a exceção em 500 e a mensagem se perde.
 */
export const erroDeRegra = (mensagem: string, status = 400): APIError =>
  new APIError(mensagem, status, null, true);

export const naoAutorizado = (mensagem = 'Operação não permitida para este usuário.'): APIError =>
  new APIError(mensagem, 403, null, true);

export const criaErroDeCard = (mensagem: string, status = 400): APIError =>
  new APIError(mensagem, status, null, true);