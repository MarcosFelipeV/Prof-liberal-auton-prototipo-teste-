import { jsPDF } from 'jspdf';
import { BusinessConfig } from '../types';
import { getDayNameShort } from './utils';

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || '#0F766E').replace('#', '');
  if (clean.length !== 6) return [15, 118, 110];
  return [
    parseInt(clean.slice(0, 2), 16) || 15,
    parseInt(clean.slice(2, 4), 16) || 118,
    parseInt(clean.slice(4, 6), 16) || 110,
  ];
}

export function generateAdminManualPDF(config: BusinessConfig, totalServices: number): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const [pr, pg, pb] = hexToRgb(config.primaryColor);
  const [ar, ag, ab] = hexToRgb(config.accentColor);

  const appName = config.appName || config.name || 'Seu Aplicativo';
  const companyName = config.name || appName;
  const days =
    config.workingDays.length > 0
      ? [...config.workingDays].sort((a, b) => a - b).map(getDayNameShort).join(', ')
      : 'Sob consulta';
  const today = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  let y = 0;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionTitle = (num: string, title: string) => {
    ensureSpace(16);
    y += 4;
    doc.setFillColor(pr, pg, pb);
    doc.rect(margin, y, 3, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(`${num}. ${title}`, margin + 6, y + 5.5);
    y += 12;
  };

  const addSubHeading = (text: string) => {
    ensureSpace(10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(pr, pg, pb);
    doc.text(text, margin, y);
    y += 5.5;
  };

  const addParagraph = (text: string, indent = 0) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.6);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(text, contentWidth - indent);
    ensureSpace(lines.length * 4.6 + 2);
    doc.text(lines, margin + indent, y);
    y += lines.length * 4.6 + 2.5;
  };

  const addBullet = (lead: string, body: string) => {
    const full = `${lead}: ${body}`;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.4);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(full, contentWidth - 5);
    ensureSpace(lines.length * 4.4 + 1.5);
    doc.setFillColor(ar, ag, ab);
    doc.circle(margin + 1.5, y - 1.2, 0.9, 'F');
    doc.text(lines, margin + 5, y);
    y += lines.length * 4.4 + 1.5;
  };

  // === COVER BANNER ===
  doc.setFillColor(pr, pg, pb);
  doc.rect(0, 0, pageWidth, 56, 'F');

  doc.setFillColor(ar, ag, ab);
  doc.rect(0, 56, pageWidth, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(`Manual do Administrador`, margin, 23);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'normal');
  doc.text(`${appName}  —  ${companyName}`, margin, 33);

  doc.setFontSize(9.5);
  doc.setTextColor(235, 245, 244);
  doc.text(
    `Guia completo de uso, personalizacao e resolucao de problemas  ·  Gerado em ${today}`,
    margin,
    45,
  );

  y = 68;

  // === RESUMO DO ESTABELECIMENTO (PERSONALIZADO) ===
  doc.setFillColor(248, 250, 251);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 34, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Resumo da configuracao atual do seu aplicativo', margin + 5, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(`Empresa / Loja: ${companyName}`, margin + 5, y + 14);
  doc.text(`Responsavel: ${config.professionalName || 'Nao definido'}`, margin + 5, y + 19.5);
  doc.text(`Ramo / Especialidade: ${config.specialty || 'Geral'}`, margin + 5, y + 25);
  doc.text(`Itens no catalogo: ${totalServices} servicos/produtos`, margin + 5, y + 30.5);

  const col2 = margin + contentWidth / 2;
  doc.text(`Telefone: ${config.phone || 'Nao definido'}`, col2, y + 14);
  doc.text(`Horario: ${config.openTime} as ${config.closeTime}`, col2, y + 19.5);
  doc.text(`Dias: ${days}`, col2, y + 25);
  doc.text(`Lembrete: ${config.reminderHoursBefore}h antes  ·  Intervalo: ${config.slotIntervalMinutes} min`, col2, y + 30.5);

  y += 44;

  // =========================================================================
  // PARTE 1: FORMA DE USO DO APLICATIVO
  // =========================================================================
  addSectionTitle('1', 'Forma de uso do aplicativo');

  addSubHeading('1.1 Acesso rapido e perfis de usuario');
  addParagraph(
    `O ${appName} funciona como um Web App instalavel (PWA). Clientes e administradores entram informando apenas Primeiro Nome, Ultimo Nome e uma senha numerica livre de 4 digitos.`,
  );
  addBullet(
    'Perfil Cliente',
    'Pode navegar pelo catalogo, agendar horarios, baixar o lembrete (.ics) para o calendario do celular, acompanhar reservas e cancelar dentro do prazo configurado.',
  );
  addBullet(
    'Perfil Administrador',
    'Tem acesso total ao Painel Administrativo (agenda completa, faturamento escrito e grafico, catalogo de servicos/produtos, lembretes, personalizacao visual e regras de negocio). Conta de demonstracao inicial: Admin Demo / senha 1234.',
  );
  addBullet(
    'Sincronizacao em nuvem (Google)',
    'No botao "Conectar Google" dentro da tela de acesso ou em Configuracoes, o administrador autorizado sincroniza os dados publicos e agendamentos diretamente com o Firebase Firestore para acesso entre varios aparelhos.',
  );

  addSubHeading('1.2 Instalacao na tela inicial (sem loja de apps)');
  addBullet(
    'Android (Chrome)',
    'Toque no botao "Instalar na tela inicial" na pagina inicial ou nos tres pontos do navegador e escolha "Instalar aplicativo".',
  );
  addBullet(
    'iPhone / iPad (Safari)',
    'Toque no icone Compartilhar na barra inferior do Safari, role as opcoes e selecione "Adicionar a Tela de Inicio".',
  );
  addBullet(
    'Computador',
    'No Chrome ou Edge, clique no icone de instalacao na barra de enderecos para abrir o sistema em janela propria.',
  );

  addSubHeading('1.3 Personalizando sua marca (aba Personalizar)');
  addParagraph(
    'Logo apos adquirir o aplicativo, acesse Painel -> Personalizar para adaptar toda a identidade visual ao seu nicho sem precisar programar:',
  );
  addBullet(
    'Logotipo e nome do app',
    'Defina o nome curto do aplicativo, nome da empresa/loja, envie seu logotipo (PNG/JPG ou URL HTTPS) e escolha exibir somente logo, somente nome ou ambos no cabecalho.',
  );
  addBullet(
    'Paleta de cores',
    'Selecione uma das 6 paletas prontas por nicho (Boutique, Clinico, Grafite & Ambar, Ameixa & Rose, Esmeralda ou Indigo) ou ajuste manualmente cor principal, secundaria, destaque, fundo e cartoes.',
  );
  addBullet(
    'Capas, banners e boas-vindas',
    'Troque a foto de capa principal, titulo e mensagem de boas-vindas, texto do botao de agendamento e ative/edite o banner promocional da pagina inicial.',
  );
  addBullet(
    'Tela de carregamento',
    'Ative ou desative a tela de abertura (Splash), defina uma imagem/logo propria, texto de carregamento e duracao em milissegundos. Use "Pre-visualizar tela" para testar antes de salvar.',
  );
  addBullet(
    'Selos do prototipo',
    'Na aba Personalizar, voce tambem pode ocultar os banners de demonstracao quando publicar a versao final da sua marca.',
  );

  addSubHeading('1.4 Cadastro de servicos, produtos e precos (aba Catalogo)');
  addBullet(
    'Adicionar item',
    'Clique em "Novo item", escolha entre Servico (com duracao e horario marcado) ou Produto (retirada/venda), informe categoria, preco em R$, descricao e imagem.',
  );
  addBullet(
    'Editar, ocultar ou remover',
    'Altere precos a qualquer momento sem perder o historico financeiro antigo. Use "Ocultar" para pausar um servico temporariamente sem exclui-lo.',
  );

  addSubHeading('1.5 Agenda mensal, feriados e lembretes');
  addBullet(
    'Calendario mensal',
    'Os numeros abaixo de cada dia indicam quantos atendimentos estao marcados. Clique na data para concluir, marcar como pago/pendente, cancelar ou excluir.',
  );
  addBullet(
    'Bloqueio de datas',
    'Na parte inferior da aba Agenda, bloqueie feriados, viagens ou folgas com um motivo; essas datas ficam indisponiveis automaticamente para os clientes.',
  );
  addBullet(
    'Lembretes automaticos',
    `Atualmente configurados para ${config.reminderHoursBefore}h antes do horario. Na aba Lembretes voce acompanha pendencias e dispara avisos individualmente ou em lote.`,
  );

  addSubHeading('1.6 Faturamento escrito, graficos e exportacao');
  addParagraph(
    'Na aba Faturamento voce acompanha o resumo textual automatico (recebido, a receber, ticket medio, servicos vs produtos), graficos dos ultimos 6 meses e por servico, alem do extrato completo com filtro por mes/status e exportacao em CSV compativel com Excel.',
  );

  addSubHeading('1.7 Regras de negocio e contatos (aba Configuracoes)');
  addParagraph(
    'Defina endereco, telefones, e-mail, Instagram, horario de abertura/fechamento, pausa de almoco, dias da semana atendidos, intervalo entre horarios, antecedencia minima/maxima para agendar e politica de cancelamento.',
  );

  // =========================================================================
  // PARTE 2: RESOLUCAO DE PROBLEMAS (FAQ TECNICO PRATICO)
  // =========================================================================
  addSectionTitle('2', 'Como resolver problemas que possam surgir');

  addSubHeading('2.1 Nenhum horario aparece livre para o cliente');
  addBullet(
    'Causa mais comum',
    'O dia selecionado esta desmarcado nos "Dias de atendimento" ou foi bloqueado em Feriados/Folgas.',
  );
  addBullet(
    'Duracao e pausa',
    'Verifique se a duracao do servico cabe entre a abertura e a pausa de almoco (ou entre a pausa e o fechamento).',
  );
  addBullet(
    'Antecedencia minima',
    `A regra atual exige ${config.minAdvanceHours}h de antecedencia minima e permite reservas em ate ${config.maxAdvanceDays} dias. Ajuste esses valores em Configuracoes se precisar liberar horarios imediatos.`,
  );

  addSubHeading('2.2 Alterei cores, logo ou precos mas nao apareceu em outro aparelho');
  addBullet(
    'Modo local vs nuvem',
    'Sem conectar a conta Google de administrador, as alteracoes ficam salvas apenas no navegador atual. Clique em "Conectar Google p/ nuvem" em Configuracoes e depois em "Sincronizar com Firestore".',
  );
  addBullet(
    'Cache do navegador',
    'Como o app usa cache offline (PWA), peca ao cliente para puxar a tela para baixo ou recarregar o endereco apos uma mudanca grande de visual.',
  );

  addSubHeading('2.3 Esqueci a senha de 4 digitos ou perdi o acesso ao painel');
  addBullet(
    'Conta de demonstracao',
    'O acesso inicial de teste e: Primeiro nome "Admin", Ultimo nome "Demo", senha "1234".',
  );
  addBullet(
    'Nova conta administrativa',
    'Na janela de acesso, abra a aba "Criar conta", escolha o perfil Administrador e defina um novo nome + senha de 4 digitos.',
  );
  addBullet(
    'Acesso nuvem principal',
    'Se voce vinculou seu e-mail Google autorizado, use o botao "Conectar conta Google" para recuperar automaticamente o controle completo da nuvem.',
  );

  addSubHeading('2.4 Imagem de logotipo, capa ou banner nao carrega');
  addBullet(
    'Tamanho e formato',
    'Prefira PNG com fundo transparente para logotipos e JPG/WebP horizontais para capas. O uploader ja comprime automaticamente as imagens enviadas.',
  );
  addBullet(
    'Link externo',
    'Ao colar uma URL manual, confirme se ela comeca com https:// e aponta diretamente para o arquivo de imagem (terminando em .jpg, .png ou .webp).',
  );
  addBullet(
    'Sincronizacao de imagens no Firestore',
    'Imagens muito grandes enviadas por arquivo ficam salvas localmente. Para exibir a mesma foto em todos os celulares via nuvem, prefira usar URLs HTTPS hospedadas (Firebase Storage, Cloudinary ou pasta /public do seu site).',
  );

  addSubHeading('2.5 Lembretes ou alertas nao aparecem no celular');
  addBullet(
    'Permissao do navegador',
    'Na aba Lembretes, toque em "Ativar alertas no aparelho" e permita notificacoes quando o celular perguntar.',
  );
  addBullet(
    'Alternativa universal (.ics)',
    'Mesmo com notificacoes bloqueadas, o botao "Salvar no calendario" gera um arquivo .ics que agenda o alarme nativo do iPhone, Android ou Google Agenda.',
  );

  addSubHeading('2.6 Botao de download do PDF ou CSV nao inicia');
  addBullet(
    'Navegador embutido',
    'Links abertos dentro de aplicativos sociais (Instagram, etc.) podem bloquear downloads. Toque nos tres pontos e escolha "Abrir no navegador" (Chrome ou Safari).',
  );

  addSubHeading('2.7 Como publicar e manter sua copia online');
  addBullet(
    'Hospedagem gratuita',
    'Envie o projeto para o GitHub e conecte em Vercel, Netlify ou Firebase Hosting usando o comando de build "npm run build" e pasta de saida "dist".',
  );
  addBullet(
    'Seguranca antes da venda',
    'Revise o arquivo firestore.rules substituindo o e-mail de administrador padrao pelo e-mail do comprador antes de entregar cada versao exclusiva.',
  );
  addBullet(
    'Restaurar padrao',
    'Se algo ficar desconfigurado durante os testes, use "Restaurar exemplos" na aba Configuracoes para voltar as configuracoes iniciais.',
  );

  // Support box at the end
  ensureSpace(24);
  y += 4;
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(pr, pg, pb);
  doc.roundedRect(margin, y, contentWidth, 20, 3, 3, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(pr, pg, pb);
  doc.text('Canais de contato cadastrados neste app', margin + 5, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(30, 41, 59);
  doc.text(
    `Tel: ${config.phone || '—'}  ·  E-mail: ${config.email || '—'}  ·  Instagram: ${config.instagram || '—'}`,
    margin + 5,
    y + 13,
  );
  doc.text(`Endereco: ${config.address || '—'} — ${config.city || '—'}`, margin + 5, y + 17.5);

  // Running footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Manual do Administrador — ${appName}`, margin, pageHeight - 7);
    doc.text(`Pagina ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 7, {
      align: 'right',
    });
  }

  const safeSlug = appName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'aplicativo';

  doc.save(`manual-administrador-${safeSlug}.pdf`);
}
