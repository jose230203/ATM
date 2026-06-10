import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import db from '../database'; // Conexión a SQLite

export default function RetirarScreen() {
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
    }, 45000); // 45 segundos libres para operar aquí
  };

  useEffect(() => {
    reiniciarTimerLocal();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const manejarRetiro = () => {
    const montoEntero = parseInt(monto, 10);

    if (isNaN(montoEntero) || montoEntero <= 0) {
      Alert.alert('Error', 'Por favor, ingrese un monto válido mayor a cero.');
      return;
    }

    try {
      const cuenta: any = db.getFirstSync(
        'SELECT * FROM cuentas WHERE numero_tarjeta = ?;', 
        [numeroTarjeta]
      );

      if (!cuenta) {
        Alert.alert('Error', 'No se encontró la información de la cuenta.');
        return;
      }

      // Validación: Múltiplos de C$ 100
      if (montoEntero % 100 !== 0) {
        Alert.alert('Monto no válido', 'Este cajero automático solo dispensa billetes en múltiplos de C$ 100.');
        return;
      }

      // Validación: Fondos Insuficientes
      if (montoEntero > cuenta.saldo) {
        Alert.alert('Fondos Insuficientes', `No cuenta con saldo suficiente.\nSaldo disponible: C$ ${cuenta.saldo.toFixed(2)}`);
        return;
      }

      // Validación: Límite Diario de Retiro
      const totalRetiradoHoy = cuenta.retirado_hoy + montoEntero;
      if (totalRetiradoHoy > cuenta.limite_diario) {
        const disponibleHoy = cuenta.limite_diario - cuenta.retirado_hoy;
        Alert.alert('Límite Diario Excedido', `Esta transacción supera su límite diario.\nMonto máximo disponible hoy: C$ ${disponibleHoy.toFixed(2)}`);
        return;
      }

      // --- PROCESAR RETIRO ---
      if (timerRef.current) clearTimeout(timerRef.current); // 🔥 DETENER TIMER ANTES DEL ALERT
      
      const nuevoSaldo = cuenta.saldo - montoEntero;

      db.runSync(
        'UPDATE cuentas SET saldo = ?, retirado_hoy = ? WHERE numero_tarjeta = ?;',
        [nuevoSaldo, totalRetiradoHoy, numeroTarjeta]
      );

      Alert.alert(
        'Retiro Exitoso', 
        `Por favor, retire su dinero (C$ ${montoEntero}).\nSu nuevo saldo es: C$ ${nuevoSaldo.toFixed(2)}`,
        [{ text: 'OK', onPress: () => router.replace({ pathname: '/menu', params: { numeroTarjeta } }) }]
      );

    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Hubo un problema al procesar el retiro.');
    }
  };

  const volverAlMenu = () => {
    if (timerRef.current) clearTimeout(timerRef.current); // 🔥 LIMPIAR TIMER
    router.replace({ pathname: '/menu', params: { numeroTarjeta } });
  };

  return (
    <View style={styles.container} onTouchStart={reiniciarTimerLocal}>
      <Text style={styles.title}>Monto a Retirar</Text>
      <Text style={styles.subtitle}>Ingrese la cantidad que desea retirar. Solo se entregan múltiplos de C$ 100.</Text>

      <TextInput
        style={styles.input}
        placeholder="C$ 0.00"
        placeholderTextColor="#9ca3af"
        keyboardType="numeric"
        value={monto}
        onChangeText={(text) => setMonto(text.replace(/[^0-9]/g, ''))}
      />

      <TouchableOpacity 
        style={[styles.botonRetirar, !monto && styles.botonDeshabilitado]} 
        onPress={manejarRetiro}
        disabled={!monto}
      >
        <Text style={styles.botonTexto}>Confirmar Retiro</Text>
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
  subtitle: { fontSize: 14, color: '#64748b', textAlign: 'center', marginBottom: 32, paddingHorizontal: 15 },
  input: { width: '100%', height: 60, backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, fontSize: 24, textAlign: 'center', fontWeight: 'bold', color: '#0f172a', marginBottom: 24, elevation: 2 },
  botonRetirar: { width: '100%', height: 50, backgroundColor: '#10b981', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  botonDeshabilitado: { backgroundColor: '#94a3b8' },
  botonTexto: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  botonCancelar: { width: '100%', height: 50, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  botonCancelarTexto: { color: '#475569', fontSize: 16, fontWeight: '600' }
});