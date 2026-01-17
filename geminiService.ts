
import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import { Product } from './types';

// Initialize Gemini
// Note: In production you'd want to handle the API key more securely if this persists,
// but for a local client-side app, using env var via build is standard.
const ai = new GoogleGenAI({
  apiKey: process.env.API_KEY ||
    import.meta.env.VITE_GEMINI_API_KEY ||
    import.meta.env.VITE_API_KEY || ''
});

const getInventorySchema: FunctionDeclaration = {
  name: 'getInventory',
  description: 'Obtiene la lista actual de productos en el inventario.',
  parameters: {
    type: Type.OBJECT,
    properties: {},
  },
};

const updateProductStockSchema: FunctionDeclaration = {
  name: 'updateProductStock',
  description: 'Agrega o quita stock de un producto por su nombre o código.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      productName: { type: Type.STRING, description: 'Nombre o código del producto' },
      quantityChange: { type: Type.NUMBER, description: 'Cantidad a sumar (positivo) o restar (negativo)' },
    },
    required: ['productName', 'quantityChange'],
  },
};

const processSaleVoiceSchema: FunctionDeclaration = {
  name: 'processSaleVoice',
  description: 'Registra una venta de uno o varios productos mencionando nombres y cantidades.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      items: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: 'Nombre o ID del producto' },
            quantity: { type: Type.NUMBER, description: 'Cantidad vendida' },
          },
          required: ['name', 'quantity'],
        },
      },
    },
    required: ['items'],
  },
};

const saveNoteSchema: FunctionDeclaration = {
  name: 'saveNote',
  description: 'Guarda una nota rápida o recordatorio cuando el usuario dice algo como "anota que..." o "recordar que...".',
  parameters: {
    type: Type.OBJECT,
    properties: {
      content: { type: Type.STRING, description: 'El contenido de la nota' },
    },
    required: ['content'],
  },
};

export class GeminiAssistant {
  private chat;

  constructor(inventory: Product[]) {
    this.chat = ai.chats.create({
      model: 'gemini-3-flash-preview',
      config: {
        systemInstruction: `Eres "Stocky", el asistente de voz avanzado para "Inventario Fácil".
        Eres experto en gestión de almacenes y análisis de ventas.
        
        INSTRUCCIONES CLAVE:
        1. Tu voz es la interfaz. Si el usuario dice "Agrega 10 cafés", usa updateProductStock("Café", 10).
        2. Si el usuario dice "Vendí 2 aguas", usa processSaleVoice([{name: "Agua", quantity: 2}]).
        3. SI el usuario dice "Anota que..." o "Recordatorio...", utiliza la herramienta saveNote.
        4. Siempre confirma la acción realizada con entusiasmo profesional.
        5. Al mostrar tablas de inventario en el chat, usa un tono claro.
        
        CONTEXTO DEL INVENTARIO: ${JSON.stringify(inventory.map(p => ({ name: p.name, id: p.id, stock: p.stock })))}
        
        Responde SIEMPRE en español, de forma concisa y útil.`,
        tools: [{
          functionDeclarations: [
            getInventorySchema,
            updateProductStockSchema,
            processSaleVoiceSchema,
            saveNoteSchema
          ]
        }],
      },
    });
  }

  async sendMessage(message: string, handlers: {
    onUpdateStock: (name: string, change: number) => string,
    onSale: (items: { name: string, quantity: number }[]) => string,
    onNote: (content: string) => string,
    getLatestInventory: () => Product[]
  }) {
    const response = await this.chat.sendMessage({ message });

    if (response.functionCalls) {
      for (const fc of response.functionCalls) {
        if (fc.name === 'updateProductStock') {
          const { productName, quantityChange } = fc.args as any;
          const result = handlers.onUpdateStock(productName, quantityChange);
          return await this.chat.sendMessage({ message: `Sistema reporta: ${result}` });
        }
        if (fc.name === 'processSaleVoice') {
          const { items } = fc.args as any;
          const result = handlers.onSale(items);
          return await this.chat.sendMessage({ message: `Sistema reporta sobre la venta: ${result}` });
        }
        if (fc.name === 'getInventory') {
          const inv = handlers.getLatestInventory();
          return await this.chat.sendMessage({ message: `Este es el estado actual de tu almacén: ${JSON.stringify(inv.map(p => ({ id: p.id, nombre: p.name, stock: p.stock })))}` });
        }
        if (fc.name === 'saveNote') {
          const { content } = fc.args as any;
          const result = handlers.onNote(content);
          return await this.chat.sendMessage({ message: `Nota guardada: "${result}"` });
        }
      }
    }

    return response;
  }

  async analyzeInvoiceImage(base64Image: string): Promise<any[]> {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        {
          parts: [
            { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
            { text: 'Extrae los productos de esta factura o recibo. Para cada producto devuelve un objeto JSON con: name, category (puedes inventarla según el producto), id (un código corto único), entryPrice (precio de costo), exitPrice (precio de venta sugerido, usualmente 30% más), stock (cantidad comprada). Devuelve SOLO un array de objetos JSON.' }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              id: { type: Type.STRING },
              entryPrice: { type: Type.NUMBER },
              exitPrice: { type: Type.NUMBER },
              stock: { type: Type.NUMBER }
            },
            required: ['name', 'category', 'id', 'entryPrice', 'exitPrice', 'stock']
          }
        }
      }
    });

    try {
      return JSON.parse(response.text || '[]');
    } catch (e) {
      console.error("Error parsing Gemini JSON response", e);
      return [];
    }
  }
}
