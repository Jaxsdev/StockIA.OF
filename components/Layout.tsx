
import React, { ReactNode } from 'react';
import { useStore } from '../context/StoreContext';
import { ViewState } from '../types';

interface LayoutProps {
    children: ReactNode;
    currentView: ViewState;
    onChangeView: (view: ViewState) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentView, onChangeView }) => {
    const { inventory, isLoading, lastCloudSync } = useStore();

    const [showCalculator, setShowCalculator] = React.useState(false);

    return (
        <div className="flex h-screen w-full bg-background-light dark:bg-background-dark font-display overflow-hidden">
            {/* Sidebar */}
            <aside className="w-72 hidden lg:flex flex-col bg-white dark:bg-surface-dark border-r border-slate-200 dark:border-slate-800 p-6">
                <div className="flex items-center gap-3 mb-10 px-2">
                    <div className="size-12 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/20">
                        <span className="material-symbols-outlined text-2xl fill">analytics</span>
                    </div>
                    <h1 className="text-xl font-black">Stocky AI</h1>
                </div>
                <nav className="flex flex-col gap-2 flex-1">
                    <SidebarItem active={currentView === ViewState.DASHBOARD} icon="dashboard" label="Inicio" onClick={() => onChangeView(ViewState.DASHBOARD)} />
                    <SidebarItem active={currentView === ViewState.HISTORY} icon="query_stats" label="Movimientos" onClick={() => onChangeView(ViewState.HISTORY)} />
                    <SidebarItem active={currentView === ViewState.REPORTS} icon="analytics" label="Análisis de Ganancias" onClick={() => onChangeView(ViewState.REPORTS)} />
                    <SidebarItem active={currentView === ViewState.INVENTORY || currentView === ViewState.CART} icon="point_of_sale" label="Terminal de Venta" onClick={() => onChangeView(ViewState.CART)} />
                    {/* Notes Removed */}
                    <div className="h-px bg-slate-100 dark:bg-slate-800 my-2" />
                    <SidebarItem active={currentView === ViewState.SETTINGS} icon="settings" label="Configuración" onClick={() => onChangeView(ViewState.SETTINGS)} />

                    <button onClick={() => onChangeView(ViewState.ADD_PRODUCT)} className={`mt-6 flex items-center gap-3 px-4 py-4 rounded-2xl font-black text-sm transition-all ${currentView === ViewState.ADD_PRODUCT ? 'bg-primary text-white shadow-lg' : 'bg-slate-100 dark:bg-slate-800 text-primary hover:bg-primary/10'}`}>
                        <span className="material-symbols-outlined">add_circle</span> Nuevo Producto
                    </button>
                </nav>
            </aside>

            {/* Main Area */}
            <main className="flex-1 flex flex-col overflow-hidden relative">
                <header className="flex items-center justify-between px-8 py-5 bg-white dark:bg-surface-dark border-b border-slate-200 dark:border-slate-800">
                    <h2 className="text-2xl font-black">
                        {currentView === ViewState.DASHBOARD && "Panel de Control"}
                        {currentView === ViewState.HISTORY && "Historial de Movimientos"}
                        {currentView === ViewState.REPORTS && "Análisis Financiero & Ganancias"}
                        {(currentView === ViewState.CART || currentView === ViewState.INVENTORY) && "Terminal de Venta & Inventario"}
                        {currentView === ViewState.ADD_PRODUCT && "Nuevo Registro"}
                        {currentView === ViewState.SETTINGS && "Configuración"}
                        {currentView === ViewState.NOTES && "Block de Notas"}
                    </h2>
                    <div className="flex items-center gap-4">
                        <div className="flex flex-col items-end mr-4">
                            <span className="text-[10px] font-black text-slate-400 uppercase leading-none">Sincronización</span>
                            <div className="flex items-center gap-1.5 mt-1">
                                <div className={`size-2 rounded-full ${isLoading ? 'bg-amber-500 animate-pulse' : 'bg-green-500'}`} />
                                <span className="text-[11px] font-bold text-slate-500">
                                    {isLoading ? 'Conectando...' : lastCloudSync ? `Actualizado: ${new Date(lastCloudSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Sin conexión'}
                                </span>
                            </div>
                        </div>
                        <button onClick={() => onChangeView(ViewState.CART)} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl font-bold hover:scale-105 active:scale-95 transition-all shadow-lg shadow-primary/20">
                            <span className="material-symbols-outlined text-sm">point_of_sale</span> Venta
                        </button>
                        <button onClick={() => setShowCalculator(!showCalculator)} className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                            <span className="material-symbols-outlined">calculate</span> Calc
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    <div className="max-w-7xl mx-auto pb-32">
                        {children}
                    </div>
                </div>

                {/* Calculator Modal */}
                {showCalculator && (
                    <div className="absolute top-20 right-8 z-50 bg-white dark:bg-surface-dark rounded-[32px] shadow-2xl border border-slate-200 dark:border-slate-800 p-6 w-72 animate-in fade-in zoom-in duration-200">
                        <Calculator onClose={() => setShowCalculator(false)} />
                    </div>
                )}
            </main>
        </div>
    );
};

const Calculator: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [display, setDisplay] = React.useState('0');

    const handleBtn = (val: string) => {
        if (val === 'C') setDisplay('0');
        else if (val === '=') {
            try { setDisplay(eval(display).toString()); } catch { setDisplay('Error'); }
        } else {
            setDisplay(prev => prev === '0' || prev === 'Error' ? val : prev + val);
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center mb-2">
                <span className="font-black text-slate-400 text-xs uppercase tracking-widest">Calculadora</span>
                <button onClick={onClose}><span className="material-symbols-outlined text-slate-400">close</span></button>
            </div>
            <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-xl text-right font-mono text-xl font-bold truncate h-14 flex items-center justify-end">
                {display}
            </div>
            <div className="grid grid-cols-4 gap-2">
                {['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', 'C', '0', '=', '+'].map(btn => (
                    <button key={btn} onClick={() => handleBtn(btn)} className={`h-12 rounded-lg font-bold ${btn === '=' || btn === 'C' ? 'bg-primary text-white' : 'bg-slate-50 dark:bg-slate-700 hover:bg-slate-100'}`}>
                        {btn}
                    </button>
                ))}
            </div>
        </div>
    );
}

const SidebarItem: React.FC<{ active: boolean, icon: string, label: string, badge?: number, onClick: () => void }> = ({ active, icon, label, badge, onClick }) => (
    <button onClick={onClick} className={`flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all ${active ? 'bg-primary text-white shadow-xl shadow-primary/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
        <div className="flex items-center gap-3"><span className={`material-symbols-outlined ${active ? 'fill' : ''}`}>{icon}</span><span className="text-sm font-black tracking-tight">{label}</span></div>
        {badge !== undefined && badge > 0 && <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${active ? 'bg-white text-primary' : 'bg-red-500 text-white'}`}>{badge}</span>}
    </button>
);
