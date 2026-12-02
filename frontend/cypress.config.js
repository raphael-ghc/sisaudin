import { defineConfig } from 'cypress';

export default defineConfig({
  // No Cypress 16+, variáveis públicas (não sensíveis) usam "expose" e são lidas com Cypress.expose().
  // Credenciais (username/password) NÃO devem ficar aqui: informe em frontend/cypress.env.json (fora do Git)
  // ou nas variáveis de ambiente CYPRESS_USERNAME / CYPRESS_PASSWORD, lidas nos testes via cy.env().
  expose: {
    // Backend alvo: por padrão usa http://localhost:8080/api.
    // (Se quiser usar o backend 8081 atrás do proxy_pass do Nginx, defina CYPRESS_API_URL=http://localhost/api)
    apiUrl: process.env.CYPRESS_API_URL || 'http://localhost:8080/api',
    backendOrigin: process.env.CYPRESS_BACKEND_ORIGIN || 'http://localhost:8080',
    // Quando true, executa apenas os casos marcados como 'HP' (Homologação e produção - somente consulta)
    somenteProducao: process.env.CYPRESS_SOMENTE_PRODUCAO === 'true',
  },
  e2e: {
    // Frontend servido pelo Nginx de homologação na porta 80 (C:/sisaudin-homolog/frontend)
    baseUrl: process.env.CYPRESS_BASE_URL || 'http://localhost',
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    supportFile: 'cypress/support/e2e.js',
    viewportWidth: 1440,
    viewportHeight: 900,
    defaultCommandTimeout: 15000,
    requestTimeout: 30000,
    responseTimeout: 60000,
    video: false,
  },
});
