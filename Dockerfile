# =========================================================================
# Dockerfile — Orbis CRM (Sprint 16.2.1)
#
# Respeita a arquitetura já existente do projeto: o frontend (React/Vite)
# é buildado e cai DENTRO do backend (src/main/resources/static — ver
# frontend/vite.config.ts, "outDir"), e o Spring Boot serve os dois
# (API + SPA) de um único jar, na mesma origem. Não há dois deploys
# separados aqui, só um: este Dockerfile só reproduz em container o mesmo
# processo (npm run build → mvn package) que já roda localmente.
#
# São só 2 estágios (build e runtime) porque há plataformas gratuitas que
# não aceitam mais que isso (issue #5). Por isso frontend e backend são
# buildados no mesmo estágio, sobre a imagem do JDK, com o Node instalado
# pelo apk.
#
# IMPORTANTE (ver auditoria da Sprint 16.2): o frontend só deve ser
# buildado aqui SEM VITE_API_BASE_URL definido, para que a API seja
# chamada em runtime pela mesma origem (comportamento padrão de
# frontend/lib/api.ts em produção). Não copie um frontend/.env com
# VITE_API_BASE_URL apontando para localhost para dentro desta imagem.
# =========================================================================

# ---- Estágio 1: build (frontend + jar) ---------------------------------
# Usa o Maven Wrapper do próprio projeto (mvnw + .mvn/wrapper) em vez de
# uma imagem com Maven pré-instalado — garante a mesma versão do Maven
# (3.9.15, ver .mvn/wrapper/maven-wrapper.properties) usada localmente e
# no CI. nodejs/npm são para o build do frontend; wget/unzip são o que o
# wrapper precisa para baixar o Maven. Nada disso vai para a imagem final.
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app

RUN apk add --no-cache nodejs npm wget unzip

# A ordem abaixo aproveita o cache de camadas: primeiro o que muda pouco
# (listas de dependências), depois o código-fonte. Assim, mexer no código
# não baixa de novo o Maven nem os pacotes.
COPY mvnw ./
COPY .mvn ./.mvn
COPY pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

COPY frontend/package.json frontend/package-lock.json ./frontend/
RUN cd frontend && npm ci

COPY frontend ./frontend
# Sem VITE_API_BASE_URL de propósito — produção usa mesma origem.
# O resultado cai em /app/src/main/resources/static, por causa do outDir
# configurado em vite.config.ts.
RUN cd frontend && npm run build

# Não apaga o static gerado acima: o COPY só acrescenta os arquivos de src
# (e o .dockerignore deixa de fora um static antigo da máquina local).
COPY src ./src
RUN ./mvnw -B -q -DskipTests package

# ---- Estágio 2: runtime -------------------------------------------------
FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

# Roda como usuário não-root: se a aplicação for comprometida (RCE em
# alguma dependência, por exemplo), o processo não tem privilégio de
# root dentro do container.
RUN addgroup -S orbis && adduser -S orbis -G orbis

COPY --from=build /app/target/crm-simples-*.jar app.jar

USER orbis

# Limites de memória da JVM: respeita o limite do container (planos gratuitos
# costumam ter ~512 MB). Pode ser sobrescrito via variável JAVA_OPTS.
ENV JAVA_OPTS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k"

EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
