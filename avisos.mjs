// Manda o aviso por e-mail (Gmail com senha de app) para jelde@timebeloni.com.
// Decisão do Jelde (20/10/2026): e-mail; WhatsApp e Telegram desligados.
// Desde 11/12/2026 as quedas também vão ao webhook do Cromático (fim deste arquivo).
import { spawnSync } from 'node:child_process';

const DESTINO = 'jelde@timebeloni.com';

export function canaisConfigurados(env = process.env) {
  return env.GMAIL_USUARIO && env.GMAIL_SENHA_APP ? ['E-mail'] : [];
}

export async function enviarAviso(mensagem, env = process.env) {
  if (env.SIMULAR === '1') {
    console.log('[simulação]', mensagem.join(' — '));
    return;
  }
  if (!canaisConfigurados(env).length) throw new Error('GMAIL_USUARIO e GMAIL_SENHA_APP faltam no cofre do GitHub');
  enviarEmail(mensagem, env);
}

// O runner do GitHub já tem Python; o smtplib evita instalar pacote no Node.
function enviarEmail([titulo, detalhe], env) {
  const script = `
import os, smtplib
from email.mime.text import MIMEText
from email.utils import formataddr
msg = MIMEText(os.environ['CORPO'], 'plain', 'utf-8')
msg['Subject'] = os.environ['ASSUNTO']
msg['From'] = formataddr(('Vigia BePro', os.environ['GMAIL_USUARIO']))
msg['To'] = os.environ['DESTINO']
with smtplib.SMTP_SSL('smtp.gmail.com', 465, timeout=30) as s:
    s.login(os.environ['GMAIL_USUARIO'], os.environ['GMAIL_SENHA_APP'])
    s.sendmail(os.environ['GMAIL_USUARIO'], [os.environ['DESTINO']], msg.as_string())
`;
  const r = spawnSync('python3', ['-c', script], {
    env: { ...env, DESTINO, ASSUNTO: `Vigia BePro: ${titulo}`, CORPO: `${titulo}\n\n${detalhe}\n\nMensagem automática do vigia das plataformas.` },
    encoding: 'utf8',
    timeout: 45_000,
  });
  if (r.status !== 0) throw new Error(`E-mail não saiu: ${(r.stderr || r.error?.message || '').trim().split('\n').pop()}`);
}

// ---------------------------------------------------------------------------
// Webhook do Cromático (11/12/2026, pedido claude-vigia-quedas-2026-12-11):
// avisos de queda, volta e "continua fora" também vão para o Cromático, que avisa o Jelde.
// URL e chave ficam no cofre do GitHub (CROMATICO_WEBHOOK_URL e CROMATICO_WEBHOOK_TOKEN).

export function dataHora(ms) {
  const f = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  return `${f.format(ms)} (horário de Brasília)`;
}

// itens: [{ nome, url, status: 'caiu' | 'voltou' | 'continua fora', erro?, desde }]
export function montarCorpoCromatico(itens, agora) {
  const linhas = itens.map((i) =>
    [
      i.nome,
      `url: ${i.url}`,
      `status: ${i.status}`,
      i.erro ? `erro: ${i.erro}` : null,
      i.status === 'voltou'
        ? `ficou fora desde ${dataHora(i.desde)}, voltou em ${dataHora(agora)}`
        : `fora desde ${dataHora(i.desde)}`,
    ].filter(Boolean).join(' | '),
  );
  return {
    tipo: 'queda',
    id: `vigia-${new Date(agora).toISOString()}`,
    mensagem: `Vigia BePro (${itens.length} ${itens.length === 1 ? 'alvo' : 'alvos'}):\n${linhas.join('\n')}`,
  };
}

export async function enviarCromatico(corpo, env = process.env) {
  if (env.SIMULAR === '1') {
    console.log('[simulação Cromático]', JSON.stringify(corpo));
    return;
  }
  const url = env.CROMATICO_WEBHOOK_URL?.trim();
  const token = env.CROMATICO_WEBHOOK_TOKEN?.trim();
  if (!url || !token) throw new Error('CROMATICO_WEBHOOK_URL ou CROMATICO_WEBHOOK_TOKEN faltam no cofre do GitHub');
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(30_000),
  });
  await r.body?.cancel();
  if (!r.ok) throw new Error(`Webhook do Cromático respondeu ${r.status}`);
}
