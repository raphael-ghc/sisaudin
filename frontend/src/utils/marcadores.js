// Marcadores dos textos padrão do RAI/REAI: texto entre colchetes, como "[objeto auditado]".
// Vêm do backend (TextosPadraoRelatorio.java) nas partes que o auditor deve substituir.
// Qualquer "[...]" com 3 ou mais caracteres conta, inclusive um "[sic]" digitado: é só destaque e aviso.

const MARCADOR = /\[([^[\]<>]{3,})\]/g;

// Só o texto fora das tags: atributos e tags não são tocados.
const partesTexto = (html) => String(html).split(/(<[^>]*>)/);

/** Envolve os marcadores em <span class="marcador-pendente"> para a prévia e o PDF. */
export const destacarMarcadores = (html) => {
  if (!html) return html;
  return partesTexto(html)
    .map((parte) => (parte.startsWith('<') ? parte : parte.replace(MARCADOR, '<span class="marcador-pendente">[$1]</span>')))
    .join('');
};

/**
 * Antes de gerar o PDF: conta os marcadores destacados na prévia e, havendo algum, pergunta se gera mesmo assim.
 * Recebe o document da prévia (previa.docDaPrevia()), para a pergunta aparecer na janela separada quando ela estiver aberta.
 * Devolve true para seguir com o PDF.
 */
export const confirmarMarcadoresPendentes = (docPrevia) => {
  const doc = docPrevia || document;
  const n = doc.querySelectorAll('#document-preview-container .marcador-pendente').length;
  if (!n) return true;
  const texto = n === 1
    ? 'Há 1 marcador não substituído (destacado em amarelo na prévia). Gerar o PDF mesmo assim?'
    : `Há ${n} marcadores não substituídos (destacados em amarelo na prévia). Gerar o PDF mesmo assim?`;
  return (doc.defaultView || window).confirm(texto);
};
