-- ═══════════════════════════════════════════════════════════════════════════
-- V1: INITIAL SCHEMA - QuantifyGourmet
-- ═══════════════════════════════════════════════════════════════════════════
-- Fecha: 2026-01-29
-- Descripción: Esquema inicial de base de datos para el sistema de gestión
--              de restaurantes QuantifyGourmet
-- ═══════════════════════════════════════════════════════════════════════════

-- Habilitar extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: users
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    avatar_url VARCHAR(500),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP WITH TIME ZONE
);

COMMENT ON TABLE users IS 'Usuarios del sistema';
COMMENT ON COLUMN users.email IS 'Email único del usuario (usado para login)';
COMMENT ON COLUMN users.is_active IS 'Indica si el usuario está activo (soft delete)';

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_active ON users(is_active);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: restaurants
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE restaurants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    address VARCHAR(500),
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    logo_url VARCHAR(500),
    currency VARCHAR(3) NOT NULL DEFAULT 'ARS',
    timezone VARCHAR(50) NOT NULL DEFAULT 'America/Argentina/Buenos_Aires',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE restaurants IS 'Restaurantes gestionados en el sistema';

CREATE INDEX idx_restaurants_owner ON restaurants(owner_id);
CREATE INDEX idx_restaurants_active ON restaurants(is_active);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: user_restaurant_roles
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE user_restaurant_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL CHECK (role IN ('OWNER', 'ADMIN', 'MANAGER', 'CHEF', 'VIEWER')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, restaurant_id)
);

COMMENT ON TABLE user_restaurant_roles IS 'Roles de usuarios en cada restaurante';

CREATE INDEX idx_user_roles_user ON user_restaurant_roles(user_id);
CREATE INDEX idx_user_roles_restaurant ON user_restaurant_roles(restaurant_id);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: categories
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    type VARCHAR(50) NOT NULL CHECK (type IN ('INGREDIENT', 'RECIPE', 'MENU')),
    color VARCHAR(7) DEFAULT '#000000',
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE categories IS 'Categorías para ingredientes, recetas o menús';

CREATE INDEX idx_categories_restaurant ON categories(restaurant_id);
CREATE INDEX idx_categories_type ON categories(type);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: units_of_measure
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE units_of_measure (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    abbreviation VARCHAR(10) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('WEIGHT', 'VOLUME', 'UNIT', 'LENGTH')),
    conversion_factor DECIMAL(10, 6) NOT NULL DEFAULT 1.0,
    base_unit_id UUID REFERENCES units_of_measure(id),
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE units_of_measure IS 'Unidades de medida para ingredientes';

CREATE INDEX idx_uom_restaurant ON units_of_measure(restaurant_id);
CREATE INDEX idx_uom_type ON units_of_measure(type);

-- Insertar unidades de medida del sistema
INSERT INTO units_of_measure (name, abbreviation, type, conversion_factor, is_system) VALUES
-- Peso
('Kilogramo', 'kg', 'WEIGHT', 1.0, TRUE),
('Gramo', 'g', 'WEIGHT', 0.001, TRUE),
('Libra', 'lb', 'WEIGHT', 0.453592, TRUE),
('Onza', 'oz', 'WEIGHT', 0.0283495, TRUE),
-- Volumen
('Litro', 'L', 'VOLUME', 1.0, TRUE),
('Mililitro', 'ml', 'VOLUME', 0.001, TRUE),
('Galón', 'gal', 'VOLUME', 3.78541, TRUE),
('Taza', 'cup', 'VOLUME', 0.24, TRUE),
('Cucharada', 'tbsp', 'VOLUME', 0.015, TRUE),
('Cucharadita', 'tsp', 'VOLUME', 0.005, TRUE),
-- Unidad
('Unidad', 'u', 'UNIT', 1.0, TRUE),
('Docena', 'doc', 'UNIT', 12.0, TRUE),
('Caja', 'box', 'UNIT', 1.0, TRUE),
('Paquete', 'pkg', 'UNIT', 1.0, TRUE),
-- Longitud
('Metro', 'm', 'LENGTH', 1.0, TRUE),
('Centímetro', 'cm', 'LENGTH', 0.01, TRUE);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: suppliers
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    contact_name VARCHAR(100),
    email VARCHAR(255),
    phone VARCHAR(20),
    address VARCHAR(500),
    tax_id VARCHAR(50),
    payment_terms VARCHAR(255),
    delivery_days INTEGER[],
    notes TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE suppliers IS 'Proveedores de ingredientes';

CREATE INDEX idx_suppliers_restaurant ON suppliers(restaurant_id);
CREATE INDEX idx_suppliers_active ON suppliers(is_active);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: ingredients
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE ingredients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    sku VARCHAR(100),
    barcode VARCHAR(100),
    base_unit_id UUID NOT NULL REFERENCES units_of_measure(id),
    current_stock DECIMAL(12, 4) NOT NULL DEFAULT 0,
    min_stock_level DECIMAL(12, 4) DEFAULT 0,
    max_stock_level DECIMAL(12, 4),
    reorder_point DECIMAL(12, 4),
    average_cost DECIMAL(12, 4),
    last_purchase_price DECIMAL(12, 4),
    storage_location VARCHAR(100),
    shelf_life_days INTEGER,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE ingredients IS 'Ingredientes del inventario';

CREATE INDEX idx_ingredients_restaurant ON ingredients(restaurant_id);
CREATE INDEX idx_ingredients_category ON ingredients(category_id);
CREATE INDEX idx_ingredients_active ON ingredients(is_active);
CREATE INDEX idx_ingredients_sku ON ingredients(sku);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: ingredient_supplier_prices
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE ingredient_supplier_prices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    unit_price DECIMAL(12, 4) NOT NULL,
    unit_id UUID NOT NULL REFERENCES units_of_measure(id),
    minimum_order_quantity DECIMAL(12, 4) DEFAULT 1,
    lead_time_days INTEGER,
    is_preferred BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    valid_from DATE NOT NULL DEFAULT CURRENT_DATE,
    valid_until DATE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(ingredient_id, supplier_id, valid_from)
);

COMMENT ON TABLE ingredient_supplier_prices IS 'Precios de ingredientes por proveedor';

CREATE INDEX idx_isp_ingredient ON ingredient_supplier_prices(ingredient_id);
CREATE INDEX idx_isp_supplier ON ingredient_supplier_prices(supplier_id);
CREATE INDEX idx_isp_active ON ingredient_supplier_prices(is_active);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: recipes
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE recipes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    instructions TEXT,
    prep_time_minutes INTEGER,
    cook_time_minutes INTEGER,
    servings INTEGER DEFAULT 1,
    difficulty VARCHAR(20) CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    image_url VARCHAR(500),
    total_cost DECIMAL(12, 4),
    suggested_price DECIMAL(12, 4),
    food_cost_percentage DECIMAL(5, 2),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE recipes IS 'Recetas del restaurante';

CREATE INDEX idx_recipes_restaurant ON recipes(restaurant_id);
CREATE INDEX idx_recipes_category ON recipes(category_id);
CREATE INDEX idx_recipes_active ON recipes(is_active);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: recipe_ingredients
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE recipe_ingredients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipe_id UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    quantity DECIMAL(12, 4) NOT NULL,
    unit_id UUID NOT NULL REFERENCES units_of_measure(id),
    notes TEXT,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(recipe_id, ingredient_id)
);

COMMENT ON TABLE recipe_ingredients IS 'Ingredientes que componen cada receta';

CREATE INDEX idx_ri_recipe ON recipe_ingredients(recipe_id);
CREATE INDEX idx_ri_ingredient ON recipe_ingredients(ingredient_id);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: purchase_orders
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE purchase_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    supplier_id UUID NOT NULL REFERENCES suppliers(id),
    order_number VARCHAR(50) NOT NULL UNIQUE,
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SENT', 'CONFIRMED', 'SHIPPED', 'RECEIVED', 'CANCELLED')),
    order_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expected_delivery_date DATE,
    actual_delivery_date DATE,
    subtotal DECIMAL(12, 4) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(12, 4) DEFAULT 0,
    discount_amount DECIMAL(12, 4) DEFAULT 0,
    total_amount DECIMAL(12, 4) NOT NULL DEFAULT 0,
    notes TEXT,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE purchase_orders IS 'Órdenes de compra a proveedores';

CREATE INDEX idx_po_restaurant ON purchase_orders(restaurant_id);
CREATE INDEX idx_po_supplier ON purchase_orders(supplier_id);
CREATE INDEX idx_po_status ON purchase_orders(status);
CREATE INDEX idx_po_order_date ON purchase_orders(order_date);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: purchase_order_items
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE purchase_order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES ingredients(id),
    quantity_ordered DECIMAL(12, 4) NOT NULL,
    quantity_received DECIMAL(12, 4) DEFAULT 0,
    unit_id UUID NOT NULL REFERENCES units_of_measure(id),
    unit_price DECIMAL(12, 4) NOT NULL,
    total_price DECIMAL(12, 4) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE purchase_order_items IS 'Items de cada orden de compra';

CREATE INDEX idx_poi_order ON purchase_order_items(purchase_order_id);
CREATE INDEX idx_poi_ingredient ON purchase_order_items(ingredient_id);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: inventory_transactions
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE inventory_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES ingredients(id),
    transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('PURCHASE', 'SALE', 'ADJUSTMENT', 'WASTE', 'RETURN', 'TRANSFER_IN', 'TRANSFER_OUT', 'PRODUCTION')),
    quantity DECIMAL(12, 4) NOT NULL,
    unit_id UUID NOT NULL REFERENCES units_of_measure(id),
    unit_cost DECIMAL(12, 4),
    total_cost DECIMAL(12, 4),
    reference_type VARCHAR(50),
    reference_id UUID,
    notes TEXT,
    performed_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE inventory_transactions IS 'Historial de movimientos de inventario';

CREATE INDEX idx_it_restaurant ON inventory_transactions(restaurant_id);
CREATE INDEX idx_it_ingredient ON inventory_transactions(ingredient_id);
CREATE INDEX idx_it_type ON inventory_transactions(transaction_type);
CREATE INDEX idx_it_created ON inventory_transactions(created_at);

-- ═══════════════════════════════════════════════════════════════════════════
-- TABLA: price_history
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE price_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
    old_price DECIMAL(12, 4),
    new_price DECIMAL(12, 4) NOT NULL,
    unit_id UUID NOT NULL REFERENCES units_of_measure(id),
    change_date DATE NOT NULL DEFAULT CURRENT_DATE,
    change_reason VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE price_history IS 'Historial de cambios de precios de ingredientes';

CREATE INDEX idx_ph_ingredient ON price_history(ingredient_id);
CREATE INDEX idx_ph_date ON price_history(change_date);

-- ═══════════════════════════════════════════════════════════════════════════
-- FUNCIONES Y TRIGGERS
-- ═══════════════════════════════════════════════════════════════════════════

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Crear triggers para todas las tablas que tienen updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_restaurants_updated_at BEFORE UPDATE ON restaurants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_restaurant_roles_updated_at BEFORE UPDATE ON user_restaurant_roles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_units_of_measure_updated_at BEFORE UPDATE ON units_of_measure
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_suppliers_updated_at BEFORE UPDATE ON suppliers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ingredients_updated_at BEFORE UPDATE ON ingredients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ingredient_supplier_prices_updated_at BEFORE UPDATE ON ingredient_supplier_prices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_recipes_updated_at BEFORE UPDATE ON recipes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_recipe_ingredients_updated_at BEFORE UPDATE ON recipe_ingredients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_purchase_orders_updated_at BEFORE UPDATE ON purchase_orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_purchase_order_items_updated_at BEFORE UPDATE ON purchase_order_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
