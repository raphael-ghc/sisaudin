// Lista dos arquivos de um anexo adicional na prévia e no PDF (30/11/2026).
// Usada no anexo do tipo "texto", que também aceita arquivos pelo botão "Anexos (N)": antes, a prévia
// mostrava só o texto e os arquivos enviados nunca apareciam (PDF-16/PDF-18 da homologação).
// Mesmo padrão do anexo do tipo arquivo (decisão de 19/11): PDF, Word, Excel etc. só listados
// (nome e formato); imagens inteiras. PDF: páginas como imagens (14/12/2026, PaginasPdfAnexo).
import React from 'react';
import PaginasPdfAnexo from './PaginasPdfAnexo';
import { ehArquivoPdf } from '../utils/arquivoPdf';

const formatoDoArquivo = (arq) => {
  const ext = (arq.name || '').split('.').pop();
  return ext && ext !== arq.name ? ext.toUpperCase() : 'arquivo';
};

export default function ListaArquivosAnexo({ arquivos = [] }) {
  if (!arquivos.length) return null;
  return (
    <div className="mt-6" style={{ width: '100%' }}>
      {arquivos.map((arq, idx) => (
        <div key={arq.id || idx} className="mb-3 w-full">
          {arq.type && arq.type.startsWith('image/') ? (
            <div className="flex justify-center">
              <img
                src={arq.url || (arq.file ? URL.createObjectURL(arq.file) : '')}
                alt={arq.name}
                style={{ maxWidth: '100%', maxHeight: '220mm', objectFit: 'contain' }}
              />
            </div>
          ) : ehArquivoPdf(arq) ? (
            <PaginasPdfAnexo arquivo={arq} />
          ) : (
            <div className="p-3 border border-gray-300 rounded-lg w-full bg-gray-50 text-left">
              {/* sem o ícone 📄: a fonte do PDF do servidor não tem o símbolo e deixava um espaço vazio */}
              <p className="font-bold text-gray-700">{arq.name}</p>
              <p className="text-sm text-gray-500">Arquivo {formatoDoArquivo(arq)} anexado em separado ao documento.</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
