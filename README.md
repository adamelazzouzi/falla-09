# FALLA-09

Supervivencia narrativa en primera persona en 3D dentro de un complejo científico subterráneo tras una explosión catastrófica. Todo el renderizado, la geometría, las texturas PBR, las partículas y el audio se generan de forma procedural en el navegador con Three.js y Web Audio API (sin dependencias de archivos externos).

## Ejecutar en desarrollo

```bash
npm run dev
```

## Controles

| Acción | Control |
|---|---|
| Moverse | `W` `A` `S` `D` o flechas |
| Correr (consume pulso) | `Shift` |
| Mirar | Ratón (Pointer Lock) |
| Interactuar / recoger / abrir puertas | `E` |
| Linterna de servicio | `L` |
| Diario (objetos, registros y plano) | `J` |
| Menú / ajustes / guardado | `M` o `Esc` |

## Guardado

Autoguardado local en `falla09-save-v1` al alcanzar cada checkpoint y al pulsar guardar, con exportación e importación en formato `.json`.