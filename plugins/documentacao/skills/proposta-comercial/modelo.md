---
tipo: proposta
kicker: Proposta comercial · Desenvolvimento
titulo: Portal do Cliente — Fase 2
subtitulo: Módulo de faturas com segunda via, histórico e baixa automática, integrado ao portal já em produção.
meta:
  Preparado para: Ana Souza — Financeiro
  Preparado por: Bruno Lima
  Data: 20 de outubro de 2026
  Base: Reunião de 14/10/2026
  Validade: 30 dias
rodape: [Portal do Cliente — Proposta Comercial, "Base: ata de 14/10/2026"]
---

## Objetivo do desenvolvimento

Hoje o cliente que precisa de segunda via de boleto abre um chamado, e o financeiro gera o documento manualmente. Isso responde por boa parte dos chamados do portal.

Esta proposta cobre o **módulo de faturas** do portal: segunda via, histórico e baixa automática. O aplicativo mobile fica fora desta fase.

## Investimento

```cards
- { rotulo: Fase 2 — faturas, valor: 112, unidade: h, destaque: true }
- { rotulo: Integração bancária, valor: 24, unidade: h }
```

Estimativas em horas de desenvolvimento (análise, backend, frontend e testes). A integração bancária é orçada à parte porque depende de contrato com o banco.

## Escopo da fase 2

| ID | Item | O que entrega | Horas |
|---|---|---|---:|
| F1 | Lista de faturas | Faturas em aberto e pagas, com filtro por período e status. | 24h (3 dias) |
| F2 | Segunda via | Geração do boleto atualizado pelo próprio cliente. | 32h (4 dias) |
| F3 | Notificações | Aviso por e-mail de fatura próxima do vencimento. | 16h (2 dias) |
| F4 | Baixa automática {{Provisório}} | Atualização do status quando o banco confirma o pagamento. | 16h (2 dias) |
| Subtotal — itens F1–F4 | | | 88h (11 dias) |

## Frentes complementares

| Frente | O que cobre | Horas |
|---|---|---:|
| Testes e QA | Casos de vencimento, juros e regressão do portal. | 16h (2 dias) |
| Homologação | Rodada com o financeiro e ajustes finos. | 8h (1 dia) |
| Subtotal — complementares | | 24h (3 dias) |
| Total — fase 2 | | 112h (14 dias) |

## Condições comerciais

| Frente | Horas | Valor |
|---|---:|---:|
| Fase 2 — faturas | 112h | R$ 16.800,00 |
| Integração bancária | 24h | R$ 3.600,00 |
| Total | 136h | R$ 20.400,00 |

Taxa de R$ 150,00 por hora. Pagamento em duas parcelas: 50% no aceite da proposta e 50% na homologação. Valores sem impostos.

## Fora do escopo

- **Aplicativo mobile** — fica para a fase 3, conforme a reunião de 14/10/2026.
- **Parcelamento de faturas** — depende de definição de política pelo financeiro.

## Pontos em aberto que afetam a estimativa

- **F4** — Formato do arquivo de retorno do banco ainda não recebido; a estimativa pode mudar.

## Próximos passos

1. Aprovação desta proposta.
2. Assinatura do contrato com o banco para a integração.
3. Início do desenvolvimento pelo item F1.
