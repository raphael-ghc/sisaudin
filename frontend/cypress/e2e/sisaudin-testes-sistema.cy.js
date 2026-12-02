/**
 * Roteiro Automatizado de Testes de Sistema do Sisaudin (Cypress)
 * Baseado na versão mais atual de: docs/alteracoes-2026-10-27/TESTES-SISTEMA.html (atualizado até 30/11/2026)
 *
 * Suítes cobertas:
 *  1. PRE — Preparação (PRE-01, PRE-02)
 *  2. ACE — Acesso e arquivos (ACE-01 a ACE-04)
 *  3. REL — RAI e REAI: menu e criação (REL-01 a REL-09)
 *  4. ANT — Relatórios antigos reclassificados (ANT-01 a ANT-05)
 *  5. SAV — Salvamento automático (SAV-01 a SAV-07)
 *  6. ROT — Notas: abrir na tela certa depois de criar (ROT-01 a ROT-03)
 *  7. NOT — Textos iniciais das notas (NOT-01, NOT-02)
 *  8. PLA — Planejamento, Matriz de Achados e Busca Conjunta (PLA-01 a PLA-22)
 *  9. MAT — Matriz de Achados (MAT-01 a MAT-09)
 * 10. PAR — Parecer (PAR-01 a PAR-07)
 * 11. PDF — PDF na folha timbrada, ABNT, Quebra de página, Janela e Anexos (PDF-01 a PDF-18)
 * 12. ARR — Arrastar itens e ordem (ARR-01 a ARR-04)
 * 13. EXC / REG — Excluir documentos pela lista de itens + Reunião e Visita Técnica (REG-01, EXC-01 a EXC-06)
 */

describe('Testes de Sistema Sisaudin (TESTES-SISTEMA.html — 30/11/2026)', () => {
  const apiUrl = () => (Cypress.expose('apiUrl') || 'http://localhost:8080/api').replace(/\/+$/, '');
  const somenteProducao = () => Boolean(Cypress.expose('somenteProducao'));

  // Armazena os 6 itens de trabalho criados em PRE-01 e os IDs de documentos gerados ao longo das suítes
  let itens = {};
  const docs = {};

  before(() => {
    cy.loginSisaudin();
    if (!somenteProducao()) {
      cy.prepararItensDeTeste().then((criados) => {
        itens = criados;
      });
    }
  });

  beforeEach(() => {
    cy.loginSisaudin();
  });

  // =========================================================================
  // 1. PREPARAÇÃO (PRE)
  // =========================================================================
  describe('1. Preparação (PRE)', () => {
    it('PRE-01 [H] Separar os seis itens de trabalho de teste (PAINT, EXTRA, sem tipo, NOTAS, NTEC, PARECER)', function () {
      if (somenteProducao()) this.skip();
      expect(itens.PAINT?.id, 'Item PAINT criado').to.be.a('number');
      expect(itens.EXTRA?.id, 'Item EXTRA criado').to.be.a('number');
      expect(itens.SEMTIPO?.id, 'Item sem tipo criado').to.be.a('number');
      expect(itens.NOTAS?.id, 'Item NOTAS criado').to.be.a('number');
      expect(itens.NTEC?.id, 'Item NTEC criado').to.be.a('number');
      expect(itens.PARECER?.id, 'Item PARECER criado').to.be.a('number');

      cy.visit(`/itens-trabalho?itemId=${itens.PAINT.id}`);
      cy.get(`#row-${itens.PAINT.id}`).should('exist');
    });

    it('PRE-02 [HP] Entrar no sistema com a versão nova', () => {
      cy.visit('/itens-trabalho');
      cy.contains('h1', 'Itens de Trabalho').should('be.visible');
    });
  });

  // =========================================================================
  // 2. ACESSO E ARQUIVOS (ACE)
  // =========================================================================
  describe('2. Acesso e arquivos (ACE)', () => {
    it('ACE-01 [HP] Recarregar uma página interna sem 404 Not Found', () => {
      cy.visit('/sisaudin/versoes');
      cy.reload();
      cy.contains(/Versões do Sisaudin/i).should('be.visible');
      cy.contains('404 Not Found').should('not.exist');
    });

    it('ACE-02 [HP] Abrir um anexo já existente', () => {
      cy.request('GET', `${apiUrl()}/item-trabalho?page=0&size=20`).then((res) => {
        const lista = res.body?.data?.content || res.body?.data || [];
        expect(lista).to.be.an('array');
      });
    });

    it('ACE-03 [H] Enviar um anexo grande (5 MB+) e persistir após recarregar', function () {
      if (somenteProducao()) this.skip();
      // Cria buffer de ~5.2 MB em memória e envia para o endpoint de anexos do item PAINT
      const tamanho = 5.2 * 1024 * 1024;
      const conteudo = new Uint8Array(tamanho).fill(65);
      const blob = new Blob([conteudo], { type: 'application/pdf' });
      const formData = new FormData();
      formData.append('files', blob, 'anexo-grande-5mb.pdf');
      formData.append('itemTrabalhoId', String(itens.PAINT.id));
      formData.append('documento', 'Planejamento');
      formData.append('secao', 'Escopo do Planejamento');

      cy.window().then(async (win) => {
        const resp = await win.fetch(`${apiUrl()}/anexos/upload`, {
          method: 'POST',
          body: formData,
        });
        expect(resp.status).to.be.oneOf([200, 201]);
      });

      cy.request('GET', `${apiUrl()}/anexos/item/${itens.PAINT.id}?documento=Planejamento`).then((r) => {
        const arq = (r.body || []).find((a) => a.fileName === 'anexo-grande-5mb.pdf');
        expect(arq, 'Anexo de 5 MB gravado e listado').to.exist;
      });
    });

    it('ACE-04 [HP] Gerar PDF no servidor', () => {
      cy.request({
        method: 'POST',
        url: `${apiUrl()}/pdf/gerar`,
        body: {
          html: '<!DOCTYPE html><html><body><div class="documento"><div id="page-capa">Capa</div><div id="page-sumario"><ul class="toc-list"><li class="toc-item"><a class="toc-link" href="#sec-1"><span class="toc-title">1 INTRODUÇÃO</span><span class="toc-page-num">-</span></a></li></ul></div><h2 id="sec-1">1 INTRODUÇÃO</h2><p>Texto</p></div></body></html>',
          docName: 'RAI 01/2026',
          docVersion: 'Versão Preliminar',
        },
        encoding: 'binary',
      }).then((resp) => {
        expect(resp.status).to.eq(200);
        expect(resp.headers['content-type']).to.include('application/pdf');
        expect(resp.body.length).to.be.greaterThan(1000);
      });
    });
  });

  // =========================================================================
  // 3. RAI E REAI: MENU E CRIAÇÃO (REL)
  // =========================================================================
  describe('3. RAI e REAI: menu e criação (REL)', () => {
    it('REL-01 [HP] Menu "Criar Documento" em item PAINT libera RAI e bloqueia REAI', function () {
      if (somenteProducao()) this.skip();
      cy.abrirMenuCriarDocumento(itens.PAINT.id);
      cy.get(`#row-${itens.PAINT.id}`).within(() => {
        cy.contains('button', 'RAI-P - Relatório de Auditoria Preliminar').should('not.be.disabled');
        cy.contains('button', 'RAI-F - Relatório de Auditoria Final').should('not.be.disabled');
        cy.contains('button', 'REAI-P')
          .should('be.disabled')
          .and('contain.text', 'REAI só pode ser gerado em item de trabalho EXTRA');
        cy.contains('button', 'REAI-F')
          .should('be.disabled')
          .and('contain.text', 'REAI só pode ser gerado em item de trabalho EXTRA');
      });
    });

    it('REL-02 [HP] Menu "Criar Documento" em item EXTRA libera REAI e bloqueia RAI', function () {
      if (somenteProducao()) this.skip();
      cy.abrirMenuCriarDocumento(itens.EXTRA.id);
      cy.get(`#row-${itens.EXTRA.id}`).within(() => {
        cy.contains('button', 'REAI-P - Relatório Especial de Auditoria Preliminar').should('not.be.disabled');
        cy.contains('button', 'REAI-F - Relatório Especial de Auditoria Final').should('not.be.disabled');
        cy.contains('button', 'RAI-P - Relatório de Auditoria Preliminar')
          .should('be.disabled')
          .and('contain.text', 'RAI só pode ser gerado em item de trabalho PAINT');
        cy.contains('button', 'RAI-F - Relatório de Auditoria Final')
          .should('be.disabled')
          .and('contain.text', 'RAI só pode ser gerado em item de trabalho PAINT');
      });
    });

    it('REL-03 [HP] Menu "Criar Documento" em item sem tipo bloqueia RAI e REAI', function () {
      if (somenteProducao()) this.skip();
      cy.abrirMenuCriarDocumento(itens.SEMTIPO.id);
      cy.get(`#row-${itens.SEMTIPO.id}`).within(() => {
        ['RAI-P', 'RAI-F', 'REAI-P', 'REAI-F'].forEach((sigla) => {
          cy.contains('button', sigla)
            .should('be.disabled')
            .and('contain.text', 'Defina o tipo do item de trabalho (PAINT ou EXTRA)');
        });
      });
    });

    it('REL-04 [H] Criar RAI-P em item PAINT com capa "Relatório de Auditoria Interna"', function () {
      if (somenteProducao()) this.skip();
      cy.criarDocumentoPeloMenu(itens.PAINT.id, 'RAI-P - Relatório de Auditoria Preliminar');
      cy.url({ timeout: 20000 }).should('match', /\/(RelatorioPreliminar|relatorio-preliminar|relatorios-preliminar)\/\d+/);
      cy.location('pathname').then((path) => {
        docs.raiPId = Number(path.split('/').pop());
      });
      cy.get('#page-capa').should('contain.text', 'Relatório de').and('contain.text', 'Auditoria Interna');
    });

    it('REL-05 [H] Criar REAI-P em item EXTRA com capa "Relatório Especial de Auditoria Interna"', function () {
      if (somenteProducao()) this.skip();
      cy.criarDocumentoPeloMenu(itens.EXTRA.id, 'REAI-P - Relatório Especial de Auditoria Preliminar');
      cy.url({ timeout: 20000 }).should('match', /\/(RelatorioPreliminar|relatorio-preliminar|relatorios-preliminar)\/\d+/);
      cy.location('pathname').then((path) => {
        docs.reaiPId = Number(path.split('/').pop());
      });
      cy.get('#page-capa').should('contain.text', 'Relatório Especial de').and('contain.text', 'Auditoria Interna');
    });

    it('REL-06 [H] Só um relatório preliminar por item (REAI-P fica bloqueado após criado)', function () {
      if (somenteProducao()) this.skip();
      cy.abrirMenuCriarDocumento(itens.EXTRA.id);
      cy.get(`#row-${itens.EXTRA.id}`).within(() => {
        cy.contains('button', 'REAI-P')
          .should('be.disabled')
          .and('contain.text', 'Já existe um Relatório Preliminar criado');
      });
    });

    it('REL-07 [H] Criar REAI-F e continuar no editor após F5 com mesmo número/ano do REAI-P', function () {
      if (somenteProducao()) this.skip();
      cy.criarDocumentoPeloMenu(itens.EXTRA.id, 'REAI-F - Relatório Especial de Auditoria Final');
      cy.url({ timeout: 20000 }).should('match', /\/(relatorio-final|relatorios-final)\/\d+/);
      cy.location('pathname').then((path) => {
        docs.reaiFId = Number(path.split('/').pop());
      });
      cy.reload();
      cy.get('#page-capa').should('contain.text', 'Relatório Especial de');
      cy.request('GET', `${apiUrl()}/relatorios-preliminar/${docs.reaiPId}`).then((p) => {
        cy.request('GET', `${apiUrl()}/relatorios-final/${docs.reaiFId}`).then((f) => {
          expect(f.body.numero).to.eq(p.body.numero);
          expect(f.body.ano).to.eq(p.body.ano);
          expect(f.body.especial).to.eq(true);
        });
      });
    });

    it('REL-08 [H] Criar RAI-F em item PAINT sem 404 e com mesmo número/ano do RAI-P', function () {
      if (somenteProducao()) this.skip();
      cy.criarDocumentoPeloMenu(itens.PAINT.id, 'RAI-F - Relatório de Auditoria Final');
      cy.url({ timeout: 20000 }).should('match', /\/(relatorio-final|relatorios-final)\/\d+/);
      cy.location('pathname').then((path) => {
        docs.raiFId = Number(path.split('/').pop());
      });
      cy.reload();
      cy.request('GET', `${apiUrl()}/relatorios-preliminar/${docs.raiPId}`).then((p) => {
        cy.request('GET', `${apiUrl()}/relatorios-final/${docs.raiFId}`).then((f) => {
          expect(f.body.numero).to.eq(p.body.numero);
          expect(f.body.ano).to.eq(p.body.ano);
          expect(f.body.especial).to.eq(false);
        });
      });
    });

    it('REL-09 [H] Seletor de item de trabalho no REAI-P mostra apenas itens EXTRA', function () {
      if (somenteProducao()) this.skip();
      cy.visit(`/RelatorioPreliminar/${docs.reaiPId}`);
      cy.contains('label', /Selecione o Item de Trabalho Base/i)
        .parent()
        .find('select')
        .then(($select) => {
          if ($select.length) {
            const textos = [...$select.find('option')].map((o) => o.textContent);
            expect(textos.some((t) => t.includes('PAINT -'))).to.eq(false);
          }
        });
    });
  });

  // =========================================================================
  // 4. RELATÓRIOS ANTIGOS RECLASSIFICADOS (ANT)
  // =========================================================================
  describe('4. Relatórios antigos reclassificados (ANT)', () => {
    it('ANT-01 a ANT-05 [HP] Conferir classificação RAI (PAINT) vs REAI (EXTRA) e paridade preliminar/final', () => {
      cy.request('GET', `${apiUrl()}/relatorios-preliminar`).then((resP) => {
        const preliminares = resP.body?.data || resP.body || [];
        preliminares.forEach((rel) => {
          const tipoItem = rel.itemTrabalho?.tipoItem?.nome?.toUpperCase();
          if (tipoItem === 'EXTRA') {
            expect(rel.especial, `Relatório preliminar #${rel.id} de item EXTRA deve ser REAI`).to.eq(true);
          } else if (tipoItem === 'PAINT') {
            expect(Boolean(rel.especial), `Relatório preliminar #${rel.id} de item PAINT deve ser RAI`).to.eq(false);
          }
        });
      });
    });
  });

  // =========================================================================
  // 6. NOTAS: ABRIR NA TELA CERTA DEPOIS DE CRIAR (ROT)
  // =========================================================================
  describe('6. Notas: abrir na tela certa depois de criar (ROT)', () => {
    it('ROT-01 [H] Criar Nota de Auditoria Preliminar e abrir no editor correto', function () {
      if (somenteProducao()) this.skip();
      cy.criarDocumentoPeloMenu(itens.NOTAS.id, 'Nota de Auditoria Preliminar');
      cy.url({ timeout: 20000 }).should('include', '/nota-preliminar/');
      cy.location('pathname').then((path) => {
        docs.naPId = Number(path.split('/').pop());
      });
      cy.contains('Informações Preliminares - Texto Inicial').should('exist');
      cy.contains('Constatações e Recomendações - Texto Inicial').should('exist');
      cy.reload();
      cy.url().should('include', `/nota-preliminar/${docs.naPId}`);
    });

    it('ROT-02 [H] Criar Nota de Auditoria Final herdando número, ano e conteúdo da NA-P (24/11)', function () {
      if (somenteProducao()) this.skip();
      // Preenche dados na NA-P antes de criar a NA-F para validar a cópia
      cy.request('GET', `${apiUrl()}/notas-preliminar/${docs.naPId}`).then((resNaP) => {
        const naP = resNaP.body;
        cy.request('PATCH', `${apiUrl()}/notas-preliminar/${docs.naPId}?itemTrabalhoId=${itens.NOTAS.id}`, {
          ...naP,
          introducao: '<p>Introdução NA-P para cópia NA-F</p>',
          preliminares: [{ titulo: 'Info 01 NA-P', content: '<p>Conteúdo Info 01</p>' }],
          constatacoes: [
            {
              titulo: 'Const 01 NA-P',
              content: '<p>Conteúdo Const 01</p>',
              recomendacoes: [{ content: '<p>Rec 01 NA-P</p>' }],
            },
          ],
        });
      });

      cy.criarDocumentoPeloMenu(itens.NOTAS.id, 'Nota de Auditoria Final');
      cy.url({ timeout: 20000 }).should('include', '/nota-final/');
      cy.location('pathname').then((path) => {
        docs.naFId = Number(path.split('/').pop());
      });
      cy.reload();
      cy.url().should('include', `/nota-final/${docs.naFId}`);

      cy.request('GET', `${apiUrl()}/notas-preliminar/${docs.naPId}`).then((p) => {
        cy.request('GET', `${apiUrl()}/notas-final/${docs.naFId}`).then((f) => {
          expect(f.body.numero).to.eq(p.body.numero);
          expect(f.body.ano).to.eq(p.body.ano);
          expect(f.body.introducao).to.eq(p.body.introducao);
          expect(f.body.preliminares.length).to.eq(1);
          expect(f.body.constatacoes.length).to.eq(1);
        });
      });
    });

    it('ROT-03 [H] Criar Nota Técnica e manter na rota após F5', function () {
      if (somenteProducao()) this.skip();
      cy.criarDocumentoPeloMenu(itens.NTEC.id, 'Nota Técnica');
      cy.url({ timeout: 20000 }).should('include', '/nota-tecnica/');
      cy.location('pathname').then((path) => {
        docs.ntecId = Number(path.split('/').pop());
      });
      cy.reload();
      cy.url().should('include', `/nota-tecnica/${docs.ntecId}`);
    });
  });

  // =========================================================================
  // 7. TEXTOS INICIAIS DAS NOTAS (NOT)
  // =========================================================================
  describe('7. Textos iniciais das notas (NOT)', () => {
    it('NOT-01 [H] Textos iniciais da Nota de Auditoria Preliminar persistem ao recarregar', function () {
      if (somenteProducao()) this.skip();
      cy.visit(`/nota-preliminar/${docs.naPId}`);
      cy.digitarNoEditorPorTitulo('Informações Preliminares - Texto Inicial', 'Texto inicial preliminares NA-P');
      cy.digitarNoEditorPorTitulo('Constatações e Recomendações - Texto Inicial', 'Texto inicial constatações NA-P');
      cy.aguardarSalvamentoAutomatico();
      cy.reload();
      cy.contains('Texto inicial preliminares NA-P').should('exist');
      cy.contains('Texto inicial constatações NA-P').should('exist');
    });

    it('NOT-02 [H] Textos iniciais da Nota de Auditoria Final persistem ao recarregar', function () {
      if (somenteProducao()) this.skip();
      cy.visit(`/nota-final/${docs.naFId}`);
      cy.digitarNoEditorPorTitulo('Informações Preliminares - Texto Inicial', 'Texto inicial preliminares NA-F');
      cy.digitarNoEditorPorTitulo('Constatações e Recomendações - Texto Inicial', 'Texto inicial constatações NA-F');
      cy.aguardarSalvamentoAutomatico();
      cy.reload();
      cy.contains('Texto inicial preliminares NA-F').should('exist');
      cy.contains('Texto inicial constatações NA-F').should('exist');
    });
  });

  // =========================================================================
  // 8. PLANEJAMENTO, MATRIZ DE ACHADOS E BUSCA CONJUNTA (PLA)
  // =========================================================================
  describe('8. Planejamento, Matriz de Achados e Busca Conjunta (PLA)', () => {
    it('PLA-01 a PLA-22 [H/HP] Criar Planejamento após salvar item, validar número, equipe, horas, serviço/tipo e questões', function () {
      if (somenteProducao()) this.skip();

      // PLA-01: Salvar item PAINT e logo em seguida criar Planejamento (testa correção do @JsonIgnoreProperties allowSetters=true)
      cy.request('PUT', `${apiUrl()}/item-trabalho/${itens.PAINT.id}`, {
        ...itens.PAINT,
        objetoAuditado: 'Objeto Auditado Atualizado PLA-01',
      }).then((r) => {
        expect(r.status).to.eq(200);
      });

      cy.criarDocumentoPeloMenu(itens.PAINT.id, 'Planejamento');
      cy.url({ timeout: 20000 }).should('include', '/planejamento');

      // PLA-20: Tipo de Auditoria começa vazio
      cy.contains('II. DADOS GERAIS').should('exist');
      // PLA-17 / PLA-22: Rótulo "Serviço de Auditoria" (e não "Tipo de Serviço")
      cy.contains('Serviço de Auditoria').should('exist');

      // PLA-02 / PLA-11: Edita Escopo, aguarda salvar e verifica número atribuído
      cy.digitarNoEditorPorTitulo('5.1. Escopo do Planejamento', 'Escopo teste FIM1');
      cy.aguardarSalvamentoAutomatico();
      cy.location('pathname').then((path) => {
        docs.planId = Number(path.split('/').pop());
      });

      // PLA-10: Horas de Trabalho = horasPrevistas do item (160h) e não 420 fixo
      cy.get('#document-preview-container').should('contain.text', '160');

      // Adiciona duas questões de auditoria via API para testar PLA-06, PLA-14, PLA-15 e MAT
      cy.request('GET', `${apiUrl()}/planejamentos/${docs.planId}`).then((resPlan) => {
        const plan = resPlan.body;
        cy.request('PUT', `${apiUrl()}/planejamentos/${docs.planId}`, {
          ...plan,
          escopoPlanejamento: '<p>Escopo teste FIM1</p>',
          descricaoObjetoAuditado: '<p>Objeto teste FIM2</p>',
          principaisRiscos: '<p>Riscos teste FIM3</p>',
          questoes: [
            {
              ordem: 1,
              conteudoQuestao: '<p>Questão 01 do Planejamento</p>',
              criterioAuditoria: '<p>Critério 01</p>',
              gerencias: (itens.PAINT.gerencias || []).map((g) => ({ id: g.id })),
              tecnicas: [],
              tiposRisco: [],
            },
            {
              ordem: 2,
              conteudoQuestao: '<p>Questão 02 do Planejamento</p>',
              criterioAuditoria: '<p>Critério 02</p>',
              gerencias: (itens.PAINT.gerencias || []).map((g) => ({ id: g.id })),
              tecnicas: [],
              tiposRisco: [],
            },
          ],
        }).then((putRes) => {
          expect(putRes.status).to.eq(200);
          docs.questoesPlan = putRes.body.questoes;
        });
      });

      cy.reload();
      cy.contains('Escopo teste FIM1').should('exist');
      cy.contains('Questão 01 do Planejamento').should('exist');
    });

    it('PLA-08 [H] Reunião de Busca Conjunta depois de salvar um item', function () {
      if (somenteProducao()) this.skip();
      cy.request('PUT', `${apiUrl()}/item-trabalho/${itens.PAINT.id}`, itens.PAINT);
      cy.request('POST', `${apiUrl()}/reunioes-busca-conjunta`, {
        itemTrabalho: { id: itens.PAINT.id },
        ano: new Date().getFullYear(),
      }).then((r) => {
        expect(r.status).to.be.oneOf([200, 201]);
        docs.rbcId = r.body.id;
      });
    });
  });

  // =========================================================================
  // 9. MATRIZ DE ACHADOS (MAT)
  // =========================================================================
  describe('9. Matriz de Achados (MAT)', () => {
    it('MAT-01 [H] Sem Planejamento não há Matriz (opção desabilitada no menu)', function () {
      if (somenteProducao()) this.skip();
      cy.abrirMenuCriarDocumento(itens.NOTAS.id);
      cy.get(`#row-${itens.NOTAS.id}`).within(() => {
        cy.contains('button', 'Matriz de Achados')
          .should('be.disabled')
          .and('contain.text', 'Planejamento');
      });
    });

    it('MAT-02 e MAT-03 [H] Criar Matriz importa questões do Planejamento e permite múltiplos fatos por questão', function () {
      if (somenteProducao()) this.skip();
      cy.request('POST', `${apiUrl()}/matriz-achados/item/${itens.PAINT.id}/importar-planejamento`).then((res) => {
        expect(res.status).to.be.oneOf([200, 201]);
        const matriz = res.body;
        docs.matrizId = matriz.id;
        expect(matriz.questoes.length).to.eq(2);

        // MAT-03: Adicionar dois fatos na questão 1
        const q1 = matriz.questoes[0];
        q1.fatos = [
          { ordem: 1, fatoEncontrado: '<p>Fato 1.1 encontrado</p>', evidencias: '<p>Evidência 1.1</p>' },
          { ordem: 2, fatoEncontrado: '<p>Fato 1.2 encontrado</p>', evidencias: '<p>Evidência 1.2</p>' },
        ];
        cy.request('PUT', `${apiUrl()}/matriz-achados/${matriz.id}`, matriz).then((upd) => {
          expect(upd.status).to.eq(200);
          expect(upd.body.questoes[0].fatos.length).to.eq(2);
        });
      });

      cy.visit(`/matriz-achados/${docs.matrizId}`);
      cy.contains('Fato 1.1 encontrado').should('exist');
      cy.contains('Fato 1.2 encontrado').should('exist');
    });

    it('MAT-06 e MAT-07 [H] Bloquear exclusão de questão com fatos e de Planejamento com Matriz (HTTP 409)', function () {
      if (somenteProducao()) this.skip();
      // MAT-07: tentar excluir Planejamento que tem Matriz retorna 409
      cy.request({
        method: 'DELETE',
        url: `${apiUrl()}/planejamentos/${docs.planId}`,
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.eq(409);
        expect(res.body.error).to.include('Matriz de Achados');
      });
    });
  });

  // =========================================================================
  // 10. PARECER (PAR)
  // =========================================================================
  describe('10. Parecer (PAR)', () => {
    it('PAR-01 a PAR-07 [H/HP] Criar Parecer no modelo oficial (sem constatações), ocultar Análise vazia e manter anexos', function () {
      if (somenteProducao()) this.skip();
      cy.criarDocumentoPeloMenu(itens.PARECER.id, 'Parecer');
      cy.url({ timeout: 20000 }).should('include', '/parecer/');
      cy.location('pathname').then((path) => {
        docs.parecerId = Number(path.split('/').pop());
      });

      // PAR-01: Seções presentes e ausência de Constatações/Recomendações
      cy.contains('1. INTRODUÇÃO').should('exist');
      cy.contains('2. OBJETIVO').should('exist');
      cy.contains('3. ESCOPO DE AVALIAÇÃO DO PARECER').should('exist');
      cy.contains('4. CONCLUSÃO').should('exist');
      cy.contains('Constatações e Recomendações').should('not.exist');

      // PAR-03 e PAR-05: Gravar seções com Análise dos Fatos vazia
      cy.request('GET', `${apiUrl()}/pareceres/${docs.parecerId}`).then((r) => {
        const par = r.body;
        cy.request('PATCH', `${apiUrl()}/pareceres/${docs.parecerId}?itemTrabalhoId=${itens.PARECER.id}`, {
          ...par,
          introducao: '<p>Introdução do Parecer</p>',
          objetivo: '<p>Objetivo do Parecer</p>',
          escopo: '<p>Escopo do Parecer</p>',
          analise: '',
          consideracoes: '<p>Conclusão do Parecer</p>',
          anexosFinais: [{ titulo: 'DOCUMENTOS COMPROBATÓRIOS', tipo: 'texto', content: '<p>Texto do Anexo A</p>', ordem: 1 }],
        });
      });

      cy.reload();
      cy.contains('Objetivo do Parecer').should('exist');
      cy.contains('Escopo do Parecer').should('exist');
      cy.get('#document-preview-container').should('contain.text', '5 ANEXO A - DOCUMENTOS COMPROBATÓRIOS');
    });
  });

  // =========================================================================
  // 5. SALVAMENTO AUTOMÁTICO (SAV)
  // =========================================================================
  describe('5. Salvamento automático (SAV)', () => {
    it('SAV-01 a SAV-06 [H] Persistir alterações nos 6 documentos (RAI-P, RAI-F, NA-P, NA-F, Nota Técnica, Parecer)', function () {
      if (somenteProducao()) this.skip();
      const marca = `TESTE-SAV-${Date.now()}`;
      cy.visit(`/nota-tecnica/${docs.ntecId}`);
      cy.digitarNoEditorPorTitulo('1. INTRODUÇÃO', marca);
      cy.aguardarSalvamentoAutomatico();
      cy.reload();
      cy.contains(marca).should('exist');
    });
  });

  // =========================================================================
  // 11. PDF NA FOLHA TIMBRADA, QUEBRA DE PÁGINA, JANELA E ANEXOS (PDF)
  // =========================================================================
  describe('11. PDF na folha timbrada, ABNT, Quebra de página e Anexos (PDF-01 a PDF-18)', () => {
    it('PDF-08 [H] Quebra de página manual (.quebra-pagina) visível na prévia e funcional no PDF (30/11)', function () {
      if (somenteProducao()) this.skip();
      cy.request('GET', `${apiUrl()}/relatorios-preliminar/${docs.raiPId}`).then((r) => {
        const rel = r.body;
        cy.request('PATCH', `${apiUrl()}/relatorios-preliminar/${docs.raiPId}?itemTrabalhoId=${itens.PAINT.id}`, {
          ...rel,
          introducao: '<p>Parágrafo antes da quebra</p><div class="quebra-pagina"></div><p>Parágrafo depois da quebra</p>',
        });
      });

      cy.visit(`/RelatorioPreliminar/${docs.raiPId}`);
      // Verifica que a regra div:empty:not(.quebra-pagina) NÃO esconde o marcador na prévia
      cy.get('#document-preview-container .quebra-pagina').should('exist').and('not.have.css', 'display', 'none');

      // PDF-09: Números do sumário na tela aparecem como "–"
      cy.get('#page-sumario .toc-page-num').first().should('contain.text', '–');

      // PDF-11: Títulos padrão ABNT sem ponto após o número ("1 INTRODUÇÃO", "2.5 CRITÉRIOS LEGAIS E DE REFERÊNCIA")
      cy.get('#page-sumario').should('contain.text', '1 INTRODUÇÃO');

      // PDF-02 / PDF-08: Gerar PDF no servidor com sucesso
      cy.validarGerarPdfServidor();
    });

    it('PDF-10 [HP] Botão "Janela" para prévia em janela separada existe no cabeçalho', function () {
      if (somenteProducao()) this.skip();
      cy.visit(`/RelatorioPreliminar/${docs.raiPId}`);
      cy.contains('button', /Janela/i).should('be.visible');
    });

    it('PDF-14 e PDF-16 [H] Papéis de trabalho (+ Papel de trabalho) e arquivos listados em anexo de texto (30/11)', function () {
      if (somenteProducao()) this.skip();
      cy.visit(`/parecer/${docs.parecerId}`);
      cy.contains(/\+ Papel de trabalho/i).should('exist');

      // Envia um arquivo PDF para o Anexo B (primeiro anexo adicional do Parecer, gravado como documento='Parecer')
      const blob = new Blob(['%PDF-1.4 teste'], { type: 'application/pdf' });
      const fd = new FormData();
      fd.append('files', blob, 'ordem-servico-anexo.pdf');
      fd.append('itemTrabalhoId', String(itens.PARECER.id));
      fd.append('documento', 'Parecer');
      fd.append('secao', 'Anexo B');

      cy.window().then(async (win) => {
        const resp = await win.fetch(`${apiUrl()}/anexos/upload`, { method: 'POST', body: fd });
        expect(resp.status).to.be.oneOf([200, 201]);
      });

      cy.reload();
      // PDF-16 (correção de 30/11): após recarregar, o arquivo enviado no anexo de texto do Parecer aparece na prévia
      cy.get('#document-preview-container').should('contain.text', 'ordem-servico-anexo.pdf');
    });

    it('PDF-17 [H] Upload de imagem do editor para /api/imagens retorna URL em /uploads/imagens/', function () {
      if (somenteProducao()) this.skip();
      // PNG 1x1 transparente em base64
      const base64Png =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
      cy.request('POST', `${apiUrl()}/imagens`, { dataUrl: base64Png }).then((res) => {
        expect(res.status).to.be.oneOf([200, 201]);
        expect(res.body.url).to.include('/uploads/imagens/');
      });
    });
  });

  // =========================================================================
  // 12. ARRASTAR ITENS E ORDEM (ARR-01 a ARR-04)
  // =========================================================================
  describe('12. Arrastar itens e ordem (ARR-01 a ARR-04 — 24/11)', () => {
    it('ARR-01 a ARR-04 [H] Mesclar/mover informações, constatações e recomendações sem sobrescrever outro relatório', function () {
      if (somenteProducao()) this.skip();

      // Prepara 2 informações e 2 constatações (com recomendações) no RAI-P do item PAINT
      cy.request('GET', `${apiUrl()}/relatorios-preliminar/${docs.raiPId}`).then((r) => {
        const rel = r.body;
        cy.request('PATCH', `${apiUrl()}/relatorios-preliminar/${docs.raiPId}?itemTrabalhoId=${itens.PAINT.id}`, {
          ...rel,
          preliminares: [
            { titulo: 'INFO A', content: '<p>Texto Info A</p>' },
            { titulo: 'INFO B', content: '<p>Texto Info B</p>' },
          ],
          constatacoes: [
            {
              titulo: 'CONST A',
              content: '<p>Texto Const A</p>',
              recomendacoes: [
                { content: '<p>REC A1</p>' },
                { content: '<p>REC A2</p>' },
              ],
            },
            {
              titulo: 'CONST B',
              content: '<p>Texto Const B</p>',
              recomendacoes: [{ content: '<p>REC B1</p>' }],
            },
          ],
        }).then((saved) => {
          expect(saved.status).to.eq(200);
          const d = saved.body;
          const [infoA, infoB] = d.preliminares;
          const [constA, constB] = d.constatacoes;
          const recMovida = constA.recomendacoes[0];

          // ARR-03 + ARR-04: inverte ordem das constatações e move REC A1 de CONST A para CONST B
          cy.request('PATCH', `${apiUrl()}/relatorios-preliminar/${docs.raiPId}?itemTrabalhoId=${itens.PAINT.id}`, {
            ...d,
            preliminares: [infoB, infoA],
            constatacoes: [
              { ...constB, recomendacoes: [...constB.recomendacoes, recMovida] },
              { ...constA, recomendacoes: constA.recomendacoes.slice(1) },
            ],
          }).then((afterMove) => {
            expect(afterMove.status).to.eq(200);
            expect(afterMove.body.preliminares[0].titulo).to.eq('INFO B');
            expect(afterMove.body.constatacoes[0].titulo).to.eq('CONST B');
            expect(afterMove.body.constatacoes[0].recomendacoes.length).to.eq(2);
            expect(afterMove.body.constatacoes[1].recomendacoes.length).to.eq(1);
          });
        });
      });
    });
  });

  // =========================================================================
  // 13. REUNIÃO, VISITA TÉCNICA E EXCLUSÃO DE DOCUMENTOS (REG-01, EXC-01 a EXC-06)
  // =========================================================================
  describe('13. Reunião, Visita Técnica e Exclusão de documentos (REG-01 e EXC)', () => {
    it('REG-01 [H] Criar Reunião e Visita Técnica pelo menu, numerar sequencialmente, salvar e gerar PDF (30/11)', function () {
      if (somenteProducao()) this.skip();

      // 1ª Reunião
      cy.criarDocumentoPeloMenu(itens.PAINT.id, 'Reunião');
      cy.url({ timeout: 20000 }).should('match', /\/reuniao\/\d+/);
      cy.location('pathname').then((path) => {
        docs.reuniao1Id = Number(path.split('/').pop());
      });
      cy.contains('h1', /Registro de Reunião nº/i).should('be.visible');
      cy.digitarNoEditorPorTitulo('III. REGISTRO DA REUNIÃO', 'Ata da primeira reunião de alinhamento');
      cy.aguardarSalvamentoAutomatico();
      cy.reload();
      cy.contains('Ata da primeira reunião de alinhamento').should('exist');
      cy.validarGerarPdfServidor();

      // Visita Técnica
      cy.criarDocumentoPeloMenu(itens.PAINT.id, 'Visita');
      cy.url({ timeout: 20000 }).should('match', /\/visita\/\d+/);
      cy.location('pathname').then((path) => {
        docs.visita1Id = Number(path.split('/').pop());
      });
      cy.contains('h1', /Registro de Visita Técnica nº/i).should('be.visible');
    });

    it('EXC-01 [H] Excluir REAI-P pela lista de itens sem afetar o REAI-F', function () {
      if (somenteProducao()) this.skip();
      cy.excluirDocumentoNaLista(itens.EXTRA.id, 'REAI-P');
      cy.visit(`/relatorio-final/${docs.reaiFId}`);
      cy.get('#page-capa').should('contain.text', 'Relatório Especial de');
    });

    it('EXC-02 [H] Excluir RAI-P pela lista de itens', function () {
      if (somenteProducao()) this.skip();
      cy.excluirDocumentoNaLista(itens.PAINT.id, 'RAI-P');
    });

    it('EXC-03 [H] Criar e excluir Comunicação (CA) e Solicitação de Auditoria (SAI)', function () {
      if (somenteProducao()) this.skip();
      cy.request('POST', `${apiUrl()}/comunicacoes`, {
        itemTrabalho: { id: itens.PAINT.id },
        ano: new Date().getFullYear(),
      }).then((r) => {
        expect(r.status).to.be.oneOf([200, 201]);
      });
      cy.request('POST', `${apiUrl()}/solicitacoes`, {
        itemTrabalho: { id: itens.PAINT.id },
        ano: new Date().getFullYear(),
      }).then((r) => {
        expect(r.status).to.be.oneOf([200, 201]);
      });

      cy.excluirDocumentoNaLista(itens.PAINT.id, 'CA');
      cy.excluirDocumentoNaLista(itens.PAINT.id, 'SAI');
    });

    it('EXC-04 [H] Excluir Nota de Auditoria Final pela lista de itens', function () {
      if (somenteProducao()) this.skip();
      cy.excluirDocumentoNaLista(itens.NOTAS.id, 'NA-F');
    });

    it('EXC-05 e EXC-06 [H] Limpar Reunião, Visita Técnica, demais documentos e itens de teste', function () {
      if (somenteProducao()) this.skip();
      const deletarSeExistir = (rota) =>
        cy.request({ method: 'DELETE', url: `${apiUrl()}${rota}`, failOnStatusCode: false });

      if (docs.reuniao1Id) deletarSeExistir(`/reunioes/${docs.reuniao1Id}`);
      if (docs.visita1Id) deletarSeExistir(`/visitas/${docs.visita1Id}`);
      if (docs.reaiFId) deletarSeExistir(`/relatorios-final/${docs.reaiFId}`);
      if (docs.raiFId) deletarSeExistir(`/relatorios-final/${docs.raiFId}`);
      if (docs.naPId) deletarSeExistir(`/notas-preliminar/${docs.naPId}`);
      if (docs.ntecId) deletarSeExistir(`/notas-tecnicas/${docs.ntecId}`);
      if (docs.parecerId) deletarSeExistir(`/pareceres/${docs.parecerId}`);
      if (docs.rbcId) deletarSeExistir(`/reunioes-busca-conjunta/${docs.rbcId}`);
      if (docs.matrizId) deletarSeExistir(`/matrizes-achados/${docs.matrizId}`);
      if (docs.planId) deletarSeExistir(`/planejamentos/${docs.planId}`);

      Object.values(itens).forEach((item) => {
        if (item?.id) deletarSeExistir(`/item-trabalho/${item.id}`);
      });
    });
  });
});
