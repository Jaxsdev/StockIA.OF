
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product, Movement, UserSettings, Note } from '../types';
import { initialInventory } from '../mockData';
import { cloudService } from '../cloudService';

interface StoreContextType {
    inventory: Product[];
    movements: Movement[];
    notes: Note[];
    userSettings: UserSettings | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    lastCloudSync: string | null;

    // Actions
    login: (name: string, password?: string) => boolean;
    logout: () => void;
    updateSettings: (settings: Partial<UserSettings>) => void;

    addProduct: (product: Product) => void;
    updateProduct: (product: Product) => void;
    updateStock: (productId: string, quantityChange: number) => void;

    addMovement: (movement: Movement) => void;
    updateMovement: (id: string, movement: Partial<Movement>) => void;
    addNote: (content: string) => void;
    updateNote: (id: string, content: string) => void;
    deleteNote: (id: string) => void;
    deleteProduct: (id: string) => void;
    clearDatabase: () => void;

    setDatabase: (data: { inventory: Product[], movements: Movement[], notes?: Note[] }) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

// Helper profesional para fusionar datos por ID (Cloud siempre gana en conflictos)
const mergeById = (local: any[], cloud: any[]) => {
    const map = new Map();
    // Cargamos lo local y luego sobreescribimos con lo de la nube
    [...(local || []), ...(cloud || [])].forEach(item => {
        if (item && item.id) map.set(item.id, item);
    });
    return Array.from(map.values());
};

export const useStore = () => {
    const context = useContext(StoreContext);
    if (!context) throw new Error('useStore must be used within a StoreProvider');
    return context;
};

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    // State
    const [inventory, setInventory] = useState<Product[]>([]);
    const [movements, setMovements] = useState<Movement[]>([]);
    const [notes, setNotes] = useState<Note[]>([]);
    const [userSettings, setUserSettings] = useState<UserSettings | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [lastCloudSync, setLastCloudSync] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isDataLoaded, setIsDataLoaded] = useState(false);

    // Load initial data
    useEffect(() => {
        const init = async () => {
            setIsLoading(true);
            const storedSettings = localStorage.getItem('stocky_settings');
            if (storedSettings) setUserSettings(JSON.parse(storedSettings));

            try {
                const cloudData = await cloudService.fetchData();

                // CARGA PROTEGIDA: Fusionar Local + Nube al iniciar
                const storedInv = JSON.parse(localStorage.getItem('stocky_inventory') || '[]');
                const storedMov = JSON.parse(localStorage.getItem('stocky_movements') || '[]');
                const storedNotes = JSON.parse(localStorage.getItem('stocky_notes') || '[]');

                if (cloudData) {
                    setInventory(mergeById(storedInv.length > 0 ? storedInv : initialInventory, cloudData.inventory));
                    setMovements(mergeById(storedMov, cloudData.movements).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
                    setNotes(mergeById(storedNotes, cloudData.notes));

                    setLastCloudSync(new Date().toISOString());
                    console.log('✅ Datos sincronizados y fusionados con la nube');
                } else {
                    throw new Error('Cloud offline');
                }
            } catch (error) {
                const storedInv = localStorage.getItem('stocky_inventory');
                const storedMov = localStorage.getItem('stocky_movements');
                const storedNotes = localStorage.getItem('stocky_notes');
                setInventory(storedInv ? JSON.parse(storedInv) : initialInventory);
                setMovements(storedMov ? JSON.parse(storedMov) : []);
                setNotes(storedNotes ? JSON.parse(storedNotes) : []);
                console.log('⚠️ Modo offline: Usando historial local');
            } finally {
                setIsDataLoaded(true);
                setIsLoading(false);
            }
        };
        init();
    }, []);

    // Polling protegido: Sincroniza TODO desde la nube cada 20 segundos
    useEffect(() => {
        if (!isAuthenticated || !isDataLoaded) return;

        const pollInterval = setInterval(async () => {
            const cloudData = await cloudService.fetchData();
            if (!cloudData) return;

            // Función auxiliar para comparar y actualizar solo si hay cambios reales
            const updateStateIfChanged = (setter: Function, cloudItems: any[], currentState: any[]) => {
                const merged = mergeById(currentState, cloudItems);
                // Si el merge es diferente al estado actual, actualizamos
                if (JSON.stringify(currentState) !== JSON.stringify(merged)) {
                    setter(merged);
                }
            };

            if (cloudData.inventory) {
                setInventory(prev => {
                    const merged = mergeById(prev, cloudData.inventory);
                    return JSON.stringify(prev) !== JSON.stringify(merged) ? merged : prev;
                });
            }

            if (cloudData.movements) {
                setMovements(prev => {
                    const merged = mergeById(prev, cloudData.movements)
                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                    return JSON.stringify(prev) !== JSON.stringify(merged) ? merged : prev;
                });
            }

            if (cloudData.notes) {
                setNotes(prev => {
                    const merged = mergeById(prev, cloudData.notes);
                    return JSON.stringify(prev) !== JSON.stringify(merged) ? merged : prev;
                });
            }

            console.log('🔄 Sincronización en segundo plano completada');
        }, 20000); // 20 segundos para un reflejo casi instantáneo entre dispositivos

        return () => clearInterval(pollInterval);
    }, [isAuthenticated, isDataLoaded]);


    // Push to Cloud Helper
    const pushToCloud = async (currentInv: Product[], currentMov: Movement[], currentNotes: Note[]) => {
        await cloudService.pushData({
            inventory: currentInv,
            movements: currentMov,
            notes: currentNotes
        });
        setLastCloudSync(new Date().toISOString());
    };

    // Sync to LocalStorage on Change
    useEffect(() => {
        if (isDataLoaded) localStorage.setItem('stocky_inventory', JSON.stringify(inventory));
    }, [inventory, isDataLoaded]);

    useEffect(() => {
        if (isDataLoaded) localStorage.setItem('stocky_movements', JSON.stringify(movements));
    }, [movements, isDataLoaded]);

    useEffect(() => {
        if (isDataLoaded) localStorage.setItem('stocky_notes', JSON.stringify(notes));
    }, [notes, isDataLoaded]);

    useEffect(() => {
        if (userSettings) localStorage.setItem('stocky_settings', JSON.stringify(userSettings));
    }, [userSettings]);

    // Actions
    const login = (name: string, password?: string) => {
        if (name === 'jony' && password === '12345') {
            setIsAuthenticated(true);
            if (!userSettings) {
                setUserSettings({ name: 'jony', password: '12345', themeColor: 'blue' });
            }
            return true;
        }
        return false;
    };

    const logout = () => setIsAuthenticated(false);

    const updateSettings = (settings: Partial<UserSettings>) => {
        setUserSettings(prev => prev ? { ...prev, ...settings } : null);
    };

    // Debounced Sync logic - "Instant" para movimientos
    useEffect(() => {
        if (!isAuthenticated || !isDataLoaded) return;

        const timeout = setTimeout(async () => {
            const success = await cloudService.pushData({ inventory, movements, notes });
            if (success) {
                setLastCloudSync(new Date().toISOString());
                console.log('☁️ Sincronizado instantáneamente');
            }
        }, 800); // 800ms es lo suficientemente rápido para sentirse instantáneo pero evita excesos de API

        return () => clearTimeout(timeout);
    }, [inventory, movements, notes, isAuthenticated, isDataLoaded]);


    const addProduct = (product: Product) => {
        setInventory(prev => [product, ...prev]);
    };

    const updateProduct = (product: Product) => {
        setInventory(prev => prev.map(p => p.id === product.id ? product : p));
    };

    const updateStock = (productId: string, quantityChange: number) => {
        setInventory(prevInventory => {
            return prevInventory.map(p => {
                if (p.id === productId || p.name === productId) {
                    return { ...p, stock: Math.max(0, p.stock + quantityChange) };
                }
                return p;
            });
        });
    };

    const addMovement = (movement: Movement) => {
        setMovements(prevMovements => {
            const nextMovements = [movement, ...prevMovements];

            // Update inventory based on this movement
            setInventory(prevInventory => {
                let nextInventory = [...prevInventory];

                if (movement.type === 'SALE') {
                    movement.items.forEach(item => {
                        nextInventory = nextInventory.map(p =>
                            (p.id === item.productId || p.name === item.productId)
                                ? { ...p, stock: Math.max(0, p.stock - item.quantity) }
                                : p
                        );
                    });
                } else if (movement.type === 'RESTOCK' || movement.type === 'RETURN') {
                    movement.items.forEach(item => {
                        const exists = nextInventory.some(p => p.id === item.productId || p.id === item.name || p.name === item.name);
                        if (exists) {
                            nextInventory = nextInventory.map(p =>
                                (p.id === item.productId || p.name === item.name)
                                    ? { ...p, stock: p.stock + item.quantity }
                                    : p
                            );
                        }
                    });
                }
                return nextInventory;
            });

            return nextMovements;
        });
    };

    const updateMovement = (id: string, updates: Partial<Movement>) => {
        setMovements(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
    };

    const addNote = (content: string) => {
        const newNote: Note = { id: Date.now().toString(), content, timestamp: new Date().toISOString() };
        setNotes(prev => [newNote, ...prev]);
    };

    const updateNote = (id: string, content: string) => {
        setNotes(prev => prev.map(n => n.id === id ? { ...n, content } : n));
    };

    const deleteNote = (id: string) => {
        setNotes(prev => prev.filter(n => n.id !== id));
    };


    const deleteProduct = (id: string) => {
        setInventory(prev => prev.filter(p => p.id !== id));
    };

    const clearDatabase = () => {
        setInventory([]);
        setMovements([]);
        setNotes([]);
        localStorage.removeItem('stocky_inventory');
        localStorage.removeItem('stocky_movements');
        localStorage.removeItem('stocky_notes');
    };

    const setDatabase = (data: { inventory: Product[], movements: Movement[], notes?: Note[] }) => {
        setInventory(data.inventory);
        setMovements(data.movements);
        if (data.notes) setNotes(data.notes);
    };

    return (
        <StoreContext.Provider value={{
            inventory,
            movements,
            notes,
            userSettings,
            isAuthenticated,
            login,
            logout,
            updateSettings,
            addProduct,
            updateProduct,
            updateStock,
            addMovement,
            updateMovement,
            addNote,
            updateNote,
            deleteNote,
            deleteProduct,
            clearDatabase,
            setDatabase,
            isLoading,
            lastCloudSync
        }}>
            {children}
        </StoreContext.Provider>
    );
};
