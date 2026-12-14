/**
 * Ids dos itens das listas do RAI-P, RAI-F, NA-P e NA-F (informações, constatações, recomendações,
 * reportes, anexos adicionais). Correção de 10/12/2026.
 *
 * Item criado na tela recebe um id provisório (Date.now()) e vai ao backend sem id, que o cria.
 * Antes a tela não guardava o id criado: a cada salvamento automático o item ia de novo sem id e o
 * backend apagava o anterior e criava outro. Agora o id gravado fica em `serverId` e é ele que vai no envio.
 * O `id` da tela não muda: é a chave do React e dos estados de abrir/recolher; trocá-lo remontaria
 * o editor no meio da digitação.
 */

export const ehIdProvisorio = (id) => typeof id === 'string' || (id != null && id > 1000000000000);

/** Id a enviar ao backend: o gravado, ou null para item novo. */
export const idParaEnvio = (item) => {
  if (!item) return null;
  if (item.serverId != null) return item.serverId;
  return ehIdProvisorio(item.id) ? null : item.id;
};

/**
 * Item levado para a outra tabela (arrasto entre informação e constatação): vira item novo, sem o id
 * gravado da tabela de origem (que, enviado, gravaria por cima de item de outro documento; ver 24/11).
 */
export const comoItemNovo = (item) => {
  const { serverId, ...resto } = item;
  return { ...resto, id: Date.now() };
};

// Lê, pela posição, o id que o backend deu a cada item enviado sem id (o backend grava na ordem recebida,
// ver MesclaItensDocumento). Só confia na posição se o nível tem o mesmo tamanho e todo item que já tinha id
// voltou no mesmo lugar; senão não lê nada desse nível (o item segue indo sem id, como antes).
function coletar(enviados, salvos, filhas, mapas, nivel = 0) {
  if (!Array.isArray(enviados) || !Array.isArray(salvos) || enviados.length !== salvos.length) return;
  const confere = enviados.every((e, i) => {
    const id = idParaEnvio(e);
    return id == null || id === salvos[i]?.id;
  });
  if (!confere) return;
  const filha = filhas[nivel];
  enviados.forEach((e, i) => {
    const s = salvos[i];
    if (idParaEnvio(e) == null && s?.id != null) mapas[nivel].set(e.id, s.id);
    if (filha) coletar(e[filha], s?.[filha], filhas, mapas, nivel + 1);
  });
}

// Grava o serverId nos itens do estado atual (pelo id da tela, onde quer que o item esteja agora).
// Devolve a mesma lista quando nada muda, para não disparar outro salvamento.
function aplicar(lista, filhas, mapas, nivel = 0) {
  if (!Array.isArray(lista)) return lista;
  const filha = filhas[nivel];
  let mudou = false;
  const nova = lista.map((item) => {
    let novo = item;
    const sid = mapas[nivel].get(item.id);
    if (sid != null && item.serverId !== sid) novo = { ...novo, serverId: sid };
    if (filha && Array.isArray(item[filha])) {
      const listaFilha = aplicar(item[filha], filhas, mapas, nivel + 1);
      if (listaFilha !== item[filha]) novo = { ...novo, [filha]: listaFilha };
    }
    if (novo !== item) mudou = true;
    return novo;
  });
  return mudou ? nova : lista;
}

/**
 * Depois de salvar, guarda em `serverId` o id que o backend deu a cada item novo.
 * @param resposta documento devolvido pelo PATCH
 * @param listas   { chaveNaResposta: { enviada: lista do estado usada no envio, set: setter do estado,
 *                  filhas: ['recomendacoes', 'reportes'] (níveis abaixo, opcional) } }
 */
export function guardarIdsSalvos(resposta, listas) {
  if (!resposta) return;
  Object.entries(listas).forEach(([chave, { enviada, set, filhas = [] }]) => {
    const mapas = [...filhas, null].map(() => new Map());
    coletar(enviada, resposta[chave], filhas, mapas);
    if (mapas.every((m) => m.size === 0)) return;
    set((atual) => aplicar(atual, filhas, mapas));
  });
}

/** Mensagem do erro de salvamento para mostrar ao usuário. */
export const mensagemErroSalvar = (e) =>
  e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Falha ao salvar.';
