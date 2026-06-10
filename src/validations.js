// src/validaciones.js

/**
 * Valida un número de tarjeta de 16 dígitos usando el Algoritmo de Luhn
 * @param {string} tarjeta 
 * @returns {boolean} true si el cuerpo matemático es válido
 */
export const validarAlgoritmoLuhn = (tarjeta) => {
  // Eliminar espacios por si acaso
  const numero = tarjeta.replace(/\s+/g, '');
  
  // Validar longitud básica antes del proceso matemático
  if (numero.length !== 16) return false;

  let suma = 0;
  let alternar = false;

  // Recorremos los números de derecha a izquierda
  for (let i = numero.length - 1; i >= 0; i--) {
    let digito = parseInt(numero.charAt(i), 10);

    if (alternar) {
      digito *= 2;
      if (digito > 9) {
        digito -= 9; // Es lo mismo que sumar sus dos dígitos (ej: 12 -> 1+2 = 3 | 12-9 = 3)
      }
    }

    suma += digito;
    alternar = !alternar;
  }

  // Si el residuo de la suma entre 10 es cero, la tarjeta es matemáticamente válida
  return suma % 10 === 0;
};