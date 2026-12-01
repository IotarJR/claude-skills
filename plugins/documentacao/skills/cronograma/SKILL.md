---
name: cronograma
description: Gera o cronograma de execução (Markdown + PDF) a partir de uma proposta comercial aprovada ou de uma lista de itens com horas, com investimento total, ordem de execução por fases, gráfico de Gantt em semanas e riscos de prazo. Use quando o usuário pedir cronograma, planejamento de entrega, Gantt ou sequência de execução de um projeto.
---

# Cronograma de execução

O motor e o formato estão em `<SKILL_DIR>/../../motor/FORMATO.md`. Leia esse arquivo antes, em especial a seção sobre Gantt.
O modelo está em `<SKILL_DIR>/modelo.md`. `<MOTOR>` = `<SKILL_DIR>/../../motor`.

## Fluxo

1. **Ler a proposta aprovada** (ou a fonte indicada) e extrair os itens, as horas e as dependências entre eles.
   As horas do cronograma **devem bater** com as da proposta. Se houver divergência, pergunte antes de seguir.
2. **Perguntar o que faltar:**
   - **dedicação**: quantos desenvolvedores e quantas horas efetivas por semana
     (o padrão é 1 desenvolvedor com 30 h/semana efetivas, descontando reuniões e suporte);
   - data de início, se o usuário quiser datas no calendário; sem ela, o eixo é "semanas de trabalho".
3. **Montar a sequência:** primeiro o levantamento, depois a fundação (itens dos quais outros dependem),
   depois os itens dependentes, e por fim QA e homologação. Itens independentes podem ir em `paralelo: true`
   **apenas se houver mais de 1 desenvolvedor**.
4. **Calcular** o prazo total com um script, e não de cabeça: semanas = total de horas ÷ (horas por semana × pessoas),
   arredondado para cima. O mesmo número vai no card "Prazo estimado".
5. **Escrever** `cronograma-<projeto>.md`, rodar `--verificar` e corrigir os avisos. As horas por fase são
   conferidas contra a linha `Total`, e o Gantt avisa se alguma tarefa passar do limite.
6. **Revisão:** mostre ao usuário a sequência e o prazo. Depois da confirmação, gere com `--estrito` e confira
   o PDF com Read, verificando se o Gantt quebrou de página de forma legível.

## Estrutura

Front matter: `tipo: cronograma`, `kicker: Cronograma de entrega · <Projeto>`, `titulo: Cronograma de execução`,
`subtitulo` = o que está sendo sequenciado, `meta` = Preparado para, Preparado por, Data, Base (a proposta),
e opcionalmente Início previsto.

1. `## Investimento total`: `cards` com o total (destaque), os blocos que o compõem e o prazo estimado
   (`valor: "~11"`, `unidade: semanas`). Depois, 1 parágrafo com a premissa de dedicação e o que não
   está incluído.
2. `## Ordem de execução`: 1 parágrafo com a lógica da sequência, seguido da tabela
   `| Fase | Itens | Horas |` (horas alinhadas à direita) com a linha `Total`. Fases numeradas a partir de 0.
3. `## Cronograma de tarefas`: 1 parágrafo explicando o eixo e as cores, seguido do bloco `gantt`, com
   `horasPorSemana` = dedicação, 2 ou 3 `grupos` por bloco de entrega e uma tarefa por item, com `desc` curta.
4. `## Riscos de prazo`: lista no formato `**Item** — risco e impacto`. Inclua todo item marcado como provisório na proposta.

## Regras

- Não comprima o cronograma para "caber" em um prazo desejado: se o prazo não fecha, diga isso ao usuário.
- Itens com `{{Provisório}}` na proposta recebem `badge: Provisório` no Gantt e entram nos riscos.
- Com data de início, acrescente `Início previsto` e `Término estimado` no `meta`. O término é calculado
  por script, em dias úteis, sem contar feriados, e isso deve ser dito no texto.
