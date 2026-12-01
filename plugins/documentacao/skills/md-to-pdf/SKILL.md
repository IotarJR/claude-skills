---
name: md-to-pdf
description: Converte a documentação Markdown de um projeto em PDF profissional para entrega a cliente, com capa, sumário clicável, cabeçalho/rodapé com numeração, realce de código, tabelas, alertas e diagramas Mermaid. Use quando o usuário pedir para gerar, exportar ou formatar a documentação (.md) em PDF, ou preparar documentação para entrega.
---

# Markdown → PDF de entrega

Gera PDFs com acabamento profissional a partir de arquivos `.md`, usando Node.js e o
Chrome/Edge já instalado na máquina (macOS, Windows ou Linux). Nenhum navegador é baixado.

O gerador fica no motor compartilhado do plugin. `<SKILL_DIR>` é o diretório base informado ao
carregar esta skill, e `<MOTOR>` = `<SKILL_DIR>/../../motor`:
- `<MOTOR>/build-pdf.mjs`: gerador
- `<MOTOR>/assets/estilo.css`: estilo do corpo
- `<MOTOR>/assets/capa.css`: estilo da capa

Esta skill é para **documentação técnica** (vários `.md` → um PDF com capa e sumário). Para ata, proposta,
cronograma, relatório de situação ou termo de entrega, use as skills específicas do plugin.

## Fluxo

### 1. Pré-requisitos (só na primeira vez)

- Confirme que o Node.js 18 ou mais recente está instalado com `node -v`. No macOS, se faltar, sugira `brew install node`.
- Se `<MOTOR>/node_modules` não existir, rode:
  ```bash
  npm install --omit=dev --prefix "<MOTOR>"
  ```
- É preciso ter o Google Chrome ou o Microsoft Edge instalado. Se o script não achar nenhum,
  peça ao usuário o caminho do executável e defina `CHROME_PATH`.

### 2. Configuração do projeto

Todas as opções do documento ficam em `pdf.config.json`, na raiz do projeto do usuário.
Ele deve ser versionado junto com o código.

- Se o arquivo **não existir**:
  1. Crie-o com `node "<MOTOR>/build-pdf.mjs" --init`, rodando a partir da raiz do projeto.
     O comando já detecta o nome do projeto e a pasta de docs.
  2. Pergunte ao usuário o que ainda não se sabe, de uma vez só: **cliente**, **empresa**, **versão**,
     **logo** (caminho), **cores da marca**, se quer **um PDF único ou um por arquivo** e se há
     aviso de **confidencialidade**. O que ele não informar fica vazio, porque campos vazios
     simplesmente não aparecem no PDF.
  3. Liste os `.md` encontrados e confirme a ordem. Se a ordem alfabética não servir,
     preencha `arquivos` com a ordem desejada.
- Se o arquivo **já existir**, use-o como está. Pergunte apenas se o usuário pediu para mudar
  algo, como a versão ou o cliente.

Campos do `pdf.config.json` (os caminhos são relativos ao próprio arquivo):

| Campo | Descrição | Padrão |
|---|---|---|
| `titulo` | Título na capa e nos metadados | `Documentação Técnica` |
| `projeto` | Nome do projeto (capa e cabeçalho) | nome da pasta, `.sln` ou `package.json` |
| `cliente` | Exibe "Preparado para …" na capa | — |
| `empresa` | Sua empresa (rodapé; aparece na capa se não houver logo) | — |
| `autor` | Autor na capa e nos metadados | — |
| `versao` | Versão do documento | `1.0` |
| `data` | `"auto"` (data de hoje por extenso) ou um texto livre | `auto` |
| `logo` | PNG, JPG ou SVG exibido na capa | — |
| `corPrimaria` / `corSecundaria` | Cores da marca (hex) | `#1F3A5F` / `#2E86AB` |
| `entrada` | Pasta com os `.md` (recursiva) | `docs` |
| `arquivos` | Ordem explícita, relativa a `entrada`. Vazio = todos, em ordem natural | `[]` |
| `ignorar` | Nomes ou caminhos relativos a pular (ex.: `README.md`) | `[]` |
| `saida` | Caminho do PDF; no modo `por-arquivo`, a pasta de saída | `dist/Documentacao.pdf` |
| `modo` | `unico` ou `por-arquivo` | `unico` |
| `sumario` / `sumarioNiveis` | Inclui o sumário e define a profundidade (1–3) | `true` / `2` |
| `confidencial` | Texto exibido no cabeçalho e na capa | — |
| `formato` | `A4`, `Letter`… | `A4` |
| `css` | CSS extra do projeto, aplicado por cima do padrão | — |

### 3. Gerar

Rode a partir da raiz do projeto:

```bash
node "<MOTOR>/build-pdf.mjs" --config pdf.config.json
```

O script imprime o navegador usado, os documentos incluídos, o caminho do PDF, o número de
páginas e uma lista de **avisos** (imagens não encontradas, links locais quebrados, erros de Mermaid).

### 4. Revisar antes de entregar

- Trate todos os avisos: corrija o caminho da imagem ou do link no `.md`, ou informe o usuário.
- Abra o PDF gerado (com a ferramenta Read) e confira pelo menos a capa, o sumário e uma página
  com código ou diagrama. Procure texto cortado, tabelas estouradas e diagramas vazios.
- No macOS, ofereça abrir o arquivo com `open <caminho-do-pdf>`.
- Ao final, informe o caminho do arquivo e o número de páginas.

## O que é suportado no Markdown

- GFM: tabelas, listas de tarefas, ~~tachado~~, links automáticos.
- Blocos de código com realce para qualquer linguagem do highlight.js (` ```csharp `, ` ```json `…).
- Diagramas ` ```mermaid ` (flowchart, sequence, class, ER, gantt…).
- Alertas no estilo GitHub: `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`.
- Imagens com caminho relativo ao `.md`. O texto alternativo vira legenda.
- Links entre documentos (`[x](outro.md#secao)`) viram links internos clicáveis no modo `unico`.
- Quebra de página manual: `<div class="page-break"></div>`.
- Cada arquivo começa em página nova. O primeiro `#` do arquivo é o título do capítulo; se não
  houver, o título vem do nome do arquivo (o prefixo numérico `01-` é removido).

## Personalização

- Ajustes visuais por projeto: crie um CSS e aponte em `css`. Exemplos:
  `h1 { font-size: 26pt; }`, `html { font-size: 11pt; }`, `th { background: #000; }`.
- Mudanças de padrão para todos os projetos: edite `motor/assets/estilo.css` ou `motor/assets/capa.css`
  no repositório de skills.

## Problemas comuns

| Sintoma | Causa / solução |
|---|---|
| `Nenhum Chrome/Edge encontrado` | Instale o Chrome ou defina `CHROME_PATH` |
| `Cannot find package 'marked'` | Rode o `npm install` do passo 1 |
| Diagrama aparece como texto | Erro de sintaxe no Mermaid; veja o aviso no console |
| Imagem faltando | O caminho é relativo ao `.md`, não à raiz do projeto |
| Link entre documentos não funciona | No modo `por-arquivo`, links para outros arquivos não têm destino |
