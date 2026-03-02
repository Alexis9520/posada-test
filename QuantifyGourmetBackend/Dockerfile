# ═══════════════════════════════════════════════════════
# BUILD STAGE
# ═══════════════════════════════════════════════════════
FROM gradle:8.5-jdk21-alpine AS build
WORKDIR /app

# Copiar archivos de configuración de Gradle
COPY build.gradle.kts settings.gradle.kts ./
COPY gradle ./gradle

# Descargar dependencias (cache layer)
RUN gradle dependencies --no-daemon

# Copiar código fuente
COPY src ./src

# Build del proyecto (sin tests para velocidad en CI/CD)
RUN gradle bootJar --no-daemon -x test

# ═══════════════════════════════════════════════════════
# RUNTIME STAGE
# ═══════════════════════════════════════════════════════
FROM eclipse-temurin:21-jre-alpine

# Instalar herramientas necesarias
RUN apk add --no-cache wget curl

# Crear usuario no-root para seguridad
RUN addgroup -S spring && adduser -S spring -G spring

# Directorio de la aplicación
WORKDIR /app

# Copiar el JAR desde el build stage
COPY --from=build /app/build/libs/*.jar app.jar

# Cambiar permisos
RUN chown -R spring:spring /app

# Usar usuario no-root
USER spring:spring

# Health check (ajustado para producción)
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:${PORT:-${SERVER_PORT:-8080}}/actuator/health || exit 1

# Puerto expuesto (metadata)
EXPOSE 8080

# Variables de entorno por defecto
ENV SERVER_PORT=8080 \
    PORT=8080 \
    SPRING_PROFILES_ACTIVE=prod \
    JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom"

# Entrypoint con soporte para variables de entorno
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
