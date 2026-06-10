import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import db from '../database'; // Ruta corregida según tu estructura actual

export default function PinScreen() {
  const [pin, setPin] = useState('');
  const router = useRouter();
  
  // Recuperamos el número de tarjeta que pasamos desde la pantalla index
  const { numeroTarjeta } = useLocalSearchParams<{ numeroTarjeta: string }>();

  const manejarIngresoPin = () => {
    if (pin.length !== 4) {
      Alert.alert('Error', 'El PIN debe ser de exactamente 4 dígitos.');
      return;
    }

    try {
      // 1. Buscamos el estado actual de la tarjeta en la BD
      const cuenta: any = db.getFirstSync(
        'SELECT * FROM cuentas WHERE numero_tarjeta = ?;', 
        [numeroTarjeta]
      );

      if (!cuenta) {
        Alert.alert('Error', 'Hubo un problema al procesar la tarjeta.');
        router.replace('/');
        return;
      }

      // 2. Validación: ¿Se bloqueó en un intento previo?
      if (cuenta.estado === 'BLOQUEADA') {
        Alert.alert('Tarjeta Bloqueada', 'Esta tarjeta está retenida. Debe ir a una sucursal.');
        router.replace('/');
        return;
      }

      // 3. Validación: ¿El PIN es correcto?
      if (cuenta.pin === pin) {
        // Éxito: Reiniciamos el contador de intentos fallidos a 0
        db.runSync(
          'UPDATE cuentas SET intentos_fallidos = 0 WHERE numero_tarjeta = ?;', 
          [numeroTarjeta]
        );
        
        // Avanzamos al Menú Principal pasando la tarjeta
        router.replace({ pathname: '/menu', params: { numeroTarjeta } });
      } else {
        // Error: Sumamos un intento fallido
        const nuevosIntentos = cuenta.intentos_fallidos + 1;

        if (nuevosIntentos >= 3) {
          // Validación crítica: Bloqueo fulminante al 3er intento
          db.runSync(
            "UPDATE cuentas SET intentos_fallidos = ?, estado = 'BLOQUEADA' WHERE numero_tarjeta = ?;",
            [nuevosIntentos, numeroTarjeta]
          );
          Alert.alert('¡Tarjeta Bloqueada!', 'Has fallado 3 veces. La tarjeta ha sido bloqueada por motivos de seguridad.');
          router.replace('/'); // Lo manda afuera de una vez
        } else {
          // Aún le quedan intentos
          db.runSync(
            'UPDATE cuentas SET intentos_fallidos = ? WHERE numero_tarjeta = ?;',
            [nuevosIntentos, numeroTarjeta]
          );
          Alert.alert(
            'PIN Incorrecto', 
            `Código erróneo. Le quedan ${3 - nuevosIntentos} ${3 - nuevosIntentos === 1 ? 'intento' : 'intentos'}.`
          );
          setPin(''); // Limpiamos el campo para volver a intentar
        }
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Error al verificar las credenciales.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ingrese su PIN</Text>
      <Text style={styles.subtitle}>Escriba los 4 dígitos de seguridad de su tarjeta de simulación.</Text>

      <TextInput
        style={styles.input}
        placeholder="••••"
        placeholderTextColor="#9ca3af"
        keyboardType="numeric"
        secureTextEntry={true} // Oculta los números para que se vea como un ATM de verdad
        maxLength={4}
        value={pin}
        onChangeText={(text) => {
          // Evitar que metan espacios o caracteres raros
          const limpio = text.replace(/[^0-9]/g, '');
          setPin(limpio);
        }}
      />

      <TouchableOpacity
        style={[styles.boton, pin.length !== 4 && styles.botonDeshabilitado]}
        onPress={manejarIngresoPin}
        disabled={pin.length !== 4}
      >
        <Text style={styles.botonTexto}>Confirmar Identidad</Text>
      </TouchableOpacity>

      <Text style={styles.tip}>Tip de prueba: El PIN correcto es 4321</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#f8fafc' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#0f172a', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#64748b', textAlign: 'center', marginBottom: 32, paddingHorizontal: 20 },
  input: { width: '60%', height: 60, backgroundColor: '#fff', borderWidth: 1, borderStyle: 'solid', borderColor: '#cbd5e1', borderRadius: 12, fontSize: 28, textAlign: 'center', letterSpacing: 10, color: '#1e293b', elevation: 2 },
  boton: { width: '100%', height: 50, backgroundColor: '#0284c7', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 32 },
  botonDeshabilitado: { backgroundColor: '#94a3b8' },
  botonTexto: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  tip: { marginTop: 40, fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }
});