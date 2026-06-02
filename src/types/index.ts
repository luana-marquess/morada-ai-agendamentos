export interface Agendamento {
  agendamentoId: string;
  corretorId: string;
  imovelId: string;
  inicio: string;
  fim: string;
  status: "confirmado";
}

export interface CriarAgendamentoInput {
  corretorId: string;
  imovelId: string;
  inicio: string;
  duracaoMinutos: number;
}

export interface ConflictResponse {
  status: "conflito";
  motivo: string;
  sugestoes: string[];
}
