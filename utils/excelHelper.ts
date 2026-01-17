
import { Product, Movement } from '../types';

export const exportDatabase = async (inventory: Product[], movements: Movement[]) => {
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();

    // Inventory Sheet
    const invWs = XLSX.utils.json_to_sheet(inventory.map(p => ({
        Codigo: p.id,
        Categoria: p.category,
        Nombre: p.name,
        Cantidad: p.stock,
        PrecioCosto: p.entryPrice,
        PrecioVenta: p.exitPrice,
        StockMinimo: p.minStock,
        Imagen: p.image
    })));
    XLSX.utils.book_append_sheet(wb, invWs, "Inventario");

    // Movements Sheet
    const movWs = XLSX.utils.json_to_sheet(movements.map(m => ({
        ID: m.id,
        Fecha: m.date,
        Tipo: m.type,
        Total: m.total,
        MetodoPago: m.paymentMethod || '',
        Usuario: m.user || '',
        Items: JSON.stringify(m.items) // Flatten items for simple Excel view
    })));
    XLSX.utils.book_append_sheet(wb, movWs, "Movimientos");

    XLSX.writeFile(wb, "Stocky_Database.xlsx");
};

export const importDatabase = async (file: File): Promise<{ inventory: Product[], movements: Movement[] }> => {
    const XLSX = await import('xlsx');
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                const wb = XLSX.read(data, { type: 'array' });

                const invSheet = wb.Sheets["Inventario"];
                const movSheet = wb.Sheets["Movimientos"];

                const inventory: Product[] = [];
                if (invSheet) {
                    const rawInv = XLSX.utils.sheet_to_json(invSheet);
                    rawInv.forEach((row: any) => {
                        inventory.push({
                            id: row.Codigo ? String(row.Codigo) : `GEN-${Math.random()}`,
                            name: row.Nombre || 'Desconocido',
                            category: row.Categoria || 'General',
                            stock: Number(row.Cantidad) || 0,
                            entryPrice: Number(row.PrecioCosto) || 0,
                            exitPrice: Number(row.PrecioVenta) || 0,
                            minStock: Number(row.StockMinimo) || 5,
                            image: row.Imagen || 'https://picsum.photos/seed/stocky/400/400'
                        });
                    });
                }

                const movements: Movement[] = [];
                if (movSheet) {
                    const rawMov = XLSX.utils.sheet_to_json(movSheet);
                    rawMov.forEach((row: any) => {
                        movements.push({
                            id: row.ID,
                            date: row.Fecha,
                            type: row.Tipo,
                            total: Number(row.Total),
                            paymentMethod: row.MetodoPago,
                            user: row.Usuario,
                            items: row.Items ? JSON.parse(row.Items) : []
                        });
                    });
                }

                resolve({ inventory, movements });
            } catch (error) {
                reject(error);
            }
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
    });
};
