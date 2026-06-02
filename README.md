# 🏠 Morada.ai — API de Agenda de Visitas Inteligente

API RESTful para agendamento de visitas a imóveis, integrada à assistente virtual MIA.
Desenvolvida como parte do **Desafio Técnico — Suporte N2** da Morada.ai.

---

## 🚀 Como rodar localmente

### Pré-requisitos
- Node.js v18+ (LTS recomendado)
- npm (já vem com o Node.js)

### Instalação e execução

\`\`\`bash
git clone https://github.com/luana-marquess/morada-ai-agendamentos.git
cd morada-ai-agendamentos
npm install
npm run dev
\`\`\`

A API estará disponível em: http://localhost:3000

---

## 🧪 Executando os testes

\`\`\`bash
npm test
\`\`\`

---

## 📡 Endpoints

### POST /api/agendamentos

\`\`\`json
{
  "corretorId": "c-101",
  "imovelId": "im-553",
  "inicio": "2026-06-10T14:00:00-03:00",
  "duracaoMinutos": 60
}
\`\`\`

### GET /api/agendamentos?corretorId=c-101&data=2026-06-10

---

## 🏗️ Arquitetura

- **Runtime:** Node.js + TypeScript
- **Framework:** Express.js
- **Datas/Fusos:** Luxon (timezone America/Sao_Paulo)
- **Testes:** Jest + Supertest
- **Persistência:** Em memória (conforme requisito do desafio)

### Estrutura de pastas

\`\`\`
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
\`\`\`

---

## 🧠 Algoritmo de sugestões

Quando há conflito, a API percorre slots de 30 em 30 minutos dentro da janela 08:00–19:00, verificando cada candidato contra todas as regras (sobreposição + buffer de deslocamento). Prioriza o mesmo turno do horário solicitado, retornando até 3 sugestões válidas.

---

## ⚠️ Desafios de borda com datas e fusos

1. **Offset vs Timezone:** Entrada pode chegar com -03:00 ou -02:00 (horário de verão). Usar America/Sao_Paulo via Luxon garante conversão correta.
2. **Limite final do dia:** Validação acontece sobre o fim calculado, não o início.
3. **Bordas do buffer:** inicio1 < fim2 && fim1 > inicio2 — extremos iguais não são sobreposição.
4. **Filtro por dia no GET:** Usa startOf/endOf day no timezone de Brasília.
