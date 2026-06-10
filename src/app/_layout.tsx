import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { inicializarBD } from '../database';

export default function RootLayout() {
  
  // El useEffect se ejecuta una sola vez cuando la app arranca
  useEffect(() => {
    console.log('Arrancando la aplicación...');
    inicializarBD(); // <--- Aquí llamamos a tu base de datos
  }, []);

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#0284c7', // Un azul estilo banco/cajero
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
        headerTitle: "Cajero Automático ATM",
      }}
    >
      {/* Definimos las pantallas que tendrá nuestro flujo */}
      <Stack.Screen name="index" options={{ title: 'Inserte Tarjeta' }} />
      <Stack.Screen name="pin" options={{ title: 'Ingrese PIN' }} />
      <Stack.Screen name="menu" options={{ title: 'Menú Principal', headerLeft: () => null }} />
      <Stack.Screen name="retirar" options={{ title: 'Retirar Efectivo' }} />
    </Stack>
  );
}