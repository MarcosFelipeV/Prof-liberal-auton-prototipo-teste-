# Especificacao de Seguranca Firestore — HoraNobre

## 1. Invariantes de Dados
1. `businessConfig`, `services`, `blockedDays` e `bookedSlots` nao contem PII (sem nomes, telefones ou observacoes de clientes) e sao legiveis publicamente para agendamento online.
2. Apenas administradores verificados (`email_verified == true` + email autorizado ou doc em `/admins/{uid}`) podem alterar `businessConfig`, `services`, `blockedDays`, ou listar/gerenciar todos os `appointments`.
3. `appointments` armazena `ownerUid == request.auth.uid`; usuarios autenticados so podem listar e ler seus proprios agendamentos.
4. `userAccounts` isola perfis privados por `ownerUid` e proibe `list` publico ou auto-promocao para `role: 'admin'`.
5. Todos os IDs seguem `^[a-zA-Z0-9_\-]+$` e todas as strings possuem limite `.size()`.
6. Timestamps `createdAt` e `updatedAt` exigem `request.time`.

## 2. Payloads Adversariais ("Dirty Dozen")
1. Criacao de servico por nao-admin -> `PERMISSION_DENIED`
2. Alteracao de `businessConfig` por cliente comum -> `PERMISSION_DENIED`
3. Auto-promocao `role: 'admin'` em `userAccounts` -> `PERMISSION_DENIED`
4. Injecao de campo fantasma (`isSuperAdmin: true`) em `appointments` -> `PERMISSION_DENIED`
5. ID malicioso de 200 caracteres ou com simbolos em `services/{id}` -> `PERMISSION_DENIED`
6. Leitura `list` de `appointments` por usuario nao autenticado -> `PERMISSION_DENIED`
7. Leitura `get` de `appointment` de outro usuario -> `PERMISSION_DENIED`
8. Spoof de `ownerUid` diferente de `request.auth.uid` ao criar `appointment` -> `PERMISSION_DENIED`
9. Spoof de email de admin com `email_verified: false` -> `PERMISSION_DENIED`
10. Atualizacao de agendamento ja em estado terminal (`concluido`/`cancelado`) por nao-admin -> `PERMISSION_DENIED`
11. Alteracao de `price` ou `createdAt` em agendamento por cliente comum -> `PERMISSION_DENIED`
12. Injecao de string > 500 chars em `notes` de `appointments` -> `PERMISSION_DENIED`
