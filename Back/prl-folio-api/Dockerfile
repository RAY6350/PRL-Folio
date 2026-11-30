# Étape 1 : construction du jar avec le Maven Wrapper.
FROM eclipse-temurin:21-jdk-alpine AS construction
WORKDIR /src
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
COPY src/ src/
RUN ./mvnw -q -DskipTests package

# Étape 2 : exécution sur un JRE seul, utilisateur non-root.
FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S app && adduser -S -G app app \
    && mkdir /fichiers && chown app:app /fichiers
WORKDIR /app
COPY --from=construction /src/target/*.jar app.jar
USER app
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75" \
    FICHIERS_DIR=/fichiers
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD wget -qO- localhost:8080/actuator/health || exit 1
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
