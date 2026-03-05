/** Método de pago disponible */
export type PaymentMethod = "efectivo" | "transferencia" | "credito";

/** Tipo de pago */
export type PaymentType = "total" | "parcial";

/** Estado del pago */
export type PaymentStatus = "pagado" | "pendiente";

/** Cliente de la estación de servicio */
export interface Client {
    id: string;
    name: string;
    vehiclePlate: string;
    phone: string;
    createdAt: string;
}

/** Compra de producto (entrada de diesel) */
export interface ProductEntry {
    id: string;
    date: string;
    gallons: number;
    pricePerGallon: number;
    total: number;
    truckPlate: string;
    paymentMethod: PaymentMethod;
    paymentType: PaymentType;
    amountPaid: number;
    pendingBalance: number;
    paymentStatus: PaymentStatus;
    createdAt: string;
}

/** Registro de venta */
export interface Sale {
    id: string;
    clientId: string;
    clientName: string;
    gallons: number;
    pricePerGallon: number;
    total: number;
    paymentMethod: PaymentMethod;
    paymentType: PaymentType;
    amountPaid: number;
    pendingBalance: number;
    paymentStatus: PaymentStatus;
    date: string;
    createdAt: string;
}

/** Estado del inventario */
export interface StockState {
    totalGallonsBought: number;
    totalGallonsSold: number;
    currentStock: number;
}

/** Credenciales de autenticación */
export interface AuthCredentials {
    username: string;
    password: string;
}

/** Estado de autenticación */
export interface AuthState {
    isAuthenticated: boolean;
    user: string | null;
}

/** Rol del usuario en el sistema */
export type UserRole = "admin" | "normal";

/** Estado del usuario en el sistema */
export type UserStatus = "activo" | "inactivo" | "suspendido";

/** Perfil de usuario de la aplicación (almacenado en Firestore) */
export interface AppUser {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    status: UserStatus;
    pin?: string; // Solo para Admin
    createdAt: string;
}

/** Categoría de gasto */
export type ExpenseCategory =
    | "combustible"
    | "mantenimiento"
    | "nomina"
    | "servicios"
    | "transporte"
    | "oficina"
    | "impuestos"
    | "otro";

/** Fuente de pago del gasto */
export type ExpenseSource = "venta" | "capital_personal";

/** Registro de gasto */
export interface Expense {
    id: string;
    date: string;
    name: string;
    category: ExpenseCategory;
    description: string;
    amount: number;
    source: ExpenseSource;
    paymentMethod: PaymentMethod;
    registeredBy: string;   // nombre del usuario
    registeredByEmail: string;
    createdAt: string;
}
