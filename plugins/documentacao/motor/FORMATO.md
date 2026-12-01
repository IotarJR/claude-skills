# Formato dos documentos de negócio (render-doc)

Referência do formato que `render-doc.mjs` entende. Todas as skills de documento
(ata, proposta, cronograma, situação, entrega) produzem um `.md` neste formato e depois o renderizam.

## Preparação (uma vez por máquina)

```bash
node -v                                        # precisa ser 18 ou mais recente
npm install --omit=dev --prefix "<MOTOR>"      # só se <MOTOR>/node_modules não existir
```

`<MOTOR>` é a pasta `motor/` do plugin. A partir do diretório de uma skill, ela fica em
`<SKILL_DIR>/../../motor`. É preciso ter o Chrome ou o Edge instalado; se o script não
achar nenhum, defina `CHROME_PATH`.

## Comandos

```bash
node "<MOTOR>/render-doc.mjs" doc.md --verificar   # valida somas, marcas [?], componentes; não gera PDF
node "<MOTOR>/render-doc.mjs" doc.md               # gera doc.pdf ao lado do .md
node "<MOTOR>/render-doc.mjs" doc.md --estrito     # falha (exit 2) se restar qualquer aviso
node "<MOTOR>/render-doc.mjs" doc.md --saida out/x.pdf --html   # caminho próprio + HTML para depurar
```

## Front matter

```yaml
---
tipo: proposta            # ata | proposta | cronograma | situacao | entrega | documento
kicker: Proposta comercial · Desenvolvimento      # linha pequena acima do título
titulo: Nome do documento
subtitulo: Uma ou duas frases que resumem o documento.
meta:                     # pares rótulo: valor, na ordem em que aparecem
  Preparado para: Nome — Área
  Preparado por: Nome
  Data: 01 de setembro de 2026
  Base: Reunião de 26/08/2026
rodape: [Texto à esquerda, "Texto à direita"]     # o número da página é acrescentado
horasPorDia: 8            # opcional; usado para conferir "(x dias)" nas tabelas
numerarSecoes: true       # opcional; numera os ## como 01, 02…
cores: { primaria: "#2E4655", destaque: "#3F6E4C" }   # opcional
css: estilo-extra.css     # opcional, relativo ao .md
---
```

## Corpo

- `##` são as seções numeradas e `###` são os subtítulos. Não use `#`, porque o título vem do front matter.
- Tabelas GFM. **Colunas numéricas devem ser alinhadas à direita** (`---:`): ficam em fonte mono e entram na verificação.
- Uma linha cuja primeira célula começa com `Subtotal` ou `Total` vira linha de total e é **conferida**:
  - `Subtotal` = soma das linhas acima, desde o subtotal anterior;
  - `Total` = soma da tabela ou soma de todos os subtotais do documento.
- Horas são escritas `20h (2,5 dias)`. O motor confere se dias = horas ÷ `horasPorDia`. Moeda: `R$ 1.234,56`.
- Se a primeira coluna tiver códigos curtos (A1, D2, 3…), ela vira coluna de ID.
- Alertas: `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`.
- Links para arquivos locais (`../A1/README.md`) viram texto simples no PDF. Links `https://` continuam clicáveis.
- Quebra de página manual: `<div class="page-break"></div>`.

### Selos (inline)

| Escrita | Uso |
|---|---|
| `{{Provisório}}` ou `{{aviso:…}}` | atenção, escopo provisório (laranja) |
| `{{ok:Concluído}}` | concluído, entregue, feito (verde) |
| `{{pendente:Não iniciado}}` | aguardando, a definir, não iniciado (cinza) |
| `{{erro:Bloqueado}}` | bloqueado, em risco, atrasado (vermelho) |
| `{{info:Transferido para A2}}` | informativo (azul) |

Use selos **só para o que a fonte afirma**. Não crie selos de alerta ("Atenção", "Em risco") por conta própria:
ressalvas vão em texto, na coluna de observação. Em cada documento, mantenha um vocabulário fechado
(um termo por estado, sem sinônimos) e no máximo um selo de estado por linha.

### Marca de dúvida

`[?trecho]` destaca o trecho em amarelo e gera um aviso `a confirmar`. Use em tudo que **não está
claro na fonte**, como nome mal transcrito, data conflitante ou estimativa sugerida. Também funciona no
front matter. Com `--estrito`, o PDF só é gerado depois que todas as marcas foram resolvidas.

### Componentes (blocos cercados com YAML)

**Cards de números**

````markdown
```cards
- { rotulo: Pacote principal, valor: 296, unidade: h, destaque: true }
- { rotulo: Configurador, valor: 90, unidade: h }
```
````

**Cards descritivos** (com `titulo` ou `texto`, em duas colunas)

````markdown
```cards
- etiqueta: Fase independente
  titulo: Configurador de PC
  valor: 90h
  texto: O que a fase entrega.
  nota: Observação em itálico.
```
````

**Gantt** (semanas de trabalho)

````markdown
```gantt
horasPorSemana: 30          # dedicação efetiva; converte "horas" em semanas
grupos:
  base: { nome: "Base", cor: "#2E4655" }
  regras: { nome: "Regras comerciais", cor: "#3F6E4C" }
  qualidade: { nome: "Qualidade", cor: "#B5602A" }
tarefas:
  - { nome: Levantamento técnico, desc: "Resumo curto", horas: 24, grupo: base }
  - { nome: A1 · Cadastro, horas: 20, grupo: base }
  - { nome: A3 · Tabela, horas: 20, grupo: base, paralelo: true }   # começa junto com a anterior
  - { nome: A8 · Frete, horas: 16, grupo: regras, badge: Provisório }
  - { nome: Marco fixo, inicio: 9, duracao: 0.5, grupo: qualidade }  # posição manual (semana 9)
```
````

Sem `inicio`, cada tarefa começa quando a anterior termina. O número de colunas é calculado
automaticamente, ou pode ser fixado com `colunas: 12`.

**Aceite com assinaturas**

````markdown
```aceite
titulo: Termo de aceite
texto: Declaro que recebi …
opcoes: [Aceito sem ressalvas, Aceito com ressalvas (descrever abaixo), Não aceito (descrever o motivo)]
assinaturas:
  - { nome: Nome do cliente, papel: Cargo — cliente }
  - { nome: Nome do responsável, papel: Desenvolvimento }
local: São Paulo        # opcional
```
````

Também são aceitos blocos ` ```mermaid ` e blocos de código com realce de sintaxe.

## Revisão visual

Depois de gerar o PDF, abra-o com a ferramenta Read e confira:
- títulos de seção sozinhos no fim da página;
- tabelas ou cards cortados;
- textos longos demais em células estreitas.

Para ajustar, encurte o texto ou insira `<div class="page-break"></div>` antes da seção.
