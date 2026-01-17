
import React, { useState, useEffect, useRef } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { ViewState, ChatMessage, Product, Movement } from './types';
import { Login } from './components/Login';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { MovementsView } from './components/MovementsView';
import { AddProductView } from './components/AddProductView';
import { SettingsView } from './components/SettingsView';
import { UnifiedPOS } from './components/UnifiedPOS';
import { VoiceWidget } from './components/VoiceWidget';
import { ReportsView } from './components/ReportsView';
import { GeminiAssistant } from './geminiService';

const StockyApp: React.FC = () => {
  const {
    isAuthenticated,
    inventory,
    updateStock,
    addMovement,
    addNote
  } = useStore();

  const [currentView, setCurrentView] = useState<ViewState>(ViewState.DASHBOARD);
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);

  const assistantRef = useRef<GeminiAssistant | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Initialize Assistant when inventory changes? 
  // Ideally just once, but if inventory changes significantly, context might be stale.
  // For now, we init once and use tools to get fresh data.
  useEffect(() => {
    if (isAuthenticated && !assistantRef.current) {
      assistantRef.current = new GeminiAssistant(inventory);
    }
  }, [isAuthenticated, inventory]);

  const handleVoiceInput = async (text: string) => {
    setIsProcessingVoice(true);
    // If chat is closed, maybe open it to show interaction?
    // Or show a toast? For now, we append to chat history.
    setIsChatOpen(true);

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text, timestamp: new Date().toLocaleTimeString() };
    setMessages(prev => [...prev, userMsg]);

    if (assistantRef.current) {
      try {
        const response = await assistantRef.current.sendMessage(text, {
          onUpdateStock: (n, c) => {
            const product = inventory.find(p => p.name.toLowerCase().includes(n.toLowerCase()) || p.id === n);
            if (product) {
              updateStock(product.id, c);
              return `Stock de ${product.name} actualizado. Nuevo: ${product.stock + c}`;
            }
            return `No encontré el producto ${n}`;
          },
          onSale: (items) => {
            let total = 0;
            const saleItems: any[] = [];
            items.forEach(item => {
              const p = inventory.find(i => i.name.toLowerCase().includes(item.name.toLowerCase()));
              if (p) {
                saleItems.push({ productId: p.id, name: p.name, quantity: item.quantity, price: p.exitPrice });
                total += p.exitPrice * item.quantity;
                // Stock update is handled by addMovement
              }
            });
            if (saleItems.length > 0) {
              addMovement({
                id: `VOICE-${Date.now()}`,
                date: new Date().toISOString(),
                type: 'SALE',
                items: saleItems,
                total,
                paymentMethod: 'EFECTIVO',
                user: 'Assistant'
              });
              return `Venta de S/.${total.toFixed(2)} registrada.`;
            } else {
              return "No encontré los productos.";
            }
          },
          onNote: (c) => {
            addNote(c);
            return `Nota guardada: "${c}"`;
          },
          getLatestInventory: () => inventory
        });

        const aiMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: 'assistant', text: response.text || 'Entendido.', timestamp: new Date().toLocaleTimeString() };
        setMessages(prev => [...prev, aiMsg]);
      } catch (e: any) {
        console.error(e);
        let errorMsg = 'Tuve un error procesando eso.';
        if (e.message && e.message.includes('API key')) {
          errorMsg = 'Error: Falta o es inválida la API Key de Gemini. Verifica tu configuración.';
        }
        setMessages(prev => [...prev, { id: Date.now().toString(), role: 'assistant', text: errorMsg, timestamp: new Date().toLocaleTimeString() }]);
      }
    }
    setIsProcessingVoice(false);
  };

  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;
    handleVoiceInput(chatInput);
    setChatInput('');
  };

  // Cart Helpers
  const addToCart = (p: Product) => {
    setCart(prev => {
      const exist = prev.find(i => i.product.id === p.id);
      if (exist) return prev.map(i => i.product.id === p.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { product: p, quantity: 1 }];
    });
  };

  const decrementCartItem = (id: string) => {
    setCart(prev => {
      const exist = prev.find(i => i.product.id === id);
      if (exist && exist.quantity > 1) {
        return prev.map(i => i.product.id === id ? { ...i, quantity: i.quantity - 1 } : i);
      }
      return prev.filter(i => i.product.id !== id);
    });
  };

  const removeFromCart = (id: string) => setCart(prev => prev.filter(i => i.product.id !== id));

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <Layout currentView={currentView} onChangeView={setCurrentView}>
      {currentView === ViewState.DASHBOARD && <Dashboard onNavigate={setCurrentView} />}
      {currentView === ViewState.INVENTORY && (
        <UnifiedPOS
          cart={cart}
          onAddToCart={addToCart}
          onDecrementCartItem={decrementCartItem}
          onRemoveFromCart={removeFromCart}
          onUpdateCartPrice={(id, newPrice) => {
            setCart(prev => prev.map(item => item.product.id === id ? { ...item, product: { ...item.product, exitPrice: newPrice } } : item));
          }}
          onClearCart={() => setCart([])}
          onSuccess={() => setCurrentView(ViewState.HISTORY)}
        />
      )}
      {currentView === ViewState.HISTORY && <MovementsView />}
      {currentView === ViewState.REPORTS && <ReportsView />}
      {currentView === ViewState.CART && (
        <UnifiedPOS
          cart={cart}
          onAddToCart={addToCart}
          onDecrementCartItem={decrementCartItem}
          onRemoveFromCart={removeFromCart}
          onUpdateCartPrice={(id, newPrice) => {
            setCart(prev => prev.map(item => item.product.id === id ? { ...item, product: { ...item.product, exitPrice: newPrice } } : item));
          }}
          onClearCart={() => setCart([])}
          onSuccess={() => setCurrentView(ViewState.HISTORY)}
        />
      )}
      {currentView === ViewState.ADD_PRODUCT && <AddProductView />}
      {currentView === ViewState.SETTINGS && <SettingsView />}


      <VoiceWidget onResult={handleVoiceInput} isProcessing={isProcessingVoice} />

      {/* Chat Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <button onClick={() => setIsChatOpen(!isChatOpen)} className="size-16 bg-primary text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-all">
          <span className="material-symbols-outlined text-3xl">{isChatOpen ? 'close' : 'smart_toy'}</span>
        </button>
      </div>

      {/* Chat Overlay */}
      <div className={`fixed inset-y-0 right-0 w-full md:w-[400px] bg-white dark:bg-surface-dark shadow-2xl border-l border-slate-200 dark:border-slate-800 z-50 transform transition-transform duration-500 ease-in-out flex flex-col ${isChatOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-4 bg-primary text-white flex justify-between items-center shadow-md">
          <h3 className="font-black flex items-center gap-2"><span className="material-symbols-outlined">smart_toy</span> Asistente Stocky</h3>
          <button onClick={() => setIsChatOpen(false)}><span className="material-symbols-outlined">close</span></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-900/50">
          {messages.map(m => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] p-3 rounded-2xl text-sm font-medium ${m.role === 'user' ? 'bg-primary text-white rounded-tr-none' : 'bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-700 rounded-tl-none shadow-sm'}`}>
                {m.text}
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>
        <div className="p-4 bg-white dark:bg-surface-dark border-t border-slate-200 dark:border-slate-800 flex gap-2">
          <input
            className="flex-1 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl px-4 border-none font-bold text-sm"
            placeholder="Escribe algo..."
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleChatSubmit()}
          />
          <button onClick={handleChatSubmit} className="size-12 bg-primary text-white rounded-xl flex items-center justify-center shadow-md"><span className="material-symbols-outlined">send</span></button>
        </div>
      </div>

    </Layout>
  );
};

const App = () => (
  <StoreProvider>
    <StockyApp />
  </StoreProvider>
);

export default App;
