---
tipo: cronograma
kicker: Cronograma de entrega · Portal do Cliente
titulo: Cronograma de execução
subtitulo: Sequência da fase 2 do portal (módulo de faturas) mais testes e homologação, respeitando as dependências entre os itens.
meta:
  Preparado para: Ana Souza — Financeiro
  Preparado por: Bruno Lima
  Data: 27 de outubro de 2026
  Base: Proposta Portal do Cliente — Fase 2 aprovada
rodape: [Portal do Cliente — Cronograma de Entrega, "Base: proposta aprovada (fase 2)"]
---

## Investimento total

```cards
- { rotulo: Total da fase, valor: 112, unidade: h, destaque: true }
- { rotulo: Itens F1–F4, valor: 88, unidade: h }
- { rotulo: Testes e homologação, valor: 24, unidade: h }
- { rotulo: Prazo estimado, valor: "~4", unidade: semanas }
```

Estimativa para 1 desenvolvedor com 30 h efetivas por semana. Não inclui a integração bancária, orçada à parte.

## Ordem de execução

A lista de faturas abre o trabalho porque a segunda via e as notificações dependem dela. A baixa automática fica por último, à espera do arquivo de retorno do banco.

| Fase | Itens | Horas |
|---|---|---:|
| 1 — Base | F1 Lista de faturas | 24h |
| 2 — Autoatendimento | F2 Segunda via · F3 Notificações | 48h |
| 3 — Integração {{F4 provisório}} | F4 Baixa automática | 16h |
| 4 — Qualidade | Testes, QA e homologação | 24h |
| Total | | 112h |

## Cronograma de tarefas

Eixo em semanas de trabalho, considerando 1 desenvolvedor. A cor indica o bloco de entrega.

```gantt
horasPorSemana: 30
grupos:
  base: { nome: "Faturas e autoatendimento", cor: "#2E4655" }
  integracao: { nome: "Integração", cor: "#3F6E4C" }
  qualidade: { nome: "Qualidade", cor: "#B5602A" }
tarefas:
  - { nome: F1 · Lista de faturas, desc: "Faturas em aberto e pagas, com filtros.", horas: 24, grupo: base }
  - { nome: F2 · Segunda via, desc: "Boleto atualizado pelo próprio cliente.", horas: 32, grupo: base }
  - { nome: F3 · Notificações, desc: "Aviso de vencimento por e-mail.", horas: 16, grupo: base }
  - { nome: F4 · Baixa automática, desc: "Status atualizado pelo retorno do banco.", horas: 16, grupo: integracao, badge: Provisório }
  - { nome: Testes, QA e homologação, desc: "Validação com o financeiro.", horas: 24, grupo: qualidade }
```

## Riscos de prazo

- **F4 — Baixa automática.** Depende do arquivo de retorno do banco; atraso no contrato empurra a fase 3.
