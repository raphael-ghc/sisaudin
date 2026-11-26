// Prévia do documento numa janela separada do formulário (modo B do plano de 18/11/2026,
// docs/alteracoes-2026-11-18/PLANO-PDF-DOCUMENTOS.md, Fase 7).
//
// A tela continua dona da prévia: com a janela aberta, o mesmo conteúdo React é desenhado
// na outra janela (createPortal), então tudo o que se digita aparece na hora, sem salvar.
// Os estilos da página (Tailwind, index.css, documento.css) são copiados para a janela e
// recopiados quando mudam (o Vite injeta estilos aos poucos em desenvolvimento).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, FileText, X, Loader2, ExternalLink } from 'lucide-react';
import { toast } from 'react-toastify';

/** Abre a janela. Precisa ser chamado direto no clique, senão o navegador bloqueia. */
export const abrirJanelaPrevia = (nome = 'sisaudin-previa') =>
  window.open('', nome, 'width=1050,height=900,scrollbars=yes,resizable=yes') || null;

/**
 * Estado da prévia em janela separada, para as telas de documento (25/11/2026; o RAI-P foi o piloto).
 * - janela: a janela aberta (ou null);
 * - docDaPrevia(): o documento onde a prévia está (a janela, se aberta; senão a página),
 *   para gerar o PDF e rolar até a seção;
 * - abrir(): chamar direto no clique; com a janela aberta, o formulário ocupa a tela ('editor');
 * - fechar(): devolve a prévia para a tela no modo Lado a Lado.
 */
export function usePreviaEmJanela(nome, setLayoutMode) {
  const [janela, setJanela] = useState(null);
  const docDaPrevia = () => (janela && !janela.closed ? janela.document : document);
  const abrir = () => {
    if (janela && !janela.closed) { janela.focus(); return; }
    const w = abrirJanelaPrevia(nome);
    if (!w) {
      toast.warn('O navegador bloqueou a janela. Permita pop-ups para este endereço e tente de novo.');
      return;
    }
    setJanela(w);
    if (setLayoutMode) setLayoutMode('editor');
    w.focus();
  };
  const fechar = useCallback(() => {
    setJanela(null);
    if (setLayoutMode) setLayoutMode('split');
  }, [setLayoutMode]);
  return { janela, docDaPrevia, abrir, fechar };
}

/** Botão "Janela", ao lado de Editor / Lado a Lado / Preview. */
export function BotaoJanela({ ativo, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${ativo ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'}`}
      title="Abrir a prévia numa janela separada (útil com dois monitores); ela acompanha o que você digita"
    >
      <ExternalLink size={16} /> Janela
    </button>
  );
}

const copiarEstilos = (origem, destino) => {
  destino.head.querySelectorAll('[data-copiado-sisaudin]').forEach((n) => n.remove());
  origem.head.querySelectorAll('style, link[rel="stylesheet"]').forEach((n) => {
    const copia = n.cloneNode(true);
    copia.setAttribute('data-copiado-sisaudin', '1');
    destino.head.appendChild(copia);
  });
};

/**
 * Envolve a prévia. Sem janela, desenha os filhos no lugar de sempre.
 * Com janela, desenha os filhos na janela e deixa um aviso no lugar.
 */
export default function PreviaDestino({ janela, titulo, onFechar, onGerarPdf, gerandoPdf, onPreviaPaginada, children }) {
  const [raiz, setRaiz] = useState(null);
  // Prévia paginada: o próprio PDF do servidor, mostrado dentro da janela (paginação exata).
  const [pdfPaginado, setPdfPaginado] = useState(null); // endereço blob: do PDF
  const [montandoPaginada, setMontandoPaginada] = useState(false);

  const mostrarPaginada = async () => {
    if (!onPreviaPaginada) return;
    setMontandoPaginada(true);
    try {
      const blob = await onPreviaPaginada();
      setPdfPaginado((anterior) => {
        if (anterior) URL.revokeObjectURL(anterior);
        return URL.createObjectURL(blob);
      });
    } catch (e) {
      console.error(e);
      if (janela && !janela.closed) janela.alert('Não foi possível montar a prévia paginada.');
    } finally {
      setMontandoPaginada(false);
    }
  };
  const voltarDaPaginada = () => {
    setPdfPaginado((anterior) => { if (anterior) URL.revokeObjectURL(anterior); return null; });
  };
  useEffect(() => { if (!janela) voltarDaPaginada(); }, [janela]);
  const onFecharRef = useRef(onFechar);
  onFecharRef.current = onFechar;
  const tituloRef = useRef(titulo);
  tituloRef.current = titulo;

  useEffect(() => {
    if (!janela) {
      setRaiz(null);
      return undefined;
    }
    const doc = janela.document;
    doc.title = tituloRef.current || 'Prévia do documento';
    if (!doc.querySelector('meta[charset]')) {
      const meta = doc.createElement('meta');
      meta.setAttribute('charset', 'utf-8');
      doc.head.appendChild(meta);
    }
    copiarEstilos(document, doc);
    const observador = new MutationObserver(() => copiarEstilos(document, doc));
    observador.observe(document.head, { childList: true, subtree: true, characterData: true });

    doc.body.style.margin = '0';
    doc.body.style.background = '#d1d5db';
    let elRaiz = doc.getElementById('previa-raiz');
    if (!elRaiz) {
      elRaiz = doc.createElement('div');
      elRaiz.id = 'previa-raiz';
      doc.body.appendChild(elRaiz);
    }
    setRaiz(elRaiz);

    // Links internos (sumário): na janela em branco, "#id" levaria a outra página; aqui só rola.
    const aoClicar = (e) => {
      const link = e.target.closest && e.target.closest('a[href^="#"]');
      if (!link) return;
      e.preventDefault();
      const alvo = doc.getElementById(link.getAttribute('href').slice(1));
      if (alvo) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    doc.addEventListener('click', aoClicar);

    const aoFecharJanela = () => onFecharRef.current && onFecharRef.current();
    janela.addEventListener('pagehide', aoFecharJanela);
    const vigia = setInterval(() => { if (janela.closed) aoFecharJanela(); }, 800);
    // Sair do formulário (recarregar, fechar a aba) fecha a janela da prévia.
    const aoSairDaPagina = () => { if (!janela.closed) janela.close(); };
    window.addEventListener('beforeunload', aoSairDaPagina);

    return () => {
      observador.disconnect();
      doc.removeEventListener('click', aoClicar);
      janela.removeEventListener('pagehide', aoFecharJanela);
      window.removeEventListener('beforeunload', aoSairDaPagina);
      clearInterval(vigia);
      // Trocar de janela, fechar a prévia ou sair da tela fecha a janela.
      if (!janela.closed) janela.close();
    };
  }, [janela]);

  useEffect(() => {
    if (janela && !janela.closed && titulo) janela.document.title = titulo;
  }, [janela, titulo]);

  if (!janela || !raiz) return children;

  return (
    <>
      <div className="print:hidden bg-white border border-gray-300 rounded-lg p-6 text-center text-gray-600 shadow-sm">
        <p className="font-medium mb-3">A prévia está aberta em outra janela.</p>
        <div className="flex justify-center gap-2">
          <button
            onClick={() => { if (!janela.closed) janela.focus(); }}
            className="px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 text-sm font-medium"
          >
            Ir para a janela
          </button>
          <button
            onClick={() => onFechar && onFechar()}
            className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
          >
            Trazer a prévia de volta
          </button>
        </div>
      </div>
      {createPortal(
        <div style={{ padding: '16px' }}>
          <div className="print:hidden sticky top-0 z-20 flex justify-end gap-2 mb-4" style={{ maxWidth: '297mm', margin: '0 auto 16px' }}>
            {onPreviaPaginada && (pdfPaginado ? (
              <button
                onClick={voltarDaPaginada}
                className="flex items-center gap-2 bg-white hover:bg-gray-100 text-gray-800 border border-gray-300 px-4 py-2 rounded-md font-medium shadow-sm"
                title="Voltar à prévia que acompanha a digitação"
              >
                <FileText size={18} /> Voltar à prévia ao vivo
              </button>
            ) : (
              <button
                onClick={mostrarPaginada}
                disabled={montandoPaginada}
                className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium shadow-sm border ${montandoPaginada ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'bg-white hover:bg-gray-100 text-gray-800 border-gray-300'}`}
                title="Mostra o documento com as páginas exatas do PDF oficial (leva alguns segundos; não acompanha a digitação)"
              >
                {montandoPaginada ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
                <span>{montandoPaginada ? 'Montando...' : 'Prévia paginada'}</span>
              </button>
            ))}
            {onGerarPdf && (
              <button
                onClick={onGerarPdf}
                disabled={gerandoPdf}
                className={`flex items-center gap-2 text-white px-4 py-2 rounded-md font-medium shadow-sm ${gerandoPdf ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`}
              >
                {gerandoPdf ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
                <span>{gerandoPdf ? 'Gerando...' : 'Gerar PDF no Servidor'}</span>
              </button>
            )}
            <button
              onClick={() => janela.print()}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium shadow-sm"
              title="Impressão do navegador (o PDF oficial é o do servidor)"
            >
              <Printer size={18} /> Imprimir
            </button>
            <button
              onClick={() => onFechar && onFechar()}
              className="flex items-center gap-2 bg-gray-700 hover:bg-gray-800 text-white px-4 py-2 rounded-md font-medium shadow-sm"
              title="Fechar esta janela e voltar a prévia para o formulário"
            >
              <X size={18} /> Fechar
            </button>
          </div>
          {pdfPaginado && (
            <iframe
              src={pdfPaginado}
              title="Prévia paginada"
              style={{ width: '100%', height: 'calc(100vh - 100px)', border: '1px solid #9ca3af', background: 'white' }}
            />
          )}
          {/* a prévia ao vivo continua montada (o "Gerar PDF" lê dela), só fica escondida */}
          <div style={{ display: pdfPaginado ? 'none' : 'block' }}>{children}</div>
        </div>,
        raiz
      )}
    </>
  );
}
