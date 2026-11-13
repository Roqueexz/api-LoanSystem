import type { Request, Response } from 'express';
import { DatabaseModel } from '../model/DatabaseModel.js';
import logger from '../services/Logger.js';

const database = new DatabaseModel().pool;

export default class AgendaController {
  static async listar(req: Request, res: Response): Promise<void> {
    try {
      const resultado = await database.query(`
        SELECT p.id_parcela, p.id_emprestimo, e.id_cliente, c.nome, c.sobrenome,
          p.numero_parcela, p.valor_esperado::numeric AS valor,
          to_char(p.data_vencimento, 'YYYY-MM-DD') AS vencimento
        FROM parcela p JOIN emprestimo e ON e.id_emprestimo = p.id_emprestimo
        JOIN cliente c ON c.id_cliente = e.id_cliente AND c.id_usuario = e.id_usuario
        WHERE e.id_usuario = $1 AND e.status_emprestimo = TRUE AND p.data_pagamento IS NULL
        ORDER BY p.data_vencimento, p.id_parcela`, [(req as any).usuario.id]);
      res.json(resultado.rows);
    } catch (error) {
      logger.error({ error }, '[Agenda] Erro ao carregar parcelas');
      res.status(500).json({ mensagem: 'Não foi possível carregar os recebimentos.' });
    }
  }
}
