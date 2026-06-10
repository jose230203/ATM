import * as SQLite from 'expo-sqlite';

// Abrimos de forma síncrona o creamos la base de datos
const db = SQLite.openDatabaseSync('atm_database.db');

export const inicializarBD = () => {
  try {
    // Creamos la tabla de cuentas/tarjetas con las restricciones necesarias
    db.execSync(`
      CREATE TABLE IF NOT EXISTS cuentas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        numero_tarjeta TEXT UNIQUE NOT NULL,
        pin TEXT NOT NULL,
        saldo REAL NOT NULL,
        intentos_fallidos INTEGER DEFAULT 0,
        estado TEXT DEFAULT 'ACTIVA', -- Valores: ACTIVA, BLOQUEADA
        limite_diario REAL DEFAULT 10000.00,
        retirado_hoy REAL DEFAULT 0.00
      );
    `);

    // Insertamos un usuario "quemado" de prueba si la tabla está vacía
    const filas = db.getAllSync('SELECT * FROM cuentas;');
    if (filas.length === 0) {
      db.runSync(
        `INSERT INTO cuentas (numero_tarjeta, pin, saldo, intentos_fallidos, estado) 
         VALUES (?, ?, ?, ?, ?);`,
        ['1234567812345678', '4321', 5000.00, 0, 'ACTIVA'] // Tarjeta de prueba, PIN 4321, C$5000 saldo
      );
      console.log('--- BD Inicializada: Usuario de prueba creado ---');
    }
  } catch (error) {
    console.error('Error al inicializar la base de datos:', error);
  }
  
};

export const reiniciarLimiteDiarioBD = () => {
  try {
    db.runSync('UPDATE cuentas SET retirado_hoy = 0.00;');
    console.log('--- Sistema: Se han reiniciado los límites diarios globales ---');
    return true;
  } catch (error) {
    console.error('Error al reiniciar los límites diarios:', error);
    return false;
  }
};

export default db;