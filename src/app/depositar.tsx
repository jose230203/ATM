import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import db from '../database';

export default function DepositarScreen() {
  const router = useRouter();
  const { numeroTarjeta } = useLocalSearchParams<{ numeroTarjeta: string }>();
  const [monto, setMonto] = useState('');
  
  // 🔐 Temporizador local independiente para esta pantalla
  const timerRef = useRef<any>(null);

  const reiniciarTimerLocal = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      Alert.alert('Sesión Expirada', 'Transacción cancelada por inactividad de seguridad.');
      router.replace('/');
    }, 45000);
  };

  useEffect(() => {
    reiniciarTimerLocal();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const manejarDeposito = () => {
    const montoEntero = parseInt(monto, 10);

    if (isNaN(montoEntero) || montoEntero <= 0) {
      Alert.alert('Error', 'Por favor, ingrese un monto válido para depositar.');
      return;
    }

    if (montoEntero % 100 !== 0) {
      Alert.alert('Monto no admitido', 'La ranura de depósitos solo acepta múltiplos de C$ 100.');
      return;
    }

    try {
      const cuenta: any = db.getFirstSync('SELECT saldo FROM cuentas WHERE numero_tarjeta = ?;', [numeroTarjeta]);

      if (!cuenta) {
        Alert.alert('Error', 'No se pudo obtener la información de la cuenta.');
        return;
      }

      if (timerRef.current) clearTimeout(timerRef.current); // 🔥 DETENER TIMER ANTES DEL ALERT

      const nuevoSaldo = cuenta.saldo + montoEntero;

      db.runSync(
        'UPDATE cuentas SET saldo = ? WHERE numero_tarjeta = ?;',
        [nuevoSaldo, numeroTarjeta]
      );

      Alert.alert(
        'Depósito Completado',
        `Se han ingresado con éxito C$ ${montoEntero}.\nSu nuevo saldo disponible es: C$ ${nuevoSaldo.toFixed(2)}`,
        [{ text: 'OK', onPress: () => router.replace({ pathname: '/menu', params: { numeroTarjeta } }) }]
      );

    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Hubo un fallo al procesar el depósito.');
    }
  };

  const volverAlMenu = () => {
    if (timerRef.current) clearTimeout(timerRef.current); // 🔥 LIMPIAR TIMER
    router.replace({ pathname: '/menu', params: { numeroTarjeta } });
  };

  return (
    <View style={styles.container} onTouchStart={reiniciarTimerLocal}>
      <Text style={styles.title}>Depositar Efectivo</Text>
      <Text style={styles.subtitle}>Introduzca los billetes en la ranura. El sistema acepta múltiplos de C$ 100.</Text>

      <TextInput
        style={styles.input}
        placeholder="C$ 0.00"
        placeholderTextColor="#9ca3af"
        keyboardType="numeric"
        value={monto}
        onChangeText={(text) => setMonto(text.replace(/[^0-9]/g, ''))}
      />

      <TouchableOpacity 
        style={[styles.botonDepositar, !monto && styles.botonDeshabilitado]} 
        onPress={manejarDeposito}
        disabled={!monto}
      >
        <Text style={styles.botonTexto}>Confirmar Depósito</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botonCancelar} onPress={volverAlMenu}>
        <Text style={styles.botonCancelarTexto}>Volver al Menú</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#f8fafc', justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#0f172a', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#64748b', textAlign: 'center', marginBottom: 32, paddingHorizontal: 20 },
  input: { width: '100%', height: 60, backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, fontSize: 24, textAlign: 'center', fontWeight: 'bold', color: '#0f172a', marginBottom: 24, elevation: 2 },
  botonDepositar: { width: '100%', height: 50, backgroundColor: '#0284c7', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  botonDeshabilitado: { backgroundColor: '#94a3b8' },
  botonTexto: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  botonCancelar: { width: '100%', height: 50, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  botonCancelarTexto: { color: '#475569', fontSize: 16, fontWeight: '600' }
});