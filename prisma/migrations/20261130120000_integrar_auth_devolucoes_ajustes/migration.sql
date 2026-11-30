-- Alteracoes incrementais: preservam Material, Entrada e Saida ja existentes.
CREATE TABLE "Usuario" (
 "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
 "nome" TEXT NOT NULL,
 "email" TEXT NOT NULL,
 "senhaHash" TEXT NOT NULL,
 "perfil" TEXT NOT NULL DEFAULT 'CONSULTA',
 "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

CREATE TABLE "RecuperacaoSenha" (
 "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
 "usuarioId" INTEGER NOT NULL,
 "tokenHash" TEXT NOT NULL,
 "expiresAt" DATETIME NOT NULL,
 "usedAt" DATETIME,
 "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "RecuperacaoSenha_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "RecuperacaoSenha_tokenHash_key" ON "RecuperacaoSenha"("tokenHash");
CREATE INDEX "RecuperacaoSenha_usuarioId_idx" ON "RecuperacaoSenha"("usuarioId");

CREATE TABLE "DevolucaoComodato" (
 "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
 "materialId" INTEGER NOT NULL,
 "quantidade" INTEGER NOT NULL,
 "aptoReutilizacao" BOOLEAN NOT NULL,
 "observacao" TEXT,
 "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" DATETIME NOT NULL,
 CONSTRAINT "DevolucaoComodato_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "DevolucaoComodato_materialId_idx" ON "DevolucaoComodato"("materialId");

CREATE TABLE "AjusteEstoque" (
 "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
 "materialId" INTEGER NOT NULL,
 "tipo" TEXT NOT NULL,
 "quantidade" INTEGER NOT NULL,
 "motivo" TEXT NOT NULL,
 "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" DATETIME NOT NULL,
 CONSTRAINT "AjusteEstoque_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "AjusteEstoque_materialId_idx" ON "AjusteEstoque"("materialId");
