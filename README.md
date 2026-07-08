# YES! CRM - Sistema de Gestão de Leads e Vendas

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Status](https://img.shields.io/badge/status-Production%20Ready-brightgreen.svg)

**YES! CRM** é uma plataforma completa de gerenciamento de relacionamento com clientes (CRM) desenvolvida especificamente para franquias de escolas de idiomas. O sistema oferece um funil de vendas visual (Kanban), gestão de leads, ranking de vendedores e análises em tempo real.

---

## 🎯 Características Principais

### 📊 Dashboard Inteligente
- **Kanban Board**: Visualize leads em 6 estágios do funil de vendas
- **Métricas em Tempo Real**: Conversão, leads por vendedor, taxa de matrículas
- **Gráficos de Evolução**: Acompanhe o desempenho diário com gráficos interativos
- **Ranking de Vendedores**: Compare desempenho com filtro por período

### 👥 Gestão de Leads
- Criar, editar e deletar leads manualmente
- Importar leads em massa (CSV/Excel)
- Adicionar observações detalhadas por lead
- Busca avançada com múltiplos filtros
- Sincronização em tempo real com WebSocket

### 📈 Análise de Desempenho
- **Ranking Completo**: Todos os vendedores com 4 métricas (Leads, Negociação, Matrículas, Taxa)
- **Filtro de Período**: Análise de 7 a 120 dias
- **Exportação de Dados**: Relatórios em Excel
- **Gráficos Diários**: Evolução de conversão por dia
- **Notificações**: Alertas de mudanças de posição e metas atingidas

### 🔐 Segurança e Controle de Acesso
- Autenticação multi-tenant por CNPJ
- Controle de acesso por papel (Admin/Vendedor)
- Até 4 acessos por CNPJ (1 Admin + 3 Vendedores)
- Auditoria completa de logins e ações
- Isolamento de dados por franquia

### 🔄 Sincronização em Tempo Real
- WebSocket para atualizações instantâneas
- Múltiplas abas sincronizadas
- Notificações de atividade
- Drag-and-drop com sincronização automática

---

## 🚀 Quick Start

### Pré-requisitos
- Node.js 18+
- npm ou pnpm
- MySQL/TiDB (banco de dados)

### Instalação

```bash
# Clone o repositório
git clone https://github.com/rfsiqueira17/yescrm.git
cd yescrm

# Instale as dependências
pnpm install
# ou
npm install

# Configure as variáveis de ambiente
cp .env.example .env.local
# Edite .env.local com suas credenciais

# Execute as migrações do banco de dados
pnpm db:push

# Inicie o servidor de desenvolvimento
pnpm dev
```

Acesse `http://localhost:3000` no navegador.

---

## 📁 Estrutura do Projeto

```
yescrm/
├── client/                    # Frontend React 19
│   ├── src/
│   │   ├── pages/            # Páginas (Dashboard, Menu, Ranking, etc)
│   │   ├── components/       # Componentes reutilizáveis
│   │   │   ├── DashboardLayout.tsx
│   │   │   ├── VendorRankingTable.tsx
│   │   │   ├── ConversionEvolutionChart.tsx
│   │   │   ├── AdvancedSearch.tsx
│   │   │   ├── NotificationsModal.tsx
│   │   │   └── ui/           # shadcn/ui components
│   │   ├── hooks/            # Custom React hooks
│   │   ├── lib/              # Utilitários e helpers
│   │   └── contexts/         # React contexts
│   └── public/               # Arquivos estáticos
│
├── server/                    # Backend Express + tRPC
│   ├── _core/                # Configurações centrais
│   │   ├── franchiseAuth.ts  # Autenticação de franquias
│   │   ├── franchiseRoutes.ts # Rotas REST
│   │   ├── context.ts        # Contexto tRPC
│   │   ├── socket.ts         # WebSocket (Socket.IO)
│   │   └── ...
│   ├── db.ts                 # Helpers de banco de dados
│   ├── routers.ts            # Procedures tRPC
│   └── storage.ts            # Integração com S3
│
├── drizzle/                   # ORM e Migrações
│   ├── schema.ts             # Schema do banco de dados
│   ├── relations.ts          # Relações entre tabelas
│   └── *.sql                 # Migrações SQL
│
├── shared/                    # Código compartilhado
│   ├── types.ts              # Tipos TypeScript
│   ├── validators.ts         # Validadores Zod
│   └── const.ts              # Constantes
│
├── package.json              # Dependências
├── tsconfig.json             # Configuração TypeScript
├── vite.config.ts            # Configuração Vite
└── README.md                 # Este arquivo
```

---

## 🏗️ Arquitetura Técnica

### Stack Tecnológico

**Frontend:**
- React 19 com TypeScript
- Tailwind CSS 4 para styling
- shadcn/ui para componentes
- Recharts para gráficos
- tRPC + React Query para data fetching
- Drag-and-drop com @dnd-kit

**Backend:**
- Express.js para servidor HTTP
- tRPC para RPC type-safe
- Socket.IO para WebSocket
- Drizzle ORM para banco de dados
- MySQL/TiDB como banco de dados

**Ferramentas:**
- Vite para build
- TypeScript para type safety
- Vitest para testes unitários
- Prettier para formatação

### Fluxo de Dados

```
┌─────────────────┐
│   React UI      │
└────────┬────────┘
         │ tRPC Client
         ▼
┌─────────────────┐
│  tRPC Routers   │
└────────┬────────┘
         │ Database Helpers
         ▼
┌─────────────────┐
│  Drizzle ORM    │
└────────┬────────┘
         │ SQL
         ▼
┌─────────────────┐
│  MySQL/TiDB     │
└─────────────────┘

WebSocket (Socket.IO):
┌─────────────────┐
│   React UI      │ ◄──────► │ Socket.IO │ ◄──────► │ Express │
└─────────────────┘          │ Server    │          │ Backend │
                             └───────────┘          └─────────┘
```

---

## 📊 Modelo de Dados

### Tabelas Principais

**franchises**
- Informações da franquia (CNPJ, nome, telefone, email)
- Credenciais de acesso

**franchiseAccesses**
- Múltiplos acessos por franquia
- Controle de papel (Admin/Vendedor)
- Auditoria de logins
- Até 4 acessos por CNPJ

**leads**
- Dados do lead (nome, email, telefone)
- Informações da criança (nome, idade)
- Posição no funil (listId)
- Criador do lead (createdByAccessId)

**lists**
- Estágios do funil (Novo Lead, Sem Resposta, Sem Interesse, Em Negociação, Aguardando Pagamento, Matriculado)
- Listas personalizadas por franquia

**observations**
- Notas e observações por lead
- Histórico de interações

**accessAuditLog**
- Registro de todos os logins
- Rastreamento de atividades

---

## 🎨 Funcionalidades Detalhadas

### 1. Dashboard Kanban
- 6 colunas padrão para estágios de vendas
- Drag-and-drop para mover leads
- Criação rápida de leads
- Busca global de leads
- Sincronização em tempo real

### 2. Gerenciamento de Leads
- **Criar**: Formulário com nome, email, telefone, dados da criança
- **Editar**: Inline editing de dados do lead
- **Deletar**: Com confirmação
- **Observações**: Campo de notas por lead
- **Importação**: CSV/Excel com validação

### 3. Ranking de Vendedores
- Tabela com todos os vendedores
- 4 métricas: Leads Criados, Em Negociação, Matriculados, Taxa de Conversão
- Filtro de período (7-120 dias)
- Exportação em Excel
- Gráfico de evolução diária
- Notificações de mudanças

### 4. Controle de Acesso
- Página de gerenciamento de acessos
- Edição de nome/email do vendedor
- Redefinição de senha
- Exclusão de acesso
- Auditoria de logins com filtro de período

### 5. Busca Avançada
- Filtro por vendedor
- Filtro por status (lista)
- Filtro por data (início e fim)
- Filtro por faixa etária da criança
- Indicador visual de leads antigos (>30 dias)

---

## 🔧 Variáveis de Ambiente

Crie um arquivo `.env.local` na raiz do projeto:

```env
# Banco de Dados
DATABASE_URL=mysql://user:password@localhost:3306/yescrm

# Autenticação
JWT_SECRET=seu-secret-jwt-aqui
VITE_APP_ID=seu-app-id-oauth

# OAuth (Manus)
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im

# Informações do Proprietário
OWNER_NAME=Seu Nome
OWNER_OPEN_ID=seu-open-id

# APIs Internas (Manus)
BUILT_IN_FORGE_API_URL=https://api.manus.im
BUILT_IN_FORGE_API_KEY=sua-chave-api
VITE_FRONTEND_FORGE_API_URL=https://api.manus.im
VITE_FRONTEND_FORGE_API_KEY=sua-chave-frontend
```

---

## 📝 Scripts Disponíveis

```bash
# Desenvolvimento
pnpm dev              # Inicia servidor de desenvolvimento

# Build
pnpm build            # Build para produção
pnpm start            # Inicia servidor de produção

# Qualidade de Código
pnpm check            # Verifica tipos TypeScript
pnpm format           # Formata código com Prettier
pnpm test             # Executa testes com Vitest

# Banco de Dados
pnpm db:push          # Gera e aplica migrações
```

---

## 🧪 Testes

O projeto inclui testes unitários para funcionalidades críticas:

```bash
# Executar todos os testes
pnpm test

# Testes inclusos:
# - Validação de CNPJ
# - Fluxo de cadastro de franquia
# - Gestão de leads
# - Importação de dados
# - Validadores de entrada
```

---

## 🚢 Deploy

### Opção 1: Manus (Recomendado)
1. Conecte seu repositório GitHub
2. Clique em "Publish" no Management UI
3. Plataforma faz deploy automático

### Opção 2: Vercel
```bash
# Instale Vercel CLI
npm i -g vercel

# Deploy
vercel
```

### Opção 3: Railway/Render
1. Conecte seu repositório GitHub
2. Configure variáveis de ambiente
3. Deploy automático em cada push

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Fork o repositório
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

---

## 📋 Roadmap Futuro

- [ ] Integração com WhatsApp para envio de mensagens
- [ ] Relatórios avançados com BI
- [ ] Integração com Google Calendar
- [ ] App mobile (React Native)
- [ ] Previsão de conversão com IA
- [ ] Automação de follow-up
- [ ] Integração com CRM externos

---

## 🐛 Reportar Bugs

Encontrou um bug? Abra uma issue com:
- Descrição clara do problema
- Passos para reproduzir
- Comportamento esperado vs atual
- Screenshots se aplicável

---

## 📞 Suporte

Para dúvidas ou suporte:
- 📧 Email: suporte@yesidiomas.com
- 💬 Discord: [Link do servidor]
- 📖 Documentação: [Link da wiki]

---

## 📄 Licença

Este projeto está licenciado sob a Licença MIT - veja o arquivo [LICENSE](LICENSE) para detalhes.

---

## 👏 Agradecimentos

- **YES! Idiomas** - Pela visão e requisitos
- **Manus** - Pela plataforma de desenvolvimento
- **Comunidade Open Source** - Pelas bibliotecas utilizadas

---

## 📊 Estatísticas do Projeto

| Métrica | Valor |
|---------|-------|
| Linhas de Código | ~15.000+ |
| Componentes React | 50+ |
| Procedures tRPC | 40+ |
| Tabelas de Banco | 8 |
| Testes Unitários | 10+ |
| Tempo de Desenvolvimento | 4 semanas |
| Funcionalidades Implementadas | 25+ |

---

## 🎓 Aprendizados e Boas Práticas

Este projeto demonstra:

✅ **Type-Safe RPC**: tRPC para comunicação frontend-backend type-safe
✅ **Real-time Sync**: WebSocket com Socket.IO para sincronização
✅ **Multi-tenancy**: Isolamento de dados por CNPJ
✅ **Drag-and-Drop**: @dnd-kit para UI interativa
✅ **Data Visualization**: Recharts para gráficos
✅ **Component Library**: shadcn/ui para consistência
✅ **Database ORM**: Drizzle para queries type-safe
✅ **Testing**: Vitest para testes unitários
✅ **Performance**: Otimizações de query e caching
✅ **Security**: Validação de entrada e autenticação

---

**Desenvolvido com ❤️ para YES! Idiomas**

Última atualização: Julho 2026
