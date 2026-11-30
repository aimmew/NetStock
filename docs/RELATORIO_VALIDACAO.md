# Verificações realizadas nesta versão

Data da revisão: 30/11/2026.

## Validado neste ambiente

- Código original das Partes 4 e 5 preservado, com ajustes para permissões e verificação de relacionamentos.
- `node --check` nas fontes JavaScript: verificação sintática.
- `node --test tests/*.test.js`: **12 testes aprovados**, 0 falhas. **Banco simulado**, não SQLite real.
- SQL de **todas as quatro migrations** aplicado sequencialmente a um banco SQLite temporário (módulo `sqlite3` de Python), criando as tabelas: Material, Entrada, Saida, DevolucaoComodato, AjusteEstoque, Usuario e RecuperacaoSenha, incluindo FKs e índices.
- Coleção Postman final em JSON válido, com autenticação, recuperação e as cinco operações de cada um dos cinco CRUDs.

## Ainda exige conferência da equipe (não alegar testado)

- `npm install`, `npx prisma migrate dev`, `npx prisma generate` e API rodando com Prisma real + SQLite no Windows; este ambiente não pôde baixar as dependências da internet.
- Execução real no Postman da coleção completa e/ou `npm run test:api` em cópia com banco de testes vazio, comparando saldos e respostas HTTP.
- Conferir se o MER final e os requisitos da equipe contemplam o complemento `AjusteEstoque`, proposto para cumprir cinco CRUDs.
- Confirmar autoria/atribuição dos cinco CRUDs e ajustar a tabela de integrantes do `README.md` de acordo com o trabalho realmente realizado.
- Publicar repositório no GitHub, testar clonagem limpa, confirmar acesso público e submeter URL no AVA.

## Notas de segurança

- Sem `.env`, banco local ou dependências instaladas no ZIP.
- Primeiro cadastro gera GERENTE apenas com banco vazio; subsequentes são CONSULTA (somente leitura).
- `tokenDeTeste` de recuperação só é retornado se `NODE_ENV` não for `production`, para atender ao teste acadêmico sem serviço de e-mail. Necessita e-mail real fora dessa avaliação.
- Senhas armazenadas com `scrypt` salgado; tokens de recuperação armazenados como hash SHA-256 e invalidados após uso.
