// Tela de registro simples (Reunião e Visita Técnica), no padrão da Ordem de Serviço.
// Criada em 30/11/2026: antes, "Criar Documento > Reunião/Visita" levava a uma página inexistente
// (docs/alteracoes-2026-11-30/PLANO-FALHAS-HOMOLOGACAO.md, EXC-05).
//
// Um item de trabalho pode ter várias reuniões e visitas. O número é dado pelo backend na criação
// (sequência por ano). Os papéis de trabalho do texto ficam na seção "<Documento> {id} - Texto".
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FileText, ArrowLeft, ChevronDown, ChevronUp, Loader2, Info, PanelLeft, Columns, PanelRight, CheckCircle2, Clock } from 'lucide-react';
import debounce from 'lodash.debounce';
import api from '../api/axiosInstance';
import { API_URL } from '../api/config';
import { getItemTrabalhoById } from '../api/itemTrabalhoApi';
import { useAppContext } from '../contexts/AppContext';
import RichTextEditor from './RichTextEditor';
import FileAttachmentManager from './FileAttachmentManager';
import imgCabecalho from '../img/ghc_cabecalho.png';
import { gerarPdfServidor, obterPdfServidor } from '../utils/documentoPdf';
import PreviaDestino, { usePreviaEmJanela, BotaoJanela } from './JanelaDocumento';

export const CONFIG_REUNIAO = {
  endpoint: '/reunioes',
  rota: '/reuniao',
  nome: 'Reunião',
  tituloDocumento: 'Registro de Reunião',
  campoTipo: 'tipoReuniao',
  rotuloTipo: 'Tipo de Reunião',
  sugestoesTipo: ['Abertura', 'Alinhamento', 'Acompanhamento', 'Apresentação de resultados', 'Encerramento'],
  rotuloData: 'Data da Reunião',
  rotuloTexto: 'Registro da Reunião',
  ajudaTexto: 'Participantes, pauta, assuntos tratados e encaminhamentos.',
  documentoAnexo: 'Reunião',
  nomeArquivo: 'Registro_de_Reuniao',
  janela: 'sisaudin-previa-reuniao',
};

export const CONFIG_VISITA = {
  endpoint: '/visitas',
  rota: '/visita',
  nome: 'Visita Técnica',
  tituloDocumento: 'Registro de Visita Técnica',
  campoTipo: 'local',
  rotuloTipo: 'Local da Visita',
  sugestoesTipo: [],
  rotuloData: 'Data da Visita',
  rotuloTexto: 'Registro da Visita',
  ajudaTexto: 'Participantes, objetivo, o que foi verificado e encaminhamentos.',
  documentoAnexo: 'Visita',
  nomeArquivo: 'Registro_de_Visita_Tecnica',
  janela: 'sisaudin-previa-visita',
};

const formatDataBr = (dt) => {
  if (!dt) return '-';
  const p = String(dt).split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : dt;
};

const extrairItem = (res) => (res && res.data ? (res.data.data || res.data) : res);

export default function RegistroSimples({ config }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const itemTrabalhoIdParam = searchParams.get('itemTrabalhoId');
  const { jwtPayload } = useAppContext();

  const [docId, setDocId] = useState(id || null);
  const [loading, setLoading] = useState(true);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState('idle');
  const [lastSavedTime, setLastSavedTime] = useState(null);
  const [layoutMode, setLayoutMode] = useState(searchParams.get('view') === 'true' ? 'preview' : 'split');
  const previa = usePreviaEmJanela(config.janela, setLayoutMode);
  const [globalCollapseAction, setGlobalCollapseAction] = useState(null);
  const [isVinculoOpen, setIsVinculoOpen] = useState(true);

  const [itemId, setItemId] = useState(null);
  const [item, setItem] = useState(null);
  const [numero, setNumero] = useState(null);
  const [ano, setAno] = useState(null);
  const [dataEvento, setDataEvento] = useState('');
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState('');
  const [texto, setTexto] = useState('');
  const [anexos, setAnexos] = useState([]);
  const carregado = useRef(false);
  const criando = useRef(false);

  useEffect(() => {
    if (globalCollapseAction) setIsVinculoOpen(globalCollapseAction.action === 'expand');
  }, [globalCollapseAction]);

  // Carrega o registro; sem id, cria um novo (como a OS) e troca o endereço para /{rota}/{id}.
  useEffect(() => {
    const carregar = async () => {
      setLoading(true);
      try {
        let doc;
        if (docId) {
          doc = (await api.get(`${config.endpoint}/${docId}`)).data;
        } else {
          if (criando.current) return;
          criando.current = true;
          if (!itemTrabalhoIdParam) {
            toast.error(`Crie o registro de ${config.nome} pelo menu "Criar Documento" do item de trabalho.`);
            navigate('/itens-trabalho', { replace: true });
            return;
          }
          doc = (await api.post(config.endpoint, { itemTrabalho: { id: Number(itemTrabalhoIdParam) } })).data;
          setDocId(doc.id);
          navigate(`${config.rota}/${doc.id}?itemTrabalhoId=${itemTrabalhoIdParam}`, { replace: true });
        }
        setNumero(doc.numero);
        setAno(doc.ano);
        setDataEvento(doc.dataInicial || '');
        setTitulo(doc.titulo || '');
        setTipo(doc[config.campoTipo] || '');
        setTexto(doc.texto || '');
        const idDoItem = doc.itemTrabalho?.id || (itemTrabalhoIdParam ? Number(itemTrabalhoIdParam) : null);
        setItemId(idDoItem);
        if (idDoItem) {
          try {
            setItem(extrairItem(await getItemTrabalhoById(idDoItem)));
            const res = await fetch(`${API_URL}/anexos/item/${idDoItem}?documento=${encodeURIComponent(config.documentoAnexo)}`);
            if (res.ok) setAnexos(await res.json());
          } catch (e) {
            console.error('Erro ao carregar o item de trabalho ou os papéis de trabalho', e);
          }
        }
        carregado.current = true;
      } catch (err) {
        console.error(err);
        toast.error(`Erro ao carregar o registro de ${config.nome}.`);
      } finally {
        setLoading(false);
      }
    };
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId]);

  const isSisAdminOrGestor = ['SISTEMA', 'GESTOR'].includes(jwtPayload?.role);
  const isVisitante = jwtPayload?.role === 'VISITANTE';
  const estaNaEquipe = () => {
    const meuNome = jwtPayload?.nome || jwtPayload?.name;
    if (!item || !meuNome) return false;
    const confere = (p) => !!p && (typeof p === 'string' ? p.includes(meuNome) : (p.nome || '').includes(meuNome));
    return confere(item.responsavel) || confere(item.supervisor) || confere(item.supervisorTecnico)
      || (Array.isArray(item.equipe) && item.equipe.some(confere));
  };
  const isReadOnly = (isVisitante || (!isSisAdminOrGestor && !estaNaEquipe())) && !!item;

  const salvar = useCallback(
    debounce(async (idDoc, dados) => {
      if (!idDoc) return;
      setAutoSaveStatus('saving');
      try {
        await api.put(`${config.endpoint}/${idDoc}`, dados);
        setAutoSaveStatus('saved');
        setLastSavedTime(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      } catch (e) {
        console.error(`Falha ao salvar o registro de ${config.nome}`, e);
        setAutoSaveStatus('erro');
      }
    }, 3000),
    []
  );

  const ultimoSalvo = useRef(null);
  useEffect(() => {
    if (!carregado.current || !docId || isReadOnly) return;
    const dados = { titulo, [config.campoTipo]: tipo, texto, dataInicial: dataEvento || null };
    const chave = JSON.stringify(dados);
    if (ultimoSalvo.current === null) { ultimoSalvo.current = chave; return; } // valores recém-carregados
    if (chave === ultimoSalvo.current) return;
    ultimoSalvo.current = chave;
    setAutoSaveStatus('editing');
    salvar(docId, dados);
  }, [titulo, tipo, texto, dataEvento]); // eslint-disable-line react-hooks/exhaustive-deps

  const secaoTexto = `${config.documentoAnexo} ${docId} - Texto`;
  const enviarAnexo = async (file) => {
    if (isReadOnly || !itemId) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('itemTrabalhoId', itemId);
    fd.append('documento', config.documentoAnexo);
    fd.append('secao', secaoTexto);
    fd.append('responsavel', jwtPayload?.nome || 'Auditor(a)');
    try {
      const res = await fetch(`${API_URL}/anexos/upload`, { method: 'POST', body: fd });
      if (res.ok) {
        const novo = await res.json();
        setAnexos((prev) => [...prev, novo]);
      } else {
        toast.error('Falha ao enviar o arquivo.');
      }
    } catch (e) {
      console.error('Erro no envio do arquivo', e);
    }
  };
  const excluirAnexo = async (idAnexo) => {
    if (isReadOnly || !window.confirm('Tem certeza que deseja excluir este arquivo?')) return;
    try {
      const res = await fetch(`${API_URL}/anexos/${idAnexo}`, { method: 'DELETE' });
      if (res.ok) setAnexos((prev) => prev.filter((a) => a.id !== idAnexo));
    } catch (e) {
      console.error('Erro ao excluir o arquivo', e);
    }
  };

  const numeroStr = `${numero ? String(numero).padStart(2, '0') : '00'}/${ano || new Date().getFullYear()}`;
  const nomeArquivo = `${config.nomeArquivo}_n_${numeroStr.replace('/', '_')}`;
  const refItem = item
    ? `${item.tipoItem?.nome || item.sigla || ''} - ${String(item.numeroReferencia || '').padStart(2, '0')}/${item.anoReferencia || ''}`.trim()
    : '-';

  const handleGerarPdfServidor = async () => {
    setIsGeneratingPdf(true);
    try {
      await gerarPdfServidor({
        elemento: previa.docDaPrevia().getElementById('document-preview-container'),
        comSumario: false,
        rodapeEsquerda: '',
        nomeArquivo,
      });
      toast.success('PDF gerado com sucesso!');
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      toast.error('Erro ao gerar o PDF no servidor.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Loader2 className="animate-spin text-[#00767d]" size={36} />
        <span className="ml-3 text-gray-600 font-medium">Carregando {config.nome}...</span>
      </div>
    );
  }

  const botaoModo = (modo, Icone, rotulo, ajuda) => (
    <button
      onClick={() => setLayoutMode(modo)}
      className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${layoutMode === modo ? 'bg-white text-[#00767d] shadow-sm' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'}`}
      title={ajuda}
    >
      <Icone size={16} /> {rotulo}
    </button>
  );

  const linhaTabela = (rotulo, valor) => (
    <tr className="border-b border-gray-100">
      <td className="py-2 pr-4 font-bold text-[#14532d] w-48 align-top">{rotulo}</td>
      <td className="py-2 text-gray-800">{valor || '-'}</td>
    </tr>
  );

  return (
    <div className="flex flex-col h-screen bg-gray-100 font-sans">
      {/* BARRA DO ALTO */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex flex-wrap gap-y-2 items-center justify-between sticky top-0 z-30 shadow-sm print:hidden">
        <div className="flex items-center gap-3">
          <FileText className="text-[#00767d]" size={24} />
          <div>
            <h1 className="text-xl font-bold text-gray-900 leading-tight">Auditoria Interna - GHC</h1>
            <p className="text-xs text-gray-500">{config.tituloDocumento} nº {numeroStr}</p>
          </div>
        </div>

        {isReadOnly && (
          <div className="flex bg-amber-50 text-amber-700 border border-amber-200 px-4 py-1.5 rounded-lg text-sm font-medium mx-4 items-center gap-2">
            <Info size={16} /> Somente Leitura
          </div>
        )}

        <div className="flex items-center gap-3 ml-auto">
          <div className="flex items-center gap-2 bg-white border border-gray-200 px-3 py-1.5 rounded-lg shadow-sm text-xs font-medium">
            {autoSaveStatus === 'editing' && <span className="text-amber-600">Editando...</span>}
            {autoSaveStatus === 'saving' && <span className="text-blue-600 flex items-center gap-1"><Loader2 size={14} className="animate-spin" /> Salvando...</span>}
            {autoSaveStatus === 'saved' && <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 size={14} /> Salvo às {lastSavedTime}</span>}
            {autoSaveStatus === 'erro' && <span className="text-red-600">Erro ao salvar</span>}
            {autoSaveStatus === 'idle' && <span className="text-gray-500 flex items-center gap-1"><Clock size={14} /> Auto-salvamento ativo</span>}
          </div>
          <div className="flex bg-gray-100 p-1 rounded-lg border border-gray-200">
            <button onClick={() => setGlobalCollapseAction({ action: 'expand', ts: Date.now() })} className="flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-200" title="Expandir todos os campos">
              <ChevronDown size={16} /> Expandir
            </button>
            <button onClick={() => setGlobalCollapseAction({ action: 'collapse', ts: Date.now() })} className="flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-200" title="Recolher todos os campos">
              <ChevronUp size={16} /> Recolher
            </button>
          </div>
          <div className="flex bg-gray-100 p-1 rounded-lg border border-gray-200">
            {botaoModo('editor', PanelLeft, 'Editor', 'Ver apenas o editor')}
            {botaoModo('split', Columns, 'Lado a Lado', 'Dividir tela entre editor e resultado')}
            {botaoModo('preview', PanelRight, 'Preview', 'Ver apenas o documento final')}
            <BotaoJanela ativo={!!previa.janela} onClick={previa.abrir} />
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden print:block print:overflow-visible">
        {/* FORMULÁRIO */}
        <div className={`overflow-y-auto p-4 md:p-8 flex-1 transition-all duration-300 print:hidden ${layoutMode === 'preview' ? 'hidden' : 'block'}`}>
          <div className="max-w-4xl mx-auto pb-20">
            <header className="mb-8 border-b-2 border-blue-900 pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <h2 className="text-2xl font-bold text-gray-900">{config.tituloDocumento}</h2>
              <button
                type="button"
                onClick={() => navigate(itemId ? `/itens-trabalho?targetItemId=${itemId}` : '/itens-trabalho')}
                className="inline-flex items-center text-[#00767d] hover:text-[#005f64] transition-colors font-semibold text-sm bg-[#00767d]/10 hover:bg-[#00767d]/20 px-3 py-1.5 rounded-lg"
              >
                <ArrowLeft size={18} className="mr-1.5" /> Voltar para Itens de Trabalho
              </button>
            </header>

            <section className="mb-10">
              <div className="bg-white border border-gray-200 rounded-xl shadow-sm">
                <div className="bg-blue-50/70 border-b border-gray-200 px-6 py-4 flex items-center gap-3 cursor-pointer hover:bg-blue-100/70 transition-colors rounded-t-xl" onClick={() => setIsVinculoOpen(!isVinculoOpen)}>
                  {isVinculoOpen ? <ChevronUp size={20} className="text-gray-500" /> : <ChevronDown size={20} className="text-gray-500" />}
                  <Info className="text-blue-700" size={20} />
                  <h3 className="font-bold text-gray-900">Dados do Registro</h3>
                </div>
                {isVinculoOpen && (
                  <div className="p-6 space-y-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Item de Trabalho</label>
                      <div className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm bg-gray-100 text-gray-700 font-semibold flex justify-between">
                        <span>{item ? `${refItem} - ${item.objetoAuditado || item.nome || ''}` : 'Não vinculado'}</span>
                        <span className="text-xs bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded font-normal">Travado</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Número</label>
                        <input type="text" value={numeroStr} disabled className="w-full p-2 border border-gray-300 rounded-md bg-gray-100 text-sm" title="Dado pelo sistema na criação" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">{config.rotuloData}</label>
                        <input type="date" value={dataEvento || ''} disabled={isReadOnly} onChange={(e) => setDataEvento(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-[#00767d] focus:outline-none text-sm disabled:opacity-50" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">{config.rotuloTipo}</label>
                        <input type="text" list={`sugestoes-${config.campoTipo}`} value={tipo} disabled={isReadOnly} onChange={(e) => setTipo(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-[#00767d] focus:outline-none text-sm disabled:opacity-50" />
                        {config.sugestoesTipo.length > 0 && (
                          <datalist id={`sugestoes-${config.campoTipo}`}>
                            {config.sugestoesTipo.map((s) => <option key={s} value={s} />)}
                          </datalist>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Título / Assunto</label>
                      <input type="text" value={titulo} disabled={isReadOnly} onChange={(e) => setTitulo(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-[#00767d] focus:outline-none text-sm disabled:opacity-50" placeholder="Ex.: Reunião de abertura com a área auditada" />
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="mb-10">
              <RichTextEditor
                title={`1. ${config.rotuloTexto.toUpperCase()}`}
                subtitle={`${config.ajudaTexto} Salvo automaticamente após 3 segundos de inatividade.`}
                initialContent={texto}
                onChange={setTexto}
                globalCollapseAction={globalCollapseAction}
                readOnly={isReadOnly}
                renderAttachments={() => (
                  <FileAttachmentManager
                    files={anexos.filter((a) => a.secao === secaoTexto)}
                    onUpload={enviarAnexo}
                    onDelete={excluirAnexo}
                    globalCollapseAction={globalCollapseAction}
                  />
                )}
              />
            </section>
          </div>
        </div>

        {/* PRÉVIA */}
        <div className={`bg-gray-200 overflow-y-auto p-4 md:p-8 border-l-2 border-gray-300 flex-1 transition-all duration-300 ${layoutMode === 'editor' ? 'hidden print:block' : 'block'}`}>
          <div className="max-w-4xl mx-auto pb-20 print:pb-0 print:max-w-none">
            <div className="flex justify-end items-center gap-3 mb-6 print:hidden">
              <button
                onClick={handleGerarPdfServidor}
                disabled={isGeneratingPdf}
                className={`flex items-center gap-2 text-white px-4 py-2 rounded-md font-medium shadow-sm transition-colors ${isGeneratingPdf ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`}
              >
                {isGeneratingPdf ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
                <span>{isGeneratingPdf ? 'Gerando...' : 'Gerar PDF no Servidor'}</span>
              </button>
            </div>

            <PreviaDestino
              janela={previa.janela}
              titulo={`Prévia – ${config.tituloDocumento} nº ${numeroStr}`}
              onFechar={previa.fechar}
              onGerarPdf={handleGerarPdfServidor}
              gerandoPdf={isGeneratingPdf}
              onPreviaPaginada={() => obterPdfServidor({
                elemento: previa.docDaPrevia().getElementById('document-preview-container'),
                comSumario: false,
                rodapeEsquerda: '',
                nomeArquivo,
              })}
            >
              <div className="max-w-4xl mx-auto print:max-w-none">
                <style>{`
                  @media print {
                    html, body, #root { height: auto !important; min-height: auto !important; overflow: visible !important; }
                    body * { visibility: hidden; }
                    .registro-preview-page, .registro-preview-page * { visibility: visible; }
                    .registro-preview-page { position: absolute; left: 0; top: 0; width: 100%; margin: 0; padding: 0 !important; box-shadow: none !important; border: none !important; background: white !important; overflow: visible !important; }
                  }
                `}</style>

                <div id="document-preview-container" className="registro-preview-page documento documento-simples bg-white w-full p-10 min-h-[1100px] text-gray-900 font-serif">
                  <div className="flex items-center justify-between mb-4">
                    <img src={imgCabecalho} alt="GHC Cabeçalho" className="timbrado-tela" style={{ maxWidth: '100%', height: 'auto', maxHeight: '100px' }} />
                  </div>

                  <div className="text-center my-6">
                    <h1 className="text-2xl font-bold text-[#14532d] tracking-wide m-0">{config.tituloDocumento} nº {numeroStr}</h1>
                  </div>

                  <hr className="border-0 border-t-2 border-[#14532d] my-3" />
                  <div className="flex justify-between items-center text-sm mb-8 font-sans">
                    <div>
                      <span className="font-bold text-gray-700">{config.rotuloData}: </span>
                      <span className="text-gray-900">{formatDataBr(dataEvento)}</span>
                    </div>
                    <div className="font-bold text-[#14532d]">Gerência de Auditoria Interna</div>
                  </div>

                  <div className="mb-6">
                    <div className="bg-[#14532d] text-white px-3 py-1.5 font-bold uppercase text-sm tracking-wide font-sans mb-2">I. DADOS GERAIS</div>
                    <table className="w-full text-sm border-collapse font-serif">
                      <tbody>
                        {linhaTabela('Item de Trabalho', refItem)}
                        {linhaTabela('Objeto Auditado', item?.objetoAuditado)}
                        {linhaTabela('Título / Assunto', titulo)}
                        {linhaTabela(config.rotuloTipo, tipo)}
                        {linhaTabela(config.rotuloData, formatDataBr(dataEvento))}
                      </tbody>
                    </table>
                  </div>

                  <div className="mb-6">
                    <div className="bg-[#14532d] text-white px-3 py-1.5 font-bold uppercase text-sm tracking-wide font-sans mb-2">II. EQUIPE DE AUDITORIA</div>
                    <table className="w-full text-sm border-collapse font-serif">
                      <tbody>
                        {linhaTabela('Responsável', item?.responsavel?.nome)}
                        {linhaTabela('Supervisor', item?.supervisor?.nome)}
                        {linhaTabela('Equipe', item?.equipe?.map((e) => e.nome).join(', '))}
                      </tbody>
                    </table>
                  </div>

                  <div className="mb-6">
                    <div className="bg-[#14532d] text-white px-3 py-1.5 font-bold uppercase text-sm tracking-wide font-sans mb-2">III. {config.rotuloTexto.toUpperCase()}</div>
                    {texto
                      ? <div className="texto-comum" dangerouslySetInnerHTML={{ __html: texto }} />
                      : <p className="text-sm italic text-gray-400 font-sans">Preencha o registro no editor...</p>}
                  </div>
                </div>
              </div>
            </PreviaDestino>
          </div>
        </div>
      </div>
    </div>
  );
}
