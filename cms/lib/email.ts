import type { PayloadEmailAdapter, SendEmailOptions } from 'payload';
import { remetenteDeEmail } from './ambiente';

export interface MensagemDeEmail {
  para: string;
  assunto: string;
  html: string;
  texto?: string;
  de?: string;
}

export interface ProvedorDeEmail {
  nome: string;
  enviar: (mensagem: MensagemDeEmail) => Promise<{ id?: string }>;
}

const remetente = (): string => remetenteDeEmail();

/**
 * Resend via HTTP. A chave nunca é registrada em log nem devolvida ao chamador.
 */
export const provedorResend = (chave: string): ProvedorDeEmail => ({
  nome: 'resend',
  enviar: async mensagem => {
    const resposta = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${chave}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: mensagem.de ?? remetente(),
        to: [mensagem.para],
        subject: mensagem.assunto,
        html: mensagem.html,
        ...(mensagem.texto ? { text: mensagem.texto } : {}),
      }),
    });

    if (!resposta.ok) {
      throw new Error(`Resend respondeu ${resposta.status}: ${(await resposta.text()).slice(0, 200)}`);
    }

    const corpo = (await resposta.json()) as { id?: string };
    return { id: corpo.id };
  },
});

/** Sem chave configurada, nada sai da máquina: o envio é registrado. */
export const provedorLocal: ProvedorDeEmail = {
  nome: 'registro-local',
  enviar: async mensagem => ({ id: `local-${mensagem.para}-${Date.now()}` }),
};

export const provedorDeEmail = (): ProvedorDeEmail => {
  const chave = process.env.RESEND_API_KEY;
  return chave ? provedorResend(chave) : provedorLocal;
};

const enderecoDe = (destino: SendEmailOptions['to']): string => {
  if (!destino) return '';
  if (typeof destino === 'string') return destino;
  if (Array.isArray(destino)) return destino.map(enderecoDe).filter(Boolean).join(', ');
  const endereco = destino as { address?: string };
  return endereco.address ?? '';
};

const htmlDe = (mensagem: SendEmailOptions): string => {
  if (typeof mensagem.html === 'string') return mensagem.html;
  if (typeof mensagem.text === 'string') return mensagem.text;
  return '';
};

/**
 * Adapter do Payload: todo e-mail enviado pelo painel (confirmação de conta,
 * redefinição de senha) passa pela mesma caixa de saída auditada.
 */
export const criarAdapterEmail = (): PayloadEmailAdapter => ({ payload }) => {
  const provedor = provedorDeEmail();

  return {
    name: provedor.nome,
    defaultFromName: 'Central das Ligas',
    defaultFromAddress: remetente(),
    sendEmail: async (mensagem: SendEmailOptions) => {
      const registro = await payload.create({
        collection: 'caixa-de-saida-de-email',
        overrideAccess: true,
        depth: 0,
        data: {
          para: enderecoDe(mensagem.to),
          assunto: mensagem.subject ?? 'Mensagem da Central das Ligas',
          html: htmlDe(mensagem),
          modelo: 'payload',
          provedor: provedor.nome,
          status: 'pendente',
          tentativas: 0,
        },
      });
      return registro.id;
    },
  };
};