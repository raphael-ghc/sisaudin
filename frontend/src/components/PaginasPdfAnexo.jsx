// Conteúdo de um PDF anexado, na prévia e no PDF do servidor (14/12/2026).
// O backend converte cada página do PDF em imagem (GET /anexos/{id}/paginas e /paginas/{n});
// a prévia mostra as imagens e o "Gerar PDF no Servidor" as leva embutidas, como as demais imagens.
// Antes (decisão de 19/11) o PDF só era listado pelo nome: o <iframe> antigo saía em branco no PDF.
// Sem id (ainda não enviado) ou se a conversão falhar, volta à lista com o nome do arquivo.
import React, { useEffect, useState } from 'react';
import { API_URL } from '../api/config';

export default function PaginasPdfAnexo({ arquivo }) {
  const id = arquivo && arquivo.id;
  const [lido, setLido] = useState({ id: null, paginas: 0, paisagem: [] });
  useEffect(() => {
    if (!id) return undefined;
    let ativo = true;
    fetch(`${API_URL}/anexos/${id}/paginas`)
      .then((r) => (r.ok ? r.json() : { paginas: 0 }))
      .then((d) => { if (ativo) setLido({ id, paginas: Number(d.paginas) || 0, paisagem: Array.isArray(d.paisagem) ? d.paisagem : [] }); })
      .catch(() => { if (ativo) setLido({ id, paginas: 0, paisagem: [] }); });
    return () => { ativo = false; };
  }, [id]);
  // null: carregando; 0: sem id ou falhou (volta à lista)
  const paginas = !id ? 0 : lido.id === id ? lido.paginas : null;

  if (paginas === null) {
    return <p className="text-sm text-gray-500 italic">Carregando {arquivo.name}...</p>;
  }
  if (!paginas) {
    return (
      <div className="p-3 border border-gray-300 rounded-lg w-full bg-gray-50 text-left">
        <p className="font-bold text-gray-700">{arquivo.name}</p>
        <p className="text-sm text-gray-500">Arquivo PDF anexado em separado ao documento.</p>
      </div>
    );
  }
  // Orientação de cada página (vem de /paginas); o documento.css põe a folha em paisagem na impressão.
  const paisagem = lido.paisagem || [];
  return (
    <div className={`paginas-pdf-anexo${paisagem[0] ? ' comeca-paisagem' : ''}`} style={{ width: '100%' }}>
      {Array.from({ length: paginas }, (_, i) => (
        <div key={i} className={`pagina-pdf-anexo ${paisagem[i] ? 'paisagem' : 'retrato'}`} style={{ breakInside: 'avoid', pageBreakInside: 'avoid', textAlign: 'center', marginBottom: '4mm' }}>
          <img
            src={`${API_URL}/anexos/${id}/paginas/${i + 1}`}
            alt={`${arquivo.name} - página ${i + 1} de ${paginas}`}
            style={{ objectFit: 'contain', border: '1px solid #d1d5db', display: 'inline-block' }}
          />
        </div>
      ))}
    </div>
  );
}
