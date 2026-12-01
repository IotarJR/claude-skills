# Minhas Skills para Claude Code

Marketplace pessoal de plugins e skills para o [Claude Code](https://code.claude.com).

## Instalação

No Claude Code (terminal ou VS Code), uma vez por máquina:

```
/plugin marketplace add IotarJR/claude-skills
/plugin install documentacao@iotarjr-skills
```

Para receber atualizações depois de dar push em mudanças:

```
/plugin marketplace update iotarjr-skills
```

## Plugins

### `documentacao`

| Skill | O que faz |
|---|---|
| `md-to-pdf` | Converte a documentação Markdown do projeto em PDF profissional (capa, sumário clicável, cabeçalho/rodapé, realce de código, tabelas, alertas e Mermaid) |

**Pré-requisitos:** Node.js 18 ou mais recente e Google Chrome ou Microsoft Edge instalado. Funciona em macOS, Windows e Linux.

**Uso:** abra o projeto e peça, por exemplo:

> gera o PDF da documentação para entregar ao cliente

Ou chame a skill direto com `/documentacao:md-to-pdf`. Na primeira vez em cada projeto, o Claude cria um `pdf.config.json` (cliente, versão, logo, cores…) e pergunta o que estiver faltando.

Também dá para rodar sem o Claude:

```bash
cd plugins/documentacao/skills/md-to-pdf/scripts && npm install --omit=dev
cd /caminho/do/projeto
node /caminho/para/claude-skills/plugins/documentacao/skills/md-to-pdf/scripts/build-pdf.mjs --init
node /caminho/para/claude-skills/plugins/documentacao/skills/md-to-pdf/scripts/build-pdf.mjs
```

## Estrutura

```
.claude-plugin/marketplace.json        catálogo de plugins deste repositório
plugins/
  documentacao/
    .claude-plugin/plugin.json         manifesto do plugin
    skills/
      md-to-pdf/
        SKILL.md                       instruções que o Claude segue
        scripts/                       gerador (Node.js)
        assets/                        CSS da capa e do corpo
```

## Adicionando novas skills

- **Skill relacionada a um plugin existente:** crie `plugins/<plugin>/skills/<nova-skill>/SKILL.md`.
- **Novo plugin:** crie `plugins/<novo>/.claude-plugin/plugin.json` e registre-o em `.claude-plugin/marketplace.json`. O `name` do `plugin.json` deve ser igual ao da entrada no marketplace.
- Valide antes de dar push: `claude plugin validate .`
- Para testar localmente sem push: `/plugin marketplace add ./caminho/para/claude-skills`
- Ao mudar uma skill, aumente o `version` no `plugin.json` para que as atualizações sejam detectadas.
