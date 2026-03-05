"use client";

import {
    createContext,
    useContext,
    useState,
    useCallback,
    useEffect,
    ReactNode,
} from "react";
import {
    collection,
    onSnapshot,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    query,
    orderBy,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Client, ProductEntry, Sale, StockState, PaymentMethod, PaymentType, Expense, ExpenseCategory, ExpenseSource } from "@/types";
import {
    calculateStock,
    calculateTotal,
    calculatePendingBalance,
    validateSaleStock,
} from "@/services/businessLogic";

interface DataContextType {
    // Estado
    clients: Client[];
    entries: ProductEntry[];
    sales: Sale[];
    stock: StockState;
    loading: boolean;

    // Clientes
    addClient: (client: Omit<Client, "id" | "createdAt">) => Promise<void>;
    editClient: (id: string, data: Omit<Client, "id" | "createdAt">) => Promise<void>;
    deleteClient: (id: string) => Promise<void>;

    // Compras de producto
    addEntry: (entry: {
        date: string;
        gallons: number;
        pricePerGallon: number;
        truckPlate: string;
        paymentMethod: PaymentMethod;
        paymentType: PaymentType;
        amountPaid: number;
    }) => Promise<void>;
    updateEntryPayment: (id: string, abono: number) => Promise<void>;

    // Gastos
    expenses: Expense[];
    addExpense: (expense: Omit<Expense, "id" | "createdAt">) => Promise<void>;
    editExpense: (id: string, data: Omit<Expense, "id" | "createdAt">) => Promise<void>;
    deleteExpense: (id: string) => Promise<void>;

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
    }) => Promise<{ success: boolean; error?: string }>;
    updateSalePayment: (id: string, abono: number) => Promise<void>;
    editSale: (id: string, data: {
        clientId: string;
        clientName: string;
        gallons: number;
        pricePerGallon: number;
        paymentMethod: PaymentMethod;
        paymentType: PaymentType;
        amountPaid: number;
        date: string;
    }) => Promise<{ success: boolean; error?: string }>;
    deleteSale: (id: string) => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
    const [clients, setClients] = useState<Client[]>([]);
    const [entries, setEntries] = useState<ProductEntry[]>([]);
    const [sales, setSales] = useState<Sale[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [loading, setLoading] = useState(true);

    // Calcular stock dinámicamente
    const stock = calculateStock(entries, sales);

    // ── Escuchar cambios en tiempo real desde Firestore ──────────

    useEffect(() => {
        const unsubClients = onSnapshot(
            query(collection(db, "clients"), orderBy("createdAt", "asc")),
            (snapshot) => {
                const data = snapshot.docs.map((doc) => ({
                    id: doc.id,
                    ...doc.data(),
                })) as Client[];
                setClients(data);
            }
        );

        const unsubEntries = onSnapshot(
            query(collection(db, "entries"), orderBy("createdAt", "asc")),
            (snapshot) => {
                const data = snapshot.docs.map((doc) => ({
                    id: doc.id,
                    ...doc.data(),
                })) as ProductEntry[];
                setEntries(data);
            }
        );

        const unsubSales = onSnapshot(
            query(collection(db, "sales"), orderBy("createdAt", "asc")),
            (snapshot) => {
                const data = snapshot.docs.map((doc) => ({
                    id: doc.id,
                    ...doc.data(),
                })) as Sale[];
                setSales(data);
                setLoading(false);
            }
        );

        const unsubExpenses = onSnapshot(
            query(collection(db, "expenses"), orderBy("createdAt", "asc")),
            (snapshot) => {
                const data = snapshot.docs.map((doc) => ({
                    id: doc.id,
                    ...doc.data(),
                })) as Expense[];
                setExpenses(data);
            }
        );

        // Limpiar listeners al desmontar
        return () => {
            unsubClients();
            unsubEntries();
            unsubSales();
            unsubExpenses();
        };
    }, []);

    // ── Operaciones de Clientes ──────────────────────────────────

    const addClient = useCallback(async (clientData: Omit<Client, "id" | "createdAt">) => {
        await addDoc(collection(db, "clients"), {
            ...clientData,
            createdAt: new Date().toISOString(),
        });
    }, []);

    const editClient = useCallback(async (id: string, data: Omit<Client, "id" | "createdAt">) => {
        await updateDoc(doc(db, "clients", id), { ...data });
    }, []);

    const deleteClient = useCallback(async (id: string) => {
        await deleteDoc(doc(db, "clients", id));
    }, []);

    // ── Operaciones de Compras ───────────────────────────────────

    const addEntry = useCallback(async (entryData: {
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

        await addDoc(collection(db, "entries"), {
            ...entryData,
            total,
            amountPaid,
            pendingBalance,
            paymentStatus: pendingBalance > 0 ? "pendiente" : "pagado",
            createdAt: new Date().toISOString(),
        });
    }, []);

    const updateEntryPayment = useCallback(async (id: string, abono: number) => {
        const entry = entries.find((e) => e.id === id);
        if (!entry) return;

        const newAmountPaid = entry.amountPaid + abono;
        const newPendingBalance = Math.max(0, entry.total - newAmountPaid);

        await updateDoc(doc(db, "entries", id), {
            amountPaid: newAmountPaid,
            pendingBalance: newPendingBalance,
            paymentStatus: newPendingBalance === 0 ? "pagado" : "pendiente",
        });
    }, [entries]);

    // ── Operaciones de Ventas ────────────────────────────────────

    const addSale = useCallback(async (saleData: {
        clientId: string;
        clientName: string;
        gallons: number;
        pricePerGallon: number;
        paymentMethod: PaymentMethod;
        paymentType: PaymentType;
        amountPaid: number;
        date: string;
    }): Promise<{ success: boolean; error?: string }> => {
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

        await addDoc(collection(db, "sales"), {
            ...saleData,
            total,
            amountPaid,
            pendingBalance,
            paymentStatus: pendingBalance > 0 ? "pendiente" : "pagado",
            createdAt: new Date().toISOString(),
        });

        return { success: true };
    }, [entries, sales]);

    const updateSalePayment = useCallback(async (id: string, abono: number) => {
        const sale = sales.find((s) => s.id === id);
        if (!sale) return;

        const newAmountPaid = sale.amountPaid + abono;
        const newPendingBalance = Math.max(0, sale.total - newAmountPaid);

        await updateDoc(doc(db, "sales", id), {
            amountPaid: newAmountPaid,
            pendingBalance: newPendingBalance,
            paymentStatus: newPendingBalance === 0 ? "pagado" : "pendiente",
        });
    }, [sales]);

    const editSale = useCallback(async (id: string, data: {
        clientId: string;
        clientName: string;
        gallons: number;
        pricePerGallon: number;
        paymentMethod: PaymentMethod;
        paymentType: PaymentType;
        amountPaid: number;
        date: string;
    }): Promise<{ success: boolean; error?: string }> => {
        const currentSale = sales.find((s) => s.id === id);
        if (!currentSale) return { success: false, error: "Venta no encontrada" };

        // Validar stock: liberar los galones de la venta original antes de validar
        const gallonDiff = data.gallons - currentSale.gallons;
        const currentStock = calculateStock(entries, sales);
        if (gallonDiff > 0 && gallonDiff > currentStock.currentStock) {
            return {
                success: false,
                error: `Stock insuficiente. Disponible: ${currentStock.currentStock} galones extra.`,
            };
        }

        const total = calculateTotal(data.gallons, data.pricePerGallon);
        const amountPaid = data.paymentType === "total" ? total : data.amountPaid;
        const pendingBalance = calculatePendingBalance(total, amountPaid);

        await updateDoc(doc(db, "sales", id), {
            ...data,
            total,
            amountPaid,
            pendingBalance,
            paymentStatus: pendingBalance > 0 ? "pendiente" : "pagado",
        });

        return { success: true };
    }, [entries, sales]);

    const deleteSale = useCallback(async (id: string) => {
        await deleteDoc(doc(db, "sales", id));
    }, [sales]);

    // ── Operaciones de Gastos ───────────────────────────────

    const addExpense = useCallback(async (data: Omit<Expense, "id" | "createdAt">) => {
        await addDoc(collection(db, "expenses"), {
            ...data,
            createdAt: new Date().toISOString(),
        });
    }, []);

    const editExpense = useCallback(async (id: string, data: Omit<Expense, "id" | "createdAt">) => {
        await updateDoc(doc(db, "expenses", id), { ...data });
    }, []);

    const deleteExpense = useCallback(async (id: string) => {
        await deleteDoc(doc(db, "expenses", id));
    }, []);

    return (
        <DataContext.Provider
            value={{
                clients,
                entries,
                sales,
                stock,
                loading,
                addClient,
                editClient,
                deleteClient,
                addEntry,
                updateEntryPayment,
                addSale,
                updateSalePayment,
                editSale,
                deleteSale,
                expenses,
                addExpense,
                editExpense,
                deleteExpense,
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
