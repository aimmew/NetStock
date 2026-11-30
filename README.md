
# NetStock — API REST

**Instituição parceira:** Failky Telecom  
**Disciplina:** Programação para Web II — UNITINS, 2026.2

O NetStock é uma API REST para o controle de materiais de internet. Permite cadastrar materiais, registrar entradas e saídas, controlar devoluções em comodato e realizar ajustes no estoque. O projeto contém autenticação e recuperação de senha. Não possui front-end.

## 1. Integrantes e CRUDs

| Integrante | CRUD |
|---|---|
| Nathália Leão Andrade | Entradas de estoque |
| Thawã de Souza Soares | Saídas de estoque |
| Thawane de Souza Soares | Materiais |
| Wanderson Gomes da Costa | Devoluções de comodato |
| Cristiane Silva Costa | Ajustes de estoque |

## 2. Tecnologias utilizadas

- Node.js 26.13.0
- Express 5.3.0
- Prisma ORM e Prisma Client 7.10.1
- SQLite
- Nodemon 3.1.14
- JWT para autenticação; `scrypt` do Node.js para armazenar senhas com hash.

## 3. Instalação e execução

No Windows, abra a pasta do projeto (a que contém `package.json`) no VS Code e execute no PowerShell:

```powershell
npm.cmd install
Copy-Item .env.example .env
```

No arquivo `.env`, mantenha `DATABASE_URL="file:./dev.db"`, `PORT=3000` e `NODE_ENV=development`. Substitua o valor de `JWT_SECRET` por uma chave aleatória forte. Para gerar e gravar uma chave sem mostrá-la no terminal:

```powershell
$chave = node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))"
(Get-Content .env) -replace '^JWT_SECRET=.*$', "JWT_SECRET=$chave" | Set-Content .env
```

Depois execute:

```powershell
npx.cmd prisma migrate dev
npx.cmd prisma generate
npm.cmd run dev
```

A API estará em `http://localhost:3000`. Para instalar a partir do GitHub, clone primeiro o repositório público e entre na pasta que contém o `package.json`.

**Não envie `.env`, `dev.db` nem `node_modules` ao GitHub.** As migrations estão em `prisma/migrations`.

## 4. Rotas da API

### Cadastro, login e recuperação de senha

| Método | URL | JWT? | Descrição / JSON de exemplo |
|---|---|---|---|
| POST | `/auth/register` | Não | Cadastrar: `{"nome":"Gerente Teste","email":"gerente@netstock.exemplo","senha":"SenhaForte123"}` |
| POST | `/auth/login` | Não | Login: `{"email":"gerente@netstock.exemplo","senha":"SenhaForte123"}`; retorna JWT |
| POST | `/auth/forgot-password` | Não | Solicitar recuperação: `{"email":"gerente@netstock.exemplo"}` |
| POST | `/auth/reset-password` | Não | Redefinir senha: `{"token":"TOKEN_RECEBIDO","novaSenha":"SenhaNova123"}` |
| GET | `/auth/me` | Sim | Consultar perfil autenticado; sem corpo |

No banco novo, o primeiro usuário cadastrado recebe o perfil `GERENTE`. Os próximos recebem `CONSULTA`.

### Cinco CRUDs

Todas as rotas abaixo exigem `Authorization: Bearer TOKEN_JWT`.

Os perfis `GERENTE` podem criar, atualizar e excluir; o perfil `CONSULTA` pode consultar.

| Método | URL | Descrição | Corpo JSON de exemplo |
|---|---|---|---|
| POST | `/materiais` | Cadastrar material | `{"nome":"Cabo de rede","classificacao":"NOVO","quantidade":10}` |
| GET | `/materiais` | Listar materiais | Sem corpo |
| GET | `/materiais/:id` | Buscar material por ID | Sem corpo |
| PATCH ou PUT | `/materiais/:id` | Atualizar material | `{"nome":"Cabo de rede atualizado"}` |
| DELETE | `/materiais/:id` | Excluir material | Sem corpo |
| POST | `/entradas` | Registrar entrada | `{"materialId":1,"quantidade":5,"observacao":"Recebimento"}` |
| GET | `/entradas` | Listar entradas | Sem corpo |
| GET | `/entradas/:id` | Buscar entrada por ID | Sem corpo |
| PATCH ou PUT | `/entradas/:id` | Atualizar entrada | `{"quantidade":3}` |
| DELETE | `/entradas/:id` | Excluir entrada | Sem corpo |
| POST | `/saidas` | Registrar saída | `{"materialId":1,"quantidade":2,"observacao":"Instalação"}` |
| GET | `/saidas` | Listar saídas | Sem corpo |
| GET | `/saidas/:id` | Buscar saída por ID | Sem corpo |
| PATCH ou PUT | `/saidas/:id` | Atualizar saída | `{"quantidade":1}` |
| DELETE | `/saidas/:id` | Excluir saída | Sem corpo |
| POST | `/devolucoes` | Registrar devolução | `{"materialId":2,"quantidade":2,"aptoReutilizacao":true,"observacao":"Equipamento testado"}` |
| GET | `/devolucoes` | Listar devoluções | Sem corpo |
| GET | `/devolucoes/:id` | Buscar devolução por ID | Sem corpo |
| PATCH ou PUT | `/devolucoes/:id` | Atualizar devolução | `{"quantidade":1}` |
| DELETE | `/devolucoes/:id` | Excluir devolução | Sem corpo |
| POST | `/ajustes` | Registrar ajuste | `{"materialId":1,"tipo":"ACRESCIMO","quantidade":2,"motivo":"Conferência"}` |
| GET | `/ajustes` | Listar ajustes | Sem corpo |
| GET | `/ajustes/:id` | Buscar ajuste por ID | Sem corpo |
| PATCH ou PUT | `/ajustes/:id` | Atualizar ajuste | `{"quantidade":1}` |
| DELETE | `/ajustes/:id` | Excluir ajuste | Sem corpo |

Use o ID real retornado pelo cadastro no lugar de `:id`. Para materiais devolvidos, a classificação deve ser `DEVOLVIDO_COMODATO`. As saídas não podem deixar o estoque negativo.

**Respostas HTTP utilizadas:** 200 (sucesso), 201 (criação), 204 (exclusão), 400 (dados inválidos), 401 (token ausente/inválido), 403 (permissão negada), 404 (não encontrado), 409 (conflito ou saldo insuficiente) e 500 (erro interno).

## 5. Testes e coleção JSON

**Coleção:** `docs/NetStock_Postman_FINAL.json`.

1. Inicie a API conforme a seção 3, preferencialmente com banco novo de testes.
2. No Postman, escolha **Importar** e selecione `docs/NetStock_Postman_FINAL.json`.
3. Execute as requisições de autenticação na ordem: cadastrar primeiro usuário, fazer login, solicitar recuperação, redefinir senha, entrar com a nova senha e consultar `/auth/me`.
4. O JWT gerado no login é usado nas requisições protegidas. A coleção possui variáveis para token e IDs.
5. Teste os CRUDs na ordem: **Materiais → Entradas → Saídas → Devoluções → Ajustes**, usando POST, GET, GET por ID, PATCH e DELETE em cada um.
6. Execute por último a seção de exclusão dos materiais, para evitar conflito com movimentações existentes.
7. Para encontrar o token de recuperação, consulte o campo `tokenDeTeste` na resposta de `/auth/forgot-password` quando `NODE_ENV=development` e o e-mail existir. Ele expira em 15 minutos e não pode ser reutilizado. O envio real de e-mail não faz parte desta demonstração.
8. Execute `npm.cmd test` para os testes automatizados. Eles usam banco simulado; a coleção do Postman deve ser testada com a API e o SQLite reais.

Para testar permissões: uma rota de CRUD sem JWT deve responder 401; um usuário `CONSULTA` não pode alterar o estoque (403). Entradas e saídas inválidas devem retornar os erros HTTP correspondentes.
