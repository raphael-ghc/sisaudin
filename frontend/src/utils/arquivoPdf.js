// Arquivo anexado é PDF? Pelo tipo gravado ou, na falta, pela extensão do nome.
export const ehArquivoPdf = (arq) =>
  !!arq && (arq.type === 'application/pdf' || arq.fileType === 'application/pdf'
    || /\.pdf$/i.test(arq.name || arq.fileName || ''));
