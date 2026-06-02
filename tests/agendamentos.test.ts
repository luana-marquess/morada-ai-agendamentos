import request from "supertest";
import app from "../src/app";
import { clear } from "../src/services/store";

beforeEach(() => {
  clear();
});

describe("POST /api/agendamentos", () => {

  it("deve criar um agendamento válido e retornar 201", async () => {
    const res = await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "2026-06-10T14:00:00-03:00",
      duracaoMinutos: 60,
    });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("confirmado");
    expect(res.body.agendamentoId).toBeDefined();
  });

  it("deve permitir agendamento consecutivo no MESMO imóvel sem buffer", async () => {
    await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "2026-06-10T14:00:00-03:00",
      duracaoMinutos: 60,
    });
    const res = await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "2026-06-10T15:00:00-03:00",
      duracaoMinutos: 60,
    });
    expect(res.status).toBe(201);
  });

  it("deve permitir agendamento com buffer de 30min entre imóveis diferentes", async () => {
    await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-001",
      inicio: "2026-06-10T14:00:00-03:00",
      duracaoMinutos: 60,
    });
    const res = await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-002",
      inicio: "2026-06-10T15:30:00-03:00",
      duracaoMinutos: 60,
    });
    expect(res.status).toBe(201);
  });

  it("deve aceitar agendamento no limite do dia: 18:30 com 30min", async () => {
    const res = await request(app).post("/api/agendamentos").send({
      corretorId: "c-200",
      imovelId: "im-999",
      inicio: "2026-06-10T18:30:00-03:00",
      duracaoMinutos: 30,
    });
    expect(res.status).toBe(201);
  });

  it("deve retornar 400 para corretorId ausente", async () => {
    const res = await request(app).post("/api/agendamentos").send({
      imovelId: "im-553",
      inicio: "2026-06-10T14:00:00-03:00",
      duracaoMinutos: 60,
    });
    expect(res.status).toBe(400);
  });

  it("deve retornar 400 para imovelId ausente", async () => {
    const res = await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      inicio: "2026-06-10T14:00:00-03:00",
      duracaoMinutos: 60,
    });
    expect(res.status).toBe(400);
  });

  it("deve retornar 400 para data inválida", async () => {
    const res = await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "10/06/2026 14:00",
      duracaoMinutos: 60,
    });
    expect(res.status).toBe(400);
  });

  it("deve retornar 400 para duracaoMinutos fora do permitido (45)", async () => {
    const res = await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "2026-06-10T14:00:00-03:00",
      duracaoMinutos: 45,
    });
    expect(res.status).toBe(400);
  });

  it("deve retornar 400 se terminar após 19:00", async () => {
    const res = await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "2026-06-10T18:30:00-03:00",
      duracaoMinutos: 60,
    });
    expect(res.status).toBe(400);
  });

  it("deve retornar 400 para horário antes das 08:00", async () => {
    const res = await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "2026-06-10T07:00:00-03:00",
      duracaoMinutos: 60,
    });
    expect(res.status).toBe(400);
  });

  it("deve retornar 409 para conflito de horário direto", async () => {
    await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "2026-06-10T14:00:00-03:00",
      duracaoMinutos: 60,
    });
    const res = await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "2026-06-10T14:30:00-03:00",
      duracaoMinutos: 60,
    });
    expect(res.status).toBe(409);
    expect(res.body.status).toBe("conflito");
    expect(Array.isArray(res.body.sugestoes)).toBe(true);
  });

  it("deve retornar 409 por falta de buffer entre imóveis diferentes", async () => {
    await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-001",
      inicio: "2026-06-10T14:00:00-03:00",
      duracaoMinutos: 60,
    });
    const res = await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-002",
      inicio: "2026-06-10T15:00:00-03:00",
      duracaoMinutos: 60,
    });
    expect(res.status).toBe(409);
    expect(res.body.motivo).toContain("deslocamento");
  });
});

describe("GET /api/agendamentos", () => {

  it("deve listar agendamentos em ordem cronológica", async () => {
    await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "2026-06-10T16:00:00-03:00",
      duracaoMinutos: 60,
    });
    await request(app).post("/api/agendamentos").send({
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "2026-06-10T09:00:00-03:00",
      duracaoMinutos: 60,
    });
    const res = await request(app).get("/api/agendamentos?corretorId=c-101&data=2026-06-10");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    expect(res.body[0].inicio < res.body[1].inicio).toBe(true);
  });

  it("deve retornar lista vazia se não houver agendamentos", async () => {
    const res = await request(app).get("/api/agendamentos?corretorId=c-999&data=2026-06-10");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("deve retornar 400 se corretorId estiver ausente", async () => {
    const res = await request(app).get("/api/agendamentos?data=2026-06-10");
    expect(res.status).toBe(400);
  });

  it("deve retornar 400 se data estiver ausente", async () => {
    const res = await request(app).get("/api/agendamentos?corretorId=c-101");
    expect(res.status).toBe(400);
  });

  it("deve retornar 400 para data inválida", async () => {
    const res = await request(app).get("/api/agendamentos?corretorId=c-101&data=nao-e-data");
    expect(res.status).toBe(400);
  });
});
