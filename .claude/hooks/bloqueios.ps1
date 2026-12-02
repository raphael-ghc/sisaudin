# Bloqueios do Sisaudin (hook PreToolUse do Claude Code, ligado em .claude/settings.json).
# Recebe o JSON da chamada na entrada padrão. Sai com 2 (e o motivo no stderr) para recusar a chamada;
# com 0 deixa seguir. Regras (CLAUDE.md):
#   1. não executar os remendos antigos da raiz (fix_*, patch_*, recover*);
#   2. não editar cópias de segurança (" copy", " copy 2", "_backup" no nome);
#   3. não fazer merge, tag ou push no main;
#   4. não escrever o endereço de produção no código (só em frontend/src/api/config.js);
#   5. não criar findByItemTrabalhoId sem @Query em repositório de entidade que estende Documento.
# Regras 4 e 5 só recusam quando a edição AUMENTA o número de ocorrências: arquivos que já têm o
# problema continuam editáveis.

$ErrorActionPreference = 'Stop'
[Console]::InputEncoding  = [Text.Encoding]::UTF8
[Console]::OutputEncoding = [Text.Encoding]::UTF8

function Stop-Bloqueio([string]$motivo) {
    [Console]::Error.WriteLine("BLOQUEADO pelo hook do Sisaudin: $motivo")
    exit 2
}

$entrada = [Console]::In.ReadToEnd()
if (-not $entrada) { exit 0 }
$dados = $entrada | ConvertFrom-Json
$ferramenta = [string]$dados.tool_name
$params = $dados.tool_input

$raiz = $env:CLAUDE_PROJECT_DIR
if (-not $raiz) { $raiz = [string]$dados.cwd }
if (-not $raiz) { $raiz = (Get-Location).Path }
$raiz = $raiz.TrimEnd('\', '/')

# ------------------------------------------------------------------ comandos de terminal
if ($ferramenta -eq 'Bash' -or $ferramenta -eq 'PowerShell') {
    $cmd = [string]$params.command

    # 1. Remendos antigos
    $ext = '(?:m?js|cjs|py|ps1|sh|bat|cmd)'
    $nome = '(?:fix_|patch_|recover)[^\s"'';|&\\/]*\.' + $ext + '\b'
    $interpretador = '(?i)(?:^|[\s;&|(])(?:node|python3?|py|bash|sh|powershell(?:\.exe)?|pwsh|cmd(?:\.exe)?|deno|bun|tsx|ts-node|npx(?:\.cmd)?)\b[^;&|\n]*?(?:^|[\s"''\\/])' + $nome
    $direto = '(?i)(?:^|[;&|\n]\s*)["'']?(?:[^\s"'';|&]*[\\/])?' + $nome
    if ($cmd -match $interpretador -or $cmd -match $direto) {
        Stop-Bloqueio 'os scripts fix_*, patch_* e recover* da raiz são remendos antigos de uso único e não devem ser executados (CLAUDE.md).'
    }

    # 3. Git no main
    $head = ''
    $arqHead = Join-Path $raiz '.git\HEAD'
    if (Test-Path $arqHead) { $head = (Get-Content $arqHead -Raw).Trim() }
    $noMain = $head -match '^ref:\s*refs/heads/(main|master)$'
    $citaMain = $cmd -match '(?i)(?<![\w.-])(?:refs/heads/|origin/|HEAD:)?(main|master)(?![\w.-])'
    $vaiParaMain = $cmd -match '(?i)\b(checkout|switch)\s+(?:-\S+\s+)*(main|master)\b'
    $padraoGit = '(?i)\bgit(?:\.exe)?["'']?\s+(?:(?:-C|-c)\s+(?:"[^"]*"|''[^'']*''|\S+)\s+|--?[\w-]+(?:=\S+)?\s+)*(?<sub>[\w-]+)(?<args>[^\n]*)'
    foreach ($trecho in ($cmd -split '[;\n]|&&|\|\|')) {
        if ($trecho -notmatch $padraoGit) { continue }
        $sub = $Matches['sub'].ToLower()
        $args_ = $Matches['args'].Trim()
        switch ($sub) {
            'merge' {
                if ($noMain -or $vaiParaMain) {
                    Stop-Bloqueio 'merge no main. O trabalho fica no ramo de correção e só vai para o main depois de aprovado nos testes; faça o merge você mesmo.'
                }
            }
            'push' {
                if ($noMain -or $citaMain -or $args_ -match '(?i)--(all|mirror)\b') {
                    Stop-Bloqueio 'push para o main (ou com --all/--mirror). Só vai para o main depois de aprovado nos testes; faça o push você mesmo.'
                }
            }
            'tag' {
                $soLista = ($args_ -eq '') -or ($args_ -match '^(?i)(-l|--list|-v|--verify|-n\d*|--contains|--points-at)\b')
                if (-not $soLista -and ($noMain -or $citaMain -or $vaiParaMain)) {
                    Stop-Bloqueio 'tag no main. A tag da versão é criada por você depois da aprovação (ver checklist da versão).'
                }
            }
        }
    }
    exit 0
}

# ------------------------------------------------------------------ edição de arquivos
if ($ferramenta -notin @('Edit', 'Write', 'NotebookEdit')) { exit 0 }

$caminho = [string]$params.file_path
if (-not $caminho) { $caminho = [string]$params.notebook_path }
if (-not $caminho) { exit 0 }
$caminhoN = $caminho -replace '\\', '/'
$raizN = $raiz -replace '\\', '/'
$rel = $caminhoN
if ($caminhoN.ToLower().StartsWith($raizN.ToLower() + '/')) { $rel = $caminhoN.Substring($raizN.Length + 1) }
$arquivo = [IO.Path]::GetFileName($caminhoN)

# 2. Cópias de segurança
if ($arquivo -match '(?i)\scopy(\s\d+)?\.|_backup') {
    Stop-Bloqueio "'$arquivo' é uma cópia de segurança fora do build; edite o arquivo original (CLAUDE.md)."
}

if ($ferramenta -eq 'NotebookEdit') { exit 0 }

# Conteúdo atual e conteúdo depois da edição
$atual = ''
if (Test-Path -LiteralPath $caminho) { $atual = [IO.File]::ReadAllText($caminho) }
if ($ferramenta -eq 'Write') {
    $novo = [string]$params.content
} else {
    $velho = [string]$params.old_string
    $trocar = [string]$params.new_string
    if ($params.replace_all -eq $true) {
        $novo = $atual.Replace($velho, $trocar)
    } else {
        $i = $atual.IndexOf($velho)
        if ($i -lt 0) { exit 0 }   # a própria ferramenta vai recusar
        $novo = $atual.Substring(0, $i) + $trocar + $atual.Substring($i + $velho.Length)
    }
}

function Get-Ocorrencias([string]$texto, [string]$padrao) {
    return ([regex]::Matches($texto, $padrao)).Count
}

# 4. Endereço de produção no código
$ehCodigo = $rel -match '^(frontend/src/|backend/src/main/java/).*\.(js|jsx|ts|tsx|java)$'
if ($ehCodigo -and $rel -ne 'frontend/src/api/config.js') {
    $prod = '(?i)sisaudin\.ghc\.com\.br|172\.16\.253\.238'
    if ((Get-Ocorrencias $novo $prod) -gt (Get-Ocorrencias $atual $prod)) {
        Stop-Bloqueio 'endereço de produção no código. Use API_URL/API_BASE de frontend/src/api/config.js (CLAUDE.md).'
    }
}

# 5. findByItemTrabalhoId sem @Query em repositório de subclasse de Documento
function Get-MetodosQuebrados([string]$texto) {
    $linhas = $texto -split "`r?`n"
    $n = 0
    for ($k = 0; $k -lt $linhas.Count; $k++) {
        $l = $linhas[$k]
        if ($l -notmatch '^\s*[\w<>,\s?]+\s+findByItemTrabalhoId\s*\(') { continue }
        $temQuery = $false
        for ($j = $k - 1; $j -ge [Math]::Max(0, $k - 4); $j--) {
            if ($linhas[$j] -match '@Query') { $temQuery = $true; break }
            if ($linhas[$j] -match ';\s*$|\}\s*$') { break }
        }
        if (-not $temQuery) { $n++ }
    }
    return $n
}

if ($rel -match '^backend/src/main/java/.*Repository\.java$' -and $novo -match 'findByItemTrabalhoId\s*\(') {
    if ((Get-MetodosQuebrados $novo) -gt (Get-MetodosQuebrados $atual)) {
        $entidade = $null
        if ($novo -match 'JpaRepository\s*<\s*(\w+)') { $entidade = $Matches[1] }
        $ehDocumento = $false
        if ($entidade -eq 'Documento') { $ehDocumento = $true }
        elseif ($entidade) {
            $pastaJava = Join-Path $raiz 'backend\src\main\java'
            $atualClasse = $entidade
            for ($nivel = 0; $nivel -lt 4 -and $atualClasse; $nivel++) {
                $arqClasse = Get-ChildItem -Path $pastaJava -Recurse -Filter "$atualClasse.java" -ErrorAction SilentlyContinue | Select-Object -First 1
                if (-not $arqClasse) { break }
                $src = [IO.File]::ReadAllText($arqClasse.FullName)
                if ($src -match "class\s+$atualClasse\b[^{]*?\bextends\s+(\w+)") {
                    $atualClasse = $Matches[1]
                    if ($atualClasse -eq 'Documento') { $ehDocumento = $true; break }
                } else { break }
            }
        } else {
            $ehDocumento = $true   # não deu para saber a entidade: na dúvida, recusa
        }
        if ($ehDocumento) {
            Stop-Bloqueio "findByItemTrabalhoId sem @Query em repositório de entidade que estende Documento falha em tempo de execução (o Spring Data resolve o campo transiente Documento.itemTrabalhoId). Use findByItemTrabalho_Id ou @Query (backend/CLAUDE.md)."
        }
    }
}

exit 0
