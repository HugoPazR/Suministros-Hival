// ============================================================
// Funciones de lógica de negocio - Estación de Servicio
// Estas funciones encapsulan cálculos y validaciones
// para facilitar la migración futura a Firebase
// ============================================================

import { ProductEntry, Sale, StockState } from "@/types";

/**
 * Calcula el estado actual del stock basándose en las entradas y ventas.
 * Stock = Total galones comprados - Total galones vendidos
 */
export function calculateStock(
    entries: ProductEntry[],
    sales: Sale[]
): StockState {
    const totalGallonsBought = entries.reduce(
        (sum, entry) => sum + entry.gallons,
        0
    );
    const totalGallonsSold = sales.reduce((sum, sale) => sum + sale.gallons, 0);

    return {
        totalGallonsBought,
        totalGallonsSold,
        currentStock: totalGallonsBought - totalGallonsSold,
    };
}

/**
 * Valida si hay suficiente stock para realizar una venta.
 * Retorna true si la venta es permitida.
 */
export function validateSaleStock(
    currentStock: number,
    requestedGallons: number
): boolean {
    return currentStock >= requestedGallons;
}

/**
 * Calcula el total de una transacción.
 */
export function calculateTotal(
    gallons: number,
    pricePerGallon: number
): number {
    return Number((gallons * pricePerGallon).toFixed(2));
}

/**
 * Calcula el saldo pendiente de un pago parcial.
 */
export function calculatePendingBalance(
    total: number,
    amountPaid: number
): number {
    return Number((total - amountPaid).toFixed(2));
}

/**
 * Calcula los ingresos totales de las ventas.
 */
export function calculateTotalRevenue(sales: Sale[]): number {
    return Number(sales.reduce((sum, sale) => sum + sale.total, 0).toFixed(2));
}

/**
 * Calcula el costo total de las compras de diesel.
 */
export function calculateTotalCost(entries: ProductEntry[]): number {
    return Number(entries.reduce((sum, entry) => sum + entry.total, 0).toFixed(2));
}

/**
 * Calcula la utilidad estimada (ingresos - costos).
 */
export function calculateProfit(
    entries: ProductEntry[],
    sales: Sale[]
): number {
    const revenue = calculateTotalRevenue(sales);
    const cost = calculateTotalCost(entries);
    return Number((revenue - cost).toFixed(2));
}

/**
 * Genera un ID único simple.
 * En producción, Firebase generaría estos IDs automáticamente.
 */
export function generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}
