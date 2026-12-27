# BoraLah

PWA para decidir onde comer, com foco em lugares com espaço kids. Catálogo de restaurantes, filtros, sorteio ("Decide pra mim") e registro de visitas com notas.

**Stack:** Vite + React + TypeScript, Tailwind e componentes no padrão shadcn/ui, Supabase (banco, login e fotos), publicado no GitHub Pages.

## Rodar no computador

```bash
npm install
npm run dev
```

Sem configurar nada, o app abre em **modo demonstração**: usa dados fictícios salvos só no navegador e qualquer pessoa pode editar. Serve para testar a interface antes de ligar o banco.

## Testes

```bash
npm test                              # tudo
npx playwright test flows             # só um arquivo
npx playwright test --project regras  # só as regras
```

Usam o Google Chrome instalado no computador e nunca tocam no banco real. São três grupos:

- **regras** (`e2e/rules.spec.ts`): horários, filtros, médias e datas, sem abrir navegador.
- **celular** (`flows`, `app`, `theme`, `update`, `viewport`): as telas no modo demonstração.
- **supabase** (`e2e/supabase.spec.ts`): login, permissões e gravação, com um servidor simulado (`e2e/fake-supabase.ts`). As regras de segurança do banco (`schema.sql`) não são testadas.

Rodam em cada pull request e de novo antes de publicar; se algum falhar, nada vai ao ar. Os testes procuram textos e rótulos, não classes ou cores, para o visual poder mudar. As exceções são `viewport.spec.ts`, `theme.spec.ts` e o teste da foto no topo em `app.spec.ts`, que protegem ajustes visuais feitos de propósito.

`test.fail` marca uma falha conhecida do app: quando ela for corrigida, o teste avisa para trocar por `test`.

## Ligar o Supabase

Os nomes dos menus do painel do Supabase podem ter mudado; se algo não bater, confira a documentação deles.

1. Crie um projeto em [supabase.com](https://supabase.com) (plano grátis).
2. No **SQL Editor**, cole e rode o arquivo [`supabase/schema.sql`](supabase/schema.sql). Ele cria as tabelas, as regras de segurança e o bucket de fotos.
3. Em **Authentication**, desative novos cadastros públicos (sign ups), para ninguém além de você conseguir criar conta. Depois convide ou crie o seu usuário com o seu e-mail.
4. Em **Authentication > URL Configuration**, adicione `https://www.neybarao.com/boralah/` (e `http://localhost:5173/boralah/` para testar localmente) nas URLs de redirecionamento.
5. Pegue o seu user id em **Authentication > Users** e rode no SQL Editor:
   ```sql
   insert into public.admins (user_id) values ('SEU-USER-ID');
   ```
6. A URL e a chave pública do projeto ficam em `.env.production` (já preenchido). Para usar o banco real rodando no computador, copie esse arquivo para `.env.local`; sem isso, o `npm run dev` abre em modo demonstração.

## Publicar no GitHub Pages

1. Em **Settings > Pages** do repositório, escolha **Source: GitHub Actions**.
2. Cada push na `main` publica em `https://www.neybarao.com/boralah/` (o domínio próprio do seu GitHub Pages; o endereço `neybarao.github.io/boralah/` redireciona para ele).

A chave em `.env.production` é a pública (publishable), feita para ficar no navegador. Nunca coloque a chave secreta (secret/service_role) no repositório. Quem protege os dados são as regras de segurança do `schema.sql`: leitura aberta, escrita só para quem está na tabela `admins`.

## Pausa do plano grátis

O Supabase pausa projetos grátis com pouca atividade em 7 dias. O workflow `keepalive.yml` faz uma consulta leve a cada 3 dias para evitar isso. O GitHub pode desativar tarefas agendadas em repositórios sem atividade por muito tempo; se a pausa acontecer, reative o projeto no painel do Supabase (os dados não se perdem) e rode o workflow de novo.

## Estrutura

```
src/
  lib/data.ts       acesso ao banco (Supabase ou modo demonstração)
  lib/store.tsx     estado global: lugares, visitas, filtros, admin
  lib/utils.ts      filtros, datas, redução de fotos antes do envio
  components/ui/    componentes no padrão shadcn/ui
  pages/            telas: início, sorteio, lugar, visita, cadastro, login
e2e/               testes de regressão
supabase/schema.sql banco, regras de segurança e bucket de fotos
```
