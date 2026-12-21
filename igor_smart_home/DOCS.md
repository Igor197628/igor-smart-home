# Configuración

Instalar la aplicación, copiar el inventario privado `devices.json` a su carpeta `app_configs/<id>_igor_smart_home` y después iniciar. El archivo debe ser JSON válido y legible por el proceso del contenedor. El ejemplo incluido es únicamente una plantilla; no proporciona lecturas reales.

La aplicación usa el token interno que Supervisor le entrega al ejecutarse. No hay que crear ni copiar tokens. El acceso es exclusivo para administradores mediante Ingress. No se expone ningún puerto.
Los gráficos muestran datos históricos de las entidades configuradas y la meteorología proviene de la entidad weather asignada. Se permiten exclusivamente los controles de iluminación y los dos controles de cargador definidos en el código/configuración; mantener el garaje, potencia, batería y NAS en solo lectura.

### Sensores opcionales desde 0.3.3

Añadir estas claves de nivel superior al inventario privado `devices.json` (sin sustituir las existentes). Cambiar los IDs de ejemplo por los sensores reales, de lo contrario no habrá datos. Solo lectura.

```json
{
  "vehicle": {
    "soc": "sensor.example_vehicle_soc",
    "range": "sensor.example_vehicle_range",
    "target": "sensor.example_vehicle_target",
    "end": "sensor.example_vehicle_end"
  },
  "solar_forecast": {
    "today": "sensor.example_forecast_today",
    "tomorrow": "sensor.example_forecast_tomorrow",
    "remaining": "sensor.example_forecast_remaining",
    "power_now": "sensor.example_forecast_power"
  }
}
```

El final de carga se estima solo cuando el coche carga y hay SOC y objetivo válidos, usando 73 kWh y 90 % de rendimiento; la hora comunicada por el vehículo, si tiene fecha válida, tiene prioridad. La previsión requiere configurar Forecast.Solar en Home Assistant. No se envían órdenes al vehículo ni se altera la carga. Los temas se eligen en la pestaña Temas.
