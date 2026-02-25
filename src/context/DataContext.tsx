"use client";

import {
    createContext,
    useContext,
    useState,
    useCallback,
    ReactNode,
} from "react";
import { Client, ProductEntry, Sale, StockState, PaymentMethod, PaymentType } from "@/types";
import { initialClients, initialEntries, initialSales } from "@/lib/mockData";
import {
    calculateStock,
    calculateTotal,
    calculatePendingBalance,
    validateSaleStock,
    generateId,
} from "@/services/businessLogic";

interface DataContextType {
    // Estado
    clients: Client[];
    entries: ProductEntry[];
    sales: Sale[];
    stock: StockState;

    // Clientes
    addClient: (client: Omit<Client, "id" | "createdAt">) => void;
    editClient: (id: string, data: Omit<Client, "id" | "createdAt">) => void;
    deleteClient: (id: string) => void;

    // Compras de producto
    addEntry: (entry: {
        date: string;
        gallons: number;
        pricePerGallon: number;
        truckPlate: string;
        paymentMethod: PaymentMethod;
        paymentType: PaymentType;
        amountPaid: number;
    }) => void;
    updateEntryPayment: (id: string, abono: number) => void;

    // Ventas
    addSale: (sale: {
        clientId: string;
        clientName: string;
        gallons: number;
        pricePerGallon: number;
        paymentMethod: PaymentMethod;
        paymentType: PaymentType;
        amountPaid: number;
        date: string;
    }) => { success: boolean; error?: string };
    updateSalePayment: (id: string, abono: number) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
    const [clients, setClients] = useState<Client[]>(initialClients);
    const [entries, setEntries] = useState<ProductEntry[]>(initialEntries);
    const [sales, setSales] = useState<Sale[]>(initialSales);

    // Calcular stock dinámicamente
    const stock = calculateStock(entries, sales);

    // --- Operaciones de Clientes ---

    const addClient = useCallback(
        (clientData: Omit<Client, "id" | "createdAt">) => {
            const newClient: Client = {
                ...clientData,
                id: generateId(),
                createdAt: new Date().toISOString(),
            };
            setClients((prev) => [...prev, newClient]);
        },
        []
    );

    const deleteClient = useCallback((id: string) => {
        setClients((prev) => prev.filter((c) => c.id !== id));
    }, []);

    const editClient = useCallback(
        (id: string, data: Omit<Client, "id" | "createdAt">) => {
            setClients((prev) =>
                prev.map((c) => (c.id === id ? { ...c, ...data } : c))
            );
        },
        []
    );

    // --- Operaciones de Compras ---

    const addEntry = useCallback(
        (entryData: {
            date: string;
            gallons: number;
            pricePerGallon: number;
            truckPlate: string;
            paymentMethod: PaymentMethod;
            paymentType: PaymentType;
            amountPaid: number;
        }) => {
            const total = calculateTotal(entryData.gallons, entryData.pricePerGallon);
            const amountPaid = entryData.paymentType === "total" ? total : entryData.amountPaid;
            const pendingBalance = calculatePendingBalance(total, amountPaid);

            const newEntry: ProductEntry = {
                id: generateId(),
                date: entryData.date,
                gallons: entryData.gallons,
                pricePerGallon: entryData.pricePerGallon,
                total,
                truckPlate: entryData.truckPlate,
                paymentMethod: entryData.paymentMethod,
                paymentType: entryData.paymentType,
                amountPaid,
                pendingBalance,
                paymentStatus: pendingBalance > 0 ? "pendiente" : "pagado",
                createdAt: new Date().toISOString(),
            };
            setEntries((prev) => [...prev, newEntry]);
        },
        []
    );

    /** Registrar abono a una compra pendiente */
    const updateEntryPayment = useCallback((id: string, abono: number) => {
        setEntries((prev) =>
            prev.map((entry) => {
                if (entry.id !== id) return entry;
                const newAmountPaid = entry.amountPaid + abono;
                const newPendingBalance = Math.max(0, entry.total - newAmountPaid);
                return {
                    ...entry,
                    amountPaid: newAmountPaid,
                    pendingBalance: newPendingBalance,
                    paymentStatus: newPendingBalance === 0 ? "pagado" as const : "pendiente" as const,
                };
            })
        );
    }, []);

    // --- Operaciones de Ventas ---

    const addSale = useCallback(
        (saleData: {
            clientId: string;
            clientName: string;
            gallons: number;
            pricePerGallon: number;
            paymentMethod: PaymentMethod;
            paymentType: PaymentType;
            amountPaid: number;
            date: string;
        }): { success: boolean; error?: string } => {
            const currentStock = calculateStock(entries, sales);

            if (!validateSaleStock(currentStock.currentStock, saleData.gallons)) {
                return {
                    success: false,
                    error: `Stock insuficiente. Disponible: ${currentStock.currentStock} galones. Solicitado: ${saleData.gallons} galones.`,
                };
            }

            const total = calculateTotal(saleData.gallons, saleData.pricePerGallon);
            const amountPaid = saleData.paymentType === "total" ? total : saleData.amountPaid;
            const pendingBalance = calculatePendingBalance(total, amountPaid);

            const newSale: Sale = {
                id: generateId(),
                clientId: saleData.clientId,
                clientName: saleData.clientName,
                gallons: saleData.gallons,
                pricePerGallon: saleData.pricePerGallon,
                total,
                paymentMethod: saleData.paymentMethod,
                paymentType: saleData.paymentType,
                amountPaid,
                pendingBalance,
                paymentStatus: pendingBalance > 0 ? "pendiente" : "pagado",
                date: saleData.date,
                createdAt: new Date().toISOString(),
            };

            setSales((prev) => [...prev, newSale]);
            return { success: true };
        },
        [entries, sales]
    );

    /** Registrar abono a una venta pendiente */
    const updateSalePayment = useCallback((id: string, abono: number) => {
        setSales((prev) =>
            prev.map((sale) => {
                if (sale.id !== id) return sale;
                const newAmountPaid = sale.amountPaid + abono;
                const newPendingBalance = Math.max(0, sale.total - newAmountPaid);
                return {
                    ...sale,
                    amountPaid: newAmountPaid,
                    pendingBalance: newPendingBalance,
                    paymentStatus: newPendingBalance === 0 ? "pagado" as const : "pendiente" as const,
                };
            })
        );
    }, []);

    return (
        <DataContext.Provider
            value={{
                clients,
                entries,
                sales,
                stock,
                addClient,
                editClient,
                deleteClient,
                addEntry,
                updateEntryPayment,
                addSale,
                updateSalePayment,
            }}
        >
            {children}
        </DataContext.Provider>
    );
}

/** Hook para acceder al contexto de datos */
export function useData(): DataContextType {
    const context = useContext(DataContext);
    if (!context) {
        throw new Error("useData debe usarse dentro de un DataProvider");
    }
    return context;
}
