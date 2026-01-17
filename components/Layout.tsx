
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
    const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

    const handleViewChange = (view: ViewState) => {
        onChangeView(view);
        setIsMobileMenuOpen(false);
    };

    return (
        <div className="flex h-screen w-full bg-background-light dark:bg-background-dark font-display overflow-hidden relative">
            {/* Mobile Sidebar Overlay */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 lg:hidden animate-in fade-in duration-300"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            {/* Sidebar (Responsive) */}
            <aside className={`
                fixed inset-y-0 left-0 z-[60] w-[80%] max-w-[300px] bg-white dark:bg-surface-dark border-r border-slate-200 dark:border-slate-800 p-6 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 lg:w-72 lg:flex flex-col
                ${isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'}
            `}>
                <div className="flex items-center justify-between mb-10 px-2 lg:justify-start lg:gap-3">
                    <div className="flex items-center gap-3">
                        <div className="size-12 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/20">
                            <span className="material-symbols-outlined text-2xl fill">analytics</span>
                        </div>
                        <h1 className="text-xl font-black">Stocky AI</h1>
                    </div>
                    <button className="lg:hidden p-2 text-slate-400 hover:text-primary transition-colors" onClick={() => setIsMobileMenuOpen(false)}>
                        <span className="material-symbols-outlined">close</span>
                    </button>
                </div>
                <nav className="flex flex-col gap-2 flex-1">
                    <SidebarItem active={currentView === ViewState.DASHBOARD} icon="dashboard" label="Inicio" onClick={() => handleViewChange(ViewState.DASHBOARD)} />
                    <SidebarItem active={currentView === ViewState.HISTORY} icon="query_stats" label="Movimientos" onClick={() => handleViewChange(ViewState.HISTORY)} />
                    <SidebarItem active={currentView === ViewState.REPORTS} icon="analytics" label="Análisis de Ganancias" onClick={() => handleViewChange(ViewState.REPORTS)} />
                    <SidebarItem active={currentView === ViewState.INVENTORY || currentView === ViewState.CART} icon="point_of_sale" label="Terminal de Venta" onClick={() => handleViewChange(ViewState.CART)} />

                    <div className="h-px bg-slate-100 dark:bg-slate-800 my-2" />
                    <SidebarItem active={currentView === ViewState.SETTINGS} icon="settings" label="Configuración" onClick={() => handleViewChange(ViewState.SETTINGS)} />

                    <button onClick={() => handleViewChange(ViewState.ADD_PRODUCT)} className={`mt-6 flex items-center gap-3 px-4 py-4 rounded-2xl font-black text-sm transition-all ${currentView === ViewState.ADD_PRODUCT ? 'bg-primary text-white shadow-lg' : 'bg-slate-100 dark:bg-slate-800 text-primary hover:bg-primary/10'}`}>
                        <span className="material-symbols-outlined">add_circle</span> Nuevo Producto
                    </button>
                </nav>
            </aside>

            {/* Main Area */}
            <main className="flex-1 flex flex-col overflow-hidden relative w-full">
                <header className="flex items-center justify-between px-4 md:px-8 py-4 md:py-5 bg-white dark:bg-surface-dark border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-4">
                        <button className="lg:hidden p-2 bg-slate-100 dark:bg-slate-800 rounded-xl" onClick={() => setIsMobileMenuOpen(true)}>
                            <span className="material-symbols-outlined text-slate-600 dark:text-slate-300">menu</span>
                        </button>
                        <h2 className="text-lg md:text-2xl font-black truncate max-w-[150px] md:max-w-none">
                            {currentView === ViewState.DASHBOARD && "Panel"}
                            {currentView === ViewState.HISTORY && "Historial"}
                            {currentView === ViewState.REPORTS && "Ganancias"}
                            {(currentView === ViewState.CART || currentView === ViewState.INVENTORY) && "Venta"}
                            {currentView === ViewState.ADD_PRODUCT && "Registro"}
                            {currentView === ViewState.SETTINGS && "Ajustes"}
                        </h2>
                    </div>
                    <div className="flex items-center gap-2 md:gap-4">
                        <div className="hidden sm:flex flex-col items-end mr-2">
                            <span className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase leading-none">Sincronización</span>
                            <div className="flex items-center gap-1.5 mt-1">
                                <div className={`size-1.5 md:size-2 rounded-full ${isLoading ? 'bg-amber-500 animate-pulse' : 'bg-green-500'}`} />
                                <span className="text-[10px] md:text-[11px] font-bold text-slate-500">
                                    {isLoading ? '...' : lastCloudSync ? `${new Date(lastCloudSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'OFF'}
                                </span>
                            </div>
                        </div>
                        <button onClick={() => onChangeView(ViewState.CART)} className="flex items-center gap-2 px-3 md:px-4 py-2 bg-primary text-white rounded-xl font-bold text-sm md:text-base hover:scale-105 active:scale-95 transition-all shadow-lg shadow-primary/20">
                            <span className="material-symbols-outlined text-sm">point_of_sale</span> <span className="hidden xs:inline">Venta</span>
                        </button>
                        <button onClick={() => setShowCalculator(!showCalculator)} className="size-10 md:w-auto md:px-4 md:py-2 flex items-center justify-center md:justify-start gap-2 bg-slate-100 dark:bg-slate-800 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                            <span className="material-symbols-outlined">calculate</span> <span className="hidden md:inline">Calc</span>
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar bg-slate-50/30 dark:bg-transparent">
                    <div className="w-full max-w-[1400px] mx-auto pb-32">
                        {children}
                    </div>
                </div>

                {/* Calculator Modal */}
                {showCalculator && (
                    <div className="fixed inset-0 sm:absolute sm:top-20 sm:right-8 z-[100] sm:z-50 bg-black/20 sm:bg-transparent flex items-center justify-center sm:block p-4 sm:p-0">
                        <div className="bg-white dark:bg-surface-dark rounded-[32px] shadow-2xl border border-slate-200 dark:border-slate-800 p-6 w-full max-w-72 animate-in fade-in zoom-in duration-200">
                            <Calculator onClose={() => setShowCalculator(false)} />
                        </div>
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
