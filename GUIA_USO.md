# YES! CRM - Guia de Uso

Bem-vindo ao **YES! CRM**, a plataforma de gestão de vendas para franquias da YES! Idiomas.

## 📋 Índice

1. [Acesso e Autenticação](#acesso-e-autenticação)
2. [Cadastro de Franquia](#cadastro-de-franquia)
3. [Dashboard e Kanban](#dashboard-e-kanban)
4. [Gestão de Leads](#gestão-de-leads)
5. [Observações](#observações)
6. [Listas Personalizadas](#listas-personalizadas)
7. [Importação de Leads](#importação-de-leads)
8. [Suporte](#suporte)

---

## Acesso e Autenticação

### Login
1. Acesse a plataforma em seu navegador
2. Na tela de login, insira seu **email** e **senha**
3. Clique em **"Entrar"**

### Primeiro Acesso - Cadastro de Franquia
Se você é uma nova franquia, siga estes passos:

1. Na tela de login, clique em **"Não tem conta? Registre-se"**
2. Preencha os seguintes campos:
   - **Nome da Escola**: Ex: YES! Botafogo
   - **CNPJ**: Seu CNPJ com 14 dígitos (com ou sem formatação)
   - **Telefone**: Número para contato (com DDD)
   - **Email**: Email corporativo para login
   - **Senha**: Mínimo 6 caracteres
3. Clique em **"Registrar"**
4. Você será redirecionado ao dashboard

---

## Cadastro de Franquia

### Validações Obrigatórias
- **CNPJ**: Deve ser válido com dígitos verificadores corretos
- **Email**: Deve ser um email válido e único (não pode repetir)
- **Telefone**: Mínimo 10 dígitos
- **Senha**: Mínimo 6 caracteres

### Dados Armazenados
Após o cadastro, sua franquia terá:
- 6 listas padrão para o funil de vendas
- Isolamento completo de dados (seus leads não são visíveis para outras franquias)
- Acesso exclusivo ao seu CRM

---

## Dashboard e Kanban

### Visão Geral
O dashboard exibe um **Kanban board** com colunas representando cada etapa do funil de vendas:

1. **Novo Lead** - Leads recém-adicionados
2. **Sem Resposta** - Leads que não responderam
3. **Sem Interesse** - Leads que não têm interesse
4. **Em Negociação** - Leads em processo de venda
5. **Aguardando Pagamento** - Leads que já decidiram
6. **Matriculado** - Alunos confirmados

### Navegação
- **Header Vermelho**: Exibe o logotipo da YES! Idiomas e nome do CRM
- **Botões de Ação**:
  - 📥 **Importar Leads**: Upload de arquivo CSV/Excel
  - ➕ **Nova Lista**: Criar lista personalizada
  - 🚪 **Sair**: Fazer logout

---

## Gestão de Leads

### Adicionar Lead Manualmente
1. Em qualquer coluna do Kanban, clique em **"Novo Lead"**
2. Preencha os campos:
   - **Nome** (obrigatório)
   - **Telefone** (opcional)
   - **Email** (opcional)
   - **Nome do Filho** (opcional)
   - **Idade do Filho** (opcional)
3. Clique em **"Adicionar"**

### Visualizar Detalhes do Lead
1. Clique no card do lead no Kanban
2. Um modal será aberto mostrando:
   - Dados do lead
   - Observações associadas
   - Opções de edição

### Editar Lead
1. Abra o modal do lead (clique no card)
2. Modifique os campos desejados
3. Clique em **"Salvar Alterações"**

### Deletar Lead
1. Abra o modal do lead
2. Clique em **"Deletar Lead"**
3. Confirme a ação

---

## Observações

### Adicionar Observação
1. Abra o modal do lead
2. Role até a seção **"Observações"**
3. Digite a observação no campo de texto
4. Clique no botão **"+"** para adicionar

### Visualizar Observações
- Todas as observações aparecem no modal do lead
- Cada observação mostra a data de criação
- Um badge no card do lead indica quantas observações existem

### Deletar Observação
1. Abra o modal do lead
2. Localize a observação
3. Clique no ícone de lixeira (🗑️)

---

## Listas Personalizadas

### Criar Nova Lista
1. Clique em **"Nova Lista"** no header
2. Digite o nome da lista (ex: "Visitantes", "Interessados em Espanhol")
3. Clique em **"Criar"**
4. A nova lista aparecerá no Kanban

### Mover Lead Entre Listas
1. Clique no lead no Kanban
2. Abra o modal de detalhes
3. (Funcionalidade de drag-and-drop em desenvolvimento)

---

## Importação de Leads

### Formato do Arquivo
Você pode importar leads via **CSV** ou **Excel** (.xlsx) com os seguintes campos:

```
nome, telefone, email, nomeFilho, idadeFilho
João Silva, (21) 99999-9999, joao@email.com, Maria, 8
Ana Costa, (21) 98888-8888, ana@email.com, Pedro, 10
```

### Passos para Importar
1. Clique em **"Importar Leads"** no header
2. Selecione o arquivo CSV ou Excel
3. Revise a prévia dos leads
4. Clique em **"Importar Leads"**
5. Os leads serão adicionados à lista **"Novo Lead"**

### Validações
- Arquivo deve ter no máximo 1000 leads
- Campo "nome" é obrigatório
- Outros campos são opcionais
- Você receberá feedback de sucesso/erro após a importação

---

## Suporte

### Problemas Comuns

**P: Esqueci minha senha**
R: Use a opção "Esqueci a senha" na tela de login (funcionalidade em desenvolvimento).

**P: Meu CNPJ foi rejeitado**
R: Verifique se o CNPJ está correto e possui 14 dígitos válidos.

**P: Não consigo importar o arquivo**
R: Certifique-se de que o arquivo está em formato CSV ou Excel e possui os campos corretos.

**P: Meus dados não aparecem no CRM**
R: Verifique se você está logado com a franquia correta. Cada franquia vê apenas seus próprios dados.

### Contato
Para dúvidas ou suporte técnico, entre em contato com a equipe YES! Idiomas.

---

## Dicas de Uso

✅ **Organize seus leads**: Use as listas padrão ou crie listas personalizadas para melhor organização.

✅ **Adicione observações**: Use observações para rastrear interações e próximos passos com cada lead.

✅ **Importe em lote**: Ao receber uma lista de leads, importe tudo de uma vez para economizar tempo.

✅ **Atualize regularmente**: Mantenha os dados dos leads atualizados para melhor acompanhamento.

---

**Versão**: 1.0.0  
**Última atualização**: Junho 2026  
**Plataforma**: YES! CRM
