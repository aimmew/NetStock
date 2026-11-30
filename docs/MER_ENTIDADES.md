# Entidades e relacionamentos – NetStock

Este documento descreve as entidades **implementadas no back-end**, não substitui a revisão do MER pela equipe da disciplina.

| Entidade | Campos (PK, FK) | Relacionamento |
|---|---|---|
| Material | id (PK), nome, quantidade, classificacao, aptoReutilizacao?, createdAt, updatedAt | 1:N Entrada, Saida, DevolucaoComodato e AjusteEstoque |
| Entrada | id (PK), materialId (FK), quantidade, observacao?, createdAt, updatedAt | N:1 Material |
| Saida | id (PK), materialId (FK), quantidade, observacao?, createdAt, updatedAt | N:1 Material |
| DevolucaoComodato | id (PK), materialId (FK), quantidade, aptoReutilizacao, observacao?, createdAt, updatedAt | N:1 Material |
| AjusteEstoque | id (PK), materialId (FK), tipo, quantidade, motivo, createdAt, updatedAt | N:1 Material |
| Usuario | id (PK), nome, email (UNIQUE), senhaHash, perfil, createdAt, updatedAt | 1:N RecuperacaoSenha |
| RecuperacaoSenha | id (PK), usuarioId (FK), tokenHash (UNIQUE), expiresAt, usedAt?, createdAt | N:1 Usuario |

Legenda: `?` = opcional. `materialId` referencia `Material.id` com exclusão restrita. `usuarioId` referencia `Usuario.id` com exclusão em cascata.

```mermaid
erDiagram
  Material ||--o{ Entrada : recebe
  Material ||--o{ Saida : tem
  Material ||--o{ DevolucaoComodato : recebe
  Material ||--o{ AjusteEstoque : ajusta
  Usuario ||--o{ RecuperacaoSenha : solicita
```

**Alinhamento com o Plano:** Material (RF01/RF02), Entrada (RF03), Saída (RF04), Devolução de Comodato (RF05), ajuste de saldo (complemento técnico de RF06); Usuário e perfis (RNF01/RNF02). O CRUD de Ajustes é uma extensão documentada para cobrir correções rastreáveis e completar a exigência de 5 CRUDs do professor.
