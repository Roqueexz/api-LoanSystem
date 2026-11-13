import * as webpush from 'web-push';
import type { Request, Response } from 'express';
import { DatabaseModel } from '../model/DatabaseModel.js';
import logger from './Logger.js';

const db = new DatabaseModel().pool;
const configurado = Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
if (configurado) webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@loansystem.local', process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);

export class PushService {
  static chave(_req: Request, res: Response) { res.json({ chave: configurado ? process.env.VAPID_PUBLIC_KEY : null }); }
  static async inscrever(req: Request, res: Response): Promise<void> {
    const { inscricao, horario } = req.body ?? {};
    if (!configurado) { res.status(503).json({ mensagem: 'Notificações ainda não configuradas no servidor.' }); return; }
    let endpointValido = false;
    try { const url = new URL(inscricao?.endpoint); endpointValido = url.protocol === 'https:' && ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'].includes(url.hostname) && !url.username && !url.password && !url.port; } catch { /* URL inválida */ }
    if (!endpointValido || typeof inscricao.keys?.p256dh !== 'string' || typeof inscricao.keys?.auth !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(horario)) { res.status(400).json({ mensagem: 'Inscrição ou horário inválido.' }); return; }
    try {
      await db.query(`INSERT INTO push_inscricao (id_usuario, endpoint, inscricao, horario) VALUES ($1,$2,$3::jsonb,$4)
        ON CONFLICT (endpoint) DO UPDATE SET id_usuario=EXCLUDED.id_usuario, inscricao=EXCLUDED.inscricao, horario=EXCLUDED.horario`, [(req as any).usuario.id, inscricao.endpoint, JSON.stringify(inscricao), horario]);
      res.status(200).json({ mensagem: 'Notificações ativadas.' });
    } catch (error) { logger.error({ error }, '[Push] Falha ao inscrever'); res.status(500).json({ mensagem: 'Não foi possível ativar as notificações.' }); }
  }
  static async desinscrever(req: Request, res: Response): Promise<void> {
    try { await db.query('DELETE FROM push_inscricao WHERE id_usuario=$1 AND endpoint=$2', [(req as any).usuario.id, req.body?.endpoint]); res.status(204).end(); }
    catch (error) { logger.error({ error }, '[Push] Falha ao desativar'); res.status(500).end(); }
  }
  static iniciar() {
    if (!configurado) { logger.warn('[Push] Chaves VAPID ausentes; envio desativado.'); return; }
    let executando = false;
    const executar = async () => {
      if (executando) return;
      executando = true;
      try {
        const subs = await db.query(`SELECT * FROM push_inscricao WHERE (ultima_data IS NULL OR ultima_data < (NOW() AT TIME ZONE 'America/Sao_Paulo')::date) AND horario <= (NOW() AT TIME ZONE 'America/Sao_Paulo')::time`);
        for (const sub of subs.rows) {
          const pendentes = await db.query(`SELECT count(*)::int AS total FROM parcela p JOIN emprestimo e ON e.id_emprestimo=p.id_emprestimo WHERE e.id_usuario=$1 AND e.status_emprestimo=TRUE AND p.data_pagamento IS NULL AND p.data_vencimento <= (NOW() AT TIME ZONE 'America/Sao_Paulo')::date + 1`, [sub.id_usuario]);
          if (!pendentes.rows[0].total) continue;
          try {
            await webpush.sendNotification(sub.inscricao, JSON.stringify({ title: 'LoanSystem', body: 'Você tem recebimentos próximos ou em atraso. Abra o aplicativo para conferir.', url: '/calendario' }));
            await db.query("UPDATE push_inscricao SET ultima_data=(NOW() AT TIME ZONE 'America/Sao_Paulo')::date WHERE id=$1", [sub.id]);
          } catch (error: any) { if (error.statusCode === 404 || error.statusCode === 410) await db.query('DELETE FROM push_inscricao WHERE id=$1', [sub.id]); else logger.error({ error: error.message }, '[Push] Falha no envio'); }
        }
      } catch (error) { logger.error({ error }, '[Push] Falha ao processar avisos'); }
      finally { executando = false; }
    };
    void executar(); setInterval(() => void executar(), 60_000).unref();
  }
}
