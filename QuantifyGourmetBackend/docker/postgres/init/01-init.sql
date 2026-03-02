-- Inicialización de base de datos para QuantifyGourmet
-- Este script se ejecuta automáticamente al crear el contenedor

-- Crear extensiones útiles
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Configurar timezone
SET TIMEZONE = 'America/Argentina/Buenos_Aires';

-- Crear schema si no existe
CREATE SCHEMA IF NOT EXISTS quantifygourmet;

-- Comentario para identificar la base
COMMENT ON DATABASE quantifygourmet IS 'Base de datos para sistema QuantifyGourmet - Gestión de restaurantes';
