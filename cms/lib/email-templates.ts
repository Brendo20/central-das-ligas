export type EventoEmail =
  | 'cadastro-atleta'
  | 'solicitacao-vinculo'
  | 'aprovacao-vinculo'
  | 'recusa-vinculo'
  | 'convite-esportivo'
  | 'reivindicacao-perfil'
  | 'solicitacao-revisao'
  | 'aprovacao-estatistica'
  | 'rejeicao-estatistica'
  | 'correcao-estatistica';

export interface DadosDoEmail {
  /** Primeiro nome ou nome esportivo. Nunca nome completo, documento ou endereço. */
  destinatario?: string;
  liga?: string;
  equipe?: string;
  temporada?: string;
  observacao?: string;
  link?: string;
}

const escapar = (texto?: string): string =>
  (texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const layout = (titulo: string, corpo: string, link?: string): string => `
<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;padding:0;background:#f5f3f7;font-family:Arial,Helvetica,sans-serif;color:#1d1d1f">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f3f7;padding:24px 12px">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden">
            <tr>
              <td style="background:#3c1a5b;padding:20px 24px;color:#ffffff;font-size:18px;font-weight:bold">
                Central das Ligas
              </td>
            </tr>
            <tr>
              <td style="padding:24px">
                <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3">${escapar(titulo)}</h1>
                <div style="font-size:15px;line-height:1.6;color:#3a3a3f">${corpo}</div>
                ${link ? `<p style="margin:24px 0 0"><a href="${escapar(link)}" style="background:#6b2fa8;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:bold">Abrir no painel</a></p>` : ''}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px;background:#f5f3f7;font-size:12px;color:#6b6b70">
                Você recebeu este e-mail por ter conta na Central das Ligas.
                Não responda a esta mensagem.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

const saudacao = (nome?: string): string => (nome ? `Olá, ${escapar(nome)}.` : 'Olá.');

export const montarEmail = (evento: EventoEmail, dados: DadosDoEmail = {}): { assunto: string; html: string } => {
  const saudacaoHtml = `<p style="margin:0 0 12px">${saudacao(dados.destinatario)}</p>`;
  const detalhe = dados.observacao
    ? `<p style="margin:12px 0 0;padding:12px;background:#f5f3f7;border-radius:8px">${escapar(dados.observacao)}</p>`
    : '';
  const contexto = [dados.liga, dados.equipe, dados.temporada].filter(Boolean).map(escapar).join(' · ');

  switch (evento) {
    case 'cadastro-atleta':
      return {
        assunto: 'Confirme seu cadastro na Central das Ligas',
        html: layout('Bem-vindo à Central das Ligas', `${saudacaoHtml}<p>Seu cadastro foi registrado. Confirme o e-mail para ativar a conta e completar seu perfil de atleta.</p>`, dados.link),
      };
    case 'solicitacao-vinculo':
      return {
        assunto: `Nova solicitação de vínculo${contexto ? ` · ${contexto}` : ''}`,
        html: layout('Solicitação de vínculo recebida', `${saudacaoHtml}<p>Um atleta pediu vínculo com sua liga. A decisão fica registrada no histórico com autor e data.</p>${contexto ? `<p style="margin:12px 0 0"><strong>${contexto}</strong></p>` : ''}${detalhe}`, dados.link),
      };
    case 'aprovacao-vinculo':
      return {
        assunto: 'Seu vínculo foi aprovado',
        html: layout('Vínculo aprovado', `${saudacaoHtml}<p>Seu pedido de vínculo foi aprovado pela liga. Ele já aparece no seu histórico esportivo.</p>${contexto ? `<p style="margin:12px 0 0"><strong>${contexto}</strong></p>` : ''}${detalhe}`, dados.link),
      };
    case 'recusa-vinculo':
      return {
        assunto: 'Seu pedido de vínculo não foi aprovado',
        html: layout('Pedido de vínculo recusado', `${saudacaoHtml}<p>A liga recusou o pedido de vínculo. Você pode procurar outra equipe ou tentar novamente mais adiante.</p>${contexto ? `<p style="margin:12px 0 0"><strong>${contexto}</strong></p>` : ''}${detalhe}`, dados.link),
      };
    case 'convite-esportivo':
      return {
        assunto: `Convite esportivo${dados.liga ? ` da ${escapar(dados.liga)}` : ''}`,
        html: layout('Você recebeu um convite esportivo', `${saudacaoHtml}<p>Uma liga autorizada enviou um convite. Aceitar ou recusar fica registrado no seu histórico.</p>${contexto ? `<p style="margin:12px 0 0"><strong>${contexto}</strong></p>` : ''}${detalhe}`, dados.link),
      };
    case 'reivindicacao-perfil':
      return {
        assunto: 'Atualização sobre a reivindicação de perfil',
        html: layout('Reivindicação de perfil', `${saudacaoHtml}<p>Sua reivindicação de perfil foi analisada pela administração da plataforma.</p>${detalhe}`, dados.link),
      };
    case 'solicitacao-revisao':
      return {
        assunto: 'Nova estatística aguardando revisão',
        html: layout('Estatística enviada para revisão', `${saudacaoHtml}<p>Um atleta enviou estatísticas autodeclaradas. A revisão registra responsável, data, observações e versão dos dados.</p>${contexto ? `<p style="margin:12px 0 0"><strong>${contexto}</strong></p>` : ''}`, dados.link),
      };
    case 'aprovacao-estatistica':
      return {
        assunto: 'Suas estatísticas foram aprovadas',
        html: layout('Estatística aprovada', `${saudacaoHtml}<p>Uma trilha de revisão aprovou suas estatísticas. O selo público foi atualizado.</p>${contexto ? `<p style="margin:12px 0 0"><strong>${contexto}</strong></p>` : ''}${detalhe}`, dados.link),
      };
    case 'rejeicao-estatistica':
      return {
        assunto: 'Suas estatísticas foram rejeitadas',
        html: layout('Estatística rejeitada', `${saudacaoHtml}<p>A revisão rejeitou as estatísticas enviadas. O envio não entra no ranking oficial.</p>${contexto ? `<p style="margin:12px 0 0"><strong>${contexto}</strong></p>` : ''}${detalhe}`, dados.link),
      };
    case 'correcao-estatistica':
      return {
        assunto: 'Correção solicitada nas suas estatísticas',
        html: layout('Correção solicitada', `${saudacaoHtml}<p>A revisão pediu ajustes nas estatísticas. Corrija e envie novamente para uma nova validação.</p>${contexto ? `<p style="margin:12px 0 0"><strong>${contexto}</strong></p>` : ''}${detalhe}`, dados.link),
      };
    default:
      return {
        assunto: 'Atualização na Central das Ligas',
        html: layout('Atualização', saudacaoHtml, dados.link),
      };
  }
};