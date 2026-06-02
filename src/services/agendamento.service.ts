import { DateTime } from "luxon";
import { Agendamento, CriarAgendamentoInput } from "../types";
import { getAll, save } from "./store";
import { calcularFim } from "../validators/agendamento.validator";

const TIMEZONE = "America/Sao_Paulo";
const BUFFER_DESLOCAMENTO = 30;
const HORA_INICIO_DIA = 8;
const HORA_FIM_DIA = 19;

let contador = 1;

function gerarId(): string {
  return `ag-${String(contador++).padStart(3, "0")}`;
}

function hasSobreposicao(
  inicio1: DateTime,
  fim1: DateTime,
  inicio2: DateTime,
  fim2: DateTime
): boolean {
  return inicio1 < fim2 && fim1 > inicio2;
}

export function verificarConflito(
  corretorId: string,
  novoInicio: DateTime,
  novoFim: DateTime,
  novoImovelId: string
): { conflito: boolean; motivo: string } {
  const todos = getAll().filter((a) => a.corretorId === corretorId);

  for (const existente of todos) {
    const exInicio = DateTime.fromISO(existente.inicio, { zone: TIMEZONE });
    const exFim = DateTime.fromISO(existente.fim, { zone: TIMEZONE });

    if (hasSobreposicao(novoInicio, novoFim, exInicio, exFim)) {
      return { conflito: true, motivo: "Corretor já possui agendamento neste horário." };
    }

    if (existente.imovelId !== novoImovelId) {
      if (novoInicio >= exFim && novoInicio < exFim.plus({ minutes: BUFFER_DESLOCAMENTO })) {
        return {
          conflito: true,
          motivo: "Corretor indisponível devido ao tempo de deslocamento necessário",
        };
      }
      if (novoFim > exInicio.minus({ minutes: BUFFER_DESLOCAMENTO }) && novoFim <= exInicio) {
        return {
          conflito: true,
          motivo: "Corretor indisponível devido ao tempo de deslocamento necessário",
        };
      }
    }
  }

  return { conflito: false, motivo: "" };
}

export function turnoDoHorario(dt: DateTime): "manha" | "tarde" {
  return dt.hour < 13 ? "manha" : "tarde";
}

export function gerarSugestoes(
  corretorId: string,
  diaBase: DateTime,
  duracaoMinutos: number,
  imovelId: string,
  turnoOriginal: "manha" | "tarde"
): string[] {
  const sugestoes: string[] = [];

  const turnoManha = { inicio: HORA_INICIO_DIA, fim: 13 };
  const turnoTarde = { inicio: 13, fim: HORA_FIM_DIA };

  const turnoPrincipal = turnoOriginal === "manha" ? turnoManha : turnoTarde;
  const turnoSecundario = turnoOriginal === "manha" ? turnoTarde : turnoManha;

  const candidatos: DateTime[] = [];

  for (const turno of [turnoPrincipal, turnoSecundario]) {
    let cursor = diaBase.set({ hour: turno.inicio, minute: 0, second: 0, millisecond: 0 });
    const fimTurno = diaBase.set({ hour: turno.fim, minute: 0, second: 0, millisecond: 0 });
    while (cursor < fimTurno) {
      candidatos.push(cursor);
      cursor = cursor.plus({ minutes: 30 });
    }
  }

  for (const candidato of candidatos) {
    if (sugestoes.length >= 3) break;
    const fim = candidato.plus({ minutes: duracaoMinutos });
    const limiteFim = diaBase.set({ hour: HORA_FIM_DIA, minute: 0, second: 0, millisecond: 0 });
    if (fim > limiteFim) continue;
    const { conflito } = verificarConflito(corretorId, candidato, fim, imovelId);
    if (!conflito) {
      sugestoes.push(candidato.toISO()!);
    }
  }

  return sugestoes;
}

export function criarAgendamento(input: CriarAgendamentoInput): {
  sucesso: boolean;
  agendamento?: Agendamento;
  conflito?: { motivo: string; sugestoes: string[] };
} {
  const inicio = DateTime.fromISO(input.inicio, { zone: TIMEZONE });
  const fim = calcularFim(input.inicio, input.duracaoMinutos);

  const { conflito, motivo } = verificarConflito(input.corretorId, inicio, fim, input.imovelId);

  if (conflito) {
    const turno = turnoDoHorario(inicio);
    const sugestoes = gerarSugestoes(input.corretorId, inicio, input.duracaoMinutos, input.imovelId, turno);
    return { sucesso: false, conflito: { motivo, sugestoes } };
  }

  const agendamento: Agendamento = {
    agendamentoId: gerarId(),
    corretorId: input.corretorId,
    imovelId: input.imovelId,
    inicio: inicio.toISO()!,
    fim: fim.toISO()!,
    status: "confirmado",
  };

  save(agendamento);
  return { sucesso: true, agendamento };
}

export function listarAgendamentos(corretorId: string, data: string): Agendamento[] {
  const diaInicio = DateTime.fromISO(data, { zone: TIMEZONE }).startOf("day");
  const diaFim = diaInicio.endOf("day");

  return getAll()
    .filter((a) => {
      if (a.corretorId !== corretorId) return false;
      const dt = DateTime.fromISO(a.inicio, { zone: TIMEZONE });
      return dt >= diaInicio && dt <= diaFim;
    })
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
}
