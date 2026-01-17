
import React, { useState, useRef } from 'react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import { GeminiAssistant } from '../geminiService';

export const AddProductView: React.FC = () => {
    const { addProduct, inventory, addMovement } = useStore();
    const [mode, setMode] = useState<'MANUAL' | 'AI'>('MANUAL');

    // State for Manual Bulk Entry
    const [manualProducts, setManualProducts] = useState<Partial<Product>[]>([
        { name: '', category: '', id: '', entryPrice: 0, exitPrice: 0, stock: 0, unit: 'UND' }
    ]);

    // AI State
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [scannedProducts, setScannedProducts] = useState<Product[]>([]);
    const [showBulkModal, setShowBulkModal] = useState(false);
    const assistantRef = useRef<GeminiAssistant | null>(null);

    const addManualRow = () => {
        setManualProducts([...manualProducts, { name: '', category: '', id: '', entryPrice: 0, exitPrice: 0, stock: 0, unit: 'UND' }]);
    };

    const updateManualProduct = (index: number, field: keyof Product, value: any) => {
        const updated = [...manualProducts];
        updated[index] = { ...updated[index], [field]: value };
        setManualProducts(updated);
    };

    const removeManualRow = (index: number) => {
        if (manualProducts.length > 1) {
            setManualProducts(manualProducts.filter((_, i) => i !== index));
        }
    };

    const handleBulkManualSave = () => {
        const validProducts = manualProducts.filter(p => p.name);
        if (validProducts.length === 0) {
            alert("Agregue al menos un producto con nombre.");
            return;
        }

        validProducts.forEach(p => {
            const finalId = p.id || `PRD-${Math.floor(1000 + Math.random() * 9000)}`;
            const productToAdd: Product = {
                id: finalId,
                name: p.name!,
                category: p.category || 'General',
                entryPrice: Number(p.entryPrice) || 0,
                exitPrice: Number(p.exitPrice) || 0,
                stock: 0, // Iniciar en 0 para evitar duplicados
                minStock: 5,
                unit: p.unit || 'UND',
                image: ''
            };

            addProduct(productToAdd);

            if (Number(p.stock) > 0) {
                addMovement({
                    id: `INIT-${Date.now()}-${Math.random()}`,
                    date: new Date().toISOString(),
                    type: 'RESTOCK',
                    items: [{ productId: productToAdd.id, name: productToAdd.name, quantity: Number(p.stock), price: productToAdd.exitPrice }],
                    total: 0,
                    notes: 'Registro Manual por Lote',
                    user: 'Admin'
                });
            }
        });

        alert(`${validProducts.length} productos registrados correctamente.`);
        setManualProducts([{ name: '', category: '', id: '', entryPrice: 0, exitPrice: 0, stock: 0, unit: 'UND' }]);
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsAiLoading(true);
        if (!assistantRef.current) {
            assistantRef.current = new GeminiAssistant(inventory);
        }

        const reader = new FileReader();
        reader.onload = async () => {
            try {
                const base64 = (reader.result as string).split(',')[1];
                const extracted = await assistantRef.current!.analyzeInvoiceImage(base64);

                if (extracted && extracted.length > 0) {
                    const products: Product[] = extracted.map((p: any) => ({
                        id: p.id || `PRD-${Math.floor(1000 + Math.random() * 9000)}`,
                        name: p.name || 'Producto Desconocido',
                        category: p.category || 'General',
                        entryPrice: Number(p.entryPrice) || 0,
                        exitPrice: Number(p.exitPrice) || 0,
                        stock: Number(p.stock) || 0,
                        minStock: 5,
                        image: ''
                    }));
                    setScannedProducts(products);
                    setShowBulkModal(true);
                } else {
                    alert("No se pudieron detectar productos.");
                }
            } catch (error) {
                console.error(error);
                alert("Error al procesar la imagen.");
            } finally {
                setIsAiLoading(false);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleBulkAiSave = () => {
        scannedProducts.forEach(p => {
            const initialStock = p.stock;
            addProduct({ ...p, stock: 0 }); // Iniciar en 0 para evitar duplicados
            if (initialStock > 0) {
                addMovement({
                    id: `INIT-${Date.now()}-${Math.random()}`,
                    date: new Date().toISOString(),
                    type: 'RESTOCK',
                    items: [{ productId: p.id, name: p.name, quantity: initialStock, price: p.exitPrice }],
                    total: 0,
                    notes: 'Stock Inicial Masivo (AI)',
                    user: 'Admin'
                });
            }
        });
        setShowBulkModal(false);
        setScannedProducts([]);
        alert(`${scannedProducts.length} productos agregados.`);
    };

    const updateScannedProduct = (index: number, field: keyof Product, value: any) => {
        const updated = [...scannedProducts];
        updated[index] = { ...updated[index], [field]: value };
        setScannedProducts(updated);
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 relative">
            <div className="flex justify-between items-center">
                <div className="flex gap-4">
                    <button onClick={() => setMode('MANUAL')} className={`px-8 py-4 rounded-[24px] font-black transition-all flex items-center gap-2 ${mode === 'MANUAL' ? 'bg-primary text-white shadow-lg shadow-primary/20 scale-105' : 'bg-white dark:bg-slate-800 text-slate-500 hover:bg-slate-50'}`}>
                        <span className="material-symbols-outlined">table_view</span> Registro Manual
                    </button>
                    <button onClick={() => setMode('AI')} className={`px-8 py-4 rounded-[24px] font-black transition-all flex items-center gap-2 ${mode === 'AI' ? 'bg-primary text-white shadow-lg shadow-primary/20 scale-105' : 'bg-white dark:bg-slate-800 text-slate-500 hover:bg-slate-50'}`}>
                        <span className="material-symbols-outlined">auto_awesome</span> Por Factura (AI)
                    </button>
                </div>
                {mode === 'MANUAL' && (
                    <button onClick={addManualRow} className="px-6 py-4 bg-white dark:bg-slate-800 text-primary rounded-[24px] font-black shadow-sm border border-slate-100 dark:border-slate-700 flex items-center gap-2 hover:scale-105 transition-all active:scale-95">
                        <span className="material-symbols-outlined">add_circle</span> Añadir Fila
                    </button>
                )}
            </div>

            {mode === 'MANUAL' ? (
                <div className="bg-white dark:bg-surface-dark p-4 md:p-8 rounded-[32px] md:rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
                    <div className="overflow-x-auto -mx-4 md:mx-0 px-4 md:px-0">
                        <table className="w-full text-left border-separate border-spacing-y-2 md:border-spacing-y-4 min-w-[800px] lg:min-w-full">
                            <thead>
                                <tr className="text-[10px] uppercase text-slate-400 font-black tracking-[0.2em]">
                                    <th className="px-4 pb-2 w-[35%]">Producto</th>
                                    <th className="px-4 pb-2 w-[20%]">Categoría</th>
                                    <th className="px-4 pb-2 w-[10%] text-center">Cant.</th>
                                    <th className="px-4 pb-2 w-[15%] text-center">P. Compra</th>
                                    <th className="px-4 pb-2 w-[15%] text-center">P. Venta</th>
                                    <th className="px-4 pb-2 w-[5%]"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {manualProducts.map((p, idx) => (
                                    <tr key={idx} className="group transition-all">
                                        <td className="pr-2 md:pr-4 py-1">
                                            <input
                                                className="w-full h-12 md:h-14 bg-slate-50 dark:bg-slate-800/50 rounded-2xl md:rounded-full px-4 md:px-6 font-bold text-sm border-2 border-transparent focus:border-primary/30 focus:bg-white outline-none transition-all"
                                                placeholder="Ej: Amortiguador..."
                                                value={p.name}
                                                onChange={e => updateManualProduct(idx, 'name', e.target.value)}
                                            />
                                        </td>
                                        <td className="pr-2 md:pr-4 py-1">
                                            <input
                                                className="w-full h-12 md:h-14 bg-slate-50 dark:bg-slate-800/50 rounded-2xl md:rounded-full px-4 md:px-6 font-bold text-sm border-2 border-transparent focus:border-primary/30 focus:bg-white outline-none transition-all"
                                                placeholder="Categoría"
                                                value={p.category}
                                                onChange={e => updateManualProduct(idx, 'category', e.target.value)}
                                            />
                                        </td>
                                        <td className="pr-2 md:pr-4 py-1">
                                            <input
                                                type="number"
                                                className="w-full h-12 md:h-14 bg-slate-50 dark:bg-slate-800/50 rounded-2xl md:rounded-full px-2 text-center font-black text-sm border-2 border-transparent focus:border-primary/30 focus:bg-white outline-none transition-all"
                                                value={p.stock}
                                                onChange={e => updateManualProduct(idx, 'stock', Number(e.target.value))}
                                            />
                                        </td>
                                        <td className="pr-2 md:pr-4 py-1">
                                            <input
                                                type="number"
                                                className="w-full h-12 md:h-14 bg-slate-50 dark:bg-slate-800/50 rounded-2xl md:rounded-full px-2 text-center font-black text-sm border-2 border-transparent focus:border-primary/30 focus:bg-white outline-none transition-all"
                                                value={p.entryPrice}
                                                onChange={e => updateManualProduct(idx, 'entryPrice', Number(e.target.value))}
                                            />
                                        </td>
                                        <td className="pr-2 md:pr-4 py-1">
                                            <input
                                                type="number"
                                                className="w-full h-12 md:h-14 bg-slate-50 dark:bg-slate-800/50 rounded-2xl md:rounded-full px-2 text-center font-black text-sm text-primary border-2 border-transparent focus:border-primary/30 focus:bg-white outline-none transition-all"
                                                value={p.exitPrice}
                                                onChange={e => updateManualProduct(idx, 'exitPrice', Number(e.target.value))}
                                            />
                                        </td>
                                        <td className="py-1">
                                            <button
                                                onClick={() => removeManualRow(idx)}
                                                className="size-10 md:size-12 rounded-full bg-red-50 text-red-400 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                                            >
                                                <span className="material-symbols-outlined text-xl">delete</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="mt-6 md:mt-10 flex flex-col md:flex-row justify-end gap-4 border-t border-slate-100 dark:border-slate-800 pt-6 md:pt-8 text-center md:text-left">
                        <p className="text-slate-400 text-[10px] font-bold md:pt-6">Se guardarán {manualProducts.filter(p => p.name).length} productos</p>
                        <button onClick={handleBulkManualSave} className="w-full md:w-auto px-10 h-14 md:h-16 bg-green-600 text-white rounded-2xl md:rounded-[24px] font-black text-lg shadow-xl shadow-green-600/20 active:scale-95 transition-all flex items-center justify-center gap-3">
                            <span className="material-symbols-outlined">check_circle</span> Confirmar Registro
                        </button>
                    </div>
                </div>
            ) : (
                <div className="bg-gradient-to-br from-primary to-blue-700 p-10 rounded-[40px] text-white shadow-2xl max-w-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-700">
                        <span className="material-symbols-outlined text-[120px]">receipt_long</span>
                    </div>
                    <h3 className="text-2xl font-black mb-10 flex items-center gap-3"><span className="material-symbols-outlined text-3xl">auto_awesome</span> Escanear Factura</h3>
                    <div className="grid grid-cols-1 gap-6">
                        <label className="h-48 rounded-[32px] bg-white/10 backdrop-blur-md border border-white/20 flex flex-col items-center justify-center gap-4 hover:bg-white/20 transition-all cursor-pointer border-dashed">
                            <span className="material-symbols-outlined text-6xl">upload_file</span>
                            <div className="text-center">
                                <span className="block text-sm font-black uppercase tracking-widest">Subir Imagen o Factura</span>
                                <span className="text-[10px] opacity-70">Gemini AI extraerá los datos por ti</span>
                            </div>
                            {isAiLoading ? (
                                <div className="absolute inset-0 bg-primary/80 backdrop-blur-md flex flex-col items-center justify-center gap-4 rounded-[32px]">
                                    <div className="size-12 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span className="text-sm font-bold animate-pulse">Analizando con Inteligencia Artificial...</span>
                                </div>
                            ) : (
                                <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                            )}
                        </label>
                    </div>
                </div>
            )}

            {/* Bulk Edit Modal for AI */}
            {showBulkModal && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-6">
                    <div className="bg-white dark:bg-surface-dark w-full max-w-5xl max-h-[90vh] rounded-[40px] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95 duration-300">
                        <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50">
                            <h3 className="text-2xl font-black flex items-center gap-3">
                                <span className="material-symbols-outlined text-primary">auto_awesome</span>
                                Revisar Productos Detectados
                            </h3>
                            <button onClick={() => setShowBulkModal(false)} className="size-12 rounded-full bg-white dark:bg-slate-800 shadow-md flex items-center justify-center hover:scale-110 transition-all"><span className="material-symbols-outlined">close</span></button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                            <table className="w-full text-left border-separate border-spacing-y-4">
                                <thead>
                                    <tr className="text-[10px] uppercase text-slate-400 font-black tracking-widest">
                                        <th className="px-4">Producto</th>
                                        <th className="px-4">Categoría</th>
                                        <th className="px-4 w-24 text-center">Cant.</th>
                                        <th className="px-4 w-32 text-center">P. Compra</th>
                                        <th className="px-4 w-32 text-center">P. Venta</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {scannedProducts.map((p, idx) => (
                                        <tr key={idx}>
                                            <td className="pr-4 py-1"><input className="w-full h-14 bg-slate-50 dark:bg-slate-800 rounded-full px-6 font-bold text-sm border-2 border-transparent focus:border-primary/20 outline-none" value={p.name} onChange={e => updateScannedProduct(idx, 'name', e.target.value)} /></td>
                                            <td className="pr-4 py-1"><input className="w-full h-14 bg-slate-50 dark:bg-slate-800 rounded-full px-6 font-bold text-sm border-2 border-transparent focus:border-primary/20 outline-none" value={p.category} onChange={e => updateScannedProduct(idx, 'category', e.target.value)} /></td>
                                            <td className="pr-4 py-1"><input type="number" className="w-full h-14 bg-slate-50 dark:bg-slate-800 rounded-full px-4 text-center font-bold text-sm border-2 border-transparent focus:border-primary/20 outline-none" value={p.stock} onChange={e => updateScannedProduct(idx, 'stock', Number(e.target.value))} /></td>
                                            <td className="pr-4 py-1"><input type="number" className="w-full h-14 bg-slate-50 dark:bg-slate-800 rounded-full px-4 text-center font-bold text-sm border-2 border-transparent focus:border-primary/20 outline-none" value={p.entryPrice} onChange={e => updateScannedProduct(idx, 'entryPrice', Number(e.target.value))} /></td>
                                            <td className="pr-4 py-1"><input type="number" className="w-full h-14 bg-slate-50 dark:bg-slate-800 rounded-full px-4 text-center font-bold text-sm text-primary border-2 border-transparent focus:border-primary/20 outline-none" value={p.exitPrice} onChange={e => updateScannedProduct(idx, 'exitPrice', Number(e.target.value))} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="p-8 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end">
                            <button onClick={handleBulkAiSave} className="px-10 py-5 bg-green-600 text-white rounded-[24px] font-black shadow-lg shadow-green-600/20 hover:bg-green-700 transition-all flex items-center gap-2">
                                <span className="material-symbols-outlined">check_circle</span> Confirmar y Agregar Todo
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const InputField: React.FC<{ label: string, value: any, type?: string, onChange: (v: any) => void }> = ({ label, value, type = "text", onChange }) => (
    <div className="flex flex-col gap-2">
        <label className="text-slate-400 text-[10px] font-black uppercase tracking-widest px-1">{label}</label>
        <input type={type} className="h-14 bg-slate-50 dark:bg-slate-800 rounded-2xl px-5 border-none focus:ring-2 focus:ring-primary font-bold" value={value} onChange={e => onChange(e.target.value)} />
    </div>
);
