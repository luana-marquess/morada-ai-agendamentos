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
  const limiteFim = diaBase.set({ hour: HORA_FIM_DIA, minute: 0, second: 0, millisecond: 0 });
  const limiteInicio = diaBase.set({ hour: HORA_INICIO_DIA, minute: 0, second: 0, millisecond: 0 });

  // Normaliza o cursor para o slot de 30min mais próximo a partir do horário pedido
  const minutoNormalizado = diaBase.minute < 30 ? 0 : 30;
  let cursorTurno = diaBase.set({ minute: minutoNormalizado, second: 0, millisecond: 0 });

  // Garante que o cursor não saia do início do dia
  if (cursorTurno < limiteInicio) cursorTurno = limiteInicio;

  // Fim do turno atual
  const fimTurnoAtual = turnoOriginal === "manha"
    ? diaBase.set({ hour: 13, minute: 0, second: 0, millisecond: 0 })
    : limiteFim;

  // 1ª passagem: a partir do horário pedido até o fim do turno
  let cursor = cursorTurno;
  while (cursor < fimTurnoAtual && sugestoes.length < 3) {
    const fim = cursor.plus({ minutes: duracaoMinutos });
    if (fim <= limiteFim) {
      const { conflito } = verificarConflito(corretorId, cursor, fim, imovelId);
      if (!conflito) sugestoes.push(cursor.toISO()!);
    }
    cursor = cursor.plus({ minutes: 30 });
  }

  // 2ª passagem: início do turno até o horário pedido (slots anteriores do mesmo turno)
  if (sugestoes.length < 3) {
    const inicioTurno = turnoOriginal === "manha"
      ? limiteInicio
      : diaBase.set({ hour: 13, minute: 0, second: 0, millisecond: 0 });

    cursor = inicioTurno;
    while (cursor < cursorTurno && sugestoes.length < 3) {
      const fim = cursor.plus({ minutes: duracaoMinutos });
      if (fim <= limiteFim) {
        const { conflito } = verificarConflito(corretorId, cursor, fim, imovelId);
        if (!conflito) sugestoes.push(cursor.toISO()!);
      }
      cursor = cursor.plus({ minutes: 30 });
    }
  }

  // 3ª passagem: turno oposto se ainda precisar de sugestões
  if (sugestoes.length < 3) {
    const inicioTurnoOposto = turnoOriginal === "manha"
      ? diaBase.set({ hour: 13, minute: 0, second: 0, millisecond: 0 })
      : limiteInicio;
    const fimTurnoOposto = turnoOriginal === "manha"
      ? limiteFim
      : diaBase.set({ hour: 13, minute: 0, second: 0, millisecond: 0 });

    cursor = inicioTurnoOposto;
    while (cursor < fimTurnoOposto && sugestoes.length < 3) {
      const fim = cursor.plus({ minutes: duracaoMinutos });
      if (fim <= limiteFim) {
        const { conflito } = verificarConflito(corretorId, cursor, fim, imovelId);
        if (!conflito) sugestoes.push(cursor.toISO()!);
      }
      cursor = cursor.plus({ minutes: 30 });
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
