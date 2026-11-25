// Geração do PDF oficial dos documentos no servidor (Playwright + PDFBox).
// Plano: docs/alteracoes-2026-11-18/PLANO-PDF-DOCUMENTOS.md
//
// O HTML enviado leva TODO o CSS já carregado na página (Tailwind compilado, index.css,
// styles/documento.css e os <style> da tela). Assim o servidor desenha o documento com
// as mesmas regras da tela e do Ctrl+P (o servidor renderiza com a mídia "print").
// O cabeçalho e o rodapé da folha timbrada são desenhados pelo servidor.
import api from '../api/axiosInstance';

export const RODAPE_PRELIMINAR = 'Versão Preliminar';

// Lê o CSS do documento onde a prévia está (a página ou a janela separada da prévia,
// que recebe cópia dos estilos da página e os <style> da própria prévia).
const coletarCss = (doc = document) => {
  const partes = [];
  const links = [];
  for (const sheet of Array.from(doc.styleSheets)) {
    try {
      const regras = sheet.cssRules;
      if (!regras) continue;
      partes.push(Array.from(regras).map((r) => r.cssText).join('\n'));
    } catch {
      // Folha de outro domínio (ex.: Google Fonts): não dá para ler as regras; vai como <link>.
      if (sheet.href) links.push(sheet.href);
    }
  }
  return { css: partes.join('\n'), links };
};

const imagemParaBase64 = async (img) => {
  const src = img.getAttribute('src') || '';
  if (!src || src.startsWith('data:')) return;
  try {
    const resposta = await fetch(img.src);
    const blob = await resposta.blob();
    await new Promise((resolve) => {
      const leitor = new FileReader();
      leitor.onloadend = () => {
        img.setAttribute('src', leitor.result);
        resolve();
      };
      leitor.onerror = resolve;
      leitor.readAsDataURL(blob);
    });
  } catch (e) {
    // Se não conseguir converter, manda o endereço absoluto (o servidor tenta baixar).
    img.setAttribute('src', img.src);
    console.error('Não foi possível converter a imagem para o PDF:', e);
  }
};

const escaparHtml = (texto) =>
  String(texto || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * Monta o HTML completo do documento para o servidor.
 * @param {HTMLElement} elemento contêiner da prévia (pode estar numa janela separada)
 * @param {string} titulo título da página HTML
 */
export const montarHtmlDocumento = async (elemento, titulo = 'Documento') => {
  const clone = elemento.cloneNode(true);
  await Promise.all(Array.from(clone.querySelectorAll('img')).map(imagemParaBase64));
  const { css, links } = coletarCss(elemento.ownerDocument || document);
  const linksHtml = links.map((href) => `<link rel="stylesheet" href="${escaparHtml(href)}">`).join('\n');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>${escaparHtml(titulo)}</title>
${linksHtml}
<style>
${css}
</style>
</head>
<body class="pdf-servidor">
${clone.outerHTML}
</body>
</html>`;
};

/**
 * Gera o PDF no servidor e baixa o arquivo.
 * @param {object} opcoes
 * @param {HTMLElement|string} opcoes.elemento contêiner da prévia ou o id dele (procurado na página)
 * @param {boolean} opcoes.comSumario true para documentos com sumário (RAI, REAI, notas, parecer)
 * @param {string} opcoes.rodapeEsquerda texto à esquerda do rodapé ("Versão Preliminar" ou vazio)
 * @param {string} opcoes.nomeArquivo nome do arquivo, sem ".pdf"
 */
/** Gera o PDF no servidor e devolve o arquivo (Blob), sem baixar. Usado também pela prévia paginada. */
export const obterPdfServidor = async ({ elemento, comSumario = false, rodapeEsquerda = '', nomeArquivo = 'documento' }) => {
  const el = typeof elemento === 'string' ? document.getElementById(elemento) : elemento;
  if (!el) throw new Error('Documento não encontrado na tela para gerar o PDF.');

  const nome = String(nomeArquivo || 'documento').replace(/[\\/:*?"<>|]+/g, '_');
  const html = await montarHtmlDocumento(el, nome);
  const rota = comSumario ? '/pdf/gerar' : '/pdf/gerar-sem-sumario';
  const resposta = await api.post(rota, { html, docName: nome, docVersion: rodapeEsquerda }, { responseType: 'blob' });
  return new Blob([resposta.data], { type: 'application/pdf' });
};

export const gerarPdfServidor = async (opcoes) => {
  const nome = String(opcoes.nomeArquivo || 'documento').replace(/[\\/:*?"<>|]+/g, '_');
  const blob = await obterPdfServidor(opcoes);
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${nome}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};
