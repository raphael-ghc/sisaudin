"""
Workflow orquestrador de auditoria de regras de negócio e requisitos do Sisaudin.
Executado via ferramenta `run_workflow` do Google Antigravity.

Args aceitos (dict `args`):
  - modo: "completa" | "entrega" | "periodica" (padrão: "completa")
  - commit_base: hash base opcional (usado nos modos "entrega" e "periodica")
  - dominios: lista opcional de códigos ["A","B",...] para restringir o escopo
"""

import json

modo = args.get("modo", "completa")
commit_base = args.get("commit_base", "")
dominios_filtro = args.get("dominios", None)

DOMINIOS = [
    {
        "codigo": "A",
        "nome": "PAINT/RAINT, RAI/REAI e Textos Padrão",
        "escopo": (
            "Verifique ItemTrabalho.java, DocumentoNumeroService.java, "
            "RelatorioPreliminarService.java, RelatorioFinalService.java, "
            "TextosPadraoRelatorio.java, FluxoDocumentoService.java, "
            "frontend/src/utils/marcadores.js, frontend/src/pages/RelatorioPreliminar.jsx "
            "e frontend/src/pages/RelatorioFinal.jsx. "
            "Valide RN01-RN12, RN68-RN69, textos padrão de 09/12 e destaque de [marcadores]."
        ),
    },
    {
        "codigo": "B",
        "nome": "Item de Trabalho, Pessoas, Gerências e Segurança/Acesso",
        "escopo": (
            "Verifique ItemTrabalhoService.java, PessoaService.java, GerenciaService.java, "
            "AuthService.java, SecurityConfig.java, BaseController.java, "
            "frontend/src/routes/PrivateRoute.jsx, frontend/src/pages/ItemTrabalho.jsx, "
            "Pessoa.jsx e Gerencia.jsx. "
            "Valide RN13-RN21, RN76-RN77, RN79, Gerente/Supervisor Técnico (11/12) e bugs B2, B5, S1, S2."
        ),
    },
    {
        "codigo": "C",
        "nome": "Fases, Planejamento, Matriz, Parecer, NA-F, Reunião e Visita",
        "escopo": (
            "Verifique ItemTrabalho.java (fases), PlanejamentoService.java, MatrizAchadosService.java, "
            "NotaFinalService.java, ParecerService.java, ReuniaoService.java, VisitaService.java, "
            "frontend/src/pages/Planejamento.jsx, MatrizAchados.jsx, Parecer.jsx, NotaFinal.jsx "
            "e frontend/src/components/RegistroSimples.jsx. "
            "Valide RN22-RN35, RN70-RN75 e regras de Reunião/Visita, Parecer e NA-F."
        ),
    },
    {
        "codigo": "D",
        "nome": "Validação de Fluxo, Justificativas e Numeração",
        "escopo": (
            "Verifique FluxoDocumentoService.java, JustificativaFluxoService.java, "
            "JustificativaFluxoController.java, DocumentoNumeroService.java, "
            "frontend/src/components/CriarDocumentoDropdown.jsx, DocumentWorkflowModal.jsx "
            "e DuplicateNumberModal.jsx. "
            "Valide RN36-RN51 e bugs B6 e B7."
        ),
    },
    {
        "codigo": "F",
        "nome": "Revisão, Aprovação, Status, Histórico e Integrações",
        "escopo": (
            "Verifique DocumentoStatusService.java, DocumentoStatusController.java, "
            "DocumentLifecyclePanel.jsx, Status.jsx e pom.xml (Envers). "
            "Valide RN52-RN67, RN80 e bug B1."
        ),
    },
    {
        "codigo": "G",
        "nome": "PDF na Folha Timbrada, ABNT, Editor, Imagens, Anexos, Assinaturas e Janela",
        "escopo": (
            "Verifique PdfGeneratorService.java, ImagemDocumentoController.java, "
            "AnexoDocumentoController.java, frontend/src/styles/documento.css, "
            "frontend/src/utils/documentoPdf.js, RichTextEditor.jsx, JanelaDocumento.jsx, "
            "ListaArquivosAnexo.jsx e assinaturas gov.br (95px, .bloco-assinaturas, .page display:block, "
            "PDF paisagem sem size no @page de aplicarMargens, recuo opcional 02/12). "
            "Valide RF-01..RF-41, RNF-01..RNF-12 e RN81."
        ),
    },
    {
        "codigo": "H",
        "nome": "Listas, Arrasto, Ordem, Salvamento, Migrações e Paginação",
        "escopo": (
            "Verifique MesclaItensDocumento.java, NotaPreliminarRecomendacaoMigration.java, "
            "ImagensDocumentoMigration.java, PlanejamentoMatrizMigration.java, "
            "RelatorioEspecialMigration.java, frontend/src/utils/idsDocumento.js, "
            "frontend/src/pages/ItemTrabalhoList.jsx (paginação 04/12), "
            "NotaPreliminar.jsx, RelatorioPreliminar.jsx, RelatorioFinal.jsx e NotaFinal.jsx."
        ),
    },
]

if dominios_filtro:
    selecionados = [d for d in DOMINIOS if d["codigo"] in dominios_filtro]
else:
    selecionados = DOMINIOS

schema_dominio = {
    "type": "object",
    "properties": {
        "codigo": {"type": "string"},
        "resumo": {"type": "string"},
        "regras": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "situacao": {"type": "string"},
                    "backend": {"type": "string"},
                    "frontend": {"type": "string"},
                    "garantida_backend": {"type": "string"},
                    "observacao": {"type": "string"},
                },
                "required": ["id", "situacao", "observacao"],
            },
        },
        "divergencias_ou_novidades": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["codigo", "resumo", "regras", "divergencias_ou_novidades"],
}

phase(f"Auditoria ({modo}) — Varredura paralela de {len(selecionados)} domínios")
log(f"Iniciando modo={modo}, commit_base='{commit_base}', domínios={[d['codigo'] for d in selecionados]}")

resultados = await parallel(
    selecionados,
    lambda d: agent(
        prompt=(
            f"Você é o auditor técnico do domínio {d['codigo']} ({d['nome']}) do Sisaudin.\n"
            f"Modo: {modo}. Commit base: {commit_base or 'N/A'}.\n"
            f"Escopo: {d['escopo']}\n\n"
            "Instruções obrigatórias:\n"
            "1. Leia os arquivos reais no repositório (somente leitura; NÃO edite nada e NÃO suba o servidor).\n"
            "2. Compare com docs/verificacao-regras-negocio-2026-12-08.md, "
            "docs/alteracoes-2026-11-25/REGRAS-NEGOCIO-2026.11.2.md, "
            "CLAUDE.md, backend/CLAUDE.md e frontend/CLAUDE.md.\n"
            "3. Para cada regra/requisito/bug do domínio, informe arquivo:linha verificados no código atual, "
            "se está IMPLEMENTADA / PARCIAL / DIVERGENTE / NÃO ENCONTRADA, se é garantida no backend e "
            "destaque qualquer mudança desde 04/12/2026 ou divergência entre código e documentação.\n"
            "4. Devolva o resultado estruturado via finish()."
        ),
        schema=schema_dominio,
        role=f"Auditor Domínio {d['codigo']}",
        type_name="research",
    ),
)

phase("Consolidação dos resultados")
consolidado = {
    "modo": modo,
    "commit_base": commit_base,
    "dominios": resultados,
}
log(f"Auditoria concluída para {len(resultados)} domínios.")
print(json.dumps(consolidado, ensure_ascii=False, indent=2))
