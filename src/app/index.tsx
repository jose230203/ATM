import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import db, { reiniciarLimiteDiarioBD } from '../database'; // Apunta directo a tu database.js al mismo nivel
import { validarAlgoritmoLuhn } from '../validations'; // Ajusta la ruta según tu archivo


export default function LoginTarjetaScreen() {
  const [tarjeta, setTarjeta] = useState('');
  const router = useRouter();

  const manejarContinuar = () => {
  if (tarjeta.length !== 16) {
    Alert.alert('Error', 'La tarjeta debe tener exactamente 16 dígitos.');
    return;
  }

  if (!validarAlgoritmoLuhn(tarjeta)) {
    Alert.alert('Tarjeta Inválida', 'El número de tarjeta no cumple con el algoritmo de verificación estándar (Luhn).');
    return;
  }

  try {
    const cuenta: any = db.getFirstSync('SELECT * FROM cuentas WHERE numero_tarjeta = ?;', [tarjeta]);

      if (!cuenta) {
        Alert.alert('Error', 'La tarjeta ingresada no pertenece a este banco.');
        return;
      }

      if (cuenta.estado === 'BLOQUEADA') {
        Alert.alert('Tarjeta Bloqueada', 'Esta tarjeta ha sido retenida por seguridad. Contacte a soporte.');
        return;
      }

      // Si todo está bien, navegamos a la pantalla del PIN pasando la tarjeta como parámetro
      router.push({ pathname: '/pin', params: { numeroTarjeta: tarjeta } });

    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Ocurrió un problema al leer la tarjeta.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>¡Bienvenido al ATM!</Text>
      <Text style={styles.subtitle}>Por favor, ingrese los 16 dígitos de su tarjeta para iniciar.</Text>

      <TextInput
        style={styles.input}
        placeholder="0000 0000 0000 0000"
        placeholderTextColor="#9ca3af"
        keyboardType="numeric"
        maxLength={16}
        value={tarjeta}
        onChangeText={(text) => {
          // Validación en tiempo real: solo números
          const soloNumeros = text.replace(/[^0-9]/g, '');
          setTarjeta(soloNumeros);
        }}
      />

      <TouchableOpacity
        style={[styles.boton, tarjeta.length !== 16 && styles.botonDeshabilitado]}
        onPress={manejarContinuar}
        disabled={tarjeta.length !== 16}
      >
        <Text style={styles.botonTexto}>Insertar Tarjeta</Text>
      </TouchableOpacity>
      <TouchableOpacity 
        style={{ marginTop: 16, padding: 10 }}
        onPress={() => router.push('/crear-tarjeta')}
      >
        <Text style={{ color: '#0284c7', fontWeight: '600', fontSize: 14 }}>⚙️ Crear Nueva Tarjeta de Prueba</Text>
      </TouchableOpacity>

      <TouchableOpacity 
  style={{ marginTop: 12, padding: 10, backgroundColor: '#f1f5f9', borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0' }}
  onPress={() => {
    const exito = reiniciarLimiteDiarioBD();
    if (exito) {
      Alert.alert('Simulador ATM', '☀️ ¡Ha salido el sol! Se ha simulado el cambio de día. Los límites diarios de retiro han vuelto a C$ 0.00.');
    } else {
      Alert.alert('Error', 'No se pudo simular el cambio de día.');
    }
  }}
>
  <Text style={{ color: '#475569', fontWeight: '600', fontSize: 13, textAlign: 'center' }}>
    ☀️ Simular Nuevo Día (Reiniciar Límites)
  </Text>
</TouchableOpacity>
      
      <Text style={styles.tip}>Tip de prueba: Usa 1234567812345678 para probar la validacion con el algoritmo de Luhn, Tarjeta real : 5192847022796396 PIN 1234</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#f8fafc' },
  title: { fontSize: 26, fontWeight: 'bold', color: '#0f172a', marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#64748b', textAlign: 'center', marginBottom: 32, paddingHorizontal: 10 },
//  CORRECTO
input: { 
  width: '100%', 
  height: 55, 
  backgroundColor: '#fff', 
  borderWidth: 1, // <--- Corregido a borderWidth
  borderStyle: 'solid', 
  borderColor: '#cbd5e1', 
  borderRadius: 12, 
  paddingHorizontal: 16, 
  fontSize: 18, 
  textAlign: 'center', 
  letterSpacing: 2, 
  color: '#334155', 
  elevation: 2 
},
  boton: { width: '100%', height: 50, backgroundColor: '#0284c7', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 24 },
  botonDeshabilitado: { backgroundColor: '#94a3b8' },
  botonTexto: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  tip: { marginTop: 40, fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }
});