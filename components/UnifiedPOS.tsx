
import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Product, Movement, PaymentMethod } from '../types';

interface UnifiedPOSProps {
    cart: { product: Product; quantity: number }[];
    onAddToCart: (p: Product) => void;
    onDecrementCartItem: (id: string) => void;
    onRemoveFromCart: (id: string) => void;
    onUpdateCartPrice: (id: string, newPrice: number) => void;
    onClearCart: () => void;
    onSuccess: () => void;
}

export const UnifiedPOS: React.FC<UnifiedPOSProps> = ({
    cart,
    onAddToCart,
    onDecrementCartItem,
    onRemoveFromCart,
    onUpdateCartPrice,
    onClearCart,
    onSuccess
}) => {
    const { inventory, addMovement, userSettings, updateProduct, deleteProduct } = useStore();
    const [filter, setFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('ALL');
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('EFECTIVO');
    const [isEditingInventory, setIsEditingInventory] = useState(false);

    const categories = ['ALL', ...Array.from(new Set(inventory.map(p => p.category)))];

    const filteredInventory = inventory.filter(p => {
        const matchesText = p.name.toLowerCase().includes(filter.toLowerCase()) || p.id.toLowerCase().includes(filter.toLowerCase());
        const matchesCategory = categoryFilter === 'ALL' || p.category === categoryFilter;
        return matchesText && matchesCategory;
    });

    const cartTotal = cart.reduce((sum, item) => sum + (item.product.exitPrice * item.quantity), 0);

    const handleCheckout = () => {
        if (cart.length === 0) return;
        const movement: Movement = {
            id: `MOV-${Date.now()}`,
            date: new Date().toISOString(),
            type: 'SALE',
            items: cart.map(i => ({ productId: i.product.id, name: i.product.name, quantity: i.quantity, price: i.product.exitPrice })),
            total: cartTotal,
            paymentMethod: paymentMethod,
            user: userSettings?.name
        };
        addMovement(movement);
        onClearCart();
        onSuccess();
        alert(`Venta registrada con éxito`);
    };

    return (
        <div className="flex flex-col xl:flex-row gap-6 h-auto min-h-screen xl:h-[calc(100vh-180px)] animate-in fade-in duration-500 overflow-hidden lg:overflow-visible xl:overflow-hidden pb-20 xl:pb-0">
            {/* Left Section: Inventory Catalog */}
            <div className="flex-1 min-h-[500px] flex flex-col bg-white dark:bg-surface-dark rounded-[32px] md:rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="p-4 md:p-6 border-b border-slate-100 dark:border-slate-800 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xl font-black flex items-center gap-2">
                            <span className="material-symbols-outlined text-primary">inventory_2</span>
                            Catálogo
                        </h3>
                        <button
                            onClick={() => setIsEditingInventory(!isEditingInventory)}
                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${isEditingInventory ? 'bg-primary text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}
                        >
                            {isEditingInventory ? 'Guardar Cambios' : 'Editar Precios/Stock'}
                        </button>
                    </div>
                    <div className="flex flex-col md:flex-row gap-3">
                        <div className="relative flex-1">
                            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">search</span>
                            <input
                                placeholder="Buscar producto..."
                                className="w-full h-11 bg-slate-50 dark:bg-slate-800 rounded-2xl pl-11 pr-4 border-none font-bold text-sm"
                                value={filter}
                                onChange={e => setFilter(e.target.value)}
                            />
                        </div>
                        <select
                            className="h-11 bg-slate-50 dark:bg-slate-800 rounded-2xl px-4 border-none font-bold text-sm"
                            value={categoryFilter}
                            onChange={e => setCategoryFilter(e.target.value)}
                        >
                            {categories.map(c => <option key={c} value={c}>{c === 'ALL' ? 'Cat. Todas' : c}</option>)}
                        </select>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    <table className="w-full text-left border-collapse">
                        <thead className="sticky top-0 bg-white/80 dark:bg-surface-dark/80 backdrop-blur-md z-10 border-b border-slate-100 dark:border-slate-800">
                            <tr>
                                <th className="p-4 text-[10px] font-black uppercase text-slate-400">Producto</th>
                                <th className="p-4 text-[10px] font-black uppercase text-slate-400 text-center">Stock</th>
                                <th className="p-4 text-[10px] font-black uppercase text-slate-400">Precio</th>
                                <th className="p-4 text-[10px] font-black uppercase text-slate-400 text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                            {Array.from(new Set(filteredInventory.map(p => p.category))).map(cat => (
                                <React.Fragment key={cat}>
                                    <tr className="bg-slate-50/50 dark:bg-slate-800/20">
                                        <td colSpan={4} className="px-4 py-2 border-y border-slate-100 dark:border-slate-800">
                                            <div className="flex items-center gap-2">
                                                <span className="material-symbols-outlined text-xs text-primary">category</span>
                                                <span className="text-[10px] font-black uppercase tracking-widest text-primary">{cat}</span>
                                            </div>
                                        </td>
                                    </tr>
                                    {filteredInventory.filter(p => p.category === cat).map(p => (
                                        <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                                            <td className="p-4 border-b border-slate-50 dark:border-slate-800">
                                                <div className="flex flex-col gap-1">
                                                    {isEditingInventory ? (
                                                        <div className="flex flex-col gap-1">
                                                            <input
                                                                className="font-bold bg-slate-100 dark:bg-slate-800 rounded px-2 py-0.5 text-sm"
                                                                value={p.name}
                                                                onChange={e => updateProduct({ ...p, name: e.target.value })}
                                                            />
                                                            <div className="flex gap-1 items-center">
                                                                <span className="text-[8px] font-black text-slate-400">CAT:</span>
                                                                <input
                                                                    className="text-[10px] bg-slate-100 dark:bg-slate-800 rounded px-1 py-0.5 font-bold"
                                                                    value={p.category}
                                                                    onChange={e => updateProduct({ ...p, category: e.target.value })}
                                                                />
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col">
                                                            <span className="font-bold text-sm leading-tight">{p.name}</span>
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <span className="text-[9px] font-black text-slate-400">{p.id}</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="p-4 text-center border-b border-slate-50 dark:border-slate-800">
                                                {isEditingInventory ? (
                                                    <input
                                                        type="number"
                                                        className="w-16 text-center font-bold bg-slate-100 dark:bg-slate-800 rounded px-1 py-0.5 text-sm"
                                                        value={p.stock}
                                                        onChange={e => updateProduct({ ...p, stock: Number(e.target.value) })}
                                                    />
                                                ) : (
                                                    <span className={`text-[11px] font-black px-2 py-1 rounded-full ${p.stock <= p.minStock ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                                                        {p.stock} {p.unit}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-4 font-bold text-sm border-b border-slate-50 dark:border-slate-800">
                                                {isEditingInventory ? (
                                                    <input
                                                        type="number"
                                                        className="w-20 bg-slate-100 dark:bg-slate-800 rounded px-2 py-0.5 text-sm font-black text-primary"
                                                        value={p.exitPrice}
                                                        onChange={e => updateProduct({ ...p, exitPrice: Number(e.target.value) })}
                                                    />
                                                ) : (
                                                    `S/.${p.exitPrice.toFixed(2)}`
                                                )}
                                            </td>
                                            <td className="p-4 text-right border-b border-slate-50 dark:border-slate-800">
                                                <div className="flex items-center justify-end gap-2">
                                                    {isEditingInventory && (
                                                        <button
                                                            onClick={() => confirm(`¿Eliminar ${p.name}?`) && deleteProduct(p.id)}
                                                            className="size-9 bg-red-100 text-red-600 rounded-xl flex items-center justify-center hover:bg-red-200 transition-colors"
                                                        >
                                                            <span className="material-symbols-outlined text-sm">delete</span>
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => onAddToCart(p)}
                                                        disabled={p.stock <= 0}
                                                        className="size-9 bg-primary text-white rounded-xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-md disabled:opacity-30 disabled:grayscale"
                                                    >
                                                        <span className="material-symbols-outlined text-sm">add_shopping_cart</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </React.Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Right Section: Cart & Totals */}
            <div className="w-full xl:w-96 flex flex-col gap-6">
                <div className="flex-1 bg-white dark:bg-surface-dark rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-sm p-6 flex flex-col overflow-hidden">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-black">Carrito</h3>
                        <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-[10px] font-black text-slate-500 uppercase">
                            {cart.length} productos
                        </span>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 mb-6">
                        {cart.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-300 opacity-50 border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-3xl">
                                <span className="material-symbols-outlined text-5xl mb-2">shopping_basket</span>
                                <p className="text-xs font-bold uppercase tracking-widest">Selecciona productos</p>
                            </div>
                        ) : (
                            cart.map(item => (
                                <div key={item.product.id} className="flex flex-col p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl gap-3">
                                    <div className="flex justify-between items-start gap-2">
                                        <span className="font-bold text-sm leading-tight flex-1">{item.product.name}</span>
                                        <button onClick={() => onRemoveFromCart(item.product.id)} className="text-slate-400 hover:text-red-500"><span className="material-symbols-outlined text-sm">close</span></button>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-2 bg-white dark:bg-slate-700 p-1 rounded-lg">
                                            <button onClick={() => onDecrementCartItem(item.product.id)} className="size-6 bg-slate-50 dark:bg-slate-600 rounded flex items-center justify-center text-xs font-bold">&minus;</button>
                                            <span className="text-xs font-black w-4 text-center">{item.quantity}</span>
                                            <button onClick={() => onAddToCart(item.product)} className="size-6 bg-slate-50 dark:bg-slate-600 rounded flex items-center justify-center text-xs font-bold">+</button>
                                        </div>
                                        <div className="flex flex-col items-end">
                                            <div className="flex items-center gap-1 group">
                                                <span className="text-[10px] font-black text-slate-400">S/.</span>
                                                <input
                                                    type="number"
                                                    value={item.product.exitPrice}
                                                    onChange={(e) => onUpdateCartPrice(item.product.id, Number(e.target.value))}
                                                    className="w-16 bg-transparent border-b border-dashed border-slate-300 dark:border-slate-600 text-right font-black text-sm focus:border-primary focus:ring-0 p-0"
                                                />
                                            </div>
                                            <span className="text-[10px] text-slate-400 font-bold mt-1">Total: S/.{(item.product.exitPrice * item.quantity).toFixed(2)}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                        <div className="space-y-1">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Método de Pago</span>
                            <div className="grid grid-cols-3 gap-2">
                                {(['EFECTIVO', 'YAPE', 'TRANSFERENCIA'] as PaymentMethod[]).map(m => (
                                    <button
                                        key={m}
                                        onClick={() => setPaymentMethod(m)}
                                        className={`py-2 rounded-xl text-[10px] font-black transition-all border ${paymentMethod === m ? 'bg-primary text-white border-primary shadow-md' : 'bg-slate-50 dark:bg-slate-800 border-transparent text-slate-500 hover:bg-slate-100'}`}
                                    >
                                        {m}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-between items-end">
                            <span className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Total a Pagar</span>
                            <span className="text-3xl font-black text-primary">S/.{cartTotal.toFixed(2)}</span>
                        </div>

                        <button
                            onClick={handleCheckout}
                            disabled={cart.length === 0}
                            className="w-full h-14 bg-primary text-white rounded-2xl font-black text-lg shadow-xl shadow-primary/20 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            <span className="material-symbols-outlined">check_circle</span> Confirmar Venta
                        </button>

                        {cart.length > 0 && (
                            <button onClick={onClearCart} className="w-full py-2 text-[10px] font-black text-slate-400 hover:text-red-500 uppercase tracking-widest transition-colors"> Vaciar Carrito </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
