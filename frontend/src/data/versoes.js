// Histórico de versões mostrado em "Sisaudin > Versões do Sisaudin" (página Versoes.jsx).
// A cada implantação, acrescente a versão nova NO INÍCIO da lista. Escreva para quem usa o sistema.
// tipo: 'versao' (implantação completa), 'correcao' (correção sobre a versão anterior)
// ou 'ajuste' (complemento pequeno sobre a versão anterior). Correções e ajustes usam o sufixo .0.N.

// Sistema de solicitação de mudanças do Sisaudin (pedidos de melhoria e relatos de erro).
// Ordem de prioridade do endereço:
//   1. public/config-sisaudin.js (urlSolicitacoes): editável na pasta publicada, sem novo build;
//   2. VITE_URL_SOLICITACOES no .env do modo de build (exige novo build);
//   3. o endereço abaixo.
const urlDoArquivoDeConfig = (() => {
  try { return (window.SISAUDIN_CONFIG?.urlSolicitacoes || '').trim(); } catch { return ''; }
})();

export const URL_SOLICITACOES =
  urlDoArquivoDeConfig ||
  import.meta.env.VITE_URL_SOLICITACOES ||
  'https://script.google.com/macros/s/AKfycbxraP11XPuZ_t6EzXwRayNTxb0RRJxxs4PLgLwkZ7KRF4w8UxDE7Mmgf9BgetJVK4Vs/exec';

// O link "Solicitar Mudanças" abre o sistema direto na aba "Nova solicitação" (âncora #nova do sistema).
export const URL_NOVA_SOLICITACAO = `${URL_SOLICITACOES.split('#')[0]}#nova`;

export const VERSOES = [
  {
    versao: '2026.11.2.0.5',
    data: '14/12/2026',
    tipo: 'correcao',
    titulo: 'PDF nos anexos adicionais',
    resumo: 'Arquivos PDF enviados nos anexos adicionais passam a abrir no Visualizar e a aparecer, página por página, na prévia e no PDF do documento.',
    grupos: [
      {
        titulo: 'Anexos adicionais (RAI, REAI, Notas de Auditoria, Nota Técnica e Parecer)',
        itens: [
          'Corrigido: o botão Visualizar dos arquivos não mostrava o conteúdo do PDF (a janela ficava em branco). Vale também para os papéis de trabalho.',
          'O PDF enviado num anexo adicional aparece na prévia e no "Gerar PDF no Servidor" página por página, com o título do anexo junto da primeira. Antes aparecia só o nome do arquivo.',
          'As páginas do PDF aparecem um pouco maiores e, quando uma página do PDF está em paisagem, ela sai numa folha em paisagem do documento.',
          'Word, Excel e outros formatos continuam só listados pelo nome e formato.',
        ],
      },
    ],
  },
  {
    versao: '2026.11.2.0.4',
    data: '14/12/2026',
    tipo: 'correcao',
    titulo: 'Salvamento da Nota de Auditoria e espaço para a assinatura do gov.br',
    resumo: 'A Nota de Auditoria Preliminar volta a salvar constatações e recomendações; erros de salvamento passam a aparecer; o PDF reserva espaço para a assinatura digital do gov.br.',
    grupos: [
      {
        titulo: 'Salvamento da Nota de Auditoria e dos relatórios',
        itens: [
          'Corrigido: a Nota de Auditoria Preliminar não salvava constatações com recomendação. Como o documento é salvo de uma vez, o erro desfazia também as demais alterações.',
          'Quando o salvamento (automático ou pelo botão) falha, aparece "Erro ao salvar" em vermelho e um aviso na tela. Antes continuava aparecendo "Auto-salvamento ativo". Vale para RAI, REAI e Notas de Auditoria, preliminares e finais.',
          'Corrigido: uma recomendação arrastada para outra constatação sumia ao salvar. Agora ela continua na constatação de destino, com o mesmo conteúdo.',
          'Constatações e recomendações novas não são mais apagadas e gravadas de novo a cada salvamento automático.',
        ],
      },
      {
        titulo: 'Assinaturas no PDF',
        itens: [
          'Acima de cada assinatura há espaço para a assinatura digital do gov.br (cerca de 6 × 2,5 cm), sem cobrir o texto de cima nem a assinatura anterior.',
          'As assinaturas continuam na mesma página sempre que cabem (até 8 auditores e 2 supervisores).',
        ],
      },
    ],
  },
  {
    versao: '2026.11.2.0.3',
    data: '10/12/2026',
    tipo: 'correcao',
    titulo: 'Textos padrão do RAI/REAI, Plano de Ação em paisagem e assinaturas',
    resumo: 'RAI e REAI novos já começam com os textos do modelo; o Plano de Ação e a Matriz de Planejamento saem em paisagem no PDF; as assinaturas não se separam mais do texto de aprovação.',
    grupos: [
      {
        titulo: 'Textos padrão do RAI e do REAI',
        itens: [
          'Ao criar um relatório preliminar (RAI ou REAI), as seções já vêm preenchidas com os textos do modelo oficial do relatório. O relatório final criado a partir do preliminar copia os textos dele.',
          'Partes entre colchetes, como [objeto auditado], são lugares para completar. As que o sistema conhece (ano e número, PAINT ou Extra PAINT, macroprocesso, objeto, objetivo e, do primeiro Planejamento, riscos, escopo e amostra) já vêm preenchidas.',
          'Na prévia e no PDF, o que ainda está entre colchetes aparece destacado em amarelo. Ao gerar o PDF com algum marcador pendente, o sistema pergunta antes de continuar.',
          'Os reportes do relatório final começam com o texto padrão do modelo.',
          'Relatórios já existentes não mudam.',
        ],
      },
      {
        titulo: 'Plano de Ação e Matriz de Planejamento',
        itens: [
          'Corrigido: no PDF gerado no servidor, o Plano de Ação (RAI, REAI, Nota Preliminar e Nota Final) e a Matriz de Planejamento saíam em folha em pé. Agora saem em folha deitada (paisagem), com o logotipo centralizado.',
          'No Plano de Ação do RAI Final e da Nota Final, a constatação aparece como "CONSTATAÇÃO 01: título", igual ao resto do documento (antes aparecia "CONSTATAÇÃO 4.1").',
          'Na quebra de página, o título da constatação do Plano de Ação não fica mais sozinho no fim da página, separado das recomendações.',
          'Corrigido: o PDF do RAI Final, do REAI Final e da Nota Final podia sair com páginas em branco, principalmente entre as assinaturas e o Plano de Ação.',
        ],
      },
      {
        titulo: 'Assinaturas',
        itens: [
          'Corrigido: com muitos responsáveis pelo trabalho, o texto "Tendo acompanhado a execução e supervisionado a elaboração…" podia ficar sozinho numa página e as assinaturas dos supervisores irem para a página seguinte. Agora o texto e as assinaturas ficam sempre juntos. Vale para RAI, REAI, notas, Nota Técnica e Parecer.',
          'As assinaturas da equipe e as dos supervisores ficam na mesma página sempre que cabem (até 8 auditores e 2 supervisores). Quando não cabem, a equipe fica numa página e o texto de aprovação, com as assinaturas dos supervisores, na seguinte.',
          'O Supervisor Técnico assina ao lado do Gerente, abaixo do texto de aprovação, e não mais junto com a equipe. Se o Gerente e o Supervisor Técnico forem a mesma pessoa, ela assina uma vez, como Gerente.',
        ],
      },
      {
        titulo: 'Item de Trabalho',
        itens: [
          'Na tela do item, o campo "Supervisor" passou a se chamar "Gerente".',
          'Os campos Gerente e Supervisor Técnico têm a opção "(em branco)", para deixá-los vazios.',
        ],
      },
    ],
  },
  {
    versao: '2026.11.2.0.2',
    data: '04/12/2026',
    tipo: 'correcao',
    titulo: 'Lista de Itens de Trabalho: botões Anterior e Próxima',
    resumo: 'Ao voltar de um documento para a lista de Itens de Trabalho, os botões Anterior e Próxima voltaram a funcionar.',
    grupos: [
      {
        titulo: 'Lista de Itens de Trabalho',
        itens: [
          'Corrigido: depois de clicar em "Voltar" num documento, a lista abria na página do item, mas os botões Anterior e Próxima não saíam dessa página, e era preciso abrir a lista de novo pelo menu. Agora a lista abre na página do item, com a linha dele destacada, e depois a paginação funciona normalmente.',
          'Corrigido: na mesma situação, mudar um filtro, a busca ou a ordenação de uma coluna fazia a lista voltar sozinha para a página do item.',
        ],
      },
    ],
  },
  {
    versao: '2026.11.2.0.1',
    data: '02/12/2026',
    tipo: 'correcao',
    titulo: 'Imagens no texto: remover e redimensionar',
    resumo: 'Imagens do texto podem ser removidas pela lixeira ou pela tecla Delete, e mantêm a proporção ao serem redimensionadas.',
    grupos: [
      {
        titulo: 'Imagens no texto',
        itens: [
          'Para remover uma imagem do texto, clique nela e use a lixeira vermelha da barra que aparece sobre a imagem, ou tecle Delete.',
          'Ao redimensionar uma imagem pelas bolinhas azuis, ela mantém a proporção: muda a largura e a altura acompanha. Uma imagem que ficou achatada volta à proporção certa ao ser redimensionada.',
          'Corrigido: redimensionar uma imagem que ainda não tinha aparecido na tela a deixava com 20 pontos de altura, como uma faixa fina. Agora o sistema avisa para esperar a imagem aparecer.',
          'Corrigido: as imagens coladas no texto não apareciam (ficavam como um ícone quebrado). Elas voltaram a aparecer sem precisar colar de novo.',
        ],
      },
    ],
  },
  {
    versao: '2026.11.2',
    data: '18/11/2026',
    tipo: 'versao',
    titulo: 'PDF dos documentos na folha timbrada',
    resumo: 'O PDF gerado pelo sistema passa a sair na folha timbrada do GHC, com o mesmo tamanho de letra e espaçamento da tela, padrões da ABNT, numeração de páginas e sumário com as páginas certas. Imagens no texto não impedem mais o salvamento. Arrastar itens nos relatórios e notas não altera mais outros documentos, a ordem passa a ser gravada e a Nota de Auditoria Final vem da preliminar. As questões do Planejamento mudam de ordem pelas setas ↑ e ↓.',
    grupos: [
      {
        titulo: 'PDF dos documentos (botão "Gerar PDF no Servidor")',
        itens: [
          'O PDF gerado pelo botão "Gerar PDF no Servidor" é a versão oficial do documento.',
          'Folha timbrada em todas as páginas: logotipo do GHC no alto e a faixa www.ghc.com.br no pé. A capa dos relatórios e das notas fica sem a folha timbrada.',
          'Rodapé com "Página X de Y" à direita. Nas versões preliminares (Nota de Auditoria, RAI e REAI), "Versão Preliminar" à esquerda.',
          'A capa e a nota introdutória contam na numeração, mas não mostram o número.',
          'O sumário mostra a página em que cada título caiu no PDF. Na tela, os números do sumário aparecem como "–", porque só existem depois que o PDF é montado.',
          'Tamanho da letra igual ao da tela: texto 12, títulos 14, texto das tabelas 10, título de figuras e tabelas 12 e a linha "Fonte:" 8.',
          'Corrigido: na SAI, a letra saía grande demais e os números das questões eram cortados.',
          'Corrigido: o RAI-F e a NA-F tinham páginas em branco depois da nota introdutória.',
          'Corrigido: palavras muito longas, sem espaço (como endereços e nomes de arquivo), passavam da margem direita na prévia e no PDF, e no Anexo A (Plano de Ação) empurravam os quadros para fora da página. Agora elas são quebradas no fim da linha.',
          'Corrigido: no PDF da Comunicação de Auditoria as margens ficavam maiores que as dos outros documentos (45 mm à esquerda). Agora são as mesmas dos outros documentos.',
          'Corrigido: a capa do RAI e do REAI Final ficou igual à do Preliminar (título em duas linhas, número e "Gerência de Auditoria Interna" no mesmo tamanho).',
          'Corrigido: na tela, com a prévia "Lado a Lado", a folha era cortada à esquerda (logotipo e começo das linhas). Agora ela começa na margem do painel e o resto aparece rolando para o lado.',
          'Títulos não ficam mais sozinhos no fim da página, e linhas de tabela e figuras não são partidas ao meio.',
          'Os botões "Visualizar PDF" e "Baixar PDF" da janela de visualização foram retirados: eles transformavam a página em imagem. Use "Gerar PDF no Servidor".',
        ],
      },
      {
        titulo: 'Espaçamento e padrões da ABNT (no editor, na prévia e no PDF)',
        itens: [
          'Linhas em espaço simples e uma linha e meia de espaço entre parágrafos. Não é mais preciso deixar linha em branco entre parágrafos; a linha em branco que for digitada aparece também na prévia e no PDF, como no editor.',
          'Texto justificado. O recuo na primeira linha do parágrafo não é mais automático: para usar, coloque o cursor no parágrafo (ou selecione vários) e clique no botão de recuo do editor, ao lado das aspas. Clicar de novo tira o recuo.',
          'Corrigido: o espaço entre os parágrafos no editor ficava diferente da prévia e do PDF quando o texto era dividido com Enter depois de digitado, e a primeira linha do campo ficava diferente das outras.',
          'Corrigido: no Planejamento, palavras longas nos campos de "VII. Amostra Selecionada" e "VI. Trabalhos Anteriores" passavam da margem direita na prévia e no PDF.',
          'Citação longa (botão de aspas do editor): recuo de 4 cm, letra menor e espaço simples.',
          'Títulos numerados sem ponto depois do número: "1 INTRODUÇÃO", "2.1 OBJETIVO DA AUDITORIA".',
          'Margens do PDF: 1,5 cm à esquerda e à direita; 3 cm em cima e 2,6 cm embaixo, para o logotipo e a faixa da folha timbrada. Nota de rodapé em tamanho 10.',
        ],
      },
      {
        titulo: 'Relatórios e Notas de Auditoria: formulário',
        itens: [
          'Informações, constatações e recomendações aparecem como "Informação 01", "Constatação 01" e "Recomendação 01". A numeração das recomendações recomeça em cada constatação, como no documento.',
          'Na recomendação, o texto vem primeiro; Data Limite, Risco, Gerência e Benefício vêm depois.',
          'Nas versões finais, o documento mostra "RECOMENDAÇÃO 01", e não mais "REC 4.1.1".',
        ],
      },
      {
        titulo: 'Relatórios e Notas de Auditoria: arrastar e ordem',
        itens: [
          'Corrigido: arrastar uma informação para as constatações (ou o contrário) podia alterar um item de outro relatório, que mudava de documento e perdia o texto. Agora o item arrastado vira um item novo do próprio documento.',
          'Ao arrastar para as informações uma constatação com recomendações, o sistema avisa que as recomendações serão excluídas e pede confirmação.',
          'A ordem das informações, constatações e recomendações passa a ser gravada. Antes, nos documentos preliminares e nas recomendações, ela voltava à original ao reabrir.',
          'Recomendação arrastada para outra constatação fica na posição em que foi solta, com todos os dados (e os reportes, nas versões finais).',
        ],
      },
      {
        titulo: 'Nota de Auditoria Final',
        itens: [
          'Corrigido: a Nota de Auditoria Final era criada vazia e sem número. Agora ela vem da Nota de Auditoria Preliminar do item, com o mesmo número e ano, a introdução, as informações, as constatações e as recomendações.',
          'Sem nota preliminar no item, a nota final é criada vazia, com número próprio.',
        ],
      },
      {
        titulo: 'Papéis de trabalho e anexos',
        itens: [
          'Os arquivos enviados nos campos de texto passam a se chamar papéis de trabalho (botão "+ Papel de trabalho"). Eles não saem no documento. Os arquivos que já estavam lá continuam.',
          'Os anexos adicionais do fim do documento continuam como "Anexos". Arquivos PDF, Word e Excel enviados neles aparecem listados no documento; imagens aparecem inteiras.',
          'Corrigido: num anexo adicional de texto, os arquivos enviados pelo botão "Anexos" não apareciam no documento, só o título. Agora aparecem listados (nome e formato) abaixo do texto.',
          'Corrigido: no Parecer, os arquivos enviados (papéis de trabalho e anexos) sumiam depois de recarregar a página.',
          'Corrigido: na Nota Técnica, os arquivos dos anexos adicionais não apareciam no documento.',
        ],
      },
      {
        titulo: 'Imagens no texto',
        itens: [
          'Imagens coladas ou arrastadas nos campos de texto passam a ser guardadas no servidor. Antes, imagens grandes impediam o salvamento.',
          'Imagens muito largas (mais de 1600 pontos) são reduzidas, no máximo 30%.',
          'As imagens que já estavam nos documentos foram mantidas.',
        ],
      },
      {
        titulo: 'Editor de texto',
        itens: [
          'O texto digitado aparece no tamanho do documento (12).',
          'Novo botão "Título/Fonte Tab.": com o cursor dentro de uma tabela, inclui o título acima e a fonte abaixo da tabela. Deixe os dois em branco para remover.',
          'Novo botão "Quebra Pág.": o texto seguinte começa numa página nova do PDF. No editor e na prévia, a quebra aparece como uma linha tracejada.',
        ],
      },
      {
        titulo: 'Prévia do documento em outra janela',
        itens: [
          'Novo botão "Janela", ao lado de Editor, Lado a Lado e Preview: abre a prévia do documento numa janela separada, útil com dois monitores.',
          'Disponível no RAI e REAI (Preliminar e Final), nas Notas de Auditoria (Preliminar e Final), na Nota Técnica, no Parecer, na Ordem de Serviço, na Comunicação de Auditoria, na Solicitação de Auditoria (SAI) e no Planejamento.',
          'A janela acompanha o que você digita, sem precisar salvar, e tem os botões "Prévia paginada", "Gerar PDF no Servidor", "Imprimir" e "Fechar".',
          '"Prévia paginada" mostra na janela o documento com as páginas exatas do PDF oficial (leva alguns segundos e não acompanha a digitação). "Voltar à prévia ao vivo" retorna.',
          'Fechar a janela (ou clicar em "Trazer a prévia de volta") devolve a prévia para a tela do formulário.',
          'Corrigido: em telas menores, o botão "Janela" ficava fora da tela, à direita. Agora a barra do alto passa para duas linhas quando falta espaço.',
          'Corrigido: a Ordem de Serviço sem item de trabalho vinculado deixava a tela em branco.',
        ],
      },
      {
        titulo: 'Reunião e Visita Técnica',
        itens: [
          'Novas telas de Reunião e de Visita Técnica, abertas pelo menu "Criar Documento" do item de trabalho (antes, esse menu levava a uma página inexistente).',
          'Cada registro tem número próprio no ano, data, tipo da reunião ou local da visita, título e o texto do registro, com papéis de trabalho. Um item pode ter várias reuniões e visitas.',
          'A tela segue o padrão da Ordem de Serviço: salvamento automático, prévia ao lado, janela separada e "Gerar PDF no Servidor" na folha timbrada.',
        ],
      },
      {
        titulo: 'Planejamento — Questões de Auditoria',
        itens: [
          'A correção anunciada na versão 2026.11.1.0.2 vai também nesta versão. Se as questões ainda eram arrastadas com o mouse, a partir de agora elas mudam de ordem pelas setas.',
          'Para mudar a ordem de uma questão, use as setas ↑ e ↓ ao lado do título dela. As questões não são mais arrastadas com o mouse.',
          'Corrigido: com uma lista de seleção aberta (gerências, técnicas ou riscos), clicar na barra de rolagem prendia a questão com borda tracejada e travava a rolagem da página.',
          'Corrigido: ao mover uma questão recém-criada logo depois de digitar, o texto podia passar para outra questão.',
        ],
      },
    ],
    avisos: [
      'No primeiro acesso depois da atualização, aperte Ctrl+F5 para carregar a tela nova.',
      'Se o navegador bloquear a janela da prévia, permita pop-ups para o endereço do Sisaudin.',
      'A impressão pelo navegador (Ctrl+P) não leva a folha timbrada. Para o documento oficial, use "Gerar PDF no Servidor".',
    ],
  },
  {
    versao: '2026.11.1.0.2',
    data: '18/11/2026',
    tipo: 'correcao',
    titulo: 'Ordem das questões do Planejamento',
    resumo: 'Correção da versão 2026.11.1: as questões do Planejamento mudam de ordem por botões, e a página não trava mais ao rolar com uma lista aberta.',
    grupos: [
      {
        titulo: 'Planejamento — Questões de Auditoria',
        itens: [
          'Para mudar a ordem de uma questão, use as setas ↑ e ↓ ao lado do título dela. As questões não são mais arrastadas com o mouse.',
          'Corrigido: com uma lista de seleção aberta (gerências, técnicas ou riscos), clicar na barra de rolagem prendia a questão com borda tracejada e travava a rolagem da página.',
          'Corrigido: ao mover uma questão recém-criada logo depois de digitar, o texto podia passar para outra questão.',
          'O número "Questão nº" acompanha a posição. Anexos e fatos da Matriz de Achados continuam com a mesma questão.',
          'O resumo ao lado do título da questão mostra só o texto, sem códigos de formatação.',
        ],
      },
    ],
    avisos: [
      'No primeiro acesso depois da atualização, aperte Ctrl+F5 para carregar a tela nova.',
      'Com uma lista de seleção aberta, a página ainda não rola. Feche a lista (clique fora dela) antes de rolar.',
    ],
  },
  {
    versao: '2026.11.1.0.1',
    data: '11/11/2026',
    tipo: 'ajuste',
    titulo: 'Versões do Sisaudin e Solicitar Mudanças',
    resumo: 'Complemento da versão 2026.11.1: um lugar no próprio sistema para acompanhar as atualizações e pedir mudanças.',
    grupos: [
      {
        titulo: 'Menu "Sisaudin"',
        itens: [
          'Novo menu "Sisaudin", no fim do menu lateral, disponível para todos os usuários.',
          'Versões do Sisaudin: esta página, com o que mudou em cada atualização, da mais recente para a mais antiga. O índice ao lado leva direto a cada versão.',
          'Solicitar Mudanças: abre, em outra aba, o sistema de solicitação de mudanças do Sisaudin já na tela "Nova solicitação", para registrar pedidos de melhoria e erros.',
        ],
      },
    ],
    avisos: [],
  },
  {
    versao: '2026.11.1',
    data: 'Novembro de 2026',
    tipo: 'versao',
    titulo: 'Planejamento, Matriz de Achados, Serviço e Tipo de Auditoria',
    resumo:
      'Primeira versão de novembro. O Planejamento e a Matriz de Achados passam a trabalhar juntos: a Matriz nasce do Planejamento e recebe só os fatos e as evidências.',
    grupos: [
      {
        titulo: 'Planejamento',
        itens: [
          'O formulário segue a mesma ordem do documento: Cronograma logo no início e Escopo dentro de "Objeto Auditado".',
          'O número do Planejamento é gerado ao criar e aparece no formulário. Os antigos sem número aparecem como "s/n" e podem ser numerados à mão.',
          'As gerências destinatárias vêm do item de trabalho (botão "Carregar gerências do item") e são escolhidas no cadastro de gerências.',
          'Cada questão pode ter mais de uma gerência. Técnicas e riscos são escolhidos nas listas do cadastro.',
          'A ordem das questões é gravada e se mantém ao reabrir.',
          'Serviço de Auditoria (Avaliação, Consultoria, Auditoria Contínua…) vem do item de trabalho e aparece só para consulta. Para trocar, edite o item.',
          'Novo campo Tipo de Auditoria: Desempenho, Financeira e/ou Conformidade. Dá para marcar mais de um.',
          'Uma questão que já tem fatos na Matriz de Achados não pode ser excluída do Planejamento. Um Planejamento com Matriz também não pode ser excluído.',
        ],
      },
      {
        titulo: 'Matriz de Achados',
        itens: [
          'Só pode ser criada depois do Planejamento. Ela já vem com as questões dele, sem precisar digitar de novo.',
          'Na Matriz são preenchidos só os fatos encontrados e as evidências. Cada questão pode ter vários fatos, cada um com seus anexos.',
          'Questões novas ou alteradas no Planejamento aparecem na Matriz ao salvar o Planejamento, ou pelo botão "Atualizar do Planejamento".',
          'No documento, cada fato fica numa linha.',
          'Formulário e documento rolam separadamente, lado a lado.',
        ],
      },
      {
        titulo: 'Demais telas',
        itens: [
          'O campo "Tipo de Serviço" passou a se chamar "Serviço de Auditoria" em todos os documentos e no item de trabalho.',
        ],
      },
    ],
    avisos: [
      'No primeiro acesso depois da atualização, aperte Ctrl+F5. Sem isso o Planejamento pode não salvar.',
      'Se algum Planejamento antigo aparecer sem gerência, técnica ou risco, é porque o nome antigo não existia no cadastro. É só escolher de novo.',
    ],
  },
  {
    versao: '2026.10.1.0.1',
    data: '29/10/2026',
    tipo: 'correcao',
    titulo: 'Correção do Planejamento',
    resumo: 'Correção pequena sobre a versão 2026.10.1.',
    grupos: [
      {
        titulo: 'Planejamento',
        itens: [
          'O Planejamento já criado mostrava "Não informado" na Equipe de Auditoria. Agora mostra a equipe cadastrada no item, na tela e no PDF.',
          'As Horas de Trabalho mostravam sempre 420. Agora mostram as Horas Previstas do item, que já são o total da equipe.',
          'A Ordem de Serviço deixou de mostrar 420 horas quando o item não tem horas previstas.',
        ],
      },
    ],
    avisos: [],
  },
  {
    versao: '2026.10.1',
    data: '28/10/2026',
    tipo: 'versao',
    titulo: 'REAI, Parecer e correções de salvamento',
    resumo:
      'Primeira versão de outubro: o Relatório Especial (REAI), o Parecer no formato do modelo oficial e várias correções de salvamento e de abertura dos documentos.',
    grupos: [
      {
        titulo: 'RAI e REAI',
        itens: [
          'Em item PAINT o sistema gera RAI (Relatório de Auditoria Interna); em item EXTRA gera REAI (Relatório Especial de Auditoria Interna). Item sem tipo não gera relatório.',
          'No menu "Criar Documento" só aparece disponível o relatório certo para o item; o outro fica bloqueado, com o motivo.',
          'O REAI tem capa e título próprios e numeração separada do RAI, por ano. O relatório final recebe o mesmo número do preliminar. Cada item tem um só relatório preliminar.',
          'Por decisão da área, os relatórios antigos de itens EXTRA passaram a REAI, renumerados na ordem de criação: IT-51 → REAI 01/2025, IT-52 → REAI 02/2025, IT-79 → REAI 01/2026, IT-91 → REAI 02/2026 e IT-89 → REAI 03/2026. Os relatórios de itens PAINT não mudaram.',
        ],
      },
      {
        titulo: 'Salvamento automático',
        itens: [
          'Os relatórios (preliminar e final), as notas (preliminar, final e técnica) e o Parecer voltaram a salvar sozinhos. Espere aparecer "Salvo às hh:mm" antes de fechar a tela.',
          'Os dois "Texto Inicial" das notas preliminar e final passaram a ser gravados.',
        ],
      },
      {
        titulo: 'Parecer',
        itens: [
          'Segue o modelo oficial: Introdução, Objetivo, Escopo de Avaliação, Análise dos Fatos (opcional), Conclusão e Anexos (a partir do Anexo A).',
          'Saíram Constatações e Recomendações, o Anexo A – Plano de Ação e o glossário. Nos pareceres existentes, Objetivo e Escopo aparecem preenchidos e os anexos continuam no lugar.',
        ],
      },
      {
        titulo: 'Planejamento',
        itens: [
          'As Gerências Destinatárias escolhidas ficam gravadas e voltam ao reabrir.',
          'O Planejamento deixou de perder o que era digitado rapidamente, de um campo para outro.',
          'Corrigido o erro que às vezes impedia criar ou salvar Planejamento, Matriz de Achados e Reunião de Busca Conjunta.',
        ],
      },
      {
        titulo: 'Outras correções',
        itens: [
          'O relatório final (RAI-F/REAI-F) abre direto no editor depois de criado, sem página de erro.',
          'As notas preliminar, final e técnica abrem na tela própria depois de criadas.',
          'A exclusão pela lista de itens de trabalho voltou a funcionar para todos os documentos.',
          'Anexos de até 50 MB são aceitos.',
        ],
      },
    ],
    avisos: [
      'Ao citar os relatórios de itens EXTRA renumerados, use o número novo. Documentos já enviados com o número antigo não são alterados pelo sistema.',
      'Não crie relatórios só para testar: cada relatório criado consome um número da sequência oficial.',
    ],
  },
];
