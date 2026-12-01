---
name: relatorio-situacao
description: Gera o relatório de situação do projeto (Markdown + PDF) a partir dos documentos de acompanhamento (status geral, READMEs por item, pendências), com indicadores, situação por item com selos de status, achados que merecem atenção, ordem sugerida e decisões necessárias. Use quando o usuário pedir status report, relatório de andamento ou situação geral do projeto para o cliente.
---

# Relatório de situação

O motor e o formato estão em `<SKILL_DIR>/../../motor/FORMATO.md`. Leia esse arquivo antes. O modelo está em `<SKILL_DIR>/modelo.md`.
`<MOTOR>` = `<SKILL_DIR>/../../motor`.

## Fluxo

1. **Ler as fontes:** o documento de situação geral e, se for preciso detalhar, o README de cada item.
   A fonte vale como está: o relatório **não reavalia** o status. Ele apresenta o status para o cliente.
2. **Definir o público.** O padrão é o cliente: gestor, não técnico. Pergunte se o relatório é interno
   apenas se a fonte tiver muita informação técnica cuja inclusão não está clara.
3. **Calcular os indicadores com script:** itens por status, horas concluídas × a executar (somando as
   estimativas dos itens) e itens aguardando aceite. Os números dos cards devem bater com a tabela,
   que tem linha `Total` conferida pelo motor.
4. **Escrever** `situacao-<projeto>-AAAA-MM-DD.md` (data da atualização), rodar `--verificar`, revisar com o usuário,
   gerar o PDF e conferir com Read.

## Estrutura

Front matter: `tipo: situacao`, `kicker: Relatório de situação · <Projeto>`, `titulo`, `subtitulo` (uma frase de para quê),
`meta` = Preparado para, Preparado por, Análise, Atualização.

1. `## Visão geral`: `cards` com os itens concluídos (destaque, `unidade: de N`), as horas concluídas, as horas
   a executar e os itens aguardando aceite. Depois, 1 linha dizendo em que se baseia a análise.
2. `## Situação por item`: tabela `| Item | Escopo | Horas | Situação | Principal bloqueio ou decisão |`,
   com horas alinhadas à direita e linha `Total`. Na situação, use **selos**:
   - `{{ok:Concluído}}` / `{{ok:Entregue}}`
   - `{{pendente:Aguarda aceite}}`, `{{pendente:Não iniciado}}`, `{{pendente:Aguarda teste}}`
   - `{{aviso:Provisório}}`, `{{aviso:Atenção}}`
   - `{{erro:Bloqueado}}`, `{{erro:Estimativa em risco}}`
   - `{{info:Transferido para A2}}`
   Um item pode ter dois selos (ex.: Entregue + Aguarda aceite).
3. `## Achados que merecem atenção`: lista numerada no formato `**Item — título.** explicação e o que falta`.
4. `## Ordem sugerida do que resta`: lista numerada.
5. `## Decisões e autorizações necessárias`: o que depende do cliente. Use `> [!NOTE]` para o que já
   está autorizado e `> [!WARNING]` para o que exige nova autorização.

## Regras

- **Fiel à fonte**: não promova nem rebaixe status. Se a fonte for ambígua (ex.: "concluído em código, sem
  teste"), use dois selos em vez de escolher um.
- **Para o cliente**: retire caminhos internos de arquivos (`.docs/A1/...`) e referências que só fazem sentido
  para quem desenvolve. Identificadores que o cliente conhece (A1, VND-01, AD-003) podem ficar.
- Inconsistências entre documentos (ex.: uma pendência marcada como aberta em um lugar e feita em outro)
  **não entram no relatório**: avise o usuário em separado.
