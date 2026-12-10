# Orbis CRM

CRM simples para pequenos negócios acompanharem clientes, oportunidades e agendamentos. Cada conta possui seus próprios dados e os acessa por meio de autenticação JWT.

## Demonstração

[Abrir a demonstração](https://orbis-crm-demo-9222d.containers.snapdeploy.app) (dados fictícios, apagados a cada reinício).
Como publicar: [docs/DEPLOY.md](docs/DEPLOY.md).
[Termos de Uso](https://orbis-crm-demo-9222d.containers.snapdeploy.app/termos) ·
[Política de Privacidade](https://orbis-crm-demo-9222d.containers.snapdeploy.app/privacidade)

## Funcionalidades atuais

- Cadastro e autenticação de usuários, com onboarding inicial
- Gestão do perfil da conta
- Meu Dia: próximo compromisso, pendentes, concluídos e atrasados do dia
- Cadastro, edição e exclusão de clientes, com histórico e abertura do WhatsApp
- Funil de vendas: `NOVO`, `CONTATADO`, `NEGOCIACAO`, `PROPOSTA`, `GANHO` e `PERDIDO`
- Relatórios com os indicadores do funil
- Agenda com visões Hoje, Semana e Mês (criar, editar, concluir e excluir compromissos)
- Isolamento de dados por usuário
- Validação dos dados recebidos pela API e tratamento centralizado de erros

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Backend | Java 21, Spring Boot, Spring Security, Spring Data JPA, JWT, BCrypt e Maven |
| Banco de dados | MySQL em produção e H2 em memória nos testes, com schema versionado via Flyway |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, Radix UI e React Router |

## Estrutura do projeto

```text
crm-simples/
├── frontend/                         # Aplicação React/TypeScript
│   ├── src/
│   │   ├── components/ui/             # Componentes visuais reutilizáveis
│   │   ├── lib/                       # Cliente HTTP e utilitários
│   │   ├── pages/                     # Telas e fluxos da aplicação
│   │   ├── App.tsx                    # Rotas e proteção de telas autenticadas
│   │   └── main.tsx                   # Ponto de entrada do React
│   └── vite.config.ts                 # Build para os arquivos estáticos do Spring
├── src/main/java/com/kaique/crm_simples/
│   ├── config/                        # Segurança, JWT, CORS e suporte à SPA
│   ├── controller/                    # Contratos HTTP da API
│   ├── dto/                           # Objetos de entrada e saída da API
│   ├── exception/                     # Exceções e respostas de erro
│   ├── model/                         # Entidades JPA e enums do domínio
│   ├── repository/                    # Consultas ao banco de dados
│   └── service/                       # Regras de negócio
├── src/main/resources/
│   ├── application.properties         # Configuração da aplicação
│   ├── db/migration/                  # Migrations do Flyway (schema versionado)
│   └── static/                        # Build do frontend servido pelo Spring
├── src/test/                          # Testes e configuração do banco H2
└── docs/                              # Documentação técnica
```

Consulte [a documentação de arquitetura](docs/ARQUITETURA.md) para os limites de cada camada e o fluxo entre frontend, API e banco de dados.

## Como executar localmente

### Pré-requisitos

- Java 21
- Node.js 20 ou superior
- MySQL 8 ou superior

### 1. Configure o banco e as variáveis locais

Crie o banco:

```sql
CREATE DATABASE crm_simples;
```

Crie um arquivo `.env` na raiz do projeto. Ele não deve ser versionado:

```env
DB_PASSWORD=sua_senha_do_mysql
JWT_SECRET=uma_chave_secreta_com_pelo_menos_32_caracteres
# Opcional em desenvolvimento; em produção, use o domínio do frontend.
ALLOWED_ORIGINS=http://localhost:5173
```

O usuário do MySQL é configurado em `src/main/resources/application.properties` e, por padrão, é `root`.

### 2. Execute o backend

O perfil padrão é `prod` (o mais seguro). Para rodar localmente com logs de debug, defina `SPRING_PROFILES_ACTIVE=dev`. Se o seu MySQL local não tiver SSL, defina também `DB_SSL_MODE=DISABLED`.

```bash
./mvnw spring-boot:run
```

A API estará disponível em `http://localhost:8080`.

### 3. Execute o frontend em desenvolvimento

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:5173`. Em desenvolvimento, o frontend chama a API em `http://localhost:8080`; esse endereço pode ser alterado com `VITE_API_BASE_URL`.

### Build integrado para produção

Para servir o frontend pelo próprio Spring Boot:

```bash
cd frontend
npm run build
```

O build é gerado em `src/main/resources/static`. Depois, inicie o backend e acesse `http://localhost:8080`.

## Primeiro uso com Docker (passo a passo)

1. Copie `.env.example` para `.env` (o `.env` nunca vai para o Git).
2. Preencha `DB_PASSWORD`, `DB_ROOT_PASSWORD` (diferente da anterior) e `JWT_SECRET`
   (mínimo 32 caracteres). Para gerar: `openssl rand -base64 32`. `DB_USER` não pode ser `root`.
3. `docker compose up -d`. O MySQL cria o usuário e o banco sozinho; as tabelas vêm das migrations.
4. Guarde essas senhas em um gerenciador de senhas.

Se já existir um volume antigo do MySQL, o usuário novo não é criado sozinho: apague o volume
(`docker compose down -v`, **apaga os dados**) ou crie o usuário à mão.

## Executando com Docker

Sobe o backend (que já serve o frontend buildado) e um MySQL, sem precisar instalar Java, Node ou MySQL na máquina.

### 1. Configure as variáveis de ambiente

Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

Edite o `.env` e preencha pelo menos `DB_USER`, `DB_PASSWORD` e `JWT_SECRET` (uma string aleatória com pelo menos 32 caracteres). O `.env` nunca deve ser commitado.

### 2. Suba os containers

```bash
docker compose up --build
```

Isso builda a imagem do backend (que já inclui o frontend compilado, ver `Dockerfile`), sobe um MySQL com volume persistente e aguarda o banco ficar saudável antes de iniciar o backend.

### 3. Acesse a aplicação

A aplicação completa (API + frontend) fica disponível em `http://localhost:8080`.

### Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `DB_HOST` | Host do MySQL. Ignorada pelo `docker-compose.yml`, que sempre aponta para o serviço `mysql` internamente. |
| `DB_PORT` | Porta do MySQL (padrão `3306`). |
| `DB_NAME` | Nome do banco (padrão `crm_simples`). |
| `DB_USER` | Usuário do MySQL. |
| `DB_PASSWORD` | Senha do MySQL — obrigatória, sem valor padrão. |
| `DB_SSL_MODE` | Modo SSL da conexão com o MySQL (padrão `REQUIRED`; use `DISABLED` num MySQL local sem SSL). |
| `PORT` | Porta HTTP (padrão `8080`). Plataformas de hospedagem costumam definir esta variável. |
| `JWT_SECRET` | Segredo usado para assinar os tokens JWT — obrigatório, mínimo de 32 caracteres. |
| `ALLOWED_ORIGINS` | Origens permitidas para CORS, separadas por vírgula. |
| `SPRING_PROFILES_ACTIVE` | Perfil do Spring Boot: `prod` (padrão), `dev` ou `demo` (ver `application-*.properties`). |
| `DEMO_SEED_ENABLED` | Liga a conta demo (`demo@example.com`) na inicialização — usar só em ambiente de apresentação. O perfil `demo` já a mantém sempre ligada. |
| `JAVA_OPTS` | Opções da JVM no container (padrão limita a memória a 70% do que o container tiver). |

## Demonstração (sem banco)

O perfil `demo` roda com um banco H2 **em memória**, sem MySQL, e cria a conta demo com dados totalmente fictícios (clientes `@example.com`, telefones `90000-xxxx`). Tudo é apagado e recriado a cada reinício — nunca use com dados reais.

```bash
SPRING_PROFILES_ACTIVE=demo JWT_SECRET=uma_chave_com_pelo_menos_32_caracteres ./mvnw spring-boot:run
```

Entre com `demo@example.com` (a tela de login oferece um botão que preenche as credenciais; a senha está em `DemoSeeder.java`). O `JWT_SECRET` continua obrigatório e nunca fica no código.

No perfil `demo` a conta é compartilhada por todos os visitantes, então o **cadastro de novas contas e a alteração de nome/senha ficam bloqueados** (HTTP 403 no backend e telas ajustadas). Não existem endpoints de exclusão de conta nem de troca de e-mail, e "Esqueci minha senha" é só um aviso na interface. Fora do perfil `demo` nada disso muda.

### Publicar a demonstração no Render (plano gratuito)

O arquivo [`render.yaml`](render.yaml) descreve um serviço web Docker no plano `free`, com `SPRING_PROFILES_ACTIVE=demo`, health check em `/api/health` e `JWT_SECRET` gerado pelo próprio Render (nenhum segredo fica no repositório). Para usar: no painel do Render, **New → Blueprint**, aponte para o repositório e confirme. O deploy automático está desligado (`autoDeployTrigger: "off"`).

Limites do plano gratuito (documentação oficial do Render, conferida em 04/12/2026 — reconfira antes de publicar): 0,1 CPU e 512 MB de RAM; o serviço dorme após 15 minutos sem tráfego e leva cerca de 1 minuto para acordar; 750 horas gratuitas por mês; disco efêmero. A documentação lida não afirma explicitamente que o plano gratuito aceita serviços Docker, então isso precisa ser confirmado no próprio painel ao criar o serviço.

Uso de memória medido (jar no perfil `demo`, JDK 21 no Windows, após ~160 requisições): com `-Xmx256m -XX:TieredStopAtLevel=1 -XX:+UseSerialGC` o processo ficou em ~350 MB de working set (memória nativa reservada pela JVM: ~434 MB); com heap de 358 MB (70% de 512 MB) ficou em ~400 MB. É uma estimativa: não substitui testar o `Dockerfile` no Render (Linux/Alpine e CPU de 0,1 podem se comportar diferente, principalmente na inicialização).

## Endpoints principais

Todas as rotas abaixo começam com `/api`. As rotas marcadas como **Sim** exigem o cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Descrição | Autenticação |
| --- | --- | --- | --- |
| POST | `/usuarios` | Cria uma conta | Não |
| GET | `/usuarios/perfil` | Retorna o perfil do usuário | Sim |
| PUT | `/usuarios/perfil` | Atualiza nome e/ou senha | Sim |
| POST | `/auth/login` | Autentica e retorna o JWT | Não |
| GET | `/clientes` | Lista clientes paginados; aceita `pagina`, `tamanho`, `termo` e `status` | Sim |
| GET | `/clientes/{id}` | Busca um cliente | Sim |
| POST | `/clientes` | Cria um cliente | Sim |
| PUT | `/clientes/{id}` | Atualiza os dados cadastrais | Sim |
| PUT | `/clientes/{id}/status` | Altera a etapa do funil | Sim |
| DELETE | `/clientes/{id}` | Remove um cliente | Sim |
| GET | `/dashboard` | Retorna os indicadores do funil | Sim |
| GET | `/agendamentos` | Lista agendamentos; aceita `data`, `inicio` e `fim` | Sim |
| POST | `/agendamentos` | Cria um agendamento | Sim |
| PUT | `/agendamentos/{id}` | Atualiza um agendamento | Sim |
| DELETE | `/agendamentos/{id}` | Remove um agendamento | Sim |

## Banco de dados e migrations

O schema do banco é versionado com [Flyway](https://flywaydb.org/) — o Hibernate **nunca** cria ou altera tabelas (`spring.jpa.hibernate.ddl-auto=validate` em todos os ambientes, produção e teste). Ele só confere se as entidades JPA batem com o schema que o Flyway já aplicou; se não baterem, a aplicação falha ao subir em vez de alterar o banco silenciosamente.

- **Onde ficam as migrations:** `src/main/resources/db/migration/`, arquivos `V{numero}__{descricao}.sql` (ex.: `V1__init.sql`). O Flyway aplica em ordem crescente de versão, uma única vez cada, e registra o histórico na tabela `flyway_schema_history`.
- **Como criar uma nova migration:** nunca edite um arquivo `V*.sql` já aplicado (em produção ou já commitado). Crie um novo arquivo com o próximo número — ex. `V2__adiciona_campo_x.sql` — com o `ALTER TABLE`/`CREATE TABLE` necessário. Ele será aplicado automaticamente na próxima inicialização da aplicação, em qualquer ambiente (produção, dev, CI).
- **Regra permanente:** `ddl-auto=update` (ou `create`/`create-drop` fora de teste) nunca deve voltar a ser usado em produção. Toda mudança de schema entra por uma migration nova, revisável e reproduzível. Detalhes de por que isso importa e como o fluxo de inicialização funciona: [`docs/FLYWAY.md`](docs/FLYWAY.md).

## Qualidade

```bash
# Backend: executa os testes usando H2 em memória
./mvnw test

# Frontend: valida tipos e gera a versão de produção
cd frontend
npm exec tsc -- --noEmit
npm run build
```

## Próximos passos sugeridos

- Módulos de Financeiro e Orçamentos (hoje indisponíveis; o card de Orçamentos em Meu Dia mostra "Em breve")
- **Pendência:** migrar o React Router para a v7 (mudança major; corrige as 2 vulnerabilidades restantes do `npm audit`, adiada de propósito)
- Papéis e permissões para ações administrativas, como exclusões
- Testes de API para complementar os testes de regras de negócio

## Autor

Kaique Oliveira — [GitHub](https://github.com/KaiqueOfS) · [LinkedIn](https://linkedin.com/in/kaique-oliveira)
