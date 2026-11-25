// Testes da correção de 24/11 (arrasto, ordem, NA-F), contra a cópia sisaudin_teste24 na porta 8091.
// Os envios imitam as telas: id temporário (Date.now) vira null; a ordem é a da lista.
const BASE = 'http://localhost:8091/api';
let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  OK   ' : '  FALHA ') + msg); if (!cond) falhas++; };

async function req(metodo, caminho, corpo) {
  const r = await fetch(BASE + caminho, {
    method: metodo, headers: { 'Content-Type': 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const texto = await r.text();
  let json = null; try { json = JSON.parse(texto); } catch { }
  if (r.status >= 400) console.log('   HTTP', r.status, texto.slice(0, 400));
  return { status: r.status, json };
}

const idTela = (id) => (typeof id === 'string' || (id && id > 1000000000000) ? null : id);
const rec = (r) => ({
  id: idTela(r.id), content: r.content, dataLimite: r.dataLimite, nivelRisco: r.nivelRisco, gerencia: r.gerencia,
  tipoBeneficio: r.tipoBeneficio, detalheBeneficio: r.detalheBeneficio, statusBeneficio: r.statusBeneficio,
  anoImplementacao: r.anoImplementacao, descricaoBeneficioRealizado: r.descricaoBeneficioRealizado,
  descricaoCustoBeneficio: r.descricaoCustoBeneficio, valorCustoBeneficio: r.valorCustoBeneficio,
  valorBrutoBeneficio: r.valorBrutoBeneficio, valorLiquidoBeneficio: r.valorLiquidoBeneficio,
  ...(r.reportes ? { reportes: r.reportes.map(p => ({ id: idTela(p.id), tipo: p.tipo, dataHora: p.dataHora, gerencia: p.gerencia, responsavel: p.responsavel, content: p.content })) } : {}),
});
function payload(doc, preliminares = doc.preliminares, constatacoes = doc.constatacoes) {
  return {
    introducao: doc.introducao, consideracoes: doc.consideracoes,
    preliminaresTextoInicial: doc.preliminaresTextoInicial || '', constatacoesTextoInicial: doc.constatacoesTextoInicial || '',
    ano: doc.ano || null, numero: doc.numero || null,
    gerenciasDestinatarias: (doc.gerenciasDestinatarias || []).map(g => ({ id: g.id })),
    preliminares: preliminares.map(p => ({ id: idTela(p.id), titulo: p.titulo, content: p.content })),
    constatacoes: constatacoes.map(c => ({
      id: idTela(c.id), titulo: c.titulo, content: c.content, resumoFato: c.resumoFato || '', resumoCriterio: c.resumoCriterio || '',
      resumoCausa: c.resumoCausa || '', resumoImpacto: c.resumoImpacto || '', recomendacoes: (c.recomendacoes || []).map(rec),
    })),
    anexosFinais: (doc.anexosFinais || []).map((a, i) => ({ id: idTela(a.id), titulo: a.titulo || '', tipo: a.tipo || 'texto', orientacao: a.orientacao || 'retrato', content: a.content || '', ordem: i + 1 })),
  };
}
const ids = (l) => l.map(x => x.id).join(',');

// Como a tela faz no arrasto entre tabelas (depois da correção): o item vai como novo
const comoNovo = (item) => ({ ...item, id: Date.now() });

console.log('\n1. RAI-P 13 (IT-79): arrastar a informação 29 para as constatações');
{
  const { json: antes3 } = await req('GET', '/relatorios-preliminar/3');
  const c29antes = antes3.constatacoes.find(c => c.id === 29);
  const { json: rel } = await req('GET', '/relatorios-preliminar/13');
  const info = rel.preliminares.find(p => p.id === 29);
  const r = await req('PATCH', '/relatorios-preliminar/13?itemTrabalhoId=79',
    payload(rel, rel.preliminares.filter(p => p.id !== 29), [...rel.constatacoes, { ...comoNovo(info), recomendacoes: [] }]));
  ok(r.status === 200, 'salvou');
  const { json: depois3 } = await req('GET', '/relatorios-preliminar/3');
  const c29 = depois3.constatacoes.find(c => c.id === 29);
  ok(depois3.constatacoes.length === antes3.constatacoes.length, `RAI-P do IT-52 manteve ${antes3.constatacoes.length} constatações (tem ${depois3.constatacoes.length})`);
  ok(c29 && c29.titulo === c29antes.titulo && c29.content === c29antes.content, 'constatação 29 do IT-52 intacta');
  const { json: depois13 } = await req('GET', '/relatorios-preliminar/13');
  const nova = depois13.constatacoes[depois13.constatacoes.length - 1];
  ok(nova.titulo === info.titulo && nova.id !== 29, `virou constatação nova no fim (id ${nova.id})`);
  ok(!depois13.preliminares.some(p => p.id === 29), 'informação 29 saiu das informações');
}

console.log('\n2. Mesmo arrasto, mas mandando o id antigo (tela sem a correção): o backend tem de proteger');
{
  const { json: antes3 } = await req('GET', '/relatorios-preliminar/3');
  const c30antes = antes3.constatacoes.find(c => c.id === 30);
  const { json: rel } = await req('GET', '/relatorios-preliminar/13');
  // finge uma informação com id 30 (existe constatação 30 no IT-52)
  const falsa = { id: 30, titulo: 'TESTE id estranho', content: '<p>x</p>', recomendacoes: [] };
  const r = await req('PATCH', '/relatorios-preliminar/13?itemTrabalhoId=79', payload(rel, rel.preliminares, [...rel.constatacoes, falsa]));
  ok(r.status === 200, 'salvou');
  const { json: depois3 } = await req('GET', '/relatorios-preliminar/3');
  const c30 = depois3.constatacoes.find(c => c.id === 30);
  ok(c30 && c30.titulo === c30antes.titulo, 'constatação 30 do IT-52 intacta');
  const { json: depois13 } = await req('GET', '/relatorios-preliminar/13');
  const nova = depois13.constatacoes.find(c => c.titulo === 'TESTE id estranho');
  ok(nova && nova.id !== 30, `gravada como nova no IT-79 (id ${nova && nova.id})`);
  // recomendação com id de outro documento (recomendação da constatação 21 do IT-52)
  const recAlheia = antes3.constatacoes.find(c => c.id === 21).recomendacoes[0];
  const alvo = depois13.constatacoes.find(c => c.id === 79);
  const r2 = await req('PATCH', '/relatorios-preliminar/13?itemTrabalhoId=79', payload(depois13, depois13.preliminares,
    depois13.constatacoes.filter(c => c.titulo !== 'TESTE id estranho').map(c => c.id === 79 ? { ...c, recomendacoes: [{ ...recAlheia, content: '<p>TESTE recomendação</p>' }] } : c)));
  ok(r2.status === 200, 'salvou recomendação com id de outro documento');
  const { json: fim3 } = await req('GET', '/relatorios-preliminar/3');
  const r21 = fim3.constatacoes.find(c => c.id === 21).recomendacoes.find(x => x.id === recAlheia.id);
  ok(r21 && r21.content === recAlheia.content, `recomendação ${recAlheia.id} do IT-52 intacta`);
  const { json: fim13 } = await req('GET', '/relatorios-preliminar/13');
  const nr = fim13.constatacoes.find(c => c.id === alvo.id).recomendacoes[0];
  ok(nr && nr.id !== recAlheia.id && nr.content === '<p>TESTE recomendação</p>', `recomendação nova na constatação 79 (id ${nr && nr.id})`);
}

console.log('\n3. RAI-P 2 (IT-43): mover recomendação entre constatações e reordenar');
{
  const { json: rel } = await req('GET', '/relatorios-preliminar/2');
  const c55 = rel.constatacoes.find(c => c.id === 55), c56 = rel.constatacoes.find(c => c.id === 56);
  const movida = c55.recomendacoes[0];
  const novaOrdem56 = [...c56.recomendacoes].reverse();
  const constatacoes = [...rel.constatacoes].reverse().map(c =>
    c.id === 55 ? { ...c, recomendacoes: c.recomendacoes.slice(1) }
      : c.id === 56 ? { ...c, recomendacoes: [...novaOrdem56, movida] } : c);
  const r = await req('PATCH', '/relatorios-preliminar/2?itemTrabalhoId=43', payload(rel, [...rel.preliminares].reverse(), constatacoes));
  ok(r.status === 200, 'salvou');
  const { json: d } = await req('GET', '/relatorios-preliminar/2');
  ok(ids(d.constatacoes) === ids([...rel.constatacoes].reverse()), `ordem das constatações gravada (${ids(d.constatacoes)})`);
  ok(ids(d.preliminares) === ids([...rel.preliminares].reverse()), `ordem das informações gravada (${ids(d.preliminares)})`);
  const d56 = d.constatacoes.find(c => c.id === 56);
  ok(ids(d56.recomendacoes) === ids([...novaOrdem56, movida]), `constatação 56: ${ids(d56.recomendacoes)} (esperado ${ids([...novaOrdem56, movida])})`);
  ok(!d.constatacoes.find(c => c.id === 55).recomendacoes.some(x => x.id === movida.id), `recomendação ${movida.id} saiu da 55`);
}

console.log('\n4. RAI-P 2: mover a recomendação da 57 para a 55 e excluir a 57 no mesmo salvamento');
{
  const { json: rel } = await req('GET', '/relatorios-preliminar/2');
  const c57 = rel.constatacoes.find(c => c.id === 57);
  const movida = c57.recomendacoes[0];
  const constatacoes = rel.constatacoes.filter(c => c.id !== 57).map(c => c.id === 55 ? { ...c, recomendacoes: [movida, ...c.recomendacoes] } : c);
  const r = await req('PATCH', '/relatorios-preliminar/2?itemTrabalhoId=43', payload(rel, rel.preliminares, constatacoes));
  ok(r.status === 200, 'salvou');
  const { json: d } = await req('GET', '/relatorios-preliminar/2');
  ok(!d.constatacoes.some(c => c.id === 57), 'constatação 57 excluída');
  ok(d.constatacoes.find(c => c.id === 55).recomendacoes[0]?.id === movida.id, `recomendação ${movida.id} sobreviveu, em primeiro na 55`);
}

console.log('\n5. NA-P 4 (IT-56): mover recomendação e reordenar');
{
  const { json: n } = await req('GET', '/notas-preliminar/4');
  const [a, b] = n.constatacoes.filter(c => c.recomendacoes.length > 0);
  const movida = a.recomendacoes[a.recomendacoes.length - 1];
  const constatacoes = n.constatacoes.map(c => c.id === a.id ? { ...c, recomendacoes: c.recomendacoes.filter(x => x.id !== movida.id) }
    : c.id === b.id ? { ...c, recomendacoes: [movida, ...c.recomendacoes] } : c).reverse();
  const r = await req('PATCH', '/notas-preliminar/4?itemTrabalhoId=56', payload(n, n.preliminares, constatacoes));
  ok(r.status === 200, 'salvou');
  const { json: d } = await req('GET', '/notas-preliminar/4');
  ok(ids(d.constatacoes) === ids(constatacoes), `ordem das constatações gravada (${ids(d.constatacoes)})`);
  ok(d.constatacoes.find(c => c.id === b.id).recomendacoes[0]?.id === movida.id, `recomendação ${movida.id} em primeiro na ${b.id}`);
}

console.log('\n6. RAI-F 5 (IT-35): mover recomendação com reportes entre constatações');
{
  const { json: f } = await req('GET', '/relatorios-final/5');
  const c42 = f.constatacoes.find(c => c.id === 42), c43 = f.constatacoes.find(c => c.id === 43);
  const movida = c42.recomendacoes.find(x => x.id === 47);
  const constatacoes = f.constatacoes.map(c => c.id === 42 ? { ...c, recomendacoes: c.recomendacoes.filter(x => x.id !== 47) }
    : c.id === 43 ? { ...c, recomendacoes: [...c.recomendacoes.slice(0, 1), movida, ...c.recomendacoes.slice(1)] } : c);
  const r = await req('PATCH', '/relatorios-final/5?itemTrabalhoId=35', payload(f, f.preliminares, constatacoes));
  ok(r.status === 200, 'salvou');
  const { json: d } = await req('GET', '/relatorios-final/5');
  const d43 = d.constatacoes.find(c => c.id === 43);
  ok(d43.recomendacoes[1]?.id === 47, `recomendação 47 na 2ª posição da 43 (${ids(d43.recomendacoes)})`);
  const r47 = d43.recomendacoes.find(x => x.id === 47);
  ok(r47 && ids(r47.reportes) === ids(movida.reportes), `reportes mantidos (${r47 && ids(r47.reportes)})`);
}

console.log('\n7. NA-F do IT-55 (tem NA-P 02/2025, sem NA-F)');
{
  const { json: p } = await req('GET', '/notas-preliminar/3');
  const { status, json: n } = await req('GET', '/notas-final/item/55');
  ok(status === 200, 'criada');
  ok(n.numero === p.numero && n.ano === p.ano, `número ${n.numero}/${n.ano} (NA-P ${p.numero}/${p.ano})`);
  ok(n.introducao === p.introducao, 'introdução copiada da NA-P');
  ok(n.preliminares.length === p.preliminares.length && n.constatacoes.length === p.constatacoes.length,
    `itens copiados: ${n.preliminares.length} informações, ${n.constatacoes.length} constatações (NA-P ${p.preliminares.length}/${p.constatacoes.length})`);
  const recsP = p.constatacoes.map(c => c.recomendacoes.length).join(','), recsF = n.constatacoes.map(c => c.recomendacoes.length).join(',');
  ok(recsP === recsF, `recomendações por constatação ${recsF} (NA-P ${recsP})`);
  const { json: n2 } = await req('POST', '/notas-final/create-from-preliminar/55');
  ok(n2.id === n.id, 'rota create-from-preliminar devolve a existente (sem duplicar)');
}

console.log('\n8. NA-F de item sem NA-P (IT-79 só tem RAI)');
{
  const { status, json: n } = await req('GET', '/notas-final/item/79');
  ok(status === 200 && n.constatacoes.length === 0 && n.preliminares.length === 0, 'nasce vazia (não copia o RAI-P)');
  ok(n.numero != null && n.ano != null, `recebe número próprio da sequência NA (${n.numero}/${n.ano})`);
}

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes passaram');
