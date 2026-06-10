import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import db from '../database'; // Conexión a SQLite

export default function MenuScreen() {
  const router = useRouter();
  const { numeroTarjeta } = useLocalSearchParams<{ numeroTarjeta: string }>();
  const [saldo, setSaldo] = useState<number | null>(null);
  
  // 🔐 Control del temporizador de forma segura en TypeScript
  const timerRef = useRef<any>(null);

  // Función para restablecer el contador de inactividad con cualquier interacción
  const reiniciarTimerInactividad = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    // Temporizador de 45 segundos para el Menú
    timerRef.current = setTimeout(() => {
      Alert.alert('Sesión Expirada', 'Su sesión ha expirado por inactividad de seguridad.');
      router.replace('/');
    }, 45000);
  };

  useEffect(() => {
    try {
      const cuenta: any = db.getFirstSync(
        'SELECT saldo FROM cuentas WHERE numero_tarjeta = ?;', 
        [numeroTarjeta]
      );
      if (cuenta) {
        setSaldo(cuenta.saldo);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'No se pudo cargar el saldo de la cuenta.');
    }

    // Iniciar el temporizador al entrar al menú
    reiniciarTimerInactividad();

    // 🧹 Limpieza al desmontar la pantalla
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [numeroTarjeta]);

  const manejarSalir = () => {
    if (timerRef.current) clearTimeout(timerRef.current); // Frenar reloj
    Alert.alert('Sesión Finalizada', 'Por favor, retire su tarjeta. ¡Gracias por usar nuestro ATM!');
    router.replace('/');
  };

  const irARetirar = () => {
    if (timerRef.current) clearTimeout(timerRef.current); // 🔥 MATAR TIMER ANTES DE IRSE
    router.push({ pathname: '/retirar', params: { numeroTarjeta } });
  };

  const irADepositar = () => {
    if (timerRef.current) clearTimeout(timerRef.current); // 🔥 MATAR TIMER ANTES DE IRSE
    router.push({ pathname: '/depositar', params: { numeroTarjeta } });
  };

  return (
    <View style={styles.container} onTouchStart={reiniciarTimerInactividad}>
      <Text style={styles.welcome}>Bienvenido al Sistema</Text>
      <Text style={styles.cardInfo}>Tarjeta: **** **** **** {numeroTarjeta?.slice(-4)}</Text>

      {/* Tarjeta de Saldo Disponible */}
      <View style={styles.saldoCard}>
        <Text style={styles.saldoLabel}>Saldo Disponible</Text>
        <Text style={styles.saldoMonto}>
          {saldo !== null ? `C$ ${saldo.toFixed(2)}` : 'Cargando...'}
        </Text>
      </View>

      {/* Opciones del Cajero */}
      <View style={styles.menuGrid}>
        <TouchableOpacity style={styles.menuBoton} onPress={irARetirar}>
          <Text style={styles.menuBotonTexto}>💸 Retirar Efectivo</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuBoton} onPress={irADepositar}>
          <Text style={styles.menuBotonTexto}>📥 Depositar Fondos</Text>
        </TouchableOpacity>
      </View>

      {/* Botón Salir / Cancelar */}
      <TouchableOpacity style={styles.botonSalir} onPress={manejarSalir}>
        <Text style={styles.botonSalirTexto}>Salir / Cancelar Operación</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#f8fafc', justifyContent: 'center' },
  welcome: { fontSize: 24, fontWeight: 'bold', color: '#0f172a', textAlign: 'center', marginBottom: 4 },
  cardInfo: { fontSize: 14, color: '#64748b', textAlign: 'center', marginBottom: 32 },
  saldoCard: { backgroundColor: '#0284c7', borderRadius: 16, padding: 24, alignItems: 'center', marginBottom: 32, elevation: 4 },
  saldoLabel: { color: '#e0f2fe', fontSize: 14, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  saldoMonto: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  menuGrid: { width: '100%', gap: 16, marginBottom: 40 },
  menuBoton: { width: '100%', height: 60, backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, justifyContent: 'center', paddingHorizontal: 20, elevation: 1 },
  menuBotonTexto: { fontSize: 16, fontWeight: '600', color: '#334155' },
  botonSalir: { width: '100%', height: 50, backgroundColor: '#ef4444', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  botonSalirTexto: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});