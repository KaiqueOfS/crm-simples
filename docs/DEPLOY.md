# Publicação do Orbis CRM

## Demonstração no SnapDeploy (plano gratuito)

URL: https://orbis-crm-demo-9222d.containers.snapdeploy.app

O plano dá **5 deploys a cada 12 horas**. Siga na ordem.

**Antes de tudo:** o deploy sai da `main`. Junte o pull request com as mudanças e atualize a sua
cópia (`git checkout main`, depois `git pull`).

### 1. Verifique na sua máquina

Na raiz do projeto:

```powershell
.\scripts\verificar-deploy.ps1
```

Se o Windows bloquear a execução de scripts:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\verificar-deploy.ps1
```

Só siga se terminar com **PRONTO PARA DEPLOY**.

### 2. Crie o deploy

- **Deploy from GitHub**, branch **`main`**
- **Container Small**
- **Auto Deploy on Push: DESLIGADO**

### 3. Porta

`8080`

### 4. Tela de banco de dados

O SnapDeploy vê os drivers de MySQL e PostgreSQL no `pom.xml` e pede um "add-on". A demo usa
banco em memória (H2): marque **"I'm using an external / hosted"** nos **dois** e **não crie banco**.

### 5. Tela de variáveis

A tela vem pré-preenchida a partir do `.env.example`. Deixe assim:

| Variável | Valor |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `demo` (vem como `dev`: **troque**) |
| `APP_DEMO_SEED_ENABLED` | `true` |
| `APP_CORS_ALLOWED_ORIGINS` | `https://orbis-crm-demo-9222d.containers.snapdeploy.app` |
| `ALLOWED_ORIGINS` | `https://orbis-crm-demo-9222d.containers.snapdeploy.app` |
| `JWT_SECRET` | cole o segredo gerado abaixo |

- `DB_PASSWORD` e demais variáveis `DB_*`: a demo não usa. Se a tela exigir `DB_PASSWORD`,
  preencha com `nao-usado`.
- No perfil `demo` a conta demo é criada mesmo que a variável de seed fique como `false`.
- O perfil `demo` é o que não pode faltar: com `dev`, a aplicação tenta conectar a um MySQL.

Gere o segredo no seu computador. O comando copia direto para a área de transferência, sem
mostrar na tela; cole no campo e **não salve em arquivo nenhum**:

```powershell
$b = New-Object byte[] 48; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b) | Set-Clipboard
```

### 6. Depois do deploy

Saúde (deve mostrar `UP`):

```powershell
Invoke-RestMethod https://orbis-crm-demo-9222d.containers.snapdeploy.app/actuator/health
```

Login demo (deve devolver um `token`):

```powershell
Invoke-RestMethod https://orbis-crm-demo-9222d.containers.snapdeploy.app/api/auth/login -Method Post -ContentType "application/json" -Body '{"email":"demo@example.com","senha":"Orbis123"}'
```

HSTS pelo proxy (deve mostrar `max-age=31536000 ; includeSubDomains`; se vier vazio, o proxy
não está sendo reconhecido):

```powershell
(Invoke-WebRequest https://orbis-crm-demo-9222d.containers.snapdeploy.app/ -UseBasicParsing).Headers["Strict-Transport-Security"]
```

IP do visitante: erre a senha 11 vezes numa rede e tente entrar por outra (o celular fora do
Wi-Fi). Se a segunda também for recusada, todos estão dividindo o mesmo limite: defina
`SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES` com uma expressão regular que cubra os IPs do proxy.

## O que saber sobre a demo

- O banco é em memória: cada reinício apaga tudo e recria os dados fictícios.
- Login: 10 tentativas por minuto por IP. A conta demo, compartilhada, aceita até 300 por
  minuto no total.
- Ao acordar depois de dormir, o container leva o tempo de subida inteiro. Em um núcleo de PC
  são cerca de 8 s; com 0,25 vCPU, espere bem mais.

## O que o script verifica

Trabalha numa cópia limpa do último commit, numa pasta temporária (não lê o `.env`):

- no máximo 2 linhas `FROM` e 3.000 bytes no `Dockerfile`;
- `mvnw test` e checagem de tipos do frontend;
- build com `NODE_OPTIONS=--max-old-space-size=384`, `MAVEN_OPTS=-Xmx384m` e cache Maven vazio
  (alerta acima de 8 minutos, falha acima de 10);
- sobe o jar no perfil `demo` com `-Xmx256m`, um `JWT_SECRET` temporário e o seed como `false`;
  confere saúde, login demo e HSTS, e mede a subida com e sem os ajustes de inicialização.

Ele **não** roda Docker nem reproduz o container de 512 MB e 0,25 vCPU. Se o build falhar no
SnapDeploy, gere o jar (`.\mvnw.cmd -B -DskipTests package`, depois de `npm run build` em
`frontend`) e publique por "Upload JAR", com as mesmas variáveis.

## Dockerfile

Limites do plano grátis: 2 estágios, até 3.000 bytes, build de até 10 minutos com 512 MB.
Para sobrar folga, o `Dockerfile` fica curto e as explicações ficam aqui.

- **Um jar só.** O frontend (React/Vite) é buildado para `src/main/resources/static`
  (`outDir` do `vite.config.ts`) e o Spring Boot serve API e telas na mesma origem.
- **Dois estágios** (build e runtime), por causa do limite da plataforma. Por isso o frontend
  e o backend são buildados juntos, sobre o JDK 21, com Node instalado pelo `apk`.
- **Arquiteturas**: a hospedagem da demo roda em ARM64. O build usa a arquitetura do
  construtor (`$BUILDPLATFORM`, o jar não depende dela) e o runtime é fixo em `linux/arm64`.
  Para rodar a imagem em um PC x86, o Docker precisa de emulação ou da troca dessa linha.
- **Sem `RUN` no estágio final**: o construtor pode não conseguir executar binários ARM64.
  Por isso o usuário é o UID numérico `10001`, sem `adduser`.
- **Maven Wrapper**: garante a mesma versão do Maven usada localmente e no CI. `wget` e `unzip`
  são o que o wrapper precisa para baixá-lo.
- **Cache de camadas**: primeiro as listas de dependências (`pom.xml`, `package-lock.json`),
  depois o código.
- **Sem `VITE_API_BASE_URL`**: assim a API é chamada na mesma origem. Não copie um
  `frontend/.env` para dentro da imagem (o `.dockerignore` já exclui).
- **`.dockerignore` ignora `src/main/resources/static/`**: um build antigo da máquina local
  sobrescreveria o frontend gerado na imagem.
- **Runtime só com JRE 21 e usuário não-root**: se a aplicação for comprometida, o processo
  não tem privilégio de root. Nada do estágio de build vai para a imagem final.
- **Memória**: `JAVA_OPTS` respeita o limite do container e pode ser sobrescrito por variável.
