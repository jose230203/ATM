import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import db from '../database'; // Conexión directa a tu SQLite local

export default function CrearTarjetaScreen() {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [saldoInicial, setSaldoInicial] = useState('');

  // 🛠️ Generador Avanzado: Crea tarjetas Visa (4) o Mastercard (5) válidas bajo Luhn
  const generarNumeroTarjetaValida = (): string => {
    // 1. Elegimos al azar si será Visa (4) o Mastercard (5)
    const esVisa = Math.random() > 0.5;
    let tarjeta = esVisa ? '4' : '5';

    // 2. Generamos los siguientes 14 dígitos de forma aleatoria (del dígito 2 al 15)
    for (let i = 0; i < 14; i++) {
      tarjeta += Math.floor(Math.random() * 10).toString();
    }

    // 3. Calculamos el dígito número 16 (Dígito de control de Luhn)
    let suma = 0;
    let alternar = true; // Vamos de derecha a izquierda saltando el último que vamos a hallar

    for (let i = tarjeta.length - 1; i >= 0; i--) {
      let digito = parseInt(tarjeta.charAt(i), 10);

      if (alternar) {
        digito *= 2;
        if (digito > 9) digito -= 9;
      }

      suma += digito;
      alternar = !alternar;
    }

    // El dígito de control es lo que falta para llegar al siguiente múltiplo de 10
    const digitoControl = (10 - (suma % 10)) % 10;
    
    return tarjeta + digitoControl.toString();
  };

  const registrarTarjeta = () => {
    const saldoMonto = parseFloat(saldoInicial);

    // Validación 1: PIN de 4 dígitos exactos
    if (pin.length !== 4) {
      Alert.alert('Error', 'El PIN de seguridad debe ser de exactamente 4 dígitos.');
      return;
    }

    // Validación 2: Saldo inicial válido
    if (isNaN(saldoMonto) || saldoMonto < 0) {
      Alert.alert('Error', 'Por favor, ingrese un monto de saldo inicial válido (mínimo 0).');
      return;
    }

    try {
      let tarjetaNueva = generarNumeroTarjetaValida();
      
      // Validación 3: Asegurar unicidad en la Base de Datos (que no exista ya en SQLite)
      let existe = db.getFirstSync('SELECT id FROM cuentas WHERE numero_tarjeta = ?;', [tarjetaNueva]);
      while (existe) {
        tarjetaNueva = generarNumeroTarjetaValida();
        existe = db.getFirstSync('SELECT id FROM cuentas WHERE numero_tarjeta = ?;', [tarjetaNueva]);
      }

      // Guardamos la nueva tarjeta en la base de datos local
      db.runSync(
        `INSERT INTO cuentas (numero_tarjeta, pin, saldo, intentos_fallidos, estado, limite_diario, retirado_hoy) 
         VALUES (?, ?, ?, 0, 'ACTIVA', 10000.00, 0.00);`,
        [tarjetaNueva, pin, saldoMonto]
      );

      // Identificamos la franquicia visualmente para el usuario
      const franquicia = tarjetaNueva.startsWith('4') ? 'Visa' : 'Mastercard';

      Alert.alert(
        '¡Tarjeta Activada!', 
        `Franquicia: ${franquicia}\n\nNúmero: ${tarjetaNueva}\nPIN asignado: ${pin}\nSaldo Inicial: C$ ${saldoMonto.toFixed(2)}\n\n¡Copia o apunta este número para iniciar sesión!`,
        [{ text: 'Entendido', onPress: () => router.replace('/') }]
      );

    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'No se pudo registrar la nueva tarjeta en SQLite.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nueva Tarjeta ATM</Text>
      <Text style={styles.subtitle}>El sistema generará una estructura de tarjeta bancaria real que cumple con el estándar internacional.</Text>

      <Text style={styles.label}>Asigne un PIN de Seguridad (4 dígitos):</Text>
      <TextInput
        style={styles.input}
        placeholder="••••"
        placeholderTextColor="#9ca3af"
        keyboardType="numeric"
        secureTextEntry={true}
        maxLength={4}
        value={pin}
        onChangeText={(text) => setPin(text.replace(/[^0-9]/g, ''))} // Validación: Solo números
      />

      <Text style={styles.label}>Monto de Apertura de la Cuenta (C$):</Text>
      <TextInput
        style={styles.input}
        placeholder="C$ 0.00"
        placeholderTextColor="#9ca3af"
        keyboardType="numeric"
        value={saldoInicial}
        onChangeText={(text) => setSaldoInicial(text.replace(/[^0-9.]/g, ''))} // Validación: Solo números y punto decimal
      />

      <TouchableOpacity 
        style={[styles.botonGuardar, (pin.length !== 4 || !saldoInicial) && styles.botonDeshabilitado]}
        onPress={registrarTarjeta}
        disabled={pin.length !== 4 || !saldoInicial} // Deshabilitado si el formulario está incompleto
      >
        <Text style={styles.botonTexto}>Generar y Activar Tarjeta</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botonCancelar} onPress={() => router.replace('/')}>
        <Text style={styles.botonCancelarTexto}>Cancelar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#f8fafc', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#0f172a', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#64748b', textAlign: 'center', marginBottom: 32, paddingHorizontal: 10, lineHeight: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#475569', marginBottom: 8 },
  input: { width: '100%', height: 50, backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, paddingHorizontal: 16, fontSize: 18, color: '#0f172a', marginBottom: 20, elevation: 1 },
  botonGuardar: { width: '100%', height: 50, backgroundColor: '#0284c7', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 12, elevation: 2 },
  botonDeshabilitado: { backgroundColor: '#94a3b8', elevation: 0 },
  botonTexto: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  botonCancelar: { width: '100%', height: 50, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 12 },
  botonCancelarTexto: { color: '#475569', fontSize: 16, fontWeight: '600' }
});