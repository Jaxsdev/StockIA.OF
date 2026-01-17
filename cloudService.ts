
import { Product, Movement, Note } from './types';

const CLOUD_URL = 'https://script.google.com/macros/s/AKfycbylWseIXQ5iJBQYDbT6iESOh_h2PCxDZfb0S_Af9qf49-ECCr0altDkwPGxuc4_n6L9bg/exec';

export interface CloudData {
    inventory: Product[];
    movements: Movement[];
    notes: Note[];
}

export const cloudService = {
    async fetchData(): Promise<CloudData | null> {
        try {
            // Añadimos un timestamp para evitar cacheo del navegador
            const response = await fetch(`${CLOUD_URL}?action=read&_=${Date.now()}`, {
                method: 'GET',
                redirect: 'follow', // Muy importante para Google Apps Script
            });

            if (!response.ok) throw new Error(`Error de servidor: ${response.status}`);

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('❌ Error capturando datos de la nube:', error);
            return null;
        }
    },

    async pushData(data: CloudData): Promise<boolean> {
        try {
            console.log('📤 Subiendo datos a la nube...');
            await fetch(CLOUD_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'write',
                    inventory: data.inventory,
                    movements: data.movements,
                    notes: data.notes
                })
            });
            return true;
        } catch (error) {
            console.error('❌ Error de conexión al guardar:', error);
            return false;
        }
    }
};
