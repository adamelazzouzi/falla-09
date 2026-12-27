// =========================================================================
// FALLA-09 — Objetivos dinámicos claros según el progreso real del jugador
// =========================================================================

export function getObjectiveText(state) {
  if (state.evacActive) {
    return '¡CORRE! Sigue las balizas verdes por Servicio Este u Oeste hasta la Esclusa y baja la palanca.';
  }
  if (!state.inventory.includes('flashlight')) {
    return 'Recoge la linterna táctica de la mesa médica en Enfermería.';
  }
  if (!state.doorsOpen.includes('D1')) {
    return 'Abre la compuerta norte de Enfermería y cruza el Pasillo Sur (evita el vapor).';
  }
  if (!state.powerRestored) {
    const haveA = state.inventory.includes('fuseA');
    const haveB = state.inventory.includes('fuseB');
    const count = (haveA ? 1 : 0) + (haveB ? 1 : 0) + (state.fusesInserted || 0);
    if (count < 2) {
      return `Ve al Ala Eléctrica (Este) y reúne los 2 fusibles para el generador (${Math.min(2, count)}/2).`;
    }
    return 'Inserta los fusibles en el panel del generador para restaurar la energía.';
  }
  if (!state.inventory.includes('keycard')) {
    return 'Recoge la Tarjeta Nivel 2 de la taquilla recién abierta en el Ala Eléctrica.';
  }
  if (!state.doorsUnlocked.includes('D3')) {
    return 'Regresa al Atrio Central y usa la Tarjeta Nivel 2 en Biocontención (Oeste).';
  }
  if (!state.inventory.includes('overrideKey') && !state.codeKnown) {
    return 'En Biocontención, consigue la llave de anulación y el código del terminal de bioseguridad.';
  }
  if (!state.inventory.includes('overrideKey')) {
    return 'Recoge la llave de anulación en el rincón noroeste de Biocontención.';
  }
  if (!state.codeKnown) {
    return 'Consulta el Terminal de Bioseguridad (suroeste) para obtener el código de evacuación.';
  }
  return 'Vuelve a la consola central del Atrio e introduce el código 0472 para evacuar.';
}
