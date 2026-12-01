# Minhas Skills para Claude Code

Marketplace pessoal de plugins e skills para o [Claude Code](https://code.claude.com).

## Instalação

No Claude Code (terminal ou VS Code), uma vez por máquina:

```
/plugin marketplace add IotarJR/claude-skills
/plugin install documentacao@iotarjr-skills
```

Para receber atualizações depois de um push:

```
/plugin marketplace update iotarjr-skills
```

**Pré-requisitos:** Node.js 18 ou mais recente e Google Chrome ou Microsoft Edge instalado. Funciona em macOS, Windows e Linux.
Na primeira utilização, o Claude instala as dependências do motor (`npm install`, cerca de 1 minuto).

## Plugin `documentacao`

Você escreve ou reúne o material em Markdown; a skill gera o documento no formato certo e em PDF.

| Skill | Você fornece | Você recebe |
|---|---|---|
| `ata-reuniao` | Transcrição da reunião (Tactiq, Teams, Meet, Zoom) | Ata com contexto, decisões, ações (responsável e prazo) e pontos em aberto |
| `proposta-comercial` | Spec, ata ou notas do que será feito | Proposta com objetivo, investimento, escopo itemizado, fora do escopo e próximos passos |
| `cronograma` | Proposta aprovada | Ordem de execução por fases e Gantt em semanas |
| `relatorio-situacao` | Documento de situação geral e READMEs dos itens | Relatório de status com indicadores e selos por item |
| `entrega-item` | README / status de um item | Termo de entrega com critérios atendidos e bloco de aceite |
| `md-to-pdf` | Pasta de documentação técnica | PDF único com capa, sumário clicável e numeração |

**Exemplos de pedido:**

> gera a ata da `reuniao-26-08.txt`
>
> monta a proposta comercial a partir da `.specs/vendas-mobile/spec.md`
>
> faz o cronograma da proposta aprovada, 30 horas por semana
>
> gera o termo de entrega do A1

Ou chame direto: `/documentacao:ata-reuniao`, `/documentacao:proposta-comercial` e assim por diante.

### Fluxo em duas etapas

1. A skill escreve o documento em **Markdown** ao lado da fonte e marca em amarelo (`[?…]`) tudo o que
   não ficou claro: nomes mal transcritos, datas conflitantes, estimativas sugeridas. Ela então lista essas dúvidas para você.
2. Depois que você confirma, ela gera o **PDF**. Antes disso, o motor confere os subtotais, os totais e a
   conversão de horas em dias, e se recusa a gerar o PDF final enquanto restar alguma dúvida aberta.

### Layout

Layout editorial com Fraunces nos títulos, Source Sans 3 no texto e IBM Plex Mono nos números. As fontes
são embutidas, então o PDF sai igual em qualquer máquina. Os componentes disponíveis (cards, Gantt, selos
de status, alertas, bloco de aceite) e o formato completo estão em
[`plugins/documentacao/motor/FORMATO.md`](plugins/documentacao/motor/FORMATO.md).

### Uso sem o Claude

```bash
cd plugins/documentacao/motor && npm install --omit=dev
node render-doc.mjs caminho/para/documento.md              # documento de negócio → PDF
node render-doc.mjs caminho/para/documento.md --verificar  # só confere somas e dúvidas
node build-pdf.mjs --init && node build-pdf.mjs            # documentação técnica (pdf.config.json)
```

## Estrutura

```
.claude-plugin/marketplace.json            catálogo de plugins deste repositório
plugins/documentacao/
  .claude-plugin/plugin.json               manifesto (versão)
  motor/                                   gerador compartilhado (Node.js)
    render-doc.mjs                         documentos de negócio (front matter + componentes)
    build-pdf.mjs                          documentação técnica (capa + sumário)
    FORMATO.md                             referência do formato
    assets/                                CSS (editorial, documentação, capa)
  skills/
    ata-reuniao/        SKILL.md + modelo.md
    proposta-comercial/ SKILL.md + modelo.md
    cronograma/         SKILL.md + modelo.md
    relatorio-situacao/ SKILL.md + modelo.md
    entrega-item/       SKILL.md + modelo.md
    md-to-pdf/          SKILL.md
```

## Adicionando novas skills

- **Novo tipo de documento:** crie `plugins/documentacao/skills/<nome>/SKILL.md` e um `modelo.md` com dados fictícios.
  O motor já cuida do layout; a skill define o conteúdo e as regras.
- **Novo plugin:** crie `plugins/<novo>/.claude-plugin/plugin.json` e registre-o em `.claude-plugin/marketplace.json`.
  O `name` do `plugin.json` deve ser igual ao da entrada no marketplace.
- Valide antes de dar push: `claude plugin validate .`
- Ao mudar qualquer skill, aumente o `version` no `plugin.json` para que as máquinas detectem a atualização.
- **Repositório público:** os modelos usam dados fictícios. Não coloque aqui documentos reais de clientes.
