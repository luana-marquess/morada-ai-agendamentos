# Morada.ai - API de Agenda de Visitas Inteligente

API RESTful para agendamento de visitas a imóveis, integrada à assistente virtual MIA.
Desafio Técnico — Suporte N2.


## Como rodar localmente

Pré-requisitos: Node.js v18+

git clone https://github.com/luana-marquess/morada-ai-agendamentos.git
cd morada-ai-agendamentos
npm install
npm run dev

API disponível em http://localhost:3000


## Testes

npm test

17 testes cobrindo: criação com sucesso, conflito de horário, conflito de deslocamento, validações de payload e listagem cronológica.


## Endpoints

POST /api/agendamentos

{
  "corretorId": "c-101",
  "imovelId": "im-553",
  "inicio": "2026-06-10T14:00:00-03:00",
  "duracaoMinutos": 60
}

GET /api/agendamentos?corretorId=c-101&data=2026-06-10


## Arquitetura

- Runtime: Node.js + TypeScript
- Framework: Express
- Datas: Luxon com timezone America/Sao_Paulo
- Testes: Jest + Supertest
- Persistência: em memória, conforme requisito

src/
├── index.ts
├── app.ts
├── routes/agendamentos.route.ts
├── services/agendamento.service.ts
├── services/store.ts
├── validators/agendamento.validator.ts
└── types/index.ts
tests/
└── agendamentos.test.ts


## Algoritmo de sugestões

Quando há conflito, a API varre slots de 30 em 30 minutos a partir do horário solicitado, priorizando o mesmo turno. Só busca no turno oposto se não encontrar 3 sugestões válidas. Todas respeitam a janela 08:00–19:00 e o buffer de deslocamento.


## Decisões técnicas

Luxon foi escolhido porque o JavaScript nativo não lida bem com timezones nomeados. Com America/Sao_Paulo a conversão é correta independente do offset enviado (-03:00 ou -02:00 no horário de verão).

A detecção de sobreposição usa inicio1 < fim2 && fim1 > inicio2 — extremos iguais não configuram conflito, permitindo encaixe imediato entre visitas no mesmo imóvel.

A validação rejeita quando o fim calculado (início + duração) ultrapassa 19:00, não o início. Isso permite 18:30 + 30min = 19:00 como válido.

O filtro por dia no GET usa startOf e endOf no timezone de Brasília para evitar classificação errada ao comparar com UTC.
