/**
 * Processa a fila de e-mail e expurga erros antigos fora do servidor web.
 * Use em cron do host (a cada 5 minutos) ou manualmente.
 *
 *   npm run fila
 */
import { getPayload } from 'payload';
import config from '../payload.config';
import { processarCaixaDeSaida } from '../lib/fila';
import { expurgarErrosAntigos } from '../lib/observabilidade';

const executar = async () => {
  const payload = await getPayload({ config });

  try {
    const fila = await processarCaixaDeSaida(payload, { limite: 50 });
    const erros = await expurgarErrosAntigos(payload);
    payload.logger.info(
      `Fila: ${fila.enviados} enviados, ${fila.falhas} falhas, ${fila.ignorados} aguardando janela. Erros removidos: ${erros.removidos}.`,
    );
    if (fila.erros.length > 0) {
      payload.logger.warn(`Ocorrências: ${fila.erros.slice(0, 5).join(' | ')}`);
    }
  } finally {
    await payload.destroy();
  }
};

await executar();
process.exit(0);