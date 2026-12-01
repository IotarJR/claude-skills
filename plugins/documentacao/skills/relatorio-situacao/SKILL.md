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

1. `## Visão geral`: `cards` com os itens aguardando aceite (destaque, `unidade: de N`), os itens aceitos
   (só se houver), as horas implementadas e as horas a executar. Os rótulos dos cards usam o mesmo vocabulário da tabela. Depois, 1 linha dizendo em que se baseia a análise.
2. `## Situação por item`: tabela `| Item | Escopo | Horas | Situação | Observação |`, com horas alinhadas
   à direita e linha `Total`. A coluna Situação tem **exatamente um selo por item**, desta lista fechada:

   | Selo | Quando usar |
   |---|---|
   | `{{pendente:Não iniciado}}` | nada foi implementado |
   | `{{info:Em andamento}}` | implementação começou e não terminou |
   | `{{ok:Aguardando aceite}}` | implementação concluída e entregue, pendente de validação do cliente |
   | `{{ok:Aceito}}` | o cliente validou |
   | `{{erro:Bloqueado}}` | **só** se a fonte disser explicitamente que o item está bloqueado |

   Não use sinônimos ("Entregue", "Concluído", "Feito", "Aguarda teste") nem combine selos. Logo abaixo da
   tabela, inclua a legenda: *"Aguardando aceite: implementação concluída, pendente de validação do cliente."*
   Tudo o que qualifica o item (teste pendente, estimativa provisória ou em risco, dependência, decisão a
   tomar) vai para a coluna **Observação**, em texto neutro.
3. `## Achados que merecem atenção`: lista numerada no formato `**Item — título.** explicação e o que falta`.
4. `## Ordem sugerida do que resta`: lista numerada.
5. `## Decisões e autorizações necessárias`: o que depende do cliente. Use `> [!NOTE]` para o que já
   está autorizado e `> [!WARNING]` para o que exige nova autorização.

## Regras

- **Fiel à fonte**: não promova nem rebaixe status. Se a fonte for ambígua (ex.: "concluído em código, sem
  teste"), use o selo do estado principal (Aguardando aceite) e explique a ressalva na Observação.
- **Contradição entre status e pendência**: se a fonte marca o item como concluído, mas lista implementação
  ainda faltando (ex.: "concluído; falta implementar as faixas em banco"), **não publique**. Pergunte ao usuário
  se o item é "Em andamento" ou "Aguardando aceite" (com a parte faltante movida para outro item).
- **Nenhum selo de alerta** ("Atenção", "Em risco", "Provisório") na tabela, nem que a fonte tenha algo
  pendente: o documento vai para o cliente, e um destaque desses gera questionamento. Escreva a ressalva
  na Observação, em tom factual ("falta testar sessão expirada e rede ruim").
- **Para o cliente**: retire caminhos internos de arquivos (`.docs/A1/...`) e referências que só fazem sentido
  para quem desenvolve. Identificadores que o cliente conhece (A1, VND-01, AD-003) podem ficar.
- Inconsistências entre documentos (ex.: uma pendência marcada como aberta em um lugar e feita em outro)
  **não entram no relatório**: avise o usuário em separado.
