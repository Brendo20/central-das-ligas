'use client';

import { useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useForm, useFormFields } from '@payloadcms/ui';

interface Ponto {
  x?: number | null;
  y?: number | null;
}

interface Foco {
  desktop?: Ponto | null;
  mobile?: Ponto | null;
  card?: Ponto | null;
}

const FORMATOS = [
  { chave: 'desktop' as const, rotulo: 'Desktop', detalhe: '16:9 · manchete', proporcao: 16 / 9 },
  { chave: 'mobile' as const, rotulo: 'Mobile', detalhe: '4:5 · manchete', proporcao: 4 / 5 },
  { chave: 'card' as const, rotulo: 'Lista', detalhe: '4:3 · últimas notícias', proporcao: 4 / 3 },
];

const limite = (valor: number) => Math.max(0, Math.min(100, Math.round(valor)));

export const FocoDaImagem = ({ path }: { path: string }) => {
  const { dispatchFields } = useForm();
  const fotoUrl = useFormFields(([campos]) => campos?.foto?.value as string | undefined);
  const uploadId = useFormFields(([campos]) => campos?.fotoUpload?.value as number | undefined);

  const [urlDaMidia, setUrlDaMidia] = useState<string | null>(null);
  const foco = useFormFields(([campos]) => ({
    desktop: {
      x: Number(campos?.[`${path}.desktop.x`]?.value ?? 50),
      y: Number(campos?.[`${path}.desktop.y`]?.value ?? 28),
    },
    mobile: {
      x: Number(campos?.[`${path}.mobile.x`]?.value ?? 50),
      y: Number(campos?.[`${path}.mobile.y`]?.value ?? 28),
    },
    card: {
      x: Number(campos?.[`${path}.card.x`]?.value ?? 50),
      y: Number(campos?.[`${path}.card.y`]?.value ?? 28),
    },
  }));

  useEffect(() => {
    if (!uploadId) {
      setUrlDaMidia(null);
      return;
    }

    let ativo = true;
    fetch(`/api/midia/${uploadId}?depth=0`, { credentials: 'include' })
      .then(resposta => (resposta.ok ? resposta.json() : null))
      .then(dados => {
        if (ativo && dados?.url) setUrlDaMidia(dados.url);
      })
      .catch(() => {});

    return () => { ativo = false; };
  }, [uploadId]);

  const imagem = urlDaMidia ?? (fotoUrl || null);

  const atualizar = (chave: 'desktop' | 'mobile' | 'card', x: number, y: number) => {
    dispatchFields({ type: 'UPDATE', path: `${path}.${chave}.x`, value: limite(x) });
    dispatchFields({ type: 'UPDATE', path: `${path}.${chave}.y`, value: limite(y) });
  };

  const posicionar = (
    evento: ReactPointerEvent<HTMLDivElement>,
    chave: 'desktop' | 'mobile' | 'card',
  ) => {
    const caixa = evento.currentTarget.getBoundingClientRect();
    const x = ((evento.clientX - caixa.left) / caixa.width) * 100;
    const y = ((evento.clientY - caixa.top) / caixa.height) * 100;
    atualizar(chave, x, y);
  };

  return (
    <div style={{ marginBottom: 24 }}>
      <p style={{ margin: '0 0 4px', fontWeight: 600 }}>Enquadramento da foto</p>
      <p style={{ margin: '0 0 12px', opacity: 0.75, fontSize: 13 }}>
        Arraste ou clique em cada formato para escolher o ponto da foto que deve ficar visível.
        A mesma imagem é usada em todos os tamanhos.
      </p>

      {!imagem ? (
        <p style={{ padding: 12, borderRadius: 8, background: '#f4f4f4', fontSize: 13 }}>
          Envie uma foto em <strong>Foto de capa (upload)</strong> ou informe uma URL para visualizar os formatos.
        </p>
      ) : (
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
          {FORMATOS.map(formato => {
            const ponto = foco[formato.chave] ?? {};
            const x = ponto.x ?? 50;
            const y = ponto.y ?? 28;

            return (
              <div key={formato.chave}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong style={{ fontSize: 13 }}>{formato.rotulo}</strong>
                  <span style={{ fontSize: 12, opacity: 0.7 }}>{formato.detalhe}</span>
                </div>

                <div
                  role="application"
                  aria-label={`Posicionar foto no formato ${formato.rotulo}`}
                  onPointerDown={(evento) => {
                    try {
                      evento.currentTarget.setPointerCapture(evento.pointerId);
                    } catch {
                      // Evento sintético ou ponteiro já liberado.
                    }
                    evento.preventDefault();
                    posicionar(evento, formato.chave);
                  }}
                  onPointerMove={(evento) => {
                    if (evento.buttons === 1) posicionar(evento, formato.chave);
                  }}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    aspectRatio: `${formato.proporcao}`,
                    borderRadius: 8,
                    background: '#101010',
                    cursor: 'crosshair',
                    touchAction: 'none',
                  }}
                >
                  <img
                    src={imagem}
                    alt=""
                    draggable={false}
                    style={{
                      display: 'block',
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: `${x}% ${y}%`,
                    }}
                  />
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: `${x}%`,
                      top: `${y}%`,
                      width: 18,
                      height: 18,
                      marginLeft: -9,
                      marginTop: -9,
                      borderRadius: '50%',
                      border: '2px solid #fff',
                      boxShadow: '0 0 0 2px #0009',
                      pointerEvents: 'none',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12, opacity: 0.75 }}>
                  <span>{limite(x)}% · {limite(y)}%</span>
                  <button
                    type="button"
                    onClick={() => atualizar(formato.chave, 50, 28)}
                    style={{ background: 'none', border: 0, color: 'inherit', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Centralizar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};