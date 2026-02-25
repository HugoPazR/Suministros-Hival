import { Client, ProductEntry, Sale } from "@/types";

/** 3 clientes de ejemplo */
export const initialClients: Client[] = [
    {
        id: "c1",
        name: "Juan Pérez",
        vehiclePlate: "ABC-1234",
        phone: "0414-1234567",
        createdAt: "2026-01-15T10:00:00",
    },
    {
        id: "c2",
        name: "María González",
        vehiclePlate: "DEF-5678",
        phone: "0424-7654321",
        createdAt: "2026-01-20T14:30:00",
    },
    {
        id: "c3",
        name: "Carlos Rodríguez",
        vehiclePlate: "GHI-9012",
        phone: "0412-9876543",
        createdAt: "2026-02-01T09:15:00",
    },
];

/** 2 compras de producto (entradas de diesel) */
export const initialEntries: ProductEntry[] = [
    {
        id: "e1",
        date: "2026-01-10",
        gallons: 1000,
        pricePerGallon: 6000,
        total: 6000000,
        truckPlate: "MULA-001",
        paymentMethod: "transferencia",
        paymentType: "total",
        amountPaid: 6000000,
        pendingBalance: 0,
        paymentStatus: "pagado",
        createdAt: "2026-01-10T08:00:00",
    },
    {
        id: "e2",
        date: "2026-02-05",
        gallons: 1000,
        pricePerGallon: 6000,
        total: 6000000,
        truckPlate: "MULA-002",
        paymentMethod: "credito",
        paymentType: "parcial",
        amountPaid: 3000000,
        pendingBalance: 3000000,
        paymentStatus: "pendiente",
        createdAt: "2026-02-05T07:30:00",
    },
];

/** 3 ventas de ejemplo */
export const initialSales: Sale[] = [
    {
        id: "s1",
        clientId: "c1",
        clientName: "Juan Pérez",
        gallons: 100,
        pricePerGallon: 8000,
        total: 800000,
        paymentMethod: "efectivo",
        paymentType: "total",
        amountPaid: 800000,
        pendingBalance: 0,
        paymentStatus: "pagado",
        date: "2026-01-12",
        createdAt: "2026-01-12T11:00:00",
    },
    {
        id: "s2",
        clientId: "c2",
        clientName: "María González",
        gallons: 150,
        pricePerGallon: 8000,
        total: 1200000,
        paymentMethod: "transferencia",
        paymentType: "total",
        amountPaid: 1200000,
        pendingBalance: 0,
        paymentStatus: "pagado",
        date: "2026-02-06",
        createdAt: "2026-02-06T15:00:00",
    },
    {
        id: "s3",
        clientId: "c3",
        clientName: "Carlos Rodríguez",
        gallons: 200,
        pricePerGallon: 8000,
        total: 1600000,
        paymentMethod: "credito",
        paymentType: "parcial",
        amountPaid: 800000,
        pendingBalance: 800000,
        paymentStatus: "pendiente",
        date: "2026-02-10",
        createdAt: "2026-02-10T09:30:00",
    },
];
