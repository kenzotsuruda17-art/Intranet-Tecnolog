# Plano de Implementação: Verificação e Documentação do Fix de 2FA

## Overview

Este plano detalha as tarefas para verificar, testar e documentar o estado atual da correção da vulnerabilidade "Bypassable Two-Factor Authentication". O foco é em VALIDAÇÃO da implementação existente, não em re-implementação.

## Tasks

- [ ] 1. Configurar ambiente de testes
  - Instalar Firebase Emulator Suite
  - Configurar projeto de teste no Firebase
  - Instalar dependências de teste (@firebase/rules-unit-testing, jest)
  - Criar scripts de teste no package.json
  - _Requirements: Todos (pré-requisito)_

- [ ] 2. Verificação estática da implementação
  - [ ] 2.1 Criar script de verificação de Cloud Functions
    - Ler arquivo functions/src/index.ts
    - Verificar existência de verify2FACodeSecure (linha ~567)
    - Verificar existência de clear2FAVerifiedClaim (linha ~637)
    - Verificar chamadas a setCustomUserClaims com twoFactorVerified
    - Gerar relatório de verificação
    - _Requirements: 1.1, 1.2_
  
  - [ ] 2.2 Criar script de verificação de Firestore Rules
    - Ler arquivo firestore.rules
    - Verificar existência de has2FAAccess() (linha ~33)
    - Verificar aplicação em todas as 17 coleções sensíveis
    - Listar coleções sem proteção (se houver)
    - Gerar relatório de cobertura
    - _Requirements: 1.3, 1.4, 7.1, 7.2, 7.3, 7.4, 7.5_
  
  - [ ] 2.3 Criar script de verificação de integração frontend
    - Ler arquivo src/context/AuthContext.tsx
    - Verificar existência de callVerify2FACodeSecure (linha ~472)
    - Verificar existência de callClear2FAVerifiedClaim (linha ~473)
    - Verificar uso em verify2FACode (linha ~3117)
    - Verificar uso em logout (linha ~3150)
    - Gerar relatório de integração
    - _Requirements: 1.5_

- [ ] 3. Checkpoint - Verificar resultados da análise estática
  - Revisar relatórios de verificação
  - Confirmar que implementação está completa
  - Se houver gaps, documentar e decidir próximos passos
  - Perguntar ao usuário se há dúvidas

- [ ] 4. Testes de bypass via console
  - [ ] 4.1 Criar teste de bypass bloqueado
    - Configurar Firebase Emulator com Firestore Rules
    - Criar usuário de teste com twoFactorEnabled: true
    - Tentar acessar collection('posts') sem claim
    - Verificar erro "Missing or insufficient permissions"
    - Repetir para hrRequests, companyFiles
    - _Requirements: 2.1, 2.2, 2.3, 2.4_
  
  - [ ] 4.2 Criar teste de acesso permitido após 2FA
    - Criar usuário de teste com twoFactorVerified: true
    - Tentar acessar collection('posts')
    - Verificar que acesso é permitido
    - Repetir para outras coleções sensíveis
    - _Requirements: 2.5_

- [ ] 5. Testes de fluxo completo
  - [ ] 5.1 Criar teste de login sem claim
    - Simular login (autenticado mas sem claim)
    - Verificar que token não tem twoFactorVerified
    - Tentar acessar Firestore
    - Verificar que acesso é bloqueado
    - _Requirements: 3.1_
  
  - [ ] 5.2 Criar teste de verificação 2FA
    - Simular chamada a verify2FACodeSecure
    - Verificar que claim é setado no token
    - Verificar que token é atualizado no frontend
    - Verificar que acesso ao Firestore é permitido
    - _Requirements: 3.2, 3.3, 3.4_
  
  - [ ] 5.3 Criar teste de logout
    - Simular logout com clear2FAVerifiedClaim
    - Verificar que claim é removido
    - Verificar que novo login requer 2FA
    - _Requirements: 3.5, 4.4_

- [ ] 6. Testes de persistência
  - [ ] 6.1 Criar teste de persistência entre reloads
    - Criar usuário com claim setado
    - Simular reload (novo contexto, mesmo token)
    - Verificar que claim ainda está presente
    - Verificar que acesso continua permitido
    - _Requirements: 4.1_
  
  - [ ] 6.2 Criar teste de persistência entre sessões
    - Criar usuário com claim setado
    - Simular fechamento/reabertura do navegador
    - Verificar que claim persiste
    - _Requirements: 4.2_
  
  - [ ] 6.3 Criar teste de usuário sem 2FA
    - Criar usuário com twoFactorEnabled: false
    - Verificar que acesso é permitido sem verificação
    - _Requirements: 4.5_

- [ ] 7. Checkpoint - Revisar resultados dos testes
  - Analisar relatórios de testes
  - Identificar testes falhando (se houver)
  - Documentar problemas encontrados
  - Perguntar ao usuário se há dúvidas

- [ ] 8. Verificação de deploy em produção
  - [ ] 8.1 Verificar Cloud Functions deployadas
    - Executar firebase functions:list
    - Verificar verify2FACodeSecure na lista
    - Verificar clear2FAVerifiedClaim na lista
    - Capturar screenshot/output
    - _Requirements: 5.1_
  
  - [ ] 8.2 Verificar Firestore Rules deployadas
    - Executar firebase firestore:rules:get
    - Verificar has2FAAccess() no output
    - Verificar aplicação em coleções
    - Capturar screenshot/output
    - _Requirements: 5.2_
  
  - [ ] 8.3 Verificar frontend deployado
    - Inspecionar bundle JavaScript em produção
    - Buscar por verify2FACodeSecure
    - Buscar por clear2FAVerifiedClaim
    - Capturar screenshot/output
    - _Requirements: 5.3_

- [ ] 9. Análise de logs
  - [ ] 9.1 Analisar logs de Cloud Functions
    - Executar firebase functions:log --only verify2FACodeSecure
    - Verificar logs de verificações bem-sucedidas
    - Executar firebase functions:log --only clear2FAVerifiedClaim
    - Verificar logs de limpeza de claims
    - Documentar exemplos de logs
    - _Requirements: 5.4, 8.1, 8.2_
  
  - [ ] 9.2 Analisar logs de bloqueios do Firestore
    - Buscar logs com "permission-denied"
    - Filtrar por mensagens relacionadas a 2FA
    - Identificar tentativas de bypass (se houver)
    - Documentar exemplos de logs
    - _Requirements: 5.5, 8.3_

- [ ] 10. Checkpoint - Revisar status de deploy e logs
  - Analisar resultados da verificação de deploy
  - Revisar logs coletados
  - Confirmar que sistema está funcionando em produção
  - Perguntar ao usuário se há dúvidas

- [ ] 11. Consolidação da documentação
  - [ ] 11.1 Analisar documentação existente
    - Ler FIX_BYPASSABLE_2FA.md
    - Ler FIX_BYPASSABLE_2FA_IMPLEMENTED.md
    - Ler STATUS_BYPASSABLE_2FA_NOT_IMPLEMENTED.md
    - Ler RESUMO_EXECUTIVO_SEGURANCA.md
    - Identificar conflitos e inconsistências
    - _Requirements: 6.1, 6.3_
  
  - [ ] 11.2 Criar documento consolidado
    - Título: "STATUS_BYPASSABLE_2FA_VERIFIED.md"
    - Seção: Status atual (implementado e deployado)
    - Seção: Evidências da implementação (code snippets)
    - Seção: Resultados dos testes (relatórios)
    - Seção: Verificação de deploy (screenshots)
    - Seção: Análise de logs (exemplos)
    - Seção: Instruções de teste para validação futura
    - Seção: Recomendações de monitoramento
    - _Requirements: 6.2, 6.4, 6.5_
  
  - [ ] 11.3 Atualizar documentos existentes
    - Marcar FIX_BYPASSABLE_2FA.md como "REFERÊNCIA - Ver STATUS_BYPASSABLE_2FA_VERIFIED.md"
    - Marcar FIX_BYPASSABLE_2FA_IMPLEMENTED.md como "OBSOLETO - Ver STATUS_BYPASSABLE_2FA_VERIFIED.md"
    - Marcar STATUS_BYPASSABLE_2FA_NOT_IMPLEMENTED.md como "OBSOLETO - Ver STATUS_BYPASSABLE_2FA_VERIFIED.md"
    - Atualizar RESUMO_EXECUTIVO_SEGURANCA.md com link para novo documento
    - _Requirements: 6.1, 6.3_

- [ ] 12. Teste manual de bypass via console do navegador
  - Fazer login com usuário que tem 2FA habilitado
  - NÃO verificar código 2FA
  - Abrir console do navegador (F12)
  - Executar: `firebase.firestore().collection('posts').get()`
  - Verificar erro: "Missing or insufficient permissions"
  - Repetir para outras coleções (hrRequests, companyFiles)
  - Capturar screenshots dos erros
  - Documentar no relatório final
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [ ] 13. Teste manual de fluxo completo
  - Fazer login com usuário que tem 2FA habilitado
  - Verificar código 2FA
  - Navegar pelo sistema (feed, eventos, arquivos)
  - Verificar que todas as funcionalidades funcionam
  - Fazer logout
  - Fazer login novamente
  - Verificar que 2FA é requerido novamente
  - Capturar screenshots do fluxo
  - Documentar no relatório final
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [ ] 14. Checkpoint final - Revisar documentação consolidada
  - Revisar documento STATUS_BYPASSABLE_2FA_VERIFIED.md
  - Verificar que todas as evidências estão incluídas
  - Verificar que instruções de teste estão claras
  - Confirmar que conflitos foram resolvidos
  - Perguntar ao usuário se há dúvidas ou ajustes necessários

- [ ] 15. Criar relatório executivo
  - Resumo do status atual (1 parágrafo)
  - Evidências da implementação (bullet points)
  - Resultados dos testes (taxa de sucesso)
  - Status de deploy (deployado/não deployado)
  - Recomendações (monitoramento, testes periódicos)
  - Próximos passos (se houver)
  - Salvar como RELATORIO_VERIFICACAO_2FA.md
  - _Requirements: Todos_

## Notes

- Este spec foca em VERIFICAÇÃO e TESTE, não em implementação
- A análise preliminar indica que a implementação está completa
- Os testes confirmarão se a implementação funciona corretamente
- A documentação será consolidada baseada em evidências reais
- Testes manuais são necessários para validação completa
- Checkpoints permitem revisão e ajustes durante o processo
