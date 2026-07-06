# Trabalho III — Backend de Controle Financeiro Pessoal

API em **Node.js + TypeScript** para controle financeiro pessoal, organizada em camadas
(inspirada nas Aulas 09–12: DDD, casos de uso, inversão de dependência e composição da aplicação).

Cada usuário pode: criar conta e autenticar-se, cadastrar categorias, registrar receitas e
despesas, filtrar lançamentos, consultar saldo mensal e relatório por categoria, e marcar
despesas como pagas — sempre restrito aos seus próprios dados.

## Requisitos

- Node.js 20+ (usa `node:crypto`, ESM e os tipos do Express 5)

## Instalação, execução e testes

```bash
npm install        # instala as dependências

npm test           # roda TODA a suíte (unitários + integração) — comando único
npm run test:unit         # apenas testes de domínio e casos de uso
npm run test:integration  # apenas testes de rotas (HTTP)

npm run dev        # sobe a API em modo watch (tsx)
npm run build      # type-check (tsc strict) + compilação para dist/
npm start          # roda a versão compilada (dist/main/server.js)
```

Servidor sobe por padrão na porta `3000` (configurável via `PORT`).
Variáveis opcionais de autenticação: `JWT_SECRET` e `JWT_EXPIRES_IN` (default `1d`).

## Arquitetura

Organização por **módulos de negócio**, cada um com as mesmas camadas:

```text
src/
  main/                     # composição da aplicação (app, container/DI, rotas, server)
  modules/
    auth/                   # registro, login, hashing e token
    users/                  # entidade User e seu repositório
    categories/             # categorias do usuário
    transactions/           # lançamentos (receitas/despesas) + pagamento
    reports/                # saldo mensal e resumo por categoria
  shared/                   # middleware de autenticação, tipos e erros compartilhados
tests/
  unit/                     # domínio + casos de uso (com fakes em memória)
  integration/              # rotas principais via HTTP real
  support/                  # utilitários de teste
```

Camadas dentro de cada módulo:

- **domain** — entidades imutáveis e auto-validadas (`User`, `Category`, `Transaction`) e
  **contratos** de repositório (interfaces). Nenhuma dependência de framework.
- **application** — **casos de uso** (uma responsabilidade cada) e **erros de negócio**.
  Dependem apenas de _interfaces_ do domínio e de serviços (inversão de dependência).
- **infrastructure** — implementações concretas: repositórios em memória, `ScryptPasswordHasher`,
  `JwtTokenService`.
- **interfaces/http** — controllers finos que apenas adaptam HTTP ⇄ caso de uso e traduzem
  erros de negócio em status codes.
- **main** — o _composition root_: `container.ts` instancia e injeta tudo; `routes.ts` mapeia as rotas.

### Fluxo da dependência

```
HTTP (controller) → caso de uso → contrato de repositório/serviço (interface)
                                        ↑ implementação concreta injetada no container
```

Como os casos de uso dependem de **interfaces**, a persistência em memória pode ser trocada por
SQLite/Prisma sem alterar domínio nem casos de uso — os testes comprovam isso usando _fakes_.

## Decisões de implementação (domínio e casos de uso)

- **Entidades como fonte da verdade das invariantes.** Cada entidade tem um _factory_ `create()`
  que normaliza e valida. Ex.: `User`/`Category` fazem `trim` no nome; e-mail é normalizado para
  minúsculas e validado; `Transaction` exige `amount > 0` e descrição não vazia. Objetos são
  imutáveis (`readonly`); transições retornam uma **nova** instância.

- **Status pertence só à despesa.** Uma `Transaction` do tipo `expense` nasce com
  `status: "pending"`; uma `income` tem `status: null` (não é "pagável"). `markAsPaid()` é uma
  transição de domínio que só é válida para despesas ("Only expenses can be marked as paid.").

- **Autoria/isolamento entre usuários.** Regra reforçada nos casos de uso, não no banco:
  criar lançamento exige categoria **do próprio usuário** (`CategoryNotFoundError`); listar,
  relatar e pagar operam sempre filtrando por `userId`; pagar um lançamento de outro usuário
  responde como "não encontrado" (`TransactionNotFoundError`, 404) para não vazar existência.

- **Coerência tipo × categoria.** Um lançamento só pode usar categoria do mesmo tipo
  (despesa→categoria de despesa, receita→categoria de receita); caso contrário
  `CategoryKindMismatchError` (400). _Decisão de modelagem tomada em conjunto com o cliente._

- **Relatórios calculados no backend.** `GetMonthlyBalanceUseCase` soma receitas e despesas do
  mês e devolve `balance = income - expense`. `GetCategorySummaryUseCase` agrupa os totais por
  categoria, na ordem das categorias do usuário, ignorando categorias sem movimento no período.
  Nenhum cálculo depende de SQL ou de frontend.

- **Filtros processados no backend.** `GET /transactions` aceita `month`, `year`, `categoryId` e
  `type`; a filtragem é feita na camada de repositório (contrato `listByUserId(userId, filters)`).

- **Segurança de credenciais.** Senha guardada com **scrypt** (KDF nativo do Node, sem dependência
  extra), no formato `salt:hash`, com comparação _constant-time_. Autenticação por **JWT**
  (`jsonwebtoken`); o middleware valida o token e injeta `request.auth.userId`.

- **Erros de negócio → HTTP.** Casos de uso lançam erros de domínio nomeados; os controllers os
  traduzem (409 duplicidade, 401 credenciais/token, 404 não encontrado, 400 validação).

## Rotas

| Método | Rota | Auth | Descrição |
| ------ | ---- | :--: | --------- |
| POST | `/auth/register` | — | Cria usuário e retorna token |
| POST | `/auth/login` | — | Autentica e retorna token |
| POST | `/categories` | ✔ | Cria categoria (`{ name, kind }`) |
| GET | `/categories` | ✔ | Lista categorias do usuário |
| POST | `/transactions` | ✔ | Cria lançamento |
| GET | `/transactions?month=&year=&categoryId=&type=` | ✔ | Lista com filtros |
| PATCH | `/transactions/:id/pay` | ✔ | Marca despesa como paga |
| GET | `/reports/monthly-balance?month=&year=` | ✔ | Saldo do mês |
| GET | `/reports/category-summary?month=&year=` | ✔ | Total por categoria |

Rotas autenticadas exigem o header `Authorization: Bearer <token>`.

## Testes

- **Unitários** (`tests/unit`): domínio e casos de uso, isolados por _fakes_ em memória.
- **Integração** (`tests/integration`): sobem a aplicação real (`createApp()` com scrypt + JWT) e
  exercitam o fluxo completo por HTTP (registro → categorias → lançamentos → filtros → relatórios →
  pagamento), além dos casos de autenticação.

Todos os testes-base fornecidos foram mantidos e passam sem alteração.
