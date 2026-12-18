# Orbis CRM

CRM simples para quem atende cliente sozinho: o barbeiro, o mecânico ou o freelancer abre o app e sabe quem chamar hoje, sem aprender a operar um CRM.

![Funil de vendas do Orbis, com a contagem de clientes por etapa e a taxa de conversão](docs/assets/funil.png)

![Java 21](https://img.shields.io/badge/Java-21-007396?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5-6DB33F?logo=springboot&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

## O que tem

- **Funil de vendas:** cada cliente fica em uma etapa (`NOVO`, `CONTATADO`, `NEGOCIACAO`, `PROPOSTA`, `GANHO` ou `PERDIDO`), com a contagem por etapa, a taxa de conversão e as entradas por semana.
- **Meu Dia:** o próximo compromisso, os pendentes, os concluídos e os atrasados do dia, numa tela só.
- **Agenda:** visões Hoje, Semana e Mês; cria, edita, conclui e exclui compromissos.
- **Clientes:** cadastro com histórico e atalho para abrir a conversa no WhatsApp.
- Cada conta vê apenas os próprios dados, com login por JWT.

## Rodar localmente

Com Docker você sobe o backend (que já serve o frontend compilado) e um MySQL, sem instalar Java, Node ou MySQL na máquina.

### 1. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

Edite o `.env` e preencha pelo menos `DB_USER` (use `crm_app`, nunca `root`), `DB_PASSWORD`, `DB_ROOT_PASSWORD` (diferente de `DB_PASSWORD`, usada só pelo container do banco) e `JWT_SECRET` (uma string aleatória com pelo menos 32 caracteres). O `.env` nunca deve ser commitado.

### 2. Suba os containers

```bash
docker compose up --build
```

Isso monta a imagem do backend (que já inclui o frontend compilado, ver `Dockerfile`), sobe um MySQL com volume persistente e espera o banco ficar saudável antes de iniciar o backend.

### 3. Acesse a aplicação

API e frontend ficam em `http://localhost:8080`.

### Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `DB_HOST` | Host do MySQL. Ignorada pelo `docker-compose.yml`, que sempre aponta para o serviço `mysql`. |
| `DB_PORT` | Porta do MySQL (padrão `3306`). |
| `DB_NAME` | Nome do banco (padrão `crm_simples`). |
| `DB_USER` | Usuário do MySQL usado pela aplicação (padrão `crm_app`). No Docker ele é criado com acesso só ao banco `DB_NAME`. |
| `DB_PASSWORD` | Senha do usuário `DB_USER`. Obrigatória, sem valor padrão. |
| `DB_ROOT_PASSWORD` | Senha do `root` do MySQL, exigida pelo `docker-compose.yml` e usada só pelo container do banco. Precisa ser diferente de `DB_PASSWORD`. |
| `DB_SSL_MODE` | Modo SSL da conexão com o MySQL (padrão `REQUIRED`; use `DISABLED` num MySQL local sem SSL). |
| `PORT` | Porta HTTP (padrão `8080`). |
| `JWT_SECRET` | Segredo que assina os tokens JWT. Obrigatório, mínimo de 32 caracteres. |
| `ALLOWED_ORIGINS` | Origens permitidas para CORS, separadas por vírgula. |
| `SPRING_PROFILES_ACTIVE` | Perfil do Spring Boot: `prod` (padrão), `dev` ou `demo`. |
| `DEMO_SEED_ENABLED` | Liga a conta demo (`demo@example.com`) na inicialização. Use só em ambiente de apresentação. |
| `JAVA_OPTS` | Opções da JVM no container (o padrão limita o heap a 70% da memória do container). |

### Sem Docker

Precisa de Java 21, Node.js 20 ou superior e MySQL 8 ou superior.

1. Crie o banco: `CREATE DATABASE crm_simples;`
2. Crie um `.env` na raiz com `DB_PASSWORD`, `JWT_SECRET` e, se quiser, `ALLOWED_ORIGINS=http://localhost:5173`. O usuário padrão é `crm_app` (`src/main/resources/application.properties`): crie-o no MySQL com permissões apenas no banco `crm_simples` e defina `DB_USER` se usar outro nome.
3. O perfil padrão é `prod`. Para desenvolver, defina `SPRING_PROFILES_ACTIVE=dev` (e `DB_SSL_MODE=DISABLED` se o seu MySQL não tiver SSL) e rode `./mvnw spring-boot:run`. A API sobe em `http://localhost:8080`.
4. Em outro terminal: `cd frontend && npm install && npm run dev`. O frontend fica em `http://localhost:5173` e chama a API em `http://localhost:8080` (mude com `VITE_API_BASE_URL`).
5. Para servir o frontend pelo próprio Spring, rode `npm run build` dentro de `frontend`: o resultado vai para `src/main/resources/static`.

### Perfil demo

O perfil `demo` usa um banco H2 em memória, sem MySQL, e cria a conta `demo@example.com` com dados fictícios. Tudo é apagado a cada reinício.

```bash
SPRING_PROFILES_ACTIVE=demo JWT_SECRET=uma_chave_com_pelo_menos_32_caracteres ./mvnw spring-boot:run
```

A senha da conta demo está em `DemoSeeder.java`. Nesse perfil, cadastro de novas contas e troca de nome ou senha ficam bloqueados. O repositório traz um [`render.yaml`](render.yaml) com a configuração para publicar o perfil demo no Render.

## Telas

### Meu Dia

![Meu Dia: compromisso atrasado em destaque e a lista do dia](docs/assets/meu-dia.png)

### Agenda

![Agenda com os compromissos do período](docs/assets/agenda.png)

### Clientes

![Clientes: lista por etapa e detalhe com histórico](docs/assets/clientes.png)

As capturas são do perfil `demo`, com dados fictícios.

## Estrutura

```text
crm-simples/
├── frontend/                  # React + TypeScript (Vite, Tailwind, Radix UI)
├── src/main/java/.../         # Spring Boot: config, controller, dto, model, repository, service
├── src/main/resources/
│   ├── db/migration/          # Migrations do Flyway
│   └── static/                # Build do frontend servido pelo Spring
├── src/test/                  # Testes (H2 em memória)
├── docs/                      # Documentação técnica e imagens
├── Dockerfile
└── docker-compose.yml
```

Documentação:

- [Arquitetura](docs/ARQUITETURA.md): limites de cada camada e o fluxo entre frontend, API e banco.
- [Produto](docs/PRODUCT.md): para quem o Orbis é feito e o que ele não pretende ser.
- [DTOs](docs/DTO-ARCHITECTURE.md): por que a API não expõe as entidades JPA.
- [Flyway](docs/FLYWAY.md): como o schema é versionado e como criar uma migration.
- [Auditoria de dados](docs/DATA-AUDIT.md): colunas `created_at` e `updated_at`.
- [Rate limiting](docs/RATE-LIMITING.md): limite de tentativas no login.
- [LGPD](docs/LGPD.md): requisitos de privacidade atendidos, exportação e exclusão da conta.

## API

Todas as rotas começam com `/api`. As marcadas com **Sim** exigem `Authorization: Bearer <token>`.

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

## Banco de dados

O schema é versionado com [Flyway](https://flywaydb.org/): o Hibernate só confere se as entidades batem com o schema (`ddl-auto=validate`) e nunca cria nem altera tabelas. Migrations ficam em `src/main/resources/db/migration/` como `V{numero}__{descricao}.sql`. Nunca edite uma migration já aplicada; crie uma nova com o próximo número. Detalhes em [docs/FLYWAY.md](docs/FLYWAY.md).

## Testes

```bash
# Backend (H2 em memória)
./mvnw test

# Frontend: tipos e build de produção
cd frontend
npm exec tsc -- --noEmit
npm run build
```

## Próximos passos

- Módulos de Financeiro e Orçamentos (hoje indisponíveis; o card de Orçamentos em Meu Dia mostra "Em breve").
- Migrar o React Router para a v7, que corrige as 2 vulnerabilidades restantes do `npm audit`.
- Papéis e permissões para ações administrativas, como exclusões.
- Testes de API para complementar os testes de regras de negócio.

## Autor

Kaique Oliveira — [GitHub](https://github.com/KaiqueOfS) · [LinkedIn](https://linkedin.com/in/kaique-oliveira)
