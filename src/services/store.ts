import { Agendamento } from "../types";

const agendamentos: Agendamento[] = [];

export function getAll(): Agendamento[] {
  return agendamentos;
}

export function getByCorretorEDia(corretorId: string, data: string): Agendamento[] {
  return agendamentos
    .filter((a) => {
      return a.corretorId === corretorId && a.inicio.startsWith(data);
    })
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
}

export function save(agendamento: Agendamento): void {
  agendamentos.push(agendamento);
}

export function clear(): void {
  agendamentos.length = 0;
}
