
import React from 'react';
import { useStore } from '../context/StoreContext';
import { Movement } from '../types';

export const MovementsView: React.FC = () => {
    const { movements, addMovement, updateMovement } = useStore();
    const [typeFilter, setTypeFilter] = React.useState<'ALL' | 'SALE' | 'RETURN' | 'RESTOCK'>('ALL');

    const filteredMovements = movements.filter(m => {
        if (typeFilter === 'ALL') return true;
        return m.type === typeFilter;
    });

    const handleReturn = (movement: Movement) => {
        if (movement.type !== 'SALE' || movement.isReturned) return;
        if (!confirm('¿Confirmar DEVOLUCIÓN de esta venta? El stock será repuesto.')) return;

        const returnMovement: Movement = {
            id: `RET-${Date.now()}`,
            date: new Date().toISOString(),
            type: 'RETURN',
            items: movement.items,
            total: -movement.total,
            notes: `Devolución de venta ${movement.id}`,
            user: movement.user,
            isReturned: true
        };

        addMovement(returnMovement);
        updateMovement(movement.id, { isReturned: true });
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Filters */}
            <div className="flex flex-wrap gap-3 bg-white dark:bg-surface-dark p-6 rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-sm">
                <FilterButton active={typeFilter === 'ALL'} label="Todos" onClick={() => setTypeFilter('ALL')} icon="list" />
                <FilterButton active={typeFilter === 'SALE'} label="Ventas" onClick={() => setTypeFilter('SALE')} icon="shopping_bag" color="text-green-600" />
                <FilterButton active={typeFilter === 'RETURN'} label="Devoluciones" onClick={() => setTypeFilter('RETURN')} icon="keyboard_return" color="text-red-600" />
                <FilterButton active={typeFilter === 'RESTOCK'} label="Entradas/Restock" onClick={() => setTypeFilter('RESTOCK')} icon="inventory" color="text-blue-600" />
            </div>

            <div className="bg-white dark:bg-surface-dark rounded-[40px] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                        <tr>
                            <th className="p-6 text-[11px] font-black uppercase text-slate-400 tracking-widest">ID</th>
                            <th className="p-6 text-[11px] font-black uppercase text-slate-400 tracking-widest">Fecha</th>
                            <th className="p-6 text-[11px] font-black uppercase text-slate-400 tracking-widest">Tipo</th>
                            <th className="p-6 text-[11px] font-black uppercase text-slate-400 tracking-widest">Detalle</th>
                            <th className="p-6 text-[11px] font-black uppercase text-slate-400 tracking-widest">Pago</th>
                            <th className="p-6 text-[11px] font-black uppercase text-slate-400 tracking-widest text-right">Total</th>
                            <th className="p-6 text-[11px] font-black uppercase text-slate-400 tracking-widest text-right">Acción</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredMovements.map(m => (
                            <tr key={m.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                                <td className="p-6 font-mono text-xs font-bold text-slate-500">{m.id.slice(-8)}</td>
                                <td className="p-6 font-bold text-sm">{new Date(m.date).toLocaleString()}</td>
                                <td className="p-6">
                                    <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${m.type === 'SALE' ? 'bg-green-100 text-green-700' :
                                        m.type === 'RETURN' ? 'bg-red-100 text-red-700' :
                                            'bg-blue-100 text-blue-700'
                                        }`}>
                                        {m.type === 'SALE' ? 'VENTA' : m.type === 'RETURN' ? 'DEVOLUCIÓN' : m.type}
                                    </span>
                                </td>
                                <td className="p-6 text-xs text-slate-600 font-medium whitespace-pre-line">
                                    {m.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                                </td>
                                <td className="p-6 font-bold text-sm text-slate-500">{m.paymentMethod || '-'}</td>
                                <td className="p-6 text-right font-black text-slate-800 dark:text-white">
                                    {m.total > 0 ? `S/.${m.total.toFixed(2)}` : `-S/.${Math.abs(m.total).toFixed(2)}`}
                                </td>
                                <td className="p-6 text-right">
                                    {m.type === 'SALE' && (
                                        m.isReturned ? (
                                            <span className="px-3 py-2 bg-slate-100 text-slate-400 rounded-xl text-[10px] font-black border border-slate-200 uppercase">
                                                DEVUELTO
                                            </span>
                                        ) : (
                                            <button onClick={() => handleReturn(m)} className="px-3 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-black hover:bg-red-100 transition-all border border-red-100" title="Devolución">
                                                DEVOLVER
                                            </button>
                                        )
                                    )}
                                </td>
                            </tr>
                        ))}
                        {filteredMovements.length === 0 && (
                            <tr>
                                <td colSpan={7} className="p-10 text-center text-slate-400 font-bold">No se encontraron movimientos</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const FilterButton: React.FC<{ active: boolean, label: string, onClick: () => void, icon: string, color?: string }> = ({ active, label, onClick, icon, color }) => (
    <button
        onClick={onClick}
        className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-xs transition-all border ${active
            ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-105'
            : 'bg-slate-50 dark:bg-slate-800 text-slate-500 border-transparent hover:bg-slate-100'
            }`}
    >
        <span className={`material-symbols-outlined text-sm ${active ? 'text-white' : color}`}>{icon}</span>
        {label}
    </button>
);
