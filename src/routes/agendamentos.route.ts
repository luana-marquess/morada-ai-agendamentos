import { Router, Request, Response } from "express";
import { validarInput, validarJanelaAtendimento } from "../validators/agendamento.validator";
import { criarAgendamento, listarAgendamentos } from "../services/agendamento.service";
import { DateTime } from "luxon";

const router = Router();

router.post("/", (req: Request, res: Response) => {
  const body = req.body;

  const erros = validarInput(body);
  if (erros.length > 0) {
    return res.status(400).json({ status: "erro", erros });
  }

  const errosJanela = validarJanelaAtendimento(body.inicio, body.duracaoMinutos);
  if (errosJanela.length > 0) {
    return res.status(400).json({ status: "erro", erros: errosJanela });
  }

  const resultado = criarAgendamento({
    corretorId: body.corretorId.trim(),
    imovelId: body.imovelId.trim(),
    inicio: body.inicio,
    duracaoMinutos: body.duracaoMinutos,
  });

  if (!resultado.sucesso) {
    return res.status(409).json({
      status: "conflito",
      motivo: resultado.conflito!.motivo,
      sugestoes: resultado.conflito!.sugestoes,
    });
  }

  return res.status(201).json(resultado.agendamento);
});

router.get("/", (req: Request, res: Response) => {
  const { corretorId, data } = req.query;

  if (!corretorId || typeof corretorId !== "string" || corretorId.trim() === "") {
    return res.status(400).json({ status: "erro", mensagem: "corretorId é obrigatório." });
  }

  if (!data || typeof data !== "string") {
    return res.status(400).json({ status: "erro", mensagem: "data é obrigatória no formato YYYY-MM-DD." });
  }

  const dt = DateTime.fromISO(data, { zone: "America/Sao_Paulo" });
  if (!dt.isValid) {
    return res.status(400).json({ status: "erro", mensagem: "data inválida. Use o formato YYYY-MM-DD." });
  }

  const lista = listarAgendamentos(corretorId.trim(), data);
  return res.status(200).json(lista);
});

export default router;
