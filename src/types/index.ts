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
