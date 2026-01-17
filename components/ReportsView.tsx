
import React, { useMemo } from 'react';
import { useStore } from '../context/StoreContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

export const ReportsView: React.FC = () => {
    const { movements, inventory } = useStore();

    const stats = useMemo(() => {
        const now = new Date();
        const today = now.toDateString();

        // Helper to check if date is within last N days
        const isWithinDays = (dateStr: string, days: number) => {
            const date = new Date(dateStr);
            const diff = (now.getTime() - date.getTime()) / (1000 * 3600 * 24);
            return diff <= days;
        };

        const sales = movements.filter(m => m.type === 'SALE');
        const returns = movements.filter(m => m.type === 'RETURN');

        // Revenue & Profit Calculations
        const calculateMetrics = (movs: typeof movements) => {
            let revenue = 0;
            let cost = 0;
            movs.forEach(m => {
                if (m.type === 'SALE') {
                    revenue += m.total;
                    m.items.forEach(item => {
                        const product = inventory.find(p => p.id === item.productId);
                        cost += (product?.entryPrice || 0) * item.quantity;
                    });
                } else if (m.type === 'RETURN') {
                    revenue += m.total; // total is negative
                    m.items.forEach(item => {
                        const product = inventory.find(p => p.id === item.productId);
                        cost -= (product?.entryPrice || 0) * item.quantity;
                    });
                }
            });
            return { revenue, cost, profit: revenue - cost };
        };

        const daily = calculateMetrics(movements.filter(m => new Date(m.date).toDateString() === today));
        const weekly = calculateMetrics(movements.filter(m => isWithinDays(m.date, 7)));
        const monthly = calculateMetrics(movements.filter(m => isWithinDays(m.date, 30)));

        // Product performance
        const productSales: Record<string, { name: string, qty: number, revenue: number }> = {};
        sales.forEach(m => {
            m.items.forEach(item => {
                if (!productSales[item.productId]) {
                    productSales[item.productId] = { name: item.name, qty: 0, revenue: 0 };
                }
                productSales[item.productId].qty += item.quantity;
                productSales[item.productId].revenue += item.quantity * item.price;
            });
        });

        const sortedProducts = Object.values(productSales).sort((a, b) => b.qty - a.qty);
        const mostSold = sortedProducts.slice(0, 5);
        const leastSold = inventory
            .filter(p => !productSales[p.id])
            .slice(0, 5)
            .map(p => ({ name: p.name, qty: 0, revenue: 0 }))
            .concat(sortedProducts.slice(-5).reverse())
            .slice(0, 5);

        return { daily, weekly, monthly, mostSold, leastSold };
    }, [movements, inventory]);

    const COLORS = ['#137fec', '#059669', '#f59e0b', '#ef4444', '#8b5cf6'];

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20">
            {/* Header Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <ReportCard title="Hoy" metrics={stats.daily} color="blue" />
                <ReportCard title="Esta Semana" metrics={stats.weekly} color="green" />
                <ReportCard title="Este Mes" metrics={stats.monthly} color="purple" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Charts Section */}
                <div className="bg-white dark:bg-surface-dark p-8 rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-sm">
                    <h3 className="text-xl font-black mb-8 flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary">trending_up</span>
                        Productos Más Vendidos
                    </h3>
                    <div className="h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={stats.mostSold} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={120} tick={{ fontSize: 10, fontWeight: 700 }} />
                                <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 20px rgba(0,0,0,0.05)' }} />
                                <Bar dataKey="qty" radius={[0, 10, 10, 0]} barSize={20}>
                                    {stats.mostSold.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-white dark:bg-surface-dark p-8 rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-sm">
                    <h3 className="text-xl font-black mb-8 flex items-center gap-2">
                        <span className="material-symbols-outlined text-red-500">trending_down</span>
                        Productos Menos Vendidos (o sin salida)
                    </h3>
                    <div className="space-y-4">
                        {stats.leastSold.map((p, i) => (
                            <div key={i} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                                <div className="flex flex-col">
                                    <span className="font-bold text-sm">{p.name}</span>
                                    <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Ventas totales: {p.qty}</span>
                                </div>
                                <span className="size-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-black text-xs">
                                    {i + 1}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Financial Summary Table */}
            <div className="bg-white dark:bg-surface-dark p-10 rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="text-xl font-black mb-8">Resumen Financiero Estructurado</h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 dark:border-slate-800">
                                <th className="pb-4">Periodo</th>
                                <th className="pb-4">Ingresos Brutos</th>
                                <th className="pb-4">Costo de Mercancía</th>
                                <th className="pb-4">Ganancia Neta</th>
                                <th className="pb-4 text-right">Margen</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                            <FinancialRow label="Hoy" data={stats.daily} />
                            <FinancialRow label="Últimos 7 días" data={stats.weekly} />
                            <FinancialRow label="Últimos 30 días" data={stats.monthly} />
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

const ReportCard: React.FC<{ title: string, metrics: any, color: string }> = ({ title, metrics, color }) => {
    const bgMap: any = { blue: 'bg-primary/5', green: 'bg-green-500/5', purple: 'bg-purple-500/5' };
    const textMap: any = { blue: 'text-primary', green: 'text-green-600', purple: 'text-purple-600' };

    return (
        <div className={`p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 ${bgMap[color]}`}>
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">{title}</h4>
            <div className="space-y-4">
                <div>
                    <span className="text-xs font-bold text-slate-500 block">Ventas (Ingreso)</span>
                    <span className="text-2xl font-black">S/.{metrics.revenue.toLocaleString()}</span>
                </div>
                <div>
                    <span className="text-xs font-bold text-slate-500 block">Ganancia Neta</span>
                    <span className={`text-xl font-black ${textMap[color]}`}>S/.{metrics.profit.toLocaleString()}</span>
                </div>
            </div>
        </div>
    );
};

const FinancialRow: React.FC<{ label: string, data: any }> = ({ label, data }) => {
    const margin = data.revenue > 0 ? ((data.profit / data.revenue) * 100).toFixed(1) : '0';
    return (
        <tr className="text-sm">
            <td className="py-4 font-bold">{label}</td>
            <td className="py-4 font-bold text-slate-600">S/.{data.revenue.toLocaleString()}</td>
            <td className="py-4 font-bold text-slate-400">S/.{data.cost.toLocaleString()}</td>
            <td className="py-4 font-black text-green-600">S/.{data.profit.toLocaleString()}</td>
            <td className="py-4 text-right font-black text-primary">{margin}%</td>
        </tr>
    );
};
