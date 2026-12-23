import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_usuarios_papel" AS ENUM('superadmin', 'admin-liga', 'scout', 'atleta', 'responsavel');
  CREATE TYPE "public"."enum_noticias_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__noticias_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_equipes_modalidade" AS ENUM('fut7', 'campo', 'futsal');
  CREATE TYPE "public"."enum_jogos_fase" AS ENUM('pontos-corridos', 'grupos', 'oitavas', 'quartas', 'semifinal', 'terceira', 'final');
  CREATE TYPE "public"."enum_jogos_status" AS ENUM('agendado', 'encerrado', 'cancelado');
  CREATE TYPE "public"."enum_jogos_vencedor_por_wo" AS ENUM('', 'mandante', 'visitante');
  CREATE TYPE "public"."enum_sumulas_status" AS ENUM('rascunho', 'publicada');
  CREATE TYPE "public"."enum_atletas_posicoes" AS ENUM('goleiro', 'fixo', 'ala', 'pivo', 'lateral', 'zagueiro', 'volante', 'meia', 'atacante');
  CREATE TYPE "public"."enum_atletas_modalidade" AS ENUM('fut7', 'campo', 'futsal');
  CREATE TYPE "public"."enum_atletas_visibilidade" AS ENUM('publico', 'ligas-autorizadas', 'privado');
  CREATE TYPE "public"."enum_categorias_modalidade" AS ENUM('fut7', 'campo', 'futsal');
  CREATE TYPE "public"."enum_categorias_tipo" AS ENUM('base', 'adulto', 'master');
  CREATE TYPE "public"."enum_competicoes_criterios_de_desempate_criterio" AS ENUM('vitorias', 'saldo-gols', 'gols-pro', 'menos-derrotas', 'confronto-direto');
  CREATE TYPE "public"."enum_competicoes_modalidade" AS ENUM('fut7', 'campo', 'futsal');
  CREATE TYPE "public"."enum_competicoes_tabela_fonte" AS ENUM('sistema', 'externa');
  CREATE TYPE "public"."enum_competicoes_formato" AS ENUM('pontos-corridos', 'mata-mata', 'grupos');
  CREATE TYPE "public"."enum_reivindicacoes_de_perfil_status" AS ENUM('pendente', 'em-analise', 'aprovada', 'recusada');
  CREATE TYPE "public"."enum_responsaveis_parentesco" AS ENUM('mae', 'pai', 'tutor', 'outro');
  CREATE TYPE "public"."enum_responsaveis_status" AS ENUM('pendente', 'autorizado', 'revogado');
  CREATE TYPE "public"."enum_consentimentos_tipo" AS ENUM('publicacao-perfil', 'imagem-e-cards', 'disponibilidade', 'contato');
  CREATE TYPE "public"."enum_consentimentos_status" AS ENUM('concedido', 'revogado');
  CREATE TYPE "public"."enum_consentimentos_origem" AS ENUM('painel', 'cadastro', 'importado');
  CREATE TYPE "public"."enum_disponibilidades_dia_da_semana" AS ENUM('segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo');
  CREATE TYPE "public"."enum_disponibilidades_periodo" AS ENUM('manha', 'tarde', 'noite');
  CREATE TYPE "public"."enum_preferencias_modalidades" AS ENUM('fut7', 'campo', 'futsal');
  CREATE TYPE "public"."enum_preferencias_posicoes" AS ENUM('goleiro', 'fixo', 'ala', 'pivo', 'lateral', 'zagueiro', 'volante', 'meia', 'atacante');
  CREATE TYPE "public"."enum_preferencias_visibilidade" AS ENUM('publico', 'ligas-autorizadas', 'privado');
  CREATE TYPE "public"."enum_solicitacoes_de_vinculo_status" AS ENUM('pendente', 'aprovada', 'recusada', 'cancelada');
  CREATE TYPE "public"."enum_vinculos_status" AS ENUM('ativo', 'encerrado');
  CREATE TYPE "public"."enum_vinculos_origem" AS ENUM('solicitacao', 'convite', 'importado');
  CREATE TYPE "public"."enum_convites_status" AS ENUM('enviado', 'aceito', 'recusado', 'expirado');
  CREATE TYPE "public"."enum_envios_de_estatistica_status_operacional" AS ENUM('pendente', 'em-analise', 'aprovado', 'rejeitado', 'correcao-solicitada');
  CREATE TYPE "public"."enum_envios_de_estatistica_selo" AS ENUM('autodeclarado', 'revisado-pela-liga', 'revisado-pelo-scout', 'revisado-por-ambos', 'em-revisao');
  CREATE TYPE "public"."enum_revisoes_de_estatistica_trilha" AS ENUM('liga', 'scout');
  CREATE TYPE "public"."enum_revisoes_de_estatistica_decisao" AS ENUM('aprovado', 'rejeitado', 'correcao-solicitada');
  CREATE TYPE "public"."enum_evidencias_tipo" AS ENUM('sumula', 'video', 'link');
  CREATE TYPE "public"."enum_evidencias_status" AS ENUM('pendente', 'aceita', 'recusada');
  CREATE TYPE "public"."enum_modelos_de_card_formato" AS ENUM('feed', 'stories');
  CREATE TYPE "public"."enum_notificacoes_evento" AS ENUM('cadastro-atleta', 'solicitacao-vinculo', 'aprovacao-vinculo', 'recusa-vinculo', 'convite-esportivo', 'reivindicacao-perfil', 'solicitacao-revisao', 'aprovacao-estatistica', 'rejeicao-estatistica', 'correcao-estatistica');
  CREATE TYPE "public"."enum_entregas_de_notificacao_canal" AS ENUM('interno', 'email');
  CREATE TYPE "public"."enum_entregas_de_notificacao_status" AS ENUM('pendente', 'enviada', 'falhou');
  CREATE TYPE "public"."enum_caixa_de_saida_de_email_status" AS ENUM('pendente', 'enviando', 'enviado', 'falhou', 'cancelado');
  CREATE TYPE "public"."enum_sinalizadores_chave" AS ENUM('autocadastro-atleta', 'perfil-de-menores', 'cards-de-menores', 'mercado-de-atletas', 'notificacoes-email');
  CREATE TYPE "public"."enum_sinalizadores_escopo" AS ENUM('global', 'liga');
  CREATE TYPE "public"."enum_registros_de_erro_nivel" AS ENUM('erro', 'aviso', 'info');
  CREATE TYPE "public"."enum_registros_de_erro_origem" AS ENUM('api', 'admin', 'portal', 'tarefa');
  CREATE TABLE "usuarios_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "usuarios" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nome" varchar NOT NULL,
  	"papel" "enum_usuarios_papel" DEFAULT 'atleta' NOT NULL,
  	"aceitou_termos_em" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"_verified" boolean,
  	"_verificationtoken" varchar,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "usuarios_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"ligas_id" integer
  );
  
  CREATE TABLE "noticias" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"slug" varchar,
  	"texto" varchar,
  	"foto" varchar,
  	"foto_upload_id" integer,
  	"foco_desktop_x" numeric DEFAULT 50,
  	"foco_desktop_y" numeric DEFAULT 28,
  	"foco_mobile_x" numeric DEFAULT 50,
  	"foco_mobile_y" numeric DEFAULT 28,
  	"foco_card_x" numeric DEFAULT 50,
  	"foco_card_y" numeric DEFAULT 28,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_noticias_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "noticias_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"ligas_id" integer,
  	"equipes_id" integer
  );
  
  CREATE TABLE "_noticias_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_titulo" varchar,
  	"version_slug" varchar,
  	"version_texto" varchar,
  	"version_foto" varchar,
  	"version_foto_upload_id" integer,
  	"version_foco_desktop_x" numeric DEFAULT 50,
  	"version_foco_desktop_y" numeric DEFAULT 28,
  	"version_foco_mobile_x" numeric DEFAULT 50,
  	"version_foco_mobile_y" numeric DEFAULT 28,
  	"version_foco_card_x" numeric DEFAULT 50,
  	"version_foco_card_y" numeric DEFAULT 28,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__noticias_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_noticias_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"ligas_id" integer,
  	"equipes_id" integer
  );
  
  CREATE TABLE "ligas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nome" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"cidade" varchar,
  	"escudo_id" integer,
  	"cor" varchar DEFAULT '#281044',
  	"tabela_url" varchar,
  	"descricao" varchar,
  	"ficticia" boolean DEFAULT false,
  	"contato_publico" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "equipes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nome" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"liga_id" integer NOT NULL,
  	"categoria_id" integer,
  	"modalidade" "enum_equipes_modalidade" NOT NULL,
  	"escudo_id" integer,
  	"cores_primaria" varchar DEFAULT '#6422ab',
  	"cores_secundaria" varchar DEFAULT '#dfbfff',
  	"cidade" varchar,
  	"regiao" varchar,
  	"tabela_url" varchar,
  	"ativo" boolean DEFAULT true,
  	"ficticia" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "jogos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"descricao" varchar NOT NULL,
  	"liga_id" integer NOT NULL,
  	"competicao_id" integer,
  	"rodada" numeric,
  	"fase" "enum_jogos_fase" DEFAULT 'pontos-corridos',
  	"grupo" varchar,
  	"mandante" varchar NOT NULL,
  	"visitante" varchar NOT NULL,
  	"equipe_mandante_id" integer,
  	"equipe_visitante_id" integer,
  	"data_hora" timestamp(3) with time zone NOT NULL,
  	"local" varchar,
  	"status" "enum_jogos_status" DEFAULT 'agendado' NOT NULL,
  	"placar_mandante" numeric,
  	"placar_visitante" numeric,
  	"vencedor_por_wo" "enum_jogos_vencedor_por_wo",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sumulas_mandante_jogadores" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"atleta_id" integer NOT NULL,
  	"numero" numeric,
  	"titular" boolean DEFAULT true,
  	"capitao" boolean,
  	"gols" numeric DEFAULT 0,
  	"assistencias" numeric DEFAULT 0,
  	"cartao_amarelo" numeric DEFAULT 0,
  	"cartao_vermelho" numeric DEFAULT 0,
  	"cartao_azul" numeric DEFAULT 0,
  	"entrou_em" numeric,
  	"saiu_em" numeric
  );
  
  CREATE TABLE "sumulas_visitante_jogadores" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"atleta_id" integer NOT NULL,
  	"numero" numeric,
  	"titular" boolean DEFAULT true,
  	"capitao" boolean,
  	"gols" numeric DEFAULT 0,
  	"assistencias" numeric DEFAULT 0,
  	"cartao_amarelo" numeric DEFAULT 0,
  	"cartao_vermelho" numeric DEFAULT 0,
  	"cartao_azul" numeric DEFAULT 0,
  	"entrou_em" numeric,
  	"saiu_em" numeric
  );
  
  CREATE TABLE "sumulas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"jogo_id" integer NOT NULL,
  	"liga_id" integer,
  	"competicao_id" integer,
  	"arbitragem_arbitro" varchar,
  	"arbitragem_auxiliar1" varchar,
  	"arbitragem_auxiliar2" varchar,
  	"arbitragem_mesario" varchar,
  	"tempos_inicio_primeiro" varchar,
  	"tempos_fim_primeiro" varchar,
  	"tempos_acrescimo_primeiro" numeric,
  	"tempos_inicio_segundo" varchar,
  	"tempos_fim_segundo" varchar,
  	"tempos_acrescimo_segundo" numeric,
  	"mandante_equipe_id" integer,
  	"mandante_tecnico" varchar,
  	"mandante_capitao" varchar,
  	"mandante_faltas_primeiro" numeric DEFAULT 0,
  	"mandante_faltas_segundo" numeric DEFAULT 0,
  	"mandante_pedidos_de_tempo_primeiro" numeric DEFAULT 0,
  	"mandante_pedidos_de_tempo_segundo" numeric DEFAULT 0,
  	"visitante_equipe_id" integer,
  	"visitante_tecnico" varchar,
  	"visitante_capitao" varchar,
  	"visitante_faltas_primeiro" numeric DEFAULT 0,
  	"visitante_faltas_segundo" numeric DEFAULT 0,
  	"visitante_pedidos_de_tempo_primeiro" numeric DEFAULT 0,
  	"visitante_pedidos_de_tempo_segundo" numeric DEFAULT 0,
  	"observacoes" varchar,
  	"status" "enum_sumulas_status" DEFAULT 'rascunho' NOT NULL,
  	"publicada_em" timestamp(3) with time zone,
  	"publicada_por_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "midia" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"credito" varchar,
  	"restrita" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_perfil_url" varchar,
  	"sizes_perfil_width" numeric,
  	"sizes_perfil_height" numeric,
  	"sizes_perfil_mime_type" varchar,
  	"sizes_perfil_filesize" numeric,
  	"sizes_perfil_filename" varchar
  );
  
  CREATE TABLE "atletas_posicoes" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_atletas_posicoes",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "atletas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"usuario_id" integer,
  	"slug" varchar NOT NULL,
  	"nome_esportivo" varchar NOT NULL,
  	"nome_completo" varchar NOT NULL,
  	"data_nascimento" timestamp(3) with time zone NOT NULL,
  	"menor_de_idade" boolean DEFAULT false,
  	"modalidade" "enum_atletas_modalidade" NOT NULL,
  	"categoria_id" integer,
  	"foto_id" integer,
  	"bio" varchar,
  	"visibilidade" "enum_atletas_visibilidade" DEFAULT 'ligas-autorizadas' NOT NULL,
  	"publicado" boolean DEFAULT false,
  	"verificado" boolean DEFAULT false,
  	"verificado_pela_central" boolean DEFAULT false,
  	"verificado_pela_liga" boolean DEFAULT false,
  	"liga_verificadora_id" integer,
  	"verificado_em" timestamp(3) with time zone,
  	"verificado_por_id" integer,
  	"verificado_pela_liga_em" timestamp(3) with time zone,
  	"verificado_pela_liga_por_id" integer,
  	"reivindicado" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "atletas_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"usuarios_id" integer
  );
  
  CREATE TABLE "categorias" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nome" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"modalidade" "enum_categorias_modalidade" NOT NULL,
  	"tipo" "enum_categorias_tipo" NOT NULL,
  	"idade_minima" numeric,
  	"idade_maxima" numeric,
  	"ativo" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "competicoes_criterios_de_desempate" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"criterio" "enum_competicoes_criterios_de_desempate_criterio"
  );
  
  CREATE TABLE "competicoes_grupos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nome" varchar
  );
  
  CREATE TABLE "competicoes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nome" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"liga_id" integer NOT NULL,
  	"modalidade" "enum_competicoes_modalidade" NOT NULL,
  	"categoria_id" integer,
  	"temporada" varchar NOT NULL,
  	"tabela_fonte" "enum_competicoes_tabela_fonte" DEFAULT 'externa' NOT NULL,
  	"tabela_url" varchar,
  	"logo_id" integer,
  	"formato" "enum_competicoes_formato" DEFAULT 'pontos-corridos' NOT NULL,
  	"pontuacao_vitoria" numeric DEFAULT 3,
  	"pontuacao_empate" numeric DEFAULT 1,
  	"pontuacao_derrota" numeric DEFAULT 0,
  	"fase_atual" varchar,
  	"descricao" varchar,
  	"ativa" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "competicoes_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"equipes_id" integer
  );
  
  CREATE TABLE "reivindicacoes_de_perfil" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"atleta_id" integer NOT NULL,
  	"solicitante_id" integer NOT NULL,
  	"evidencia" varchar,
  	"status" "enum_reivindicacoes_de_perfil_status" DEFAULT 'pendente' NOT NULL,
  	"revisado_por_id" integer,
  	"revisado_em" timestamp(3) with time zone,
  	"observacoes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "responsaveis" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"atleta_id" integer NOT NULL,
  	"usuario_id" integer NOT NULL,
  	"parentesco" "enum_responsaveis_parentesco",
  	"status" "enum_responsaveis_status" DEFAULT 'pendente' NOT NULL,
  	"autorizado_em" timestamp(3) with time zone,
  	"documento_verificado" boolean DEFAULT false,
  	"observacoes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "consentimentos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"atleta_id" integer NOT NULL,
  	"titular_id" integer NOT NULL,
  	"tipo" "enum_consentimentos_tipo" NOT NULL,
  	"versao_do_termo" varchar NOT NULL,
  	"status" "enum_consentimentos_status" DEFAULT 'concedido' NOT NULL,
  	"origem" "enum_consentimentos_origem" DEFAULT 'painel',
  	"concedido_em" timestamp(3) with time zone,
  	"revogado_em" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "disponibilidades" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"atleta_id" integer NOT NULL,
  	"conta_id" integer,
  	"dia_da_semana" "enum_disponibilidades_dia_da_semana" NOT NULL,
  	"periodo" "enum_disponibilidades_periodo" NOT NULL,
  	"ativo" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "preferencias_modalidades" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_preferencias_modalidades",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "preferencias_posicoes" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_preferencias_posicoes",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "preferencias" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"atleta_id" integer NOT NULL,
  	"conta_id" integer,
  	"interesse_em_oportunidades" boolean DEFAULT false,
  	"cidade" varchar,
  	"regiao" varchar,
  	"visibilidade" "enum_preferencias_visibilidade" DEFAULT 'ligas-autorizadas' NOT NULL,
  	"exibir_contato" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "preferencias_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categorias_id" integer
  );
  
  CREATE TABLE "solicitacoes_de_vinculo_historico" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"status" varchar NOT NULL,
  	"em" timestamp(3) with time zone NOT NULL,
  	"autor_id" integer
  );
  
  CREATE TABLE "solicitacoes_de_vinculo" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"atleta_id" integer NOT NULL,
  	"conta_id" integer,
  	"liga_id" integer NOT NULL,
  	"equipe_id" integer NOT NULL,
  	"status" "enum_solicitacoes_de_vinculo_status" DEFAULT 'pendente' NOT NULL,
  	"solicitado_em" timestamp(3) with time zone,
  	"decidido_por_id" integer,
  	"decidido_em" timestamp(3) with time zone,
  	"observacoes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "vinculos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"atleta_id" integer NOT NULL,
  	"equipe_id" integer NOT NULL,
  	"liga_id" integer,
  	"conta_id" integer,
  	"temporada" varchar NOT NULL,
  	"status" "enum_vinculos_status" DEFAULT 'ativo' NOT NULL,
  	"inicio" timestamp(3) with time zone,
  	"fim" timestamp(3) with time zone,
  	"aprovado_por_id" integer,
  	"aprovado_em" timestamp(3) with time zone,
  	"origem" "enum_vinculos_origem" DEFAULT 'solicitacao',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "convites" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"atleta_id" integer NOT NULL,
  	"conta_id" integer,
  	"liga_id" integer NOT NULL,
  	"equipe_id" integer NOT NULL,
  	"mensagem" varchar,
  	"status" "enum_convites_status" DEFAULT 'enviado' NOT NULL,
  	"aceite" varchar,
  	"expira_em" timestamp(3) with time zone,
  	"enviado_por_id" integer,
  	"encaminhado_ao_responsavel" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "envios_de_estatistica" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"atleta_id" integer NOT NULL,
  	"conta_id" integer,
  	"liga_id" integer NOT NULL,
  	"competicao_id" integer NOT NULL,
  	"temporada" varchar NOT NULL,
  	"partida" varchar,
  	"metricas_jogos" numeric DEFAULT 0,
  	"metricas_gols" numeric DEFAULT 0,
  	"metricas_assistencias" numeric DEFAULT 0,
  	"metricas_defesas" numeric DEFAULT 0,
  	"metricas_cartoes_amarelos" numeric DEFAULT 0,
  	"metricas_cartoes_vermelhos" numeric DEFAULT 0,
  	"autodeclarado" boolean DEFAULT true,
  	"status_operacional" "enum_envios_de_estatistica_status_operacional" DEFAULT 'pendente' NOT NULL,
  	"selo" "enum_envios_de_estatistica_selo" DEFAULT 'autodeclarado' NOT NULL,
  	"versao" numeric DEFAULT 1 NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "revisoes_de_estatistica" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"envio_id" integer NOT NULL,
  	"liga_id" integer,
  	"conta_id" integer,
  	"revisor_id" integer NOT NULL,
  	"trilha" "enum_revisoes_de_estatistica_trilha" NOT NULL,
  	"decisao" "enum_revisoes_de_estatistica_decisao" NOT NULL,
  	"observacoes" varchar NOT NULL,
  	"revisado_em" timestamp(3) with time zone NOT NULL,
  	"versao_dos_dados" numeric NOT NULL,
  	"hash_dos_dados" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "curtidas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"quem_id" integer NOT NULL,
  	"alvo_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "evidencias" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"envio_id" integer NOT NULL,
  	"liga_id" integer,
  	"conta_id" integer,
  	"tipo" "enum_evidencias_tipo" NOT NULL,
  	"url" varchar,
  	"arquivo_id" integer,
  	"status" "enum_evidencias_status" DEFAULT 'pendente' NOT NULL,
  	"observacoes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "modelos_de_card" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nome" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"formato" "enum_modelos_de_card_formato" NOT NULL,
  	"largura" numeric,
  	"altura" numeric,
  	"cores_fundo" varchar DEFAULT '#3c1a5b',
  	"cores_texto" varchar DEFAULT '#ffffff',
  	"cores_destaque" varchar DEFAULT '#a875ff',
  	"identidade" varchar,
  	"origem_das_estatisticas" varchar DEFAULT 'Estatísticas verificadas · Central das Ligas',
  	"ativo" boolean DEFAULT true,
  	"permite_menores" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "notificacoes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"usuario_id" integer NOT NULL,
  	"evento" "enum_notificacoes_evento" NOT NULL,
  	"titulo" varchar NOT NULL,
  	"corpo" varchar,
  	"referencia_colecao" varchar,
  	"lida_em" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "entregas_de_notificacao" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"notificacao_id" integer NOT NULL,
  	"canal" "enum_entregas_de_notificacao_canal" NOT NULL,
  	"status" "enum_entregas_de_notificacao_status" DEFAULT 'pendente' NOT NULL,
  	"tentativas" numeric DEFAULT 0,
  	"erro" varchar,
  	"enviada_em" timestamp(3) with time zone,
  	"chave_de_idempotencia" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "caixa_de_saida_de_email" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"para" varchar NOT NULL,
  	"assunto" varchar NOT NULL,
  	"html" varchar NOT NULL,
  	"texto" varchar,
  	"modelo" varchar,
  	"status" "enum_caixa_de_saida_de_email_status" DEFAULT 'pendente' NOT NULL,
  	"tentativas" numeric DEFAULT 0,
  	"proxima_tentativa" timestamp(3) with time zone,
  	"erro" varchar,
  	"provedor" varchar,
  	"referencia_do_provedor" varchar,
  	"enviado_em" timestamp(3) with time zone,
  	"entrega_id" integer,
  	"chave_de_deduplicacao" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sinalizadores" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"chave" "enum_sinalizadores_chave" NOT NULL,
  	"descricao" varchar NOT NULL,
  	"ativo" boolean DEFAULT false,
  	"escopo" "enum_sinalizadores_escopo" DEFAULT 'global',
  	"liga_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "registros_de_erro" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nivel" "enum_registros_de_erro_nivel" DEFAULT 'erro' NOT NULL,
  	"mensagem" varchar NOT NULL,
  	"origem" "enum_registros_de_erro_origem" DEFAULT 'api',
  	"rota" varchar,
  	"metodo" varchar,
  	"status" numeric,
  	"pilha" varchar,
  	"contexto" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"usuarios_id" integer,
  	"noticias_id" integer,
  	"ligas_id" integer,
  	"equipes_id" integer,
  	"jogos_id" integer,
  	"sumulas_id" integer,
  	"midia_id" integer,
  	"atletas_id" integer,
  	"categorias_id" integer,
  	"competicoes_id" integer,
  	"reivindicacoes_de_perfil_id" integer,
  	"responsaveis_id" integer,
  	"consentimentos_id" integer,
  	"disponibilidades_id" integer,
  	"preferencias_id" integer,
  	"solicitacoes_de_vinculo_id" integer,
  	"vinculos_id" integer,
  	"convites_id" integer,
  	"envios_de_estatistica_id" integer,
  	"revisoes_de_estatistica_id" integer,
  	"curtidas_id" integer,
  	"evidencias_id" integer,
  	"modelos_de_card_id" integer,
  	"notificacoes_id" integer,
  	"entregas_de_notificacao_id" integer,
  	"caixa_de_saida_de_email_id" integer,
  	"sinalizadores_id" integer,
  	"registros_de_erro_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"usuarios_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "usuarios_sessions" ADD CONSTRAINT "usuarios_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "usuarios_rels" ADD CONSTRAINT "usuarios_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "usuarios_rels" ADD CONSTRAINT "usuarios_rels_ligas_fk" FOREIGN KEY ("ligas_id") REFERENCES "public"."ligas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "noticias" ADD CONSTRAINT "noticias_foto_upload_id_midia_id_fk" FOREIGN KEY ("foto_upload_id") REFERENCES "public"."midia"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "noticias_rels" ADD CONSTRAINT "noticias_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."noticias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "noticias_rels" ADD CONSTRAINT "noticias_rels_ligas_fk" FOREIGN KEY ("ligas_id") REFERENCES "public"."ligas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "noticias_rels" ADD CONSTRAINT "noticias_rels_equipes_fk" FOREIGN KEY ("equipes_id") REFERENCES "public"."equipes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_noticias_v" ADD CONSTRAINT "_noticias_v_parent_id_noticias_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."noticias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_noticias_v" ADD CONSTRAINT "_noticias_v_version_foto_upload_id_midia_id_fk" FOREIGN KEY ("version_foto_upload_id") REFERENCES "public"."midia"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_noticias_v_rels" ADD CONSTRAINT "_noticias_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_noticias_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_noticias_v_rels" ADD CONSTRAINT "_noticias_v_rels_ligas_fk" FOREIGN KEY ("ligas_id") REFERENCES "public"."ligas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_noticias_v_rels" ADD CONSTRAINT "_noticias_v_rels_equipes_fk" FOREIGN KEY ("equipes_id") REFERENCES "public"."equipes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ligas" ADD CONSTRAINT "ligas_escudo_id_midia_id_fk" FOREIGN KEY ("escudo_id") REFERENCES "public"."midia"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "equipes" ADD CONSTRAINT "equipes_liga_id_ligas_id_fk" FOREIGN KEY ("liga_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "equipes" ADD CONSTRAINT "equipes_categoria_id_categorias_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "public"."categorias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "equipes" ADD CONSTRAINT "equipes_escudo_id_midia_id_fk" FOREIGN KEY ("escudo_id") REFERENCES "public"."midia"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "jogos" ADD CONSTRAINT "jogos_liga_id_ligas_id_fk" FOREIGN KEY ("liga_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "jogos" ADD CONSTRAINT "jogos_competicao_id_competicoes_id_fk" FOREIGN KEY ("competicao_id") REFERENCES "public"."competicoes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "jogos" ADD CONSTRAINT "jogos_equipe_mandante_id_equipes_id_fk" FOREIGN KEY ("equipe_mandante_id") REFERENCES "public"."equipes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "jogos" ADD CONSTRAINT "jogos_equipe_visitante_id_equipes_id_fk" FOREIGN KEY ("equipe_visitante_id") REFERENCES "public"."equipes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sumulas_mandante_jogadores" ADD CONSTRAINT "sumulas_mandante_jogadores_atleta_id_atletas_id_fk" FOREIGN KEY ("atleta_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sumulas_mandante_jogadores" ADD CONSTRAINT "sumulas_mandante_jogadores_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sumulas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sumulas_visitante_jogadores" ADD CONSTRAINT "sumulas_visitante_jogadores_atleta_id_atletas_id_fk" FOREIGN KEY ("atleta_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sumulas_visitante_jogadores" ADD CONSTRAINT "sumulas_visitante_jogadores_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sumulas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sumulas" ADD CONSTRAINT "sumulas_jogo_id_jogos_id_fk" FOREIGN KEY ("jogo_id") REFERENCES "public"."jogos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sumulas" ADD CONSTRAINT "sumulas_liga_id_ligas_id_fk" FOREIGN KEY ("liga_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sumulas" ADD CONSTRAINT "sumulas_competicao_id_competicoes_id_fk" FOREIGN KEY ("competicao_id") REFERENCES "public"."competicoes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sumulas" ADD CONSTRAINT "sumulas_mandante_equipe_id_equipes_id_fk" FOREIGN KEY ("mandante_equipe_id") REFERENCES "public"."equipes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sumulas" ADD CONSTRAINT "sumulas_visitante_equipe_id_equipes_id_fk" FOREIGN KEY ("visitante_equipe_id") REFERENCES "public"."equipes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sumulas" ADD CONSTRAINT "sumulas_publicada_por_id_usuarios_id_fk" FOREIGN KEY ("publicada_por_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "atletas_posicoes" ADD CONSTRAINT "atletas_posicoes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."atletas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "atletas" ADD CONSTRAINT "atletas_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "atletas" ADD CONSTRAINT "atletas_categoria_id_categorias_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "public"."categorias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "atletas" ADD CONSTRAINT "atletas_foto_id_midia_id_fk" FOREIGN KEY ("foto_id") REFERENCES "public"."midia"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "atletas" ADD CONSTRAINT "atletas_liga_verificadora_id_ligas_id_fk" FOREIGN KEY ("liga_verificadora_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "atletas" ADD CONSTRAINT "atletas_verificado_por_id_usuarios_id_fk" FOREIGN KEY ("verificado_por_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "atletas" ADD CONSTRAINT "atletas_verificado_pela_liga_por_id_usuarios_id_fk" FOREIGN KEY ("verificado_pela_liga_por_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "atletas_rels" ADD CONSTRAINT "atletas_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."atletas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "atletas_rels" ADD CONSTRAINT "atletas_rels_usuarios_fk" FOREIGN KEY ("usuarios_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "competicoes_criterios_de_desempate" ADD CONSTRAINT "competicoes_criterios_de_desempate_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."competicoes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "competicoes_grupos" ADD CONSTRAINT "competicoes_grupos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."competicoes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "competicoes" ADD CONSTRAINT "competicoes_liga_id_ligas_id_fk" FOREIGN KEY ("liga_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "competicoes" ADD CONSTRAINT "competicoes_categoria_id_categorias_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "public"."categorias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "competicoes" ADD CONSTRAINT "competicoes_logo_id_midia_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."midia"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "competicoes_rels" ADD CONSTRAINT "competicoes_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."competicoes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "competicoes_rels" ADD CONSTRAINT "competicoes_rels_equipes_fk" FOREIGN KEY ("equipes_id") REFERENCES "public"."equipes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reivindicacoes_de_perfil" ADD CONSTRAINT "reivindicacoes_de_perfil_atleta_id_atletas_id_fk" FOREIGN KEY ("atleta_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reivindicacoes_de_perfil" ADD CONSTRAINT "reivindicacoes_de_perfil_solicitante_id_usuarios_id_fk" FOREIGN KEY ("solicitante_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reivindicacoes_de_perfil" ADD CONSTRAINT "reivindicacoes_de_perfil_revisado_por_id_usuarios_id_fk" FOREIGN KEY ("revisado_por_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "responsaveis" ADD CONSTRAINT "responsaveis_atleta_id_atletas_id_fk" FOREIGN KEY ("atleta_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "responsaveis" ADD CONSTRAINT "responsaveis_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "consentimentos" ADD CONSTRAINT "consentimentos_atleta_id_atletas_id_fk" FOREIGN KEY ("atleta_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "consentimentos" ADD CONSTRAINT "consentimentos_titular_id_usuarios_id_fk" FOREIGN KEY ("titular_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "disponibilidades" ADD CONSTRAINT "disponibilidades_atleta_id_atletas_id_fk" FOREIGN KEY ("atleta_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "disponibilidades" ADD CONSTRAINT "disponibilidades_conta_id_usuarios_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "preferencias_modalidades" ADD CONSTRAINT "preferencias_modalidades_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."preferencias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "preferencias_posicoes" ADD CONSTRAINT "preferencias_posicoes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."preferencias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "preferencias" ADD CONSTRAINT "preferencias_atleta_id_atletas_id_fk" FOREIGN KEY ("atleta_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "preferencias" ADD CONSTRAINT "preferencias_conta_id_usuarios_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "preferencias_rels" ADD CONSTRAINT "preferencias_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."preferencias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "preferencias_rels" ADD CONSTRAINT "preferencias_rels_categorias_fk" FOREIGN KEY ("categorias_id") REFERENCES "public"."categorias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "solicitacoes_de_vinculo_historico" ADD CONSTRAINT "solicitacoes_de_vinculo_historico_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "solicitacoes_de_vinculo_historico" ADD CONSTRAINT "solicitacoes_de_vinculo_historico_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."solicitacoes_de_vinculo"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "solicitacoes_de_vinculo" ADD CONSTRAINT "solicitacoes_de_vinculo_atleta_id_atletas_id_fk" FOREIGN KEY ("atleta_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "solicitacoes_de_vinculo" ADD CONSTRAINT "solicitacoes_de_vinculo_conta_id_usuarios_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "solicitacoes_de_vinculo" ADD CONSTRAINT "solicitacoes_de_vinculo_liga_id_ligas_id_fk" FOREIGN KEY ("liga_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "solicitacoes_de_vinculo" ADD CONSTRAINT "solicitacoes_de_vinculo_equipe_id_equipes_id_fk" FOREIGN KEY ("equipe_id") REFERENCES "public"."equipes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "solicitacoes_de_vinculo" ADD CONSTRAINT "solicitacoes_de_vinculo_decidido_por_id_usuarios_id_fk" FOREIGN KEY ("decidido_por_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vinculos" ADD CONSTRAINT "vinculos_atleta_id_atletas_id_fk" FOREIGN KEY ("atleta_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vinculos" ADD CONSTRAINT "vinculos_equipe_id_equipes_id_fk" FOREIGN KEY ("equipe_id") REFERENCES "public"."equipes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vinculos" ADD CONSTRAINT "vinculos_liga_id_ligas_id_fk" FOREIGN KEY ("liga_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vinculos" ADD CONSTRAINT "vinculos_conta_id_usuarios_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vinculos" ADD CONSTRAINT "vinculos_aprovado_por_id_usuarios_id_fk" FOREIGN KEY ("aprovado_por_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "convites" ADD CONSTRAINT "convites_atleta_id_atletas_id_fk" FOREIGN KEY ("atleta_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "convites" ADD CONSTRAINT "convites_conta_id_usuarios_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "convites" ADD CONSTRAINT "convites_liga_id_ligas_id_fk" FOREIGN KEY ("liga_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "convites" ADD CONSTRAINT "convites_equipe_id_equipes_id_fk" FOREIGN KEY ("equipe_id") REFERENCES "public"."equipes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "convites" ADD CONSTRAINT "convites_enviado_por_id_usuarios_id_fk" FOREIGN KEY ("enviado_por_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "envios_de_estatistica" ADD CONSTRAINT "envios_de_estatistica_atleta_id_atletas_id_fk" FOREIGN KEY ("atleta_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "envios_de_estatistica" ADD CONSTRAINT "envios_de_estatistica_conta_id_usuarios_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "envios_de_estatistica" ADD CONSTRAINT "envios_de_estatistica_liga_id_ligas_id_fk" FOREIGN KEY ("liga_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "envios_de_estatistica" ADD CONSTRAINT "envios_de_estatistica_competicao_id_competicoes_id_fk" FOREIGN KEY ("competicao_id") REFERENCES "public"."competicoes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "revisoes_de_estatistica" ADD CONSTRAINT "revisoes_de_estatistica_envio_id_envios_de_estatistica_id_fk" FOREIGN KEY ("envio_id") REFERENCES "public"."envios_de_estatistica"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "revisoes_de_estatistica" ADD CONSTRAINT "revisoes_de_estatistica_liga_id_ligas_id_fk" FOREIGN KEY ("liga_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "revisoes_de_estatistica" ADD CONSTRAINT "revisoes_de_estatistica_conta_id_usuarios_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "revisoes_de_estatistica" ADD CONSTRAINT "revisoes_de_estatistica_revisor_id_usuarios_id_fk" FOREIGN KEY ("revisor_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "curtidas" ADD CONSTRAINT "curtidas_quem_id_atletas_id_fk" FOREIGN KEY ("quem_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "curtidas" ADD CONSTRAINT "curtidas_alvo_id_atletas_id_fk" FOREIGN KEY ("alvo_id") REFERENCES "public"."atletas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "evidencias" ADD CONSTRAINT "evidencias_envio_id_envios_de_estatistica_id_fk" FOREIGN KEY ("envio_id") REFERENCES "public"."envios_de_estatistica"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "evidencias" ADD CONSTRAINT "evidencias_liga_id_ligas_id_fk" FOREIGN KEY ("liga_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "evidencias" ADD CONSTRAINT "evidencias_conta_id_usuarios_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "evidencias" ADD CONSTRAINT "evidencias_arquivo_id_midia_id_fk" FOREIGN KEY ("arquivo_id") REFERENCES "public"."midia"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notificacoes" ADD CONSTRAINT "notificacoes_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "entregas_de_notificacao" ADD CONSTRAINT "entregas_de_notificacao_notificacao_id_notificacoes_id_fk" FOREIGN KEY ("notificacao_id") REFERENCES "public"."notificacoes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "caixa_de_saida_de_email" ADD CONSTRAINT "caixa_de_saida_de_email_entrega_id_entregas_de_notificacao_id_fk" FOREIGN KEY ("entrega_id") REFERENCES "public"."entregas_de_notificacao"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sinalizadores" ADD CONSTRAINT "sinalizadores_liga_id_ligas_id_fk" FOREIGN KEY ("liga_id") REFERENCES "public"."ligas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_usuarios_fk" FOREIGN KEY ("usuarios_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_noticias_fk" FOREIGN KEY ("noticias_id") REFERENCES "public"."noticias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ligas_fk" FOREIGN KEY ("ligas_id") REFERENCES "public"."ligas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_equipes_fk" FOREIGN KEY ("equipes_id") REFERENCES "public"."equipes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_jogos_fk" FOREIGN KEY ("jogos_id") REFERENCES "public"."jogos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sumulas_fk" FOREIGN KEY ("sumulas_id") REFERENCES "public"."sumulas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_midia_fk" FOREIGN KEY ("midia_id") REFERENCES "public"."midia"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_atletas_fk" FOREIGN KEY ("atletas_id") REFERENCES "public"."atletas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_categorias_fk" FOREIGN KEY ("categorias_id") REFERENCES "public"."categorias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_competicoes_fk" FOREIGN KEY ("competicoes_id") REFERENCES "public"."competicoes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reivindicacoes_de_perfil_fk" FOREIGN KEY ("reivindicacoes_de_perfil_id") REFERENCES "public"."reivindicacoes_de_perfil"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_responsaveis_fk" FOREIGN KEY ("responsaveis_id") REFERENCES "public"."responsaveis"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_consentimentos_fk" FOREIGN KEY ("consentimentos_id") REFERENCES "public"."consentimentos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_disponibilidades_fk" FOREIGN KEY ("disponibilidades_id") REFERENCES "public"."disponibilidades"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_preferencias_fk" FOREIGN KEY ("preferencias_id") REFERENCES "public"."preferencias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_solicitacoes_de_vinculo_fk" FOREIGN KEY ("solicitacoes_de_vinculo_id") REFERENCES "public"."solicitacoes_de_vinculo"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_vinculos_fk" FOREIGN KEY ("vinculos_id") REFERENCES "public"."vinculos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_convites_fk" FOREIGN KEY ("convites_id") REFERENCES "public"."convites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_envios_de_estatistica_fk" FOREIGN KEY ("envios_de_estatistica_id") REFERENCES "public"."envios_de_estatistica"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_revisoes_de_estatistica_fk" FOREIGN KEY ("revisoes_de_estatistica_id") REFERENCES "public"."revisoes_de_estatistica"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_curtidas_fk" FOREIGN KEY ("curtidas_id") REFERENCES "public"."curtidas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_evidencias_fk" FOREIGN KEY ("evidencias_id") REFERENCES "public"."evidencias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_modelos_de_card_fk" FOREIGN KEY ("modelos_de_card_id") REFERENCES "public"."modelos_de_card"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notificacoes_fk" FOREIGN KEY ("notificacoes_id") REFERENCES "public"."notificacoes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_entregas_de_notificacao_fk" FOREIGN KEY ("entregas_de_notificacao_id") REFERENCES "public"."entregas_de_notificacao"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_caixa_de_saida_de_email_fk" FOREIGN KEY ("caixa_de_saida_de_email_id") REFERENCES "public"."caixa_de_saida_de_email"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sinalizadores_fk" FOREIGN KEY ("sinalizadores_id") REFERENCES "public"."sinalizadores"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_registros_de_erro_fk" FOREIGN KEY ("registros_de_erro_id") REFERENCES "public"."registros_de_erro"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_usuarios_fk" FOREIGN KEY ("usuarios_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "usuarios_sessions_order_idx" ON "usuarios_sessions" USING btree ("_order");
  CREATE INDEX "usuarios_sessions_parent_id_idx" ON "usuarios_sessions" USING btree ("_parent_id");
  CREATE INDEX "usuarios_updated_at_idx" ON "usuarios" USING btree ("updated_at");
  CREATE INDEX "usuarios_created_at_idx" ON "usuarios" USING btree ("created_at");
  CREATE UNIQUE INDEX "usuarios_email_idx" ON "usuarios" USING btree ("email");
  CREATE INDEX "usuarios_rels_order_idx" ON "usuarios_rels" USING btree ("order");
  CREATE INDEX "usuarios_rels_parent_idx" ON "usuarios_rels" USING btree ("parent_id");
  CREATE INDEX "usuarios_rels_path_idx" ON "usuarios_rels" USING btree ("path");
  CREATE INDEX "usuarios_rels_ligas_id_idx" ON "usuarios_rels" USING btree ("ligas_id");
  CREATE UNIQUE INDEX "noticias_slug_idx" ON "noticias" USING btree ("slug");
  CREATE INDEX "noticias_foto_upload_idx" ON "noticias" USING btree ("foto_upload_id");
  CREATE INDEX "noticias_updated_at_idx" ON "noticias" USING btree ("updated_at");
  CREATE INDEX "noticias_created_at_idx" ON "noticias" USING btree ("created_at");
  CREATE INDEX "noticias__status_idx" ON "noticias" USING btree ("_status");
  CREATE INDEX "noticias_rels_order_idx" ON "noticias_rels" USING btree ("order");
  CREATE INDEX "noticias_rels_parent_idx" ON "noticias_rels" USING btree ("parent_id");
  CREATE INDEX "noticias_rels_path_idx" ON "noticias_rels" USING btree ("path");
  CREATE INDEX "noticias_rels_ligas_id_idx" ON "noticias_rels" USING btree ("ligas_id");
  CREATE INDEX "noticias_rels_equipes_id_idx" ON "noticias_rels" USING btree ("equipes_id");
  CREATE INDEX "_noticias_v_parent_idx" ON "_noticias_v" USING btree ("parent_id");
  CREATE INDEX "_noticias_v_version_version_slug_idx" ON "_noticias_v" USING btree ("version_slug");
  CREATE INDEX "_noticias_v_version_version_foto_upload_idx" ON "_noticias_v" USING btree ("version_foto_upload_id");
  CREATE INDEX "_noticias_v_version_version_updated_at_idx" ON "_noticias_v" USING btree ("version_updated_at");
  CREATE INDEX "_noticias_v_version_version_created_at_idx" ON "_noticias_v" USING btree ("version_created_at");
  CREATE INDEX "_noticias_v_version_version__status_idx" ON "_noticias_v" USING btree ("version__status");
  CREATE INDEX "_noticias_v_created_at_idx" ON "_noticias_v" USING btree ("created_at");
  CREATE INDEX "_noticias_v_updated_at_idx" ON "_noticias_v" USING btree ("updated_at");
  CREATE INDEX "_noticias_v_latest_idx" ON "_noticias_v" USING btree ("latest");
  CREATE INDEX "_noticias_v_rels_order_idx" ON "_noticias_v_rels" USING btree ("order");
  CREATE INDEX "_noticias_v_rels_parent_idx" ON "_noticias_v_rels" USING btree ("parent_id");
  CREATE INDEX "_noticias_v_rels_path_idx" ON "_noticias_v_rels" USING btree ("path");
  CREATE INDEX "_noticias_v_rels_ligas_id_idx" ON "_noticias_v_rels" USING btree ("ligas_id");
  CREATE INDEX "_noticias_v_rels_equipes_id_idx" ON "_noticias_v_rels" USING btree ("equipes_id");
  CREATE UNIQUE INDEX "ligas_slug_idx" ON "ligas" USING btree ("slug");
  CREATE INDEX "ligas_escudo_idx" ON "ligas" USING btree ("escudo_id");
  CREATE INDEX "ligas_updated_at_idx" ON "ligas" USING btree ("updated_at");
  CREATE INDEX "ligas_created_at_idx" ON "ligas" USING btree ("created_at");
  CREATE UNIQUE INDEX "equipes_slug_idx" ON "equipes" USING btree ("slug");
  CREATE INDEX "equipes_liga_idx" ON "equipes" USING btree ("liga_id");
  CREATE INDEX "equipes_categoria_idx" ON "equipes" USING btree ("categoria_id");
  CREATE INDEX "equipes_escudo_idx" ON "equipes" USING btree ("escudo_id");
  CREATE INDEX "equipes_updated_at_idx" ON "equipes" USING btree ("updated_at");
  CREATE INDEX "equipes_created_at_idx" ON "equipes" USING btree ("created_at");
  CREATE INDEX "jogos_liga_idx" ON "jogos" USING btree ("liga_id");
  CREATE INDEX "jogos_competicao_idx" ON "jogos" USING btree ("competicao_id");
  CREATE INDEX "jogos_equipe_mandante_idx" ON "jogos" USING btree ("equipe_mandante_id");
  CREATE INDEX "jogos_equipe_visitante_idx" ON "jogos" USING btree ("equipe_visitante_id");
  CREATE INDEX "jogos_updated_at_idx" ON "jogos" USING btree ("updated_at");
  CREATE INDEX "jogos_created_at_idx" ON "jogos" USING btree ("created_at");
  CREATE INDEX "sumulas_mandante_jogadores_order_idx" ON "sumulas_mandante_jogadores" USING btree ("_order");
  CREATE INDEX "sumulas_mandante_jogadores_parent_id_idx" ON "sumulas_mandante_jogadores" USING btree ("_parent_id");
  CREATE INDEX "sumulas_mandante_jogadores_atleta_idx" ON "sumulas_mandante_jogadores" USING btree ("atleta_id");
  CREATE INDEX "sumulas_visitante_jogadores_order_idx" ON "sumulas_visitante_jogadores" USING btree ("_order");
  CREATE INDEX "sumulas_visitante_jogadores_parent_id_idx" ON "sumulas_visitante_jogadores" USING btree ("_parent_id");
  CREATE INDEX "sumulas_visitante_jogadores_atleta_idx" ON "sumulas_visitante_jogadores" USING btree ("atleta_id");
  CREATE UNIQUE INDEX "sumulas_jogo_idx" ON "sumulas" USING btree ("jogo_id");
  CREATE INDEX "sumulas_liga_idx" ON "sumulas" USING btree ("liga_id");
  CREATE INDEX "sumulas_competicao_idx" ON "sumulas" USING btree ("competicao_id");
  CREATE INDEX "sumulas_mandante_mandante_equipe_idx" ON "sumulas" USING btree ("mandante_equipe_id");
  CREATE INDEX "sumulas_visitante_visitante_equipe_idx" ON "sumulas" USING btree ("visitante_equipe_id");
  CREATE INDEX "sumulas_publicada_por_idx" ON "sumulas" USING btree ("publicada_por_id");
  CREATE INDEX "sumulas_updated_at_idx" ON "sumulas" USING btree ("updated_at");
  CREATE INDEX "sumulas_created_at_idx" ON "sumulas" USING btree ("created_at");
  CREATE INDEX "midia_updated_at_idx" ON "midia" USING btree ("updated_at");
  CREATE INDEX "midia_created_at_idx" ON "midia" USING btree ("created_at");
  CREATE UNIQUE INDEX "midia_filename_idx" ON "midia" USING btree ("filename");
  CREATE INDEX "midia_sizes_card_sizes_card_filename_idx" ON "midia" USING btree ("sizes_card_filename");
  CREATE INDEX "midia_sizes_perfil_sizes_perfil_filename_idx" ON "midia" USING btree ("sizes_perfil_filename");
  CREATE INDEX "atletas_posicoes_order_idx" ON "atletas_posicoes" USING btree ("order");
  CREATE INDEX "atletas_posicoes_parent_idx" ON "atletas_posicoes" USING btree ("parent_id");
  CREATE INDEX "atletas_usuario_idx" ON "atletas" USING btree ("usuario_id");
  CREATE UNIQUE INDEX "atletas_slug_idx" ON "atletas" USING btree ("slug");
  CREATE INDEX "atletas_categoria_idx" ON "atletas" USING btree ("categoria_id");
  CREATE INDEX "atletas_foto_idx" ON "atletas" USING btree ("foto_id");
  CREATE INDEX "atletas_liga_verificadora_idx" ON "atletas" USING btree ("liga_verificadora_id");
  CREATE INDEX "atletas_verificado_por_idx" ON "atletas" USING btree ("verificado_por_id");
  CREATE INDEX "atletas_verificado_pela_liga_por_idx" ON "atletas" USING btree ("verificado_pela_liga_por_id");
  CREATE INDEX "atletas_updated_at_idx" ON "atletas" USING btree ("updated_at");
  CREATE INDEX "atletas_created_at_idx" ON "atletas" USING btree ("created_at");
  CREATE INDEX "atletas_rels_order_idx" ON "atletas_rels" USING btree ("order");
  CREATE INDEX "atletas_rels_parent_idx" ON "atletas_rels" USING btree ("parent_id");
  CREATE INDEX "atletas_rels_path_idx" ON "atletas_rels" USING btree ("path");
  CREATE INDEX "atletas_rels_usuarios_id_idx" ON "atletas_rels" USING btree ("usuarios_id");
  CREATE UNIQUE INDEX "categorias_slug_idx" ON "categorias" USING btree ("slug");
  CREATE INDEX "categorias_updated_at_idx" ON "categorias" USING btree ("updated_at");
  CREATE INDEX "categorias_created_at_idx" ON "categorias" USING btree ("created_at");
  CREATE INDEX "competicoes_criterios_de_desempate_order_idx" ON "competicoes_criterios_de_desempate" USING btree ("_order");
  CREATE INDEX "competicoes_criterios_de_desempate_parent_id_idx" ON "competicoes_criterios_de_desempate" USING btree ("_parent_id");
  CREATE INDEX "competicoes_grupos_order_idx" ON "competicoes_grupos" USING btree ("_order");
  CREATE INDEX "competicoes_grupos_parent_id_idx" ON "competicoes_grupos" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "competicoes_slug_idx" ON "competicoes" USING btree ("slug");
  CREATE INDEX "competicoes_liga_idx" ON "competicoes" USING btree ("liga_id");
  CREATE INDEX "competicoes_categoria_idx" ON "competicoes" USING btree ("categoria_id");
  CREATE INDEX "competicoes_logo_idx" ON "competicoes" USING btree ("logo_id");
  CREATE INDEX "competicoes_updated_at_idx" ON "competicoes" USING btree ("updated_at");
  CREATE INDEX "competicoes_created_at_idx" ON "competicoes" USING btree ("created_at");
  CREATE INDEX "competicoes_rels_order_idx" ON "competicoes_rels" USING btree ("order");
  CREATE INDEX "competicoes_rels_parent_idx" ON "competicoes_rels" USING btree ("parent_id");
  CREATE INDEX "competicoes_rels_path_idx" ON "competicoes_rels" USING btree ("path");
  CREATE INDEX "competicoes_rels_equipes_id_idx" ON "competicoes_rels" USING btree ("equipes_id");
  CREATE INDEX "reivindicacoes_de_perfil_atleta_idx" ON "reivindicacoes_de_perfil" USING btree ("atleta_id");
  CREATE INDEX "reivindicacoes_de_perfil_solicitante_idx" ON "reivindicacoes_de_perfil" USING btree ("solicitante_id");
  CREATE INDEX "reivindicacoes_de_perfil_revisado_por_idx" ON "reivindicacoes_de_perfil" USING btree ("revisado_por_id");
  CREATE INDEX "reivindicacoes_de_perfil_updated_at_idx" ON "reivindicacoes_de_perfil" USING btree ("updated_at");
  CREATE INDEX "reivindicacoes_de_perfil_created_at_idx" ON "reivindicacoes_de_perfil" USING btree ("created_at");
  CREATE INDEX "responsaveis_atleta_idx" ON "responsaveis" USING btree ("atleta_id");
  CREATE INDEX "responsaveis_usuario_idx" ON "responsaveis" USING btree ("usuario_id");
  CREATE INDEX "responsaveis_updated_at_idx" ON "responsaveis" USING btree ("updated_at");
  CREATE INDEX "responsaveis_created_at_idx" ON "responsaveis" USING btree ("created_at");
  CREATE INDEX "consentimentos_atleta_idx" ON "consentimentos" USING btree ("atleta_id");
  CREATE INDEX "consentimentos_titular_idx" ON "consentimentos" USING btree ("titular_id");
  CREATE INDEX "consentimentos_updated_at_idx" ON "consentimentos" USING btree ("updated_at");
  CREATE INDEX "consentimentos_created_at_idx" ON "consentimentos" USING btree ("created_at");
  CREATE INDEX "disponibilidades_atleta_idx" ON "disponibilidades" USING btree ("atleta_id");
  CREATE INDEX "disponibilidades_conta_idx" ON "disponibilidades" USING btree ("conta_id");
  CREATE INDEX "disponibilidades_updated_at_idx" ON "disponibilidades" USING btree ("updated_at");
  CREATE INDEX "disponibilidades_created_at_idx" ON "disponibilidades" USING btree ("created_at");
  CREATE INDEX "preferencias_modalidades_order_idx" ON "preferencias_modalidades" USING btree ("order");
  CREATE INDEX "preferencias_modalidades_parent_idx" ON "preferencias_modalidades" USING btree ("parent_id");
  CREATE INDEX "preferencias_posicoes_order_idx" ON "preferencias_posicoes" USING btree ("order");
  CREATE INDEX "preferencias_posicoes_parent_idx" ON "preferencias_posicoes" USING btree ("parent_id");
  CREATE UNIQUE INDEX "preferencias_atleta_idx" ON "preferencias" USING btree ("atleta_id");
  CREATE INDEX "preferencias_conta_idx" ON "preferencias" USING btree ("conta_id");
  CREATE INDEX "preferencias_updated_at_idx" ON "preferencias" USING btree ("updated_at");
  CREATE INDEX "preferencias_created_at_idx" ON "preferencias" USING btree ("created_at");
  CREATE INDEX "preferencias_rels_order_idx" ON "preferencias_rels" USING btree ("order");
  CREATE INDEX "preferencias_rels_parent_idx" ON "preferencias_rels" USING btree ("parent_id");
  CREATE INDEX "preferencias_rels_path_idx" ON "preferencias_rels" USING btree ("path");
  CREATE INDEX "preferencias_rels_categorias_id_idx" ON "preferencias_rels" USING btree ("categorias_id");
  CREATE INDEX "solicitacoes_de_vinculo_historico_order_idx" ON "solicitacoes_de_vinculo_historico" USING btree ("_order");
  CREATE INDEX "solicitacoes_de_vinculo_historico_parent_id_idx" ON "solicitacoes_de_vinculo_historico" USING btree ("_parent_id");
  CREATE INDEX "solicitacoes_de_vinculo_historico_autor_idx" ON "solicitacoes_de_vinculo_historico" USING btree ("autor_id");
  CREATE INDEX "solicitacoes_de_vinculo_atleta_idx" ON "solicitacoes_de_vinculo" USING btree ("atleta_id");
  CREATE INDEX "solicitacoes_de_vinculo_conta_idx" ON "solicitacoes_de_vinculo" USING btree ("conta_id");
  CREATE INDEX "solicitacoes_de_vinculo_liga_idx" ON "solicitacoes_de_vinculo" USING btree ("liga_id");
  CREATE INDEX "solicitacoes_de_vinculo_equipe_idx" ON "solicitacoes_de_vinculo" USING btree ("equipe_id");
  CREATE INDEX "solicitacoes_de_vinculo_decidido_por_idx" ON "solicitacoes_de_vinculo" USING btree ("decidido_por_id");
  CREATE INDEX "solicitacoes_de_vinculo_updated_at_idx" ON "solicitacoes_de_vinculo" USING btree ("updated_at");
  CREATE INDEX "solicitacoes_de_vinculo_created_at_idx" ON "solicitacoes_de_vinculo" USING btree ("created_at");
  CREATE INDEX "vinculos_atleta_idx" ON "vinculos" USING btree ("atleta_id");
  CREATE INDEX "vinculos_equipe_idx" ON "vinculos" USING btree ("equipe_id");
  CREATE INDEX "vinculos_liga_idx" ON "vinculos" USING btree ("liga_id");
  CREATE INDEX "vinculos_conta_idx" ON "vinculos" USING btree ("conta_id");
  CREATE INDEX "vinculos_aprovado_por_idx" ON "vinculos" USING btree ("aprovado_por_id");
  CREATE INDEX "vinculos_updated_at_idx" ON "vinculos" USING btree ("updated_at");
  CREATE INDEX "vinculos_created_at_idx" ON "vinculos" USING btree ("created_at");
  CREATE INDEX "convites_atleta_idx" ON "convites" USING btree ("atleta_id");
  CREATE INDEX "convites_conta_idx" ON "convites" USING btree ("conta_id");
  CREATE INDEX "convites_liga_idx" ON "convites" USING btree ("liga_id");
  CREATE INDEX "convites_equipe_idx" ON "convites" USING btree ("equipe_id");
  CREATE INDEX "convites_enviado_por_idx" ON "convites" USING btree ("enviado_por_id");
  CREATE INDEX "convites_updated_at_idx" ON "convites" USING btree ("updated_at");
  CREATE INDEX "convites_created_at_idx" ON "convites" USING btree ("created_at");
  CREATE INDEX "envios_de_estatistica_atleta_idx" ON "envios_de_estatistica" USING btree ("atleta_id");
  CREATE INDEX "envios_de_estatistica_conta_idx" ON "envios_de_estatistica" USING btree ("conta_id");
  CREATE INDEX "envios_de_estatistica_liga_idx" ON "envios_de_estatistica" USING btree ("liga_id");
  CREATE INDEX "envios_de_estatistica_competicao_idx" ON "envios_de_estatistica" USING btree ("competicao_id");
  CREATE INDEX "envios_de_estatistica_updated_at_idx" ON "envios_de_estatistica" USING btree ("updated_at");
  CREATE INDEX "envios_de_estatistica_created_at_idx" ON "envios_de_estatistica" USING btree ("created_at");
  CREATE INDEX "revisoes_de_estatistica_envio_idx" ON "revisoes_de_estatistica" USING btree ("envio_id");
  CREATE INDEX "revisoes_de_estatistica_liga_idx" ON "revisoes_de_estatistica" USING btree ("liga_id");
  CREATE INDEX "revisoes_de_estatistica_conta_idx" ON "revisoes_de_estatistica" USING btree ("conta_id");
  CREATE INDEX "revisoes_de_estatistica_revisor_idx" ON "revisoes_de_estatistica" USING btree ("revisor_id");
  CREATE INDEX "revisoes_de_estatistica_updated_at_idx" ON "revisoes_de_estatistica" USING btree ("updated_at");
  CREATE INDEX "revisoes_de_estatistica_created_at_idx" ON "revisoes_de_estatistica" USING btree ("created_at");
  CREATE INDEX "curtidas_quem_idx" ON "curtidas" USING btree ("quem_id");
  CREATE INDEX "curtidas_alvo_idx" ON "curtidas" USING btree ("alvo_id");
  CREATE INDEX "curtidas_updated_at_idx" ON "curtidas" USING btree ("updated_at");
  CREATE INDEX "curtidas_created_at_idx" ON "curtidas" USING btree ("created_at");
  CREATE INDEX "evidencias_envio_idx" ON "evidencias" USING btree ("envio_id");
  CREATE INDEX "evidencias_liga_idx" ON "evidencias" USING btree ("liga_id");
  CREATE INDEX "evidencias_conta_idx" ON "evidencias" USING btree ("conta_id");
  CREATE INDEX "evidencias_arquivo_idx" ON "evidencias" USING btree ("arquivo_id");
  CREATE INDEX "evidencias_updated_at_idx" ON "evidencias" USING btree ("updated_at");
  CREATE INDEX "evidencias_created_at_idx" ON "evidencias" USING btree ("created_at");
  CREATE UNIQUE INDEX "modelos_de_card_slug_idx" ON "modelos_de_card" USING btree ("slug");
  CREATE INDEX "modelos_de_card_updated_at_idx" ON "modelos_de_card" USING btree ("updated_at");
  CREATE INDEX "modelos_de_card_created_at_idx" ON "modelos_de_card" USING btree ("created_at");
  CREATE INDEX "notificacoes_usuario_idx" ON "notificacoes" USING btree ("usuario_id");
  CREATE INDEX "notificacoes_updated_at_idx" ON "notificacoes" USING btree ("updated_at");
  CREATE INDEX "notificacoes_created_at_idx" ON "notificacoes" USING btree ("created_at");
  CREATE INDEX "entregas_de_notificacao_notificacao_idx" ON "entregas_de_notificacao" USING btree ("notificacao_id");
  CREATE UNIQUE INDEX "entregas_de_notificacao_chave_de_idempotencia_idx" ON "entregas_de_notificacao" USING btree ("chave_de_idempotencia");
  CREATE INDEX "entregas_de_notificacao_updated_at_idx" ON "entregas_de_notificacao" USING btree ("updated_at");
  CREATE INDEX "entregas_de_notificacao_created_at_idx" ON "entregas_de_notificacao" USING btree ("created_at");
  CREATE INDEX "caixa_de_saida_de_email_para_idx" ON "caixa_de_saida_de_email" USING btree ("para");
  CREATE INDEX "caixa_de_saida_de_email_entrega_idx" ON "caixa_de_saida_de_email" USING btree ("entrega_id");
  CREATE UNIQUE INDEX "caixa_de_saida_de_email_chave_de_deduplicacao_idx" ON "caixa_de_saida_de_email" USING btree ("chave_de_deduplicacao");
  CREATE INDEX "caixa_de_saida_de_email_updated_at_idx" ON "caixa_de_saida_de_email" USING btree ("updated_at");
  CREATE INDEX "caixa_de_saida_de_email_created_at_idx" ON "caixa_de_saida_de_email" USING btree ("created_at");
  CREATE UNIQUE INDEX "sinalizadores_chave_idx" ON "sinalizadores" USING btree ("chave");
  CREATE INDEX "sinalizadores_liga_idx" ON "sinalizadores" USING btree ("liga_id");
  CREATE INDEX "sinalizadores_updated_at_idx" ON "sinalizadores" USING btree ("updated_at");
  CREATE INDEX "sinalizadores_created_at_idx" ON "sinalizadores" USING btree ("created_at");
  CREATE INDEX "registros_de_erro_updated_at_idx" ON "registros_de_erro" USING btree ("updated_at");
  CREATE INDEX "registros_de_erro_created_at_idx" ON "registros_de_erro" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_usuarios_id_idx" ON "payload_locked_documents_rels" USING btree ("usuarios_id");
  CREATE INDEX "payload_locked_documents_rels_noticias_id_idx" ON "payload_locked_documents_rels" USING btree ("noticias_id");
  CREATE INDEX "payload_locked_documents_rels_ligas_id_idx" ON "payload_locked_documents_rels" USING btree ("ligas_id");
  CREATE INDEX "payload_locked_documents_rels_equipes_id_idx" ON "payload_locked_documents_rels" USING btree ("equipes_id");
  CREATE INDEX "payload_locked_documents_rels_jogos_id_idx" ON "payload_locked_documents_rels" USING btree ("jogos_id");
  CREATE INDEX "payload_locked_documents_rels_sumulas_id_idx" ON "payload_locked_documents_rels" USING btree ("sumulas_id");
  CREATE INDEX "payload_locked_documents_rels_midia_id_idx" ON "payload_locked_documents_rels" USING btree ("midia_id");
  CREATE INDEX "payload_locked_documents_rels_atletas_id_idx" ON "payload_locked_documents_rels" USING btree ("atletas_id");
  CREATE INDEX "payload_locked_documents_rels_categorias_id_idx" ON "payload_locked_documents_rels" USING btree ("categorias_id");
  CREATE INDEX "payload_locked_documents_rels_competicoes_id_idx" ON "payload_locked_documents_rels" USING btree ("competicoes_id");
  CREATE INDEX "payload_locked_documents_rels_reivindicacoes_de_perfil_i_idx" ON "payload_locked_documents_rels" USING btree ("reivindicacoes_de_perfil_id");
  CREATE INDEX "payload_locked_documents_rels_responsaveis_id_idx" ON "payload_locked_documents_rels" USING btree ("responsaveis_id");
  CREATE INDEX "payload_locked_documents_rels_consentimentos_id_idx" ON "payload_locked_documents_rels" USING btree ("consentimentos_id");
  CREATE INDEX "payload_locked_documents_rels_disponibilidades_id_idx" ON "payload_locked_documents_rels" USING btree ("disponibilidades_id");
  CREATE INDEX "payload_locked_documents_rels_preferencias_id_idx" ON "payload_locked_documents_rels" USING btree ("preferencias_id");
  CREATE INDEX "payload_locked_documents_rels_solicitacoes_de_vinculo_id_idx" ON "payload_locked_documents_rels" USING btree ("solicitacoes_de_vinculo_id");
  CREATE INDEX "payload_locked_documents_rels_vinculos_id_idx" ON "payload_locked_documents_rels" USING btree ("vinculos_id");
  CREATE INDEX "payload_locked_documents_rels_convites_id_idx" ON "payload_locked_documents_rels" USING btree ("convites_id");
  CREATE INDEX "payload_locked_documents_rels_envios_de_estatistica_id_idx" ON "payload_locked_documents_rels" USING btree ("envios_de_estatistica_id");
  CREATE INDEX "payload_locked_documents_rels_revisoes_de_estatistica_id_idx" ON "payload_locked_documents_rels" USING btree ("revisoes_de_estatistica_id");
  CREATE INDEX "payload_locked_documents_rels_curtidas_id_idx" ON "payload_locked_documents_rels" USING btree ("curtidas_id");
  CREATE INDEX "payload_locked_documents_rels_evidencias_id_idx" ON "payload_locked_documents_rels" USING btree ("evidencias_id");
  CREATE INDEX "payload_locked_documents_rels_modelos_de_card_id_idx" ON "payload_locked_documents_rels" USING btree ("modelos_de_card_id");
  CREATE INDEX "payload_locked_documents_rels_notificacoes_id_idx" ON "payload_locked_documents_rels" USING btree ("notificacoes_id");
  CREATE INDEX "payload_locked_documents_rels_entregas_de_notificacao_id_idx" ON "payload_locked_documents_rels" USING btree ("entregas_de_notificacao_id");
  CREATE INDEX "payload_locked_documents_rels_caixa_de_saida_de_email_id_idx" ON "payload_locked_documents_rels" USING btree ("caixa_de_saida_de_email_id");
  CREATE INDEX "payload_locked_documents_rels_sinalizadores_id_idx" ON "payload_locked_documents_rels" USING btree ("sinalizadores_id");
  CREATE INDEX "payload_locked_documents_rels_registros_de_erro_id_idx" ON "payload_locked_documents_rels" USING btree ("registros_de_erro_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_usuarios_id_idx" ON "payload_preferences_rels" USING btree ("usuarios_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "usuarios_sessions" CASCADE;
  DROP TABLE "usuarios" CASCADE;
  DROP TABLE "usuarios_rels" CASCADE;
  DROP TABLE "noticias" CASCADE;
  DROP TABLE "noticias_rels" CASCADE;
  DROP TABLE "_noticias_v" CASCADE;
  DROP TABLE "_noticias_v_rels" CASCADE;
  DROP TABLE "ligas" CASCADE;
  DROP TABLE "equipes" CASCADE;
  DROP TABLE "jogos" CASCADE;
  DROP TABLE "sumulas_mandante_jogadores" CASCADE;
  DROP TABLE "sumulas_visitante_jogadores" CASCADE;
  DROP TABLE "sumulas" CASCADE;
  DROP TABLE "midia" CASCADE;
  DROP TABLE "atletas_posicoes" CASCADE;
  DROP TABLE "atletas" CASCADE;
  DROP TABLE "atletas_rels" CASCADE;
  DROP TABLE "categorias" CASCADE;
  DROP TABLE "competicoes_criterios_de_desempate" CASCADE;
  DROP TABLE "competicoes_grupos" CASCADE;
  DROP TABLE "competicoes" CASCADE;
  DROP TABLE "competicoes_rels" CASCADE;
  DROP TABLE "reivindicacoes_de_perfil" CASCADE;
  DROP TABLE "responsaveis" CASCADE;
  DROP TABLE "consentimentos" CASCADE;
  DROP TABLE "disponibilidades" CASCADE;
  DROP TABLE "preferencias_modalidades" CASCADE;
  DROP TABLE "preferencias_posicoes" CASCADE;
  DROP TABLE "preferencias" CASCADE;
  DROP TABLE "preferencias_rels" CASCADE;
  DROP TABLE "solicitacoes_de_vinculo_historico" CASCADE;
  DROP TABLE "solicitacoes_de_vinculo" CASCADE;
  DROP TABLE "vinculos" CASCADE;
  DROP TABLE "convites" CASCADE;
  DROP TABLE "envios_de_estatistica" CASCADE;
  DROP TABLE "revisoes_de_estatistica" CASCADE;
  DROP TABLE "curtidas" CASCADE;
  DROP TABLE "evidencias" CASCADE;
  DROP TABLE "modelos_de_card" CASCADE;
  DROP TABLE "notificacoes" CASCADE;
  DROP TABLE "entregas_de_notificacao" CASCADE;
  DROP TABLE "caixa_de_saida_de_email" CASCADE;
  DROP TABLE "sinalizadores" CASCADE;
  DROP TABLE "registros_de_erro" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TYPE "public"."enum_usuarios_papel";
  DROP TYPE "public"."enum_noticias_status";
  DROP TYPE "public"."enum__noticias_v_version_status";
  DROP TYPE "public"."enum_equipes_modalidade";
  DROP TYPE "public"."enum_jogos_fase";
  DROP TYPE "public"."enum_jogos_status";
  DROP TYPE "public"."enum_jogos_vencedor_por_wo";
  DROP TYPE "public"."enum_sumulas_status";
  DROP TYPE "public"."enum_atletas_posicoes";
  DROP TYPE "public"."enum_atletas_modalidade";
  DROP TYPE "public"."enum_atletas_visibilidade";
  DROP TYPE "public"."enum_categorias_modalidade";
  DROP TYPE "public"."enum_categorias_tipo";
  DROP TYPE "public"."enum_competicoes_criterios_de_desempate_criterio";
  DROP TYPE "public"."enum_competicoes_modalidade";
  DROP TYPE "public"."enum_competicoes_tabela_fonte";
  DROP TYPE "public"."enum_competicoes_formato";
  DROP TYPE "public"."enum_reivindicacoes_de_perfil_status";
  DROP TYPE "public"."enum_responsaveis_parentesco";
  DROP TYPE "public"."enum_responsaveis_status";
  DROP TYPE "public"."enum_consentimentos_tipo";
  DROP TYPE "public"."enum_consentimentos_status";
  DROP TYPE "public"."enum_consentimentos_origem";
  DROP TYPE "public"."enum_disponibilidades_dia_da_semana";
  DROP TYPE "public"."enum_disponibilidades_periodo";
  DROP TYPE "public"."enum_preferencias_modalidades";
  DROP TYPE "public"."enum_preferencias_posicoes";
  DROP TYPE "public"."enum_preferencias_visibilidade";
  DROP TYPE "public"."enum_solicitacoes_de_vinculo_status";
  DROP TYPE "public"."enum_vinculos_status";
  DROP TYPE "public"."enum_vinculos_origem";
  DROP TYPE "public"."enum_convites_status";
  DROP TYPE "public"."enum_envios_de_estatistica_status_operacional";
  DROP TYPE "public"."enum_envios_de_estatistica_selo";
  DROP TYPE "public"."enum_revisoes_de_estatistica_trilha";
  DROP TYPE "public"."enum_revisoes_de_estatistica_decisao";
  DROP TYPE "public"."enum_evidencias_tipo";
  DROP TYPE "public"."enum_evidencias_status";
  DROP TYPE "public"."enum_modelos_de_card_formato";
  DROP TYPE "public"."enum_notificacoes_evento";
  DROP TYPE "public"."enum_entregas_de_notificacao_canal";
  DROP TYPE "public"."enum_entregas_de_notificacao_status";
  DROP TYPE "public"."enum_caixa_de_saida_de_email_status";
  DROP TYPE "public"."enum_sinalizadores_chave";
  DROP TYPE "public"."enum_sinalizadores_escopo";
  DROP TYPE "public"."enum_registros_de_erro_nivel";
  DROP TYPE "public"."enum_registros_de_erro_origem";`)
}
