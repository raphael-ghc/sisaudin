// Etapa 0 do plano de 24/11: reproduz, pela API, o que a tela do RAI-P envia no salvamento automático.
// Roda contra a cópia do banco (sisaudin_etapa0) num backend na porta 8091.
const BASE = 'http://localhost:8091/api';

async function req(metodo, caminho, corpo) {
  const r = await fetch(BASE + caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const texto = await r.text();
  let json = null;
  try { json = JSON.parse(texto); } catch { /* não é JSON */ }
  return { status: r.status, json, texto };
}

// Mesmo formato do envio da tela (RelatorioPreliminar.jsx, debouncedSave)
const idTela = (id) => (typeof id === 'string' || (id && id > 1000000000000) ? null : id);
function payloadDaTela(rel, preliminares, constatacoes) {
  return {
    introducao: rel.introducao, consideracoes: rel.consideracoes,
    planObjetivo: rel.planObjetivo, planRiscos: rel.planRiscos, planEscopo: rel.planEscopo,
    planLimitacoes: rel.planLimitacoes, planCriterios: rel.planCriterios,
    planProcedimentos: rel.planProcedimentos, planAmostra: rel.planAmostra,
    planTextoInicial: rel.planTextoInicial,
    preliminaresTextoInicial: rel.preliminaresTextoInicial || '',
    constatacoesTextoInicial: rel.constatacoesTextoInicial || '',
    dataInicial: rel.dataInicial || null, dataFinal: rel.dataFinal || null,
    ano: rel.ano || null, numero: rel.numero || null,
    gerenciasDestinatarias: (rel.gerenciasDestinatarias || []).map(g => ({ id: g.id, nome: g.nome })),
    preliminares: preliminares.map(p => ({ id: idTela(p.id), titulo: p.titulo, content: p.content })),
    constatacoes: constatacoes.map(c => ({
      id: idTela(c.id), titulo: c.titulo, content: c.content,
      resumoFato: c.resumoFato || '', resumoCriterio: c.resumoCriterio || '',
      resumoCausa: c.resumoCausa || '', resumoImpacto: c.resumoImpacto || '',
      recomendacoes: (c.recomendacoes || []).map(r => ({
        id: idTela(r.id), content: r.content, dataLimite: r.dataLimite, nivelRisco: r.nivelRisco,
        gerencia: r.gerencia, tipoBeneficio: r.tipoBeneficio, detalheBeneficio: r.detalheBeneficio,
        statusBeneficio: r.statusBeneficio, anoImplementacao: r.anoImplementacao,
        descricaoBeneficioRealizado: r.descricaoBeneficioRealizado,
        descricaoCustoBeneficio: r.descricaoCustoBeneficio, valorCustoBeneficio: r.valorCustoBeneficio,
        valorBrutoBeneficio: r.valorBrutoBeneficio, valorLiquidoBeneficio: r.valorLiquidoBeneficio,
      })),
    })),
    anexosFinais: (rel.anexosFinais || []).sort((a, b) => (a.ordem || 0) - (b.ordem || 0)).map((a, idx) => ({
      id: idTela(a.id), titulo: a.titulo || '', tipo: a.tipo || 'texto',
      orientacao: a.orientacao || 'retrato', content: a.content || '', ordem: idx + 1,
    })),
  };
}

const teste = process.argv[2];

if (teste === '1') {
  // Arrastar a informação 29 do RAI-P 13 (IT-79) para o fim das constatações, como a tela faz:
  // o item sai da lista de informações e entra na de constatações com o mesmo id.
  const { json: rel } = await req('GET', '/relatorios-preliminar/13');
  const info = rel.preliminares.find(p => p.id === 29);
  const preliminares = rel.preliminares.filter(p => p.id !== 29);
  const constatacoes = [...rel.constatacoes, { ...info, recomendacoes: [] }];
  const r = await req('PATCH', '/relatorios-preliminar/13?itemTrabalhoId=79', payloadDaTela(rel, preliminares, constatacoes));
  console.log('PATCH RAI-P 13:', r.status, r.status >= 400 ? r.texto.slice(0, 600) : '');
} else if (teste === '2') {
  // Arrastar a primeira recomendação da constatação 55 para a constatação 56 (RAI-P 2, IT-43).
  const { json: rel } = await req('GET', '/relatorios-preliminar/2');
  const c55 = rel.constatacoes.find(c => c.id === 55);
  const rec = c55.recomendacoes[0];
  console.log('recomendação movida: id', rec.id);
  const constatacoes = rel.constatacoes.map(c =>
    c.id === 55 ? { ...c, recomendacoes: c.recomendacoes.filter(r => r.id !== rec.id) }
      : c.id === 56 ? { ...c, recomendacoes: [...c.recomendacoes, rec] } : c);
  const r = await req('PATCH', '/relatorios-preliminar/2?itemTrabalhoId=43', payloadDaTela(rel, rel.preliminares, constatacoes));
  console.log('PATCH RAI-P 2:', r.status, r.status >= 400 ? r.texto.slice(0, 600) : '');
} else if (teste === '3') {
  // Abrir a tela da NA-F de um item que tem NA-P e não tem NA-F (a tela chama esta rota).
  const r = await req('GET', '/notas-final/item/55');
  const n = r.json || {};
  console.log('GET NA-F item 55:', r.status, 'id', n.id,
    '| informações', (n.preliminares || []).length, '| constatações', (n.constatacoes || []).length,
    '| introdução', n.introducao ? 'preenchida' : 'vazia', '| número', n.numero, '/', n.ano);
}
