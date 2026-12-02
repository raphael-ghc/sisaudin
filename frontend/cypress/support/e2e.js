// Comandos customizados do Cypress 16+ para o roteiro docs/alteracoes-2026-10-27/TESTES-SISTEMA.html
// Nota Cypress 16+:
// - Configurações públicas (apiUrl, backendOrigin, somenteProducao) são lidas via Cypress.expose().
// - Credenciais sensíveis (username, password) são lidas via cy.env() a partir de frontend/cypress.env.json
//   (fora do Git) ou das variáveis de ambiente CYPRESS_USERNAME / CYPRESS_PASSWORD.

const apiUrl = () => (Cypress.expose('apiUrl') || 'http://localhost:8080/api').replace(/\/+$/, '');
const backendOrigin = () => (Cypress.expose('backendOrigin') || 'http://localhost:8080').replace(/\/+$/, '');

/**
 * Redireciona automaticamente as chamadas /api/* e /uploads/* feitas pelo front do Nginx (porta 80)
 * para o backend configurado em apiUrl/backendOrigin (por padrão http://localhost:8080).
 */
Cypress.Commands.add('redirecionarApiParaBackend', () => {
  const destinoOrigin = backendOrigin();
  const baseUrl = (Cypress.config('baseUrl') || 'http://localhost').replace(/\/+$/, '');

  if (destinoOrigin !== baseUrl) {
    cy.intercept({ url: /^\/(api|uploads)\/.*/ }, (req) => {
      const pathAndQuery = req.url.replace(/^https?:\/\/[^/]+/, '');
      req.url = `${destinoOrigin}${pathAndQuery}`;
      req.continue();
    });
  }
});

beforeEach(() => {
  cy.redirecionarApiParaBackend();
});

/**
 * Realiza login no Sisaudin lendo credenciais sensíveis via cy.env() (sem expor no navegador/repositório)
 * e preserva a sessão com cy.session.
 */
Cypress.Commands.add('loginSisaudin', (usernameArg, passwordArg) => {
  cy.env(['username', 'password', 'USERNAME', 'PASSWORD'], { log: false }).then((envVars) => {
    const user = usernameArg || envVars.username || envVars.USERNAME;
    const pass = passwordArg || envVars.password || envVars.PASSWORD;

    if (!user || !pass) {
      throw new Error(
        'Credenciais do Cypress não configuradas. Informe "username" e "password" em frontend/cypress.env.json (fora do Git) ou nas variáveis de ambiente CYPRESS_USERNAME e CYPRESS_PASSWORD.'
      );
    }

    cy.session([user, apiUrl()], () => {
      cy.request({
        method: 'POST',
        url: `${apiUrl()}/auth/login`,
        body: { username: user, password: pass },
        log: false,
      }).then((res) => {
        expect(res.status, 'Login na API (/api/auth/login)').to.eq(200);
        expect(res.body?.accessToken, 'accessToken retornado no login').to.be.a('string').and.not.be.empty;

        const accessToken = res.body.accessToken;
        const refreshToken = res.body.refreshToken || accessToken;

        cy.visit('/login', {
          onBeforeLoad(win) {
            win.localStorage.setItem('accessToken', accessToken);
            win.localStorage.setItem('refreshToken', refreshToken);
          },
        });
      });
    });
  });
});

/**
 * Abre o menu "Criar Documento" na linha do item de trabalho (#row-{id})
 */
Cypress.Commands.add('abrirMenuCriarDocumento', (itemId) => {
  cy.visit(`/itens-trabalho?itemId=${itemId}`);
  cy.get(`#row-${itemId}`, { timeout: 20000 }).should('be.visible').within(() => {
    cy.contains('button', /Criar Documento/i).click();
  });
});

/**
 * Seleciona uma opção no menu "Criar Documento" e preenche o modal de verificação/justificativa se abrir
 */
Cypress.Commands.add('criarDocumentoPeloMenu', (itemId, textoOpcao) => {
  cy.abrirMenuCriarDocumento(itemId);
  cy.get(`#row-${itemId}`).within(() => {
    cy.contains('button', textoOpcao).should('not.be.disabled').click();
  });

  // Se abrir o modal "Verificação de Fluxo", preenche gerência/justificativa se solicitado e prossegue
  cy.get('body').then(($body) => {
    if ($body.text().includes('Verificação de Fluxo:')) {
      if ($body.text().includes('+ Selecionar Gerência Destinatária...')) {
        cy.contains('+ Selecionar Gerência Destinatária...').click();
        cy.get('input[placeholder="Digite para buscar..."]')
          .parent()
          .next()
          .children()
          .first()
          .click();
      }
      cy.get('body').then(($b2) => {
        if ($b2.find('textarea[placeholder*="Descreva o motivo"]').length > 0) {
          cy.get('textarea[placeholder*="Descreva o motivo"]').type(
            'Justificativa automática de teste de sistema (Cypress)'
          );
        }
      });
      cy.contains('button', /Prosseguir para Criação/i).click();
    }
  });
});

/**
 * Digita em um RichTextEditor localizado pelo título do cartão e aguarda o salvamento automático (debounce 3s)
 */
Cypress.Commands.add('digitarNoEditorPorTitulo', (tituloSecao, texto) => {
  cy.contains('h1', tituloSecao)
    .closest('.bg-white')
    .find('.editor-content[contenteditable="true"]')
    .first()
    .click()
    .type(`{selectall}${texto}`);
});

/**
 * Aguarda o indicador "Salvo às hh:mm"
 */
Cypress.Commands.add('aguardarSalvamentoAutomatico', () => {
  cy.contains(/Salvo às \d{2}:\d{2}/, { timeout: 15000 }).should('be.visible');
});

/**
 * Intercepta e valida a geração de PDF no servidor (/api/pdf/gerar ou /api/pdf/gerar-sem-sumario)
 */
Cypress.Commands.add('validarGerarPdfServidor', () => {
  cy.intercept('POST', '**/api/pdf/gerar*').as('gerarPdf');
  cy.contains('button', /Gerar PDF no Servidor/i).should('be.visible').click();
  cy.wait('@gerarPdf', { timeout: 60000 }).then((interception) => {
    expect(interception.response.statusCode).to.eq(200);
    expect(interception.response.headers['content-type']).to.include('application/pdf');
  });
});

/**
 * Exclui um documento pela lista de itens de trabalho (#row-{itemId}) procurando pela sigla (ex.: 'RAI-P', 'REAI-P', 'NA-F')
 */
Cypress.Commands.add('excluirDocumentoNaLista', (itemId, siglaDoc) => {
  cy.visit(`/itens-trabalho?itemId=${itemId}`);
  cy.get(`#row-${itemId}`, { timeout: 20000 })
    .contains('span.font-bold', new RegExp(`^${siglaDoc}$`))
    .closest('div.flex.items-center.justify-between')
    .find('button[title="Excluir Documento"]')
    .click();

  cy.contains('h2', 'Excluir Documento').should('be.visible');
  cy.contains('button', 'Sim, Excluir').click();
  cy.contains(/Documento excluído com sucesso!/i).should('be.visible');
});

/**
 * Helper de API para criar os 6 itens de trabalho de teste (PRE-01)
 */
Cypress.Commands.add('prepararItensDeTeste', () => {
  const base = apiUrl();
  const anoAtual = new Date().getFullYear();

  return cy.request('GET', `${base}/tipo-de-item?page=0&size=100`).then((tiposRes) => {
    const rawTipos = tiposRes.body?.data?.content || tiposRes.body?.data || tiposRes.body || [];
    const tipos = Array.isArray(rawTipos) ? rawTipos : [];
    const tipoPaint = tipos.find((t) => (t.nome || t.descricao || '').toUpperCase() === 'PAINT');
    const tipoExtra = tipos.find((t) => (t.nome || t.descricao || '').toUpperCase() === 'EXTRA');

    return cy.request('GET', `${base}/gerencia?page=0&size=100`).then((gerRes) => {
      const rawGer = gerRes.body?.data?.content || gerRes.body?.data || gerRes.body || [];
      const gerencias = Array.isArray(rawGer) ? rawGer : [];
      const gerenciaPadrao = gerencias.slice(0, 2).map((g) => ({ id: g.id }));

      const criarItem = (sufixo, tipoObj, extras = {}) =>
        cy
          .request('POST', `${base}/item-trabalho`, {
            nome: `CYPRESS-${sufixo}-${Date.now()}`,
            sigla: sufixo === 'EXTRA' ? 'EXTRA' : 'PAINT',
            status: 'NOVO',
            anoReferencia: String(anoAtual),
            numeroReferencia: String(Math.floor(700 + Math.random() * 290)),
            objetoAuditado: `Objeto de Teste Cypress (${sufixo})`,
            objetivoAuditoria: `Objetivo de Teste Cypress (${sufixo})`,
            horasPrevistas: 160,
            tipoItem: tipoObj ? { id: tipoObj.id } : null,
            gerencias: gerenciaPadrao,
            ...extras,
          })
          .then((r) => r.body?.data || r.body);

      const criados = {};
      return criarItem('PAINT', tipoPaint)
        .then((it) => {
          criados.PAINT = it;
          return criarItem('EXTRA', tipoExtra);
        })
        .then((it) => {
          criados.EXTRA = it;
          return criarItem('SEMTIPO', null);
        })
        .then((it) => {
          criados.SEMTIPO = it;
          return criarItem('NOTAS', tipoPaint);
        })
        .then((it) => {
          criados.NOTAS = it;
          return criarItem('NTEC', tipoPaint);
        })
        .then((it) => {
          criados.NTEC = it;
          return criarItem('PARECER', tipoPaint);
        })
        .then((it) => {
          criados.PARECER = it;
          return criados;
        });
    });
  });
});
