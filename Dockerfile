# Orbis CRM. Explicacoes em docs/DEPLOY.md, secao "Dockerfile".

# Estagio 1: frontend e jar (Maven Wrapper; Node pelo apk)
FROM --platform=$BUILDPLATFORM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app
RUN apk add --no-cache nodejs npm wget unzip
# Dependencias antes do codigo, para aproveitar o cache
COPY mvnw ./
COPY .mvn ./.mvn
COPY pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline
COPY frontend/package.json frontend/package-lock.json ./frontend/
RUN cd frontend && npm ci
# Sem VITE_API_BASE_URL: API na mesma origem
COPY frontend ./frontend
RUN cd frontend && npm run build
# So acrescenta: o static gerado acima permanece
COPY src ./src
RUN ./mvnw -B -q -DskipTests package

# Estagio 2: so a JRE
# Hospedagem da demo roda em ARM64: o estagio final precisa ser arm64
FROM --platform=linux/arm64 eclipse-temurin:21-jre-jammy AS runtime
WORKDIR /app
# Usuario sem root (UID numerico, sem RUN: o builder pode rodar em outra arquitetura)
COPY --from=build --chown=10001:10001 /app/target/crm-simples-*.jar app.jar
USER 10001:10001
# Memoria para planos gratuitos (~512 MB)
ENV JAVA_OPTS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k"
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
