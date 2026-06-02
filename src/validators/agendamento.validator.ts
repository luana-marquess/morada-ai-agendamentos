import { DateTime } from "luxon";
import { CriarAgendamentoInput } from "../types";

const TIMEZONE = "America/Sao_Paulo";
const HORA_INICIO = 8;
const HORA_FIM = 19;
const DURACAO_MIN = 30;
const DURACAO_MAX = 180;

export interface ValidationError {
  campo: string;
  mensagem: string;
}

export function validarInput(body: Partial<CriarAgendamentoInput>): ValidationError[] {
  const erros: ValidationError[] = [];

  if (!body.corretorId || typeof body.corretorId !== "string" || body.corretorId.trim() === "") {
    erros.push({ campo: "corretorId", mensagem: "corretorId é obrigatório e não pode ser vazio." });
  }

  if (!body.imovelId || typeof body.imovelId !== "string" || body.imovelId.trim() === "") {
    erros.push({ campo: "imovelId", mensagem: "imovelId é obrigatório e não pode ser vazio." });
  }

  if (!body.inicio) {
    erros.push({ campo: "inicio", mensagem: "inicio é obrigatório." });
  } else {
    const dt = DateTime.fromISO(body.inicio, { zone: TIMEZONE });
    if (!dt.isValid) {
      erros.push({ campo: "inicio", mensagem: "inicio deve ser uma data/hora válida no formato ISO 8601." });
    } else {
      const hora = dt.hour;
      const minuto = dt.minute;
      if (hora < HORA_INICIO || hora >= HORA_FIM) {
        erros.push({ campo: "inicio", mensagem: "O horário de início deve ser entre 08:00 e 18:30 (horário de Brasília)." });
      }
      if (minuto % 30 !== 0) {
        erros.push({ campo: "inicio", mensagem: "O início deve estar em intervalos de 30 minutos (ex: 08:00, 08:30, 09:00)." });
      }
    }
  }

  if (body.duracaoMinutos === undefined || body.duracaoMinutos === null) {
    erros.push({ campo: "duracaoMinutos", mensagem: "duracaoMinutos é obrigatório." });
  } else if (
    typeof body.duracaoMinutos !== "number" ||
    body.duracaoMinutos < DURACAO_MIN ||
    body.duracaoMinutos > DURACAO_MAX ||
    body.duracaoMinutos % 30 !== 0
  ) {
    erros.push({
      campo: "duracaoMinutos",
      mensagem: "duracaoMinutos deve ser um múltiplo de 30 entre 30 e 180.",
    });
  }

  return erros;
}

export function calcularFim(inicio: string, duracaoMinutos: number): DateTime {
  const dt = DateTime.fromISO(inicio, { zone: TIMEZONE });
  return dt.plus({ minutes: duracaoMinutos });
}

export function validarJanelaAtendimento(inicio: string, duracaoMinutos: number): ValidationError[] {
  const erros: ValidationError[] = [];
  const dtInicio = DateTime.fromISO(inicio, { zone: TIMEZONE });
  const dtFim = calcularFim(inicio, duracaoMinutos);

  const limiteInicio = dtInicio.set({ hour: HORA_INICIO, minute: 0, second: 0, millisecond: 0 });
  const limiteFim = dtInicio.set({ hour: HORA_FIM, minute: 0, second: 0, millisecond: 0 });

  if (dtInicio < limiteInicio) {
    erros.push({ campo: "inicio", mensagem: "O agendamento não pode começar antes das 08:00." });
  }
  if (dtFim > limiteFim) {
    erros.push({ campo: "duracaoMinutos", mensagem: "O agendamento não pode terminar após as 19:00." });
  }

  return erros;
}
