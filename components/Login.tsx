
import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';

export const Login: React.FC = () => {
    const { login, userSettings } = useStore();
    const [name, setName] = useState(userSettings?.name || '');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleLogin = () => {
        if (!name) {
            setError('Por favor ingresa tu nombre');
            return;
        }
        const success = login(name, password);
        if (!success) {
            setError('Contraseña incorrecta');
        }
    };

    return (
        <div className="flex h-screen w-full items-center justify-center bg-background-light dark:bg-background-dark p-6">
            <div className="w-full max-w-md bg-white dark:bg-surface-dark p-10 rounded-[40px] shadow-2xl border border-slate-200 dark:border-slate-800 text-center animate-in fade-in zoom-in duration-300">
                <div className="size-20 bg-primary rounded-3xl flex items-center justify-center text-white mx-auto mb-8 shadow-xl shadow-primary/30">
                    <span className="material-symbols-outlined text-4xl">inventory_2</span>
                </div>
                <h1 className="text-3xl font-black mb-2">Bienvenido a Stocky</h1>
                <p className="text-slate-500 mb-10">
                    {userSettings ? 'Ingresa tu contraseña para continuar' : 'Configura tu perfil de administrador'}
                </p>

                <div className="space-y-4 mb-8">
                    <input
                        className="w-full h-14 bg-slate-50 dark:bg-slate-800 rounded-2xl px-6 border-none focus:ring-2 focus:ring-primary font-bold placeholder:font-normal"
                        placeholder="Tu nombre de usuario"
                        value={name}
                        onChange={e => setName(e.target.value)}
                    />
                    <input
                        type="password"
                        className="w-full h-14 bg-slate-50 dark:bg-slate-800 rounded-2xl px-6 border-none focus:ring-2 focus:ring-primary font-bold placeholder:font-normal"
                        placeholder="Ingresa tu contraseña"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleLogin()}
                    />
                </div>

                {error && <p className="text-red-500 font-bold mb-4 text-sm">{error}</p>}

                <button
                    onClick={handleLogin}
                    className="w-full h-14 bg-primary text-white rounded-2xl font-black text-lg shadow-lg active:scale-95 transition-all hover:shadow-primary/40"
                >
                    {userSettings ? 'Ingresar' : 'Empezar'}
                </button>
            </div>
        </div>
    );
};
