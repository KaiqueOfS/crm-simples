# Publicação do Orbis CRM

## Demonstração no SnapDeploy

URL: https://orbis-crm-demo-9222d.containers.snapdeploy.app

### Variáveis

| Variável | Valor |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `demo` |
| `APP_DEMO_SEED_ENABLED` | `true` |
| `APP_CORS_ALLOWED_ORIGINS` | `https://orbis-crm-demo-9222d.containers.snapdeploy.app` |
| `ALLOWED_ORIGINS` | `https://orbis-crm-demo-9222d.containers.snapdeploy.app` |
| `JWT_SECRET` | segredo gerado fora do repositório, com 32 caracteres ou mais; nunca fazer commit |

Para gerar o segredo no PowerShell, direto para a área de transferência:

```powershell
$b = New-Object byte[] 48; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b) | Set-Clipboard
```

### Avisos

- O SnapDeploy lê o `.env.example` e **pré-preenche** `SPRING_PROFILES_ACTIVE=dev` e
  `APP_DEMO_SEED_ENABLED=false`. Corrija os dois na tela de variáveis **antes** do deploy.
  No `.env.example` do repositório a segunda aparece como `DEMO_SEED_ENABLED`; confira na tela
  qual nome veio e deixe `APP_DEMO_SEED_ENABLED=true`.
- Deixe **"Auto Deploy on Push" desligado**: o plano grátis tem 5 deploys a cada 12 horas.
- O banco é em memória: cada reinício apaga tudo e recria os dados fictícios.
- Login na demo: 10 tentativas por minuto por IP. A conta demo, compartilhada, aceita até 300
  por minuto no total.
- **Confira depois do primeiro deploy** se o IP do visitante está chegando: erre a senha 11
  vezes numa rede e tente entrar por outra (o celular fora do Wi-Fi). Se a segunda também for
  recusada, o proxy da plataforma não está na lista de confiáveis: defina
  `SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES` com uma expressão regular que cubra os IPs dele.

### Teste de memória (10/12/2026)

Cópia limpa da branch, com o cache do Maven vazio, no Windows (sem Docker):

| Etapa | Limite usado | Resultado |
|---|---|---|
| `npm ci` | `NODE_OPTIONS=--max-old-space-size=384` | passou, 8 s |
| `npm run build` | idem | passou, 5 s |
| `./mvnw -B -DskipTests package` | `MAVEN_OPTS=-Xmx384m` | passou, 24 s |
| Jar no perfil `demo` | `-Xmx256m` | health `UP`, login demo, aviso e páginas legais ok |

Isso limita a memória do Node e da JVM, mas **não** reproduz um container de 512 MB: o tempo
e a memória reais só aparecem no primeiro build do SnapDeploy. Se ele falhar, gere o jar na sua
máquina e publique por "Upload JAR", com as mesmas variáveis.

## Dockerfile

Limites do plano grátis: 2 estágios, até 3.000 bytes, build de até 10 minutos com 512 MB.
Para sobrar folga, o `Dockerfile` fica curto e as explicações ficam aqui.

- **Um jar só.** O frontend (React/Vite) é buildado para `src/main/resources/static`
  (`outDir` do `vite.config.ts`) e o Spring Boot serve API e telas na mesma origem.
- **Dois estágios** (build e runtime), por causa do limite da plataforma. Por isso o frontend
  e o backend são buildados juntos, sobre o JDK 21, com Node instalado pelo `apk`.
- **Maven Wrapper**: garante a mesma versão do Maven usada localmente e no CI. `wget` e `unzip`
  são o que o wrapper precisa para baixá-lo.
- **Cache de camadas**: primeiro as listas de dependências (`pom.xml`, `package-lock.json`),
  depois o código.
- **Sem `VITE_API_BASE_URL`**: assim a API é chamada na mesma origem. Não copie um
  `frontend/.env` para dentro da imagem (o `.dockerignore` já exclui).
- **`.dockerignore` ignora `src/main/resources/static/`**: um build antigo da máquina local
  sobrescreveria o frontend gerado na imagem.
- **Runtime só com JRE 21 e usuário não-root (`orbis`)**: se a aplicação for comprometida, o
  processo não tem privilégio de root. Nada do estágio de build vai para a imagem final.
- **Memória**: `JAVA_OPTS` respeita o limite do container e pode ser sobrescrito por variável.
