import { Atletas } from './atletas';
import { CaixaDeSaidaDeEmail } from './caixa-de-saida-de-email';
import { Categorias } from './categorias';
import { Competicoes } from './competicoes';
import { Consentimentos } from './consentimentos';
import { Convites } from './convites';
import { Curtidas } from './curtidas';
import { Disponibilidades } from './disponibilidades';
import { EntregasDeNotificacao } from './entregas-de-notificacao';
import { Equipes } from './equipes';
import { EnviosDeEstatistica } from './envios-de-estatistica';
import { Evidencias } from './evidencias';
import { Jogos } from './jogos';
import { Ligas } from './ligas';
import { Midia } from './midia';
import { ModelosDeCard } from './modelos-de-card';
import { Noticias } from './noticias';
import { Notificacoes } from './notificacoes';
import { Preferencias } from './preferencias';
import { ReivindicacoesDePerfil } from './reivindicacoes-de-perfil';
import { Responsaveis } from './responsaveis';
import { RevisoesDeEstatistica } from './revisoes-de-estatistica';
import { RegistrosDeErro } from './registros-de-erro';
import { Sinalizadores } from './sinalizadores';
import { SolicitacoesDeVinculo } from './solicitacoes-de-vinculo';
import { Sumulas } from './sumulas';
import { Usuarios } from './usuarios';
import { Vinculos } from './vinculos';

export const collections = [
  // Editorial
  Usuarios,
  Noticias,
  Ligas,
  Equipes,
  Jogos,
  Sumulas,
  Midia,
  // Atletas
  Atletas,
  Categorias,
  Competicoes,
  ReivindicacoesDePerfil,
  Responsaveis,
  Consentimentos,
  Disponibilidades,
  Preferencias,
  SolicitacoesDeVinculo,
  Vinculos,
  Convites,
  // Scout
  EnviosDeEstatistica,
  RevisoesDeEstatistica,
  Curtidas,
  Evidencias,
  ModelosDeCard,
  // Sistema
  Notificacoes,
  EntregasDeNotificacao,
  CaixaDeSaidaDeEmail,
  Sinalizadores,
  RegistrosDeErro,
];