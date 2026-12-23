# Étape 1 : construction du jar avec le Maven Wrapper.
FROM eclipse-temurin:21-jdk-alpine AS construction
WORKDIR /src
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
# Dépendances dans une couche à part : tant que pom.xml ne change pas, Docker la réutilise.
RUN ./mvnw -q dependency:go-offline
COPY src/ src/
RUN ./mvnw -q -DskipTests package

# Base de localisation DB-IP « lite » (CC BY 4.0) : ville et réseau approximatifs des visites. Celle du mois, sinon
# du mois d'avant ; indisponible, l'image est construite sans et les visites n'ont pas de lieu.
FROM alpine:3 AS geo
RUN mkdir /geo; for base in city asn; do for age in 0 2678400; do \
      mois=$(date -u -d "@$(($(date +%s) - age))" +%Y-%m); \
      wget -qO /tmp/$base.gz "https://download.db-ip.com/free/dbip-$base-lite-$mois.mmdb.gz" \
        && gunzip -c /tmp/$base.gz > /geo/$base.mmdb && break; \
    done; done; true

# Étape 2 : exécution sur un JRE seul, utilisateur non-root.
# /data/fichiers existe dans l'image et appartient à app : un volume Docker neuf monté là en hérite (sinon root, écriture refusée).
FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S app && adduser -S -G app app \
    && mkdir -p /data/fichiers && chown -R app:app /data
WORKDIR /app
COPY --from=construction /src/target/*.jar app.jar
COPY --from=geo /geo geo
USER app
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75" \
    FICHIERS_DIR=/data/fichiers
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD wget -qO- localhost:8080/actuator/health || exit 1
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
