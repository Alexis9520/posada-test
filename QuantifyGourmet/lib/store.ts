import { create } from "zustand"
import { persist } from "zustand/middleware"
import { setCookie, deleteCookie } from "./cookies"
import { API_URL } from "./config"
import { mapBackendRoleToAppRole, normalizeBackendRole } from "@/lib/auth/roles"


export type TableStatus = "libre" | "ocupado" | "reservado" | "pago pendiente";
export type OrderItemStatus = "pendiente" | "en preparación" | "listo" | "servido" | "cancelado";
export type Site = "polleria" | "restaurante";
export type OrderType = "MESA" | "LLEVAR" | "DELIVERY";

export type PaymentMethod =
  | "EFECTIVO"
  | "TARJETA_CREDITO"
  | "TARJETA_DEBITO"
  | "YAPE"
  | "PLIN"
  | "TRANSFERENCIA"
  | "PAGO_CONTRA_ENTREGA";

export type BackendRol =
  | "ADMIN_SISTEMA"
  | "ADMIN_SEDE"
  | "ADMINISTRADOR"
  | "MOZO"
  | "CAJERO"
  | "CAJA"
  | "COCINERO"
  | "COCINA"
  | string;


export interface MenuItem {
  id: string
  name: string
  category: string
  price: number
  image?: string
  available: boolean
  sites: Site[] // Changed from site: Site to sites: Site[]
}

export interface Menu {
  id: string;
  name: string; // e.g., "Menú Lunes", "Menú Verano"
  startDate?: string; // ISO Date string for serialization
  endDate?: string;
  isActive: boolean;
  items: string[]; // List of MenuItem IDs (Used for daily/special or as fallback)
  weeklyItems?: Record<string, string[]>; // { "monday": ["id1", "id2"], "tuesday": [] }
  type: "daily" | "weekly" | "special";
}
export interface CompletedOrder {
  id: string;
  tableNumber: number;
  waiter?: string;
  items: OrderItem[];
  total: number;
  paymentMethod: string;
  completionTime: Date;
  orderType: OrderType;
  amountPaid?: number;
  change?: number;
}
export interface OrderItem {
  id: string
  productoId: string      // Antes menuItemId
  productoNombre: string  // Antes name
  cantidad: number        // Antes quantity
  precioUnitario: number  // Antes price
  notas?: string          // Antes notes
  status: OrderItemStatus
  orderType: OrderType
  // Cancellation info
  canceled?: boolean
  cancelReason?: string
  canceledBy?: string
  canceledAt?: Date
}

export interface DirectOrder {
  id: string
  code: string // P-001
  type: OrderType // LLEVAR | DELIVERY
  status: "pendiente" | "pagado" | "entregado" | "anulado"
  items: OrderItem[]
  total: number
  // Customer Info
  customerName?: string
  customerPhone?: string
  customerAddress?: string
  // Times
  createdAt: Date
  readyAt?: Date
  deliveredAt?: Date
  // Cancellation
  canceledBy?: string
  cancelReason?: string
  canceledAt?: Date
}

export interface Table {
  id: string
  number: number
  status: TableStatus
  orders: OrderItem[]
  waiter?: string
  startTime?: Date
  total: number
  notes?: string
  orderType?: OrderType
  // --- NUEVOS CAMPOS ---
  x: number
  y: number
  seats: number
  reservedTime?: string
}

export interface KitchenTicket {
  id: string
  tableNumber: number
  waiter: string
  items: OrderItem[]
  notes?: string
  startTime: Date
  status: "pending" | "ready"
  site: Site // Identifica a qué cocina pertenece el ticket
}

export interface Notification {
  id: string
  message: string
  type: "info" | "success" | "warning"
  timestamp: Date
}

export interface CashSession {
  id: string;
  isOpen: boolean;
  startTime: Date;
  endTime?: Date;
  startAmount: number;
  salesTotal: number;
  endAmount?: number; // Reported by user
  difference?: number; // endAmount - (startAmount + salesTotal)
  notes?: string;
  user: string; // Who opened/closed it
}

interface POSState {
  currentUser: {
    id: string;
    dni: string;
    name: string;
    role: "admin" | "waiter" | "cashier" | "kitchen";
    backendRole?: BackendRol;
    site: Site;
    sedeId?: string; // ID de la sede para API de mesas
    token?: string;
    refreshToken?: string; // New
    expiresIn?: number; // New
  } | null
  isHydrated: boolean // Para saber cuando Zustand ya cargó del localStorage
  tables: Table[]
  menuItems: MenuItem[]
  kitchenTickets: KitchenTicket[]
  orderHistory: CompletedOrder[]
  notifications: Notification[]
  menus: Menu[]
  cashSession: CashSession | null
  cashSessions: CashSession[]
  directOrders: DirectOrder[]

  // Actions...
  login: (dni: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  refreshSession: () => Promise<boolean>

  // Table Actions
  updateTableNotes: (tableId: string, notes: string) => void
  updateTableStatus: (tableId: string, status: TableStatus) => void
  addOrderToTable: (tableId: string, newItems: Omit<OrderItem, "id" | "status" | "orderType">[], orderType?: OrderType) => void
  sendToKitchen: (tableId: string) => void
  markTicketReady: (ticketId: string) => void
  processPayment: (tableId: string, method: string, amountPaid?: number) => CompletedOrder | null
  updateOrderItemStatus: (tableId: string, orderItemId: string, status: OrderItemStatus) => void

  // Direct Order & Cancellation Actions
  createDirectOrder: (items: Omit<OrderItem, "id" | "status" | "orderType">[], type: OrderType, customer?: { name: string, phone?: string, address?: string }) => void
  cancelOrder: (orderId: string, reason: string, userId: string) => void
  cancelOrderItem: (tableId: string, orderItemId: string, reason: string, userId: string) => void

  toggleMenuItemAvailability: (itemId: string) => void
  addMenuItem: (item: Omit<MenuItem, "id">) => void
  updateMenuItem: (id: string, item: Partial<MenuItem>) => void
  deleteMenuItem: (id: string) => void
  addNotification: (notification: Omit<Notification, "id" | "timestamp">) => void
  removeNotification: (id: string) => void
  clearAllNotifications: () => void
  requestPayment: (tableId: string) => void;
  // Layout Actions
  updateTablePosition: (tableId: string, x: number, y: number) => void;
  addTable: (table: Omit<Table, "id" | "status" | "orders" | "total">) => void;
  deleteTable: (tableId: string) => void;
  updateTableSeats: (tableId: string, seats: number) => void;
  resetTablePositions: () => void;
  // Menu Actions
  addMenu: (menu: Omit<Menu, "id">) => void;
  updateMenu: (id: string, menu: Partial<Menu>) => void;
  deleteMenu: (id: string) => void;
  // Cash Actions
  openRegister: (amount: number, user: string) => void;
  closeRegister: (endAmount: number, notes: string) => void;
  registerSale: (amount: number) => void;
  // Products Actions
  fetchProducts: () => Promise<void>;
}

// Nota: Todos los datos mock han sido eliminados.
// El sistema ahora requiere endpoints de backend reales.
// Si ves errores, es porque falta implementar el endpoint correspondiente.

export const usePOSStore = create<POSState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      isHydrated: false, // Se pondrá true cuando se complete la hidratación
      tables: [],
      menuItems: [], // Will be loaded from backend
      kitchenTickets: [],
      notifications: [],
      menus: [], // Initial empty state for menus
      orderHistory: [],
      cashSession: null,
      cashSessions: [],
      directOrders: [],

      login: async (dni, password) => {
        try {
          const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dni, password }),
          });

          // Handle specific error codes according to API documentation
          if (response.status === 401) {
            console.error("Login failed: Invalid credentials");
            return false;
          }

          if (response.status === 404) {
            console.error("Login failed: User not found");
            return false;
          }

          if (!response.ok) {
            const errorText = await response.text();
            console.error("Login failed:", response.status, errorText);
            return false;
          }

          const data = await response.json();

          const role = mapBackendRoleToAppRole(data.rol);
          const backendRole = normalizeBackendRole(data.rol) ?? data.rol;

          // Determine site from sedeNombre
          let site: Site = "restaurante";
          if (data.sedeNombre) {
            const sedeName = data.sedeNombre.toLowerCase();
            if (sedeName.includes("pollería") || sedeName.includes("polleria")) {
              site = "polleria";
            }
          }

          // Build full name from nombres and apellidos (new API response format)
          const fullName = data.nombres && data.apellidos
            ? `${data.nombres} ${data.apellidos}`
            : data.nombreCompleto || data.username || "Usuario";

          const user = {
            id: data.userId,
            dni: data.dni,
            name: fullName,
            role: role,
            backendRole: backendRole as BackendRol,
            site: site,
            sedeId: data.sedeId,
            token: data.token,
            refreshToken: data.refreshToken,
            expiresIn: data.expiresIn
          };

          if (typeof window !== 'undefined') {
            localStorage.setItem('auth_token', data.token);
            localStorage.setItem('refresh_token', data.refreshToken);
            // Also set cookies for middleware access
            setCookie('auth_token', data.token, 7);
            setCookie('refresh_token', data.refreshToken, 7);
          }

          set({ currentUser: user });

          // Fetch products after login
          try {
            await get().fetchProducts();
          } catch (err) {
            console.error("Error fetching products after login:", err);
            // Continue even if products fail to load
          }

          return true;
        } catch (error) {
          console.error("Login Error:", error);
          return false;
        }
      },

      logout: async () => {
        const currentUser = get().currentUser;
        if (currentUser?.token) {
          try {
            await fetch(`${API_URL}/auth/logout`, {
              method: "POST",
              headers: {
                "Authorization": `Bearer ${currentUser.token}`
              }
            });
          } catch (error) {
            console.error("Error al cerrar sesión en backend:", error);
          }
        }

        // Clear localStorage and cookies
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth_token');
          localStorage.removeItem('refresh_token');
          deleteCookie('auth_token');
          deleteCookie('refresh_token');
        }

        // Reset to initial state
        set({
          currentUser: null,
          menuItems: [],
          kitchenTickets: [],
          notifications: [],
          cashSession: null
        });

        // Redirect to login page
        if (typeof window !== 'undefined') {
          window.location.href = '/';
        }
      },

      refreshSession: async () => {
        const currentUser = get().currentUser;
        if (!currentUser?.refreshToken) return false;

        try {
          const response = await fetch(`${API_URL}/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refreshToken: currentUser.refreshToken })
          });

          if (!response.ok) throw new Error("Refresh failed");

          const data = await response.json();

          if (typeof window !== 'undefined') {
            localStorage.setItem('auth_token', data.token);
            localStorage.setItem('refresh_token', data.refreshToken);
            // Also update cookies for middleware access
            setCookie('auth_token', data.token, 7);
            setCookie('refresh_token', data.refreshToken, 7);
          }

          set((state) => {
            if (!state.currentUser) {
              return { currentUser: null };
            }

            const role = mapBackendRoleToAppRole(data.rol ?? state.currentUser.backendRole);
            const backendRole = normalizeBackendRole(data.rol) ?? state.currentUser.backendRole;

            const fullName = data.nombres && data.apellidos
              ? `${data.nombres} ${data.apellidos}`
              : state.currentUser.name;

            let site: Site = state.currentUser.site;
            if (data.sedeNombre) {
              const sedeName = String(data.sedeNombre).toLowerCase();
              site = sedeName.includes("pollería") || sedeName.includes("polleria") ? "polleria" : "restaurante";
            }

            return {
              currentUser: {
                ...state.currentUser,
                name: fullName,
                role,
                backendRole: backendRole as BackendRol,
                sedeId: data.sedeId ?? undefined,
                site,
                token: data.token,
                refreshToken: data.refreshToken,
                expiresIn: data.expiresIn,
              }
            };
          });
          return true;

        } catch (error) {
          console.error("Session refresh error:", error);
          get().logout();
          return false;
        }
      },

      updateTableNotes: (tableId, notes) =>
        set((state) => ({
          tables: state.tables.map((table) =>
            table.id === tableId ? { ...table, notes } : table,
          ),
        })),

      updateTableStatus: (tableId, status) =>
        set((state) => ({
          tables: state.tables.map((table) => (table.id === tableId ? { ...table, status } : table)),
        })),

      processPayment: (tableId, method, amountPaid) => {
        const state = get();
        const table = state.tables.find((t) => t.id === tableId);
        if (!table) return null;

        const change = amountPaid ? amountPaid - table.total : 0;

        const completedOrder: CompletedOrder = {
          id: `order-${Date.now()}`,
          tableNumber: table.number,
          waiter: table.waiter,
          items: table.orders,
          total: table.total,
          paymentMethod: method,
          completionTime: new Date(),
          orderType: table.orderType || "MESA",
          amountPaid: amountPaid || table.total,
          change: change > 0 ? change : 0
        };

        set((state) => ({
          tables: state.tables.map((t) =>
            t.id === tableId
              ? { ...t, status: "libre", orders: [], total: 0, waiter: undefined, notes: undefined, orderType: undefined, startTime: undefined }
              : t
          ),
          orderHistory: [...state.orderHistory, completedOrder],
          // Hook into Cash Session
          cashSession: state.cashSession ? {
            ...state.cashSession,
            salesTotal: state.cashSession.salesTotal + (amountPaid || table.total)
          } : state.cashSession
        }));
        return completedOrder;
      },

      requestPayment: (tableId) =>
        set((state) => ({
          tables: state.tables.map((table) =>
            table.id === tableId ? { ...table, status: "pago pendiente" } : table
          ),
        })),

      addOrderToTable: (tableId, newItems, orderType) =>
        set((state) => {
          const updatedTables = state.tables.map((table) => {
            if (table.id === tableId) {
              const updatedOrders = [...table.orders];

              newItems.forEach((newItem) => {
                const existingIndex = updatedOrders.findIndex(
                  (o) => o.productoId === newItem.productoId && o.notas === newItem.notas && o.status === 'pendiente'
                );

                if (existingIndex !== -1) {
                  updatedOrders[existingIndex].cantidad += newItem.cantidad;
                } else {
                  updatedOrders.push({
                    ...newItem,
                    id: `order-${Date.now()}-${Math.random()}`,
                    status: 'pendiente',
                    orderType: orderType || table.orderType || "MESA"
                  });
                }
              });

              const newTotal = updatedOrders.reduce((sum, item) => sum + item.precioUnitario * item.cantidad, 0);

              return {
                ...table,
                orders: updatedOrders,
                total: newTotal,
                status: "ocupado" as TableStatus,
                startTime: table.startTime || new Date(),
                waiter: table.waiter || state.currentUser?.name,
                orderType: orderType || table.orderType || "MESA",
              };
            }
            return table;
          });

          const result = { tables: updatedTables };

          Promise.resolve().then(() => {
            const storeState = get();
            storeState.sendToKitchen(tableId);
          });

          return result;
        }),

      updateOrderItemStatus: (tableId, orderItemId, newStatus) =>
        set((state) => {
          const updatedTables = state.tables.map((table) => {
            if (table.id === tableId) {
              const updatedOrders = table.orders.map((order) => {
                if (order.id === orderItemId) {
                  return { ...order, status: newStatus };
                }
                return order;
              });

              if (newStatus === 'listo') {
                const order = table.orders.find(o => o.id === orderItemId);
                if (order) {
                  const notificationMessage = `${order.cantidad}x ${order.productoNombre} (Mesa ${table.number}) está listo para servir.`;
                  Promise.resolve().then(() => get().addNotification({ message: notificationMessage, type: 'success' }));
                }
              }
              return { ...table, orders: updatedOrders };
            }
            return table;
          });
          return { tables: updatedTables };
        }),

      sendToKitchen: (tableId) =>
        set((state) => {
          const table = state.tables.find((t) => t.id === tableId)
          if (!table || table.orders.length === 0) return state

          const pendingItems = table.orders.filter(item => item.status === 'pendiente')
          if (pendingItems.length === 0) return state

          const itemsBySite = new Map<Site, OrderItem[]>()
          const currentUser = state.currentUser;

          pendingItems.forEach(orderItem => {
            const menuItem = state.menuItems.find(mi => mi.id === orderItem.productoId)
            if (menuItem) {
              let targetSite: Site = menuItem.sites[0];

              if (menuItem.sites.length > 1 && currentUser?.site && menuItem.sites.includes(currentUser.site)) {
                targetSite = currentUser.site;
              }

              if (!itemsBySite.has(targetSite)) {
                itemsBySite.set(targetSite, [])
              }
              itemsBySite.get(targetSite)!.push(orderItem)
            }
          })

          const newTickets: KitchenTicket[] = []
          itemsBySite.forEach((items, site) => {
            newTickets.push({
              id: `ticket-${Date.now()}-${site}-${Math.random()}`,
              tableNumber: table.number,
              waiter: table.waiter || "Desconocido",
              items: items,
              notes: table.notes,
              startTime: new Date(),
              status: "pending",
              site: site
            })
          })

          const updatedTables = state.tables.map(t => {
            if (t.id === tableId) {
              return {
                ...t,
                orders: t.orders.map(order => {
                  if (order.status === 'pendiente') {
                    return { ...order, status: 'en preparación' as OrderItemStatus }
                  }
                  return order
                })
              }
            }
            return t
          })

          return {
            kitchenTickets: [...state.kitchenTickets, ...newTickets],
            tables: updatedTables,
            notifications: [
              ...state.notifications,
              {
                id: `notif-${Date.now()}`,
                message: `Pedido para Mesa ${table.number} enviado a cocina.`,
                type: "success",
                timestamp: new Date(),
              },
            ],
          }
        }),

      markTicketReady: (ticketId) =>
        set((state) => ({
          kitchenTickets: state.kitchenTickets.map((ticket) =>
            ticket.id === ticketId ? { ...ticket, status: "ready" } : ticket
          ),
        })),

      updateTablePosition: (tableId, x, y) => set((state) => ({
        tables: state.tables.map((t) => t.id === tableId ? { ...t, x, y } : t)
      })),

      addTable: (newTableData) => set((state) => {
        const newId = `table-${Date.now()}`;
        const newTable: Table = {
          id: newId,
          status: "libre",
          orders: [],
          total: 0,
          ...newTableData
        };
        return { tables: [...state.tables, newTable] };
      }),

      deleteTable: (tableId) => set((state) => ({
        tables: state.tables.filter((t) => t.id !== tableId)
      })),

      updateTableSeats: (tableId, seats) => set((state) => ({
        tables: state.tables.map((t) => t.id === tableId ? { ...t, seats: Math.max(1, seats) } : t)
      })),

      resetTablePositions: () => set((state) => {
        const sortedTables = [...state.tables].sort((a, b) => a.number - b.number);
        const updatedTables = sortedTables.map((table, index) => {
          const { x, y } = getGridPosition(index);
          return { ...table, x, y };
        });
        return { tables: updatedTables };
      }),

      toggleMenuItemAvailability: (itemId) =>
        set((state) => ({
          menuItems: state.menuItems.map((item) =>
            item.id === itemId ? { ...item, available: !item.available } : item
          ),
        })),

      addMenuItem: (item) =>
        set((state) => ({
          menuItems: [...state.menuItems, { ...item, id: Math.random().toString(36).substr(2, 9) }],
        })),

      updateMenuItem: (id, item) =>
        set((state) => ({
          menuItems: state.menuItems.map((i) => (i.id === id ? { ...i, ...item } : i)),
        })),

      deleteMenuItem: (id) =>
        set((state) => ({
          menuItems: state.menuItems.filter((i) => i.id !== id),
        })),

      addNotification: (notification) =>
        set((state) => {
          // Evitar notificaciones duplicadas por mensaje+tipo
          const exists = state.notifications.some(n => n.message === notification.message && n.type === notification.type)
          if (exists) return state
          return {
            notifications: [
              { ...notification, id: Math.random().toString(36).substr(2, 9), timestamp: new Date() },
              ...state.notifications,
            ],
          }
        }),

      removeNotification: (id) =>
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        })),

      clearAllNotifications: () => set({ notifications: [] }),

      // Menu Actions Implementation
      addMenu: (menu) => set((state) => ({
        menus: [...state.menus, { ...menu, id: Math.random().toString(36).substr(2, 9) }]
      })),

      updateMenu: (id, menu) => set((state) => ({
        menus: state.menus.map((m) => (m.id === id ? { ...m, ...menu } : m))
      })),

      deleteMenu: (id) => set((state) => ({
        menus: state.menus.filter((m) => m.id !== id)
      })),

      // Cash Actions
      openRegister: (amount, user) => set(() => ({
        cashSession: {
          id: `session-${Date.now()}`,
          isOpen: true,
          startTime: new Date(),
          startAmount: amount,
          salesTotal: 0,
          user: user
        }
      })),

      closeRegister: (endAmount, notes) => set((state) => {
        if (!state.cashSession) return state;
        const expected = state.cashSession.startAmount + state.cashSession.salesTotal;
        const closed = {
          ...state.cashSession,
          isOpen: false,
          endTime: new Date(),
          endAmount,
          difference: endAmount - expected,
          notes
        } as CashSession;

        return {
          cashSession: null,
          cashSessions: [...(state.cashSessions || []), closed]
        };
      }),

      registerSale: (amount) => set((state) => ({
        cashSession: state.cashSession ? {
          ...state.cashSession,
          salesTotal: state.cashSession.salesTotal + amount
        } : null,
        // keep history unchanged
      })),

      fetchProducts: async () => {
        const currentUser = get().currentUser;
        const token = currentUser?.token;

        if (!token) {
          console.warn("fetchProducts: No token available.");
          throw new Error("No hay sesión activa. Por favor, inicia sesión nuevamente.");
        }

        try {
          const response = await fetch(`${API_URL}/productos`, {
            method: "GET",
            headers: {
              "Authorization": `Bearer ${token}`,
              "Content-Type": "application/json"
            }
          });

          if (response.status === 403) {
            console.error("Access forbidden. Token might be expired or invalid.");
            throw new Error("Acceso denegado. Tu sesión puede haber expirado. Por favor, inicia sesión nuevamente.");
          }

          if (response.status === 401) {
            console.error("Unauthorized. User not authenticated.");
            throw new Error("No autorizado. Por favor, inicia sesión.");
          }

          if (!response.ok) {
            const errorText = await response.text();
            console.error(`Error fetching products: ${response.status} - ${errorText}`);
            throw new Error(`Error al cargar productos: ${response.status}`);
          }

          const data = await response.json();

          // La API puede devolver un array directo o un objeto paginado { content: [] }
          const productosArray = Array.isArray(data) ? data : (data.content || []);

          if (!Array.isArray(productosArray)) {
            console.error("Format of products data is not valid:", data);
            throw new Error("El formato de los datos de productos no es válido.");
          }

          const mappedItems: MenuItem[] = productosArray.map((rawProducto: unknown) => {
            const p = rawProducto as {
              id: string
              nombre: string
              categoria?: string
              precioVenta?: number
              imagenUrl?: string | null
              activo?: boolean
              sedeCocinaNombre?: string | null
            }
            let sites: Site[] = ["polleria", "restaurante"]; // Default: available on all sites if null
            if (p.sedeCocinaNombre) {
              const sedeNombre = p.sedeCocinaNombre.toLowerCase();
              if (sedeNombre.includes("pollería") || sedeNombre.includes("polleria")) {
                sites = ["polleria"];
              } else if (sedeNombre.includes("restaurante") || sedeNombre.includes("sala")) {
                sites = ["restaurante"];
              }
            }

            // Normalize category to Title Case (handling backend UPPERCASE enums)
            const categoryMap: Record<string, string> = {
              'POLLOS': 'Pollos a la brasa',
              'PARRILLAS': 'Parrillas',
              'CHAUFAS': 'Chaufas',
              'SEGUNDOS': 'Segundos',
              'SOPAS': 'Sopas',
              'LICORES': 'Licores',
              'GASEOSAS': 'Gaseosas',
              'REFRESCOS': 'Bebidas',
              'COMBOS': 'Combos',
              'MATES': 'Bebidas'
            };

            const rawCategory = p.categoria || "ELABORADO";
            const category = categoryMap[rawCategory] || rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1).toLowerCase();

            return {
              id: p.id,
              name: p.nombre,
              category: category,
              price: p.precioVenta || 0,
              image: p.imagenUrl || undefined,
              available: p.activo ?? true,
              sites: sites
            };
          });

          set({ menuItems: mappedItems });
          console.log(`Fetched ${mappedItems.length} products from API.`);
        } catch (error) {
          console.error("Error fetching products:", error);
          // Re-throw error so the UI can handle it
          throw error;
        }
      },

      // ===================================
      // MOCK IMPLEMENTATIONS FOR MISSING FUNCTIONS
      // ===================================

      createDirectOrder: (items, type, customer) => set((state) => {
        const newOrder: DirectOrder = {
          id: `ord-${Date.now()}`,
          code: `P-${Math.floor(Math.random() * 1000)}`,
          type,
          status: "pendiente",
          items: items.map(i => ({
            ...i,
            id: `item-${Date.now()}-${Math.random()}`,
            status: "pendiente",
            orderType: type
          })),
          total: items.reduce((acc, i) => acc + (i.precioUnitario * i.cantidad), 0),
          customerName: customer?.name,
          customerPhone: customer?.phone,
          customerAddress: customer?.address,
          createdAt: new Date()
        }

        // Mock notification
        Promise.resolve().then(() => {
          // Notify kitchen?
        });

        return { directOrders: [...state.directOrders, newOrder] }
      }),

      cancelOrder: (orderId, reason, userId) => set((state) => {
        // Check direct orders
        const directIdx = state.directOrders.findIndex(o => o.id === orderId);
        if (directIdx !== -1) {
          const updated = [...state.directOrders];
          updated[directIdx] = {
            ...updated[directIdx],
            status: "anulado",
            canceledBy: userId,
            cancelReason: reason,
            canceledAt: new Date()
          };
          return { directOrders: updated };
        }
        // If generic order ID logic existed for tables, we would handle it. 
        // For now, tables handle items individually usually.
        return state;
      }),

      cancelOrderItem: (tableId, orderItemId, reason, userId) => set((state) => ({
        tables: state.tables.map(t => {
          if (t.id === tableId) {
            return {
              ...t,
              orders: t.orders.map(o => {
                if (o.id === orderItemId) {
                  return {
                    ...o,
                    status: "cancelado",
                    canceled: true,
                    cancelReason: reason,
                    canceledBy: userId,
                    canceledAt: new Date()
                  }
                }
                return o;
              })
            }
          }
          return t;
        })
      }))

    }),
    {
      name: 'pos-storage',
      partialize: (state) => ({ currentUser: state.currentUser }),
      onRehydrateStorage: () => (state) => {
        // Marcar como hidratado cuando se complete la carga del localStorage
        if (state) {
          state.isHydrated = true;
        }
      },
    }
  )
)

function getGridPosition(index: number) {
  const COLUMNS = 4;
  const GAP_X = 220;
  const GAP_Y = 220;
  return {
    x: (index % COLUMNS) * GAP_X,
    y: Math.floor(index / COLUMNS) * GAP_Y
  };
}
