# Vigia BePro

Confere a cada 5 minutos se as plataformas estão no ar e avisa por e-mail (jelde@timebeloni.com) e no webhook do Cromático quando alguma cai ou volta.

Religado em 11/12/2026 a pedido do Cromático (pedido `claude-vigia-quedas-2026-12-11`, aprovado pelo Jelde): o Cromático recebe os alertas e avisa o Jelde. Estava desligado desde 02/12/2026.

## O que ele faz

- **Confere 11 pontos:** loja BePro, site jeldebeloni.com.br, Manychato, Termos (termos.belonistore.com.br), site da loja física (loja.belonistore.com.br), Seminovos (loja.belonistore.com.br/login), Atendimento, Compras, feed do catálogo Meta e os dois bancos (Supabase "BeloniStore: loja física e empresas" e "Jelde: marketing e automações"). A lista fica em `sites.json`.
- **Webhook do Cromático (11/12/2026):** queda, volta e "continua fora" saem num POST `{"tipo":"queda","id","mensagem"}` com cada alvo (nome, url, status, erro, desde quando em horário de Brasília). Segredos `CROMATICO_WEBHOOK_URL` e `CROMATICO_WEBHOOK_TOKEN`. Se o POST falhar, a rodada fica vermelha e ele tenta de novo nas próximas (até 3 vezes). Os avisos do Manychato, do Compras e do backup do Mac continuam só no e-mail.
- **Confirma antes de avisar:** só avisa se a queda se repetir 30 segundos depois.
- **Diz de quem é a culpa:** lê a página de status da Vercel, do Supabase ou da Nuvemshop. Também diz quando foi a última publicação.
- **Avisa só o que mudou:** quando cai, quando volta e um lembrete a cada 3 h se continuar fora.
- **Sem e-mail diário** (24/11/2026): só manda e-mail quando algo cai, volta ou continua fora. Se o vigia parar, o GitHub manda o e-mail de erro.
- **Backup do Mac (19/11/2026):** lê o `backup-mac.json` do ramo `batimento-mac`, que o Mac grava a cada 12 h (só horários e estados). Se passar de 48 h sem sinal ou sem cópia completa do cofre, avisa; lembra a cada 24 h e avisa quando volta. Código em `backup-mac.mjs`, teste em `backup-mac.test.mjs` (`node --test`).
- **E-mail (20/10/2026) + webhook do Cromático (11/12/2026):** o e-mail sai do Gmail jeldepessoal@gmail.com para jelde@timebeloni.com. Se o e-mail falhar, a rodada falha e o GitHub manda o e-mail de erro dele.

## Botão de voltar versão

No GitHub (site ou app do celular): **Actions → Voltar versão → Run workflow**. Escolha a plataforma e a ação.

- **Voltar para a versão anterior:** coloca no ar a publicação anterior. Enquanto isso, publicações novas não entram no ar sozinhas.
- **Desfazer a volta:** põe de novo no ar a versão mais nova e religa a publicação automática.

Serve só para as plataformas da Vercel. Não resolve quando a culpa é do fornecedor.

## Cofre do GitHub (Settings → Secrets and variables → Actions)

| Nome | Tipo | O que é |
|---|---|---|
| `GMAIL_USUARIO` | segredo | Conta que envia (jeldepessoal@gmail.com) |
| `GMAIL_SENHA_APP` | segredo | Senha de app dessa conta (a mesma do bepro-relatorios) |
| `VERCEL_TOKEN` | segredo | Token da Vercel com acesso ao time jelde-centralizador |
| `VERCEL_TEAM_ID` | variável | `team_…` do time jelde-centralizador |

## Testar sem enviar

```
SIMULAR=1 node vigia.mjs
```

## Como ele roda a cada 5 minutos

Desde 11/12/2026 a tarefa `vigia-bepro` do `pg_cron` roda a cada 5 min (`*/5 * * * *`); antes era a cada 15. Desde 16/11/2026 cada rodada confere tudo uma vez e termina (~1 min). Quem acorda o Vigia é o `pg_cron` do banco do Manychato (tarefa `vigia-bepro`), que a cada 15 min chama o despertador da Vercel (`processos-br`, `/api/disparar/vigia`, chave `VIGIA_SECRET`). O agendamento do próprio GitHub (minutos 7, 22, 37 e 52) fica de reserva, porque ele atrasa e pula disparos (09 a 16/11: só 26 de 168). Antes disso, cada rodada ficava ~5h40 em ciclo; ver `docs/planos/2026-11-16-rodadas-curtas.md`.

Para parar de vez: Actions → Vigia → "Disable workflow" e, no Supabase do Manychato, `select cron.unschedule('vigia-bepro');`.

Este repositório é público para o GitHub Actions rodar de graça e sem limite de minutos. Senhas e tokens ficam só no cofre e nunca vão para os arquivos.
