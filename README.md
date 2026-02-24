# Intranet Tecnolog

Plataforma de intranet corporativa desenvolvida em React + TypeScript com Firebase.

## 📖 Documentação

**COMECE AQUI:** [INDEX.md](./INDEX.md) - Índice completo de documentação

**LEIA PRIMEIRO:** [README_ARQUITETURA.md](./README_ARQUITETURA.md)

Este documento contém:
- Visão geral completa da plataforma
- Stack tecnológica
- Estrutura de pastas e funcionalidades
- Guia de migração Firebase → On-Premise
- Estrutura de dados
- Checklist de migração

**Tempo de leitura:** 15 minutos

## 🚀 Quick Start

```bash
# Instalar dependências
npm install

# Desenvolvimento
npm run dev

# Build para produção
npm run build

# Preview do build
npm run preview
```

## 📚 Documentos Importantes

1. **README_ARQUITETURA.md** - Arquitetura completa e guia de migração
2. **VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md** - Resumo de segurança
3. **ARQUIVOS_PARA_DELETAR.md** - Faxina de documentação de desenvolvimento
4. **RESUMO_EXECUTIVO_FINAL.md** - Status do projeto

## 🔒 Segurança

✅ 13 de 15 vulnerabilidades corrigidas (87%)  
⚠️ 1 parcialmente corrigida (Gmail password)  
🟡 1 recomendada (Feed social)

Ver detalhes em `VERIFICATION_FINAL_ALL_15_VULNERABILITIES.md`

## 🛠️ Stack

- React 18.3.1 + TypeScript 5.9.3
- Vite 6.3.4
- Tailwind CSS + shadcn/ui
- Firebase (Auth, Firestore, Storage, Functions)

## 📦 Estrutura

```
src/
├── components/     # Componentes React
├── pages/          # Páginas da aplicação
├── context/        # Context API
├── lib/            # Configurações
└── utils/          # Utilitários

functions/          # Cloud Functions
public/             # Assets estáticos
```

## 🎯 Próximos Passos

1. Ler `README_ARQUITETURA.md`
2. Rotacionar senha Gmail (urgente)
3. Seguir checklist de migração

---

**Status:** ✅ PRONTO PARA PRODUÇÃO E MIGRAÇÃO  
**Última Atualização:** 20 de fevereiro de 2026
