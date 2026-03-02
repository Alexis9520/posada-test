#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# SCRIPT DE DESPLIEGUE PARA DOKKPLOY
# ═══════════════════════════════════════════════════════════════════

set -e

echo "🚀 Iniciando despliegue de QuantifyGourmet..."

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Verificar que existe el archivo .env
if [ ! -f .env ]; then
    echo -e "${RED}❌ Error: No se encontró el archivo .env${NC}"
    echo "📝 Copia .env.example a .env y configura las variables:"
    echo "   cp .env.example .env"
    exit 1
fi

# Cargar variables de entorno
export $(grep -v '^#' .env | xargs)

echo -e "${YELLOW}📋 Configuración:${NC}"
echo "   - Puerto: ${SERVER_PORT:-8080}"
echo "   - Base de datos: ${DB_NAME:-quantifygourmet}"
echo "   - Profile: ${SPRING_PROFILES_ACTIVE:-prod}"

# Detener contenedores existentes
echo -e "${YELLOW}🛑 Deteniendo contenedores existentes...${NC}"
docker-compose -f docker-compose.prod.yml down --remove-orphans

# Construir imágenes
echo -e "${YELLOW}🔨 Construyendo imágenes...${NC}"
docker-compose -f docker-compose.prod.yml build --no-cache

# Iniciar servicios
echo -e "${YELLOW}▶️  Iniciando servicios...${NC}"
docker-compose -f docker-compose.prod.yml up -d

# Esperar a que la app esté saludable
echo -e "${YELLOW}⏳ Esperando a que la aplicación esté lista...${NC}"
sleep 10

# Verificar health check
MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if curl -sf http://localhost:${SERVER_PORT:-8080}/actuator/health > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Aplicación desplegada exitosamente!${NC}"
        echo ""
        echo "📊 Endpoints disponibles:"
        echo "   - API: http://localhost:${SERVER_PORT:-8080}/api/v1"
        echo "   - Health: http://localhost:${SERVER_PORT:-8080}/actuator/health"
        echo "   - Swagger UI: http://localhost:${SERVER_PORT:-8080}/swagger-ui.html"
        echo "   - API Docs: http://localhost:${SERVER_PORT:-8080}/api-docs"
        echo ""
        echo "📝 Logs: docker-compose -f docker-compose.prod.yml logs -f app"
        exit 0
    fi
    
    RETRY_COUNT=$((RETRY_COUNT + 1))
    echo "   Intento $RETRY_COUNT de $MAX_RETRIES..."
    sleep 5
done

echo -e "${RED}❌ Error: La aplicación no respondió a tiempo${NC}"
echo "📝 Verifica los logs: docker-compose -f docker-compose.prod.yml logs app"
exit 1
