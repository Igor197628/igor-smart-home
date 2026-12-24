# Configuración

Instalar la aplicación, copiar el inventario privado `devices.json` a su carpeta `app_configs/<id>_igor_smart_home` y después iniciar. El archivo debe ser JSON válido y legible por el proceso del contenedor. El ejemplo incluido es únicamente una plantilla; no proporciona lecturas reales.

La aplicación usa el token interno que Supervisor le entrega al ejecutarse. No hay que crear ni copiar tokens. El acceso es exclusivo para administradores mediante Ingress. No se expone ningún puerto.
Los gráficos muestran datos históricos de las entidades configuradas y la meteorología proviene de la entidad weather asignada. Se permiten los controles de iluminación, pausa y potencia solicitada del cargador, y pulsador del garaje solo con autoapagado confirmado. La batería y NAS siguen en solo lectura.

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

### 0.3.4: SOC y personalización

Los sensores Mercedes configurados en `vehicle` tienen prioridad. Si no se define `vehicle.soc`, el servidor busca un único grupo de sensores con sufijos State of Charge, Range Electric y Max State of Charge (formato de identificador habitual de Home Assistant). Si hay varios vehículos o los nombres no coinciden, no adivina: añadir los identificadores reales al inventario privado. Solo se exponen los valores de esos sensores, no se conceden controles. El tiempo hasta 80 % y 100 % supone 73 kWh y 90 % de eficiencia. Sin carga activa muestra una simulación a 7,4 kW, no una hora real prevista; los objetivos por encima del límite del coche están marcados.

Los paquetes de iconos y las decoraciones se guardan por tema en el navegador; el modo automático elige Navidad del 1 de diciembre al 6 de enero y estaciones meteorológicas del hemisferio norte el resto del año. Carnaval puede seleccionarse manualmente.


### 0.4.0: apariencia
En Temas elige uno de los siete temas estacionales, Tierra Media, Contemporáneo o Automático. El automático usa Navidad del 1 de diciembre al 6 de enero, San Valentín el 14 de febrero, Carnaval los cinco días hasta el martes previo a Ceniza (51–47 días antes de Pascua) y las estaciones meteorológicas del hemisferio norte el resto del año. El modo Según tema utiliza la variante clara u oscura diseñada para cada tema; también se puede forzar claro u oscuro. Iconos y estilo de diagrama se guardan por tema en el navegador. Los paisajes son ilustraciones locales, no fotografías de la vivienda real. Los motivos adicionales solo cambian el icono de cabecera. Los datos sobre el paisaje proceden de Home Assistant; no se usan datos simulados cuando faltan sensores. El resumen V2C de Inicio indica expresamente cuándo la estimación es una simulación a 7,4 kW.

### Garaje y V2C (0.4.1)
El programa del EQB se obtiene de MercedesME (sensor `selected_charge_program`) cuando está disponible. Si no se detecta, configura `vehicle.program` con su identificador exacto. No se modifica el programa del vehículo ni la topología del Trydan. La potencia solicitada se traduce a amperios en monofásica nominal a 230 V: se exige control dinámico activo y límites de intensidad mínimos/máximos legibles; la potencia real puede ser distinta. En caso de faltar las entidades, configura `ev.max_current`, `ev.min_current` y `ev.phase` con las entidades correctas. El control de inicio libera la pausa de sesión; no obliga al vehículo a cargar.
 
El relé de la puerta **debe estar configurado físicamente como pulso con autoapagado** antes de activar la opción privada `"garage_control": {"pulse_mode_confirmed": true}`. El panel no simula un sensor de posición: solo recuerda la última posición confirmada visualmente en cada navegador. Después de un pulso, la posición vuelve a no confirmada. Nunca se cambia el relé a modo permanente desde el panel.

### Cámaras (0.4.2)

La vista utiliza el flujo MJPEG de las entidades de cámara configuradas en el inventario privado. Solo funciona si Home Assistant ofrece ese flujo. La vista ampliada reutiliza los mismos fotogramas, sin abrir una segunda conexión. El estado En directo indica recepción de fotogramas, no garantiza latencia cero. Se reintenta si se pierde la señal. No modifica la grabación de Synology.

### Ilustración privada de la vivienda (0.4.3)

Copia una imagen PNG panorámica (16:9, hasta 16 MiB) con nombre exacto `house.png` junto a `devices.json` en la carpeta privada de configuración de la aplicación. La imagen se sirve exclusivamente por Ingress administrativo; no se incluye en el repositorio ni se sube a servicios externos en ejecución. Actualiza la página para detectarla. Inicio, Energía y las miniaturas temáticas reutilizan esa ilustración. Los estilos Técnico y Minimalista conservan su esquema simbólico. En ausencia de la imagen, sigue disponible la ilustración genérica. Los colores y adornos de tema son efectos visuales, no mediciones ni reconstrucciones arquitectónicas.


### Cambios en 0.4.4

La nueva ilustración viene incluida en la aplicación. Para conservar una imagen privada alternativa, añade `"use_private_house": true` a la raíz de devices.json; la instalación predeterminada usa la imagen incluida.

Electricity Maps se consulta exclusivamente a través de sus sensores de Home Assistant, que conserva su propia credencial. Si no se detectan automáticamente, asigna los identificadores reales en el objeto opcional `electricity_maps`, campos `carbon_intensity` y `fossil_fuel_percentage`. La integración proporciona datos de red; no estima la producción de una instalación FV. Forecast.Solar tiene sus propias entidades y se puede asignar con el objeto `solar_forecast` descrito arriba.

El botón Empezar/Reanudar envía la orden de desactivar la pausa al Trydan conectado. Un HTTP exitoso no confirma que cargue: el panel comprueba el estado y potencia real durante la actualización habitual. Si no arranca, comprobar pausa, disponibilidad del vehículo, objetivo de SOC, programas y temporizador. No se modifican automáticamente bloqueos, horarios, límites ni balanceo. Las entidades de diagnóstico opcionales en `ev` son `ready`, `locked` y `timer`.


## Planos V6 (0.4.5)

En la barra lateral, abre **Planos**. Selecciona Sótano, Planta baja o Planta primera; el jardín de 108 m² está en la planta baja. El tema cambia el marco ilustrado y la paleta sin mover las zonas. Los 11 temas y el modo automático se guardan por navegador. Usa **Crear o actualizar áreas** para revisar la propuesta y confirmar la creación de las plantas y áreas, así como los cambios de nombre; no elimina áreas, no asigna dispositivos y conserva IDs. Las coincidencias ambiguas se omiten. Las entidades se obtienen del registro HA en la red local; para conmutar interruptores, deben estar en la lista de luces ya autorizadas de devices.json. Los demás son de solo lectura (incluidos garaje, cargador, caldera y cámaras). Los planos son ilustrativos, no constructivos. El complemento mantiene el acceso Ingress de administrador y no necesita tokens externos. Si el registro no está disponible, utiliza Configuración > Áreas, etiquetas y zonas y vuelve a actualizar.


## Planos y cámaras (0.4.6)

Domótica pasa a Planos; los accesos rápidos de Inicio se mantienen. El inventario privado existente se adapta mediante nombres y salas (no se modifica el archivo ni se escriben asignaciones en HA). Los equipos conocidos se muestran en la ubicación validada y las restantes entidades se leen de sus áreas HA. Para cambiar una ubicación del inventario explícitamente, se puede añadir un objeto privado `planos_areas` con claves entity_id y valores iguales al nombre del área. No se publican identificadores de dispositivos.

Las tres vistas de cámara se actualizan por imágenes JPEG/PNG/WebP cada cinco segundos, escalonadas y con espera progresiva ante errores. Al ampliar una cámara, se intenta MJPEG; si no recibe fotogramas, conserva la última imagen, vuelve a actualizar imágenes y reintenta el directo después de un minuto. Solo se abre directo para la vista ampliada. El estado muestra si hay vídeo o imagen periódica. HLS/WebRTC no se implementan en esta versión: el vídeo depende del flujo MJPEG que HA proporcione; la imagen de respaldo depende del proxy de cámara HA. Si tampoco funciona, prueba la cámara en el panel nativo de HA; comprueba el estado y los registros de la integración. Sin acceso externo ni cambios en Synology.

## Temas ilustrados (0.4.7)

Seleccionar **Automático** aplica el calendario de Europe/Madrid y revisa el cambio cada 30 segundos. Las preferencias manuales permanecen hasta volver a Automático. Inicio, Energía, Temas y Planos comparten la selección. Los planos V6 conservan todas sus estancias y posiciones. Las ilustraciones se sirven localmente, sin CDN ni Internet. Una vivienda personalizada configurada por el usuario conserva su propia imagen en Inicio y Energía.

| Tema | Fecha automática |
|---|---|
| Invierno | diciembre–febrero, salvo fiestas |
| Primavera | marzo–mayo |
| Verano | junio–agosto |
| Otoño | septiembre–noviembre |
| Navidad | diciembre, salvo 24 y 31 |
| Olentzero | 24 de diciembre |
| Año Nuevo | 31 de diciembre y 1 de enero |
| Reyes Magos | 5–6 de enero |
| San Valentín | 14 de febrero |
| Carnaval | jueves a martes antes de Ceniza |
| Semana Santa | Ramos a Domingo de Resurrección |
| San Juan | 23–24 de junio |
| Hispanidad | 12 de octubre |
| Halloween | 25–31 de octubre |
| Contemporáneo, Euskal Jaia, Tierra Media | selección manual |

Las fiestas prevalecen sobre la estación. Pruebas: `node TEST_CALENDAR.js`.

## Inicio y Planos (0.4.8)

Los planos mantienen su dibujo y colores fijos, sin selector de tema. Las escenas estacionales siguen disponibles en Inicio, Energía y Temas. Inicio dedica el ancho disponible a la vivienda, seguido del resumen del vehículo y los accesos rápidos. Para el garaje, marcar cerrada es confirmación visual, no habilita el pulsador; el modo impulso y autoapagado real del relé deben verificarse antes de activar la opción privada indicada.

## Extensión local opcional

El panel puede cargar una extensión privada compatible desde la red interna de Home Assistant. Sin extension.json en app_config, Red muestra instrucciones para vincular la extensión local. El archivo debe definir host interno local-*, port 8098, token hexadecimal aleatorio de 64 caracteres y label. El token no se entrega al navegador. No expongas el puerto de la extensión al host. No se incluyen implementaciones de extensiones.

En 0.4.9 la marca visible es Erebor Smart Home; el slug y los identificadores internos permanecen para conservar la configuración. Los planos siguen el tema general de la aplicación y conservan sus áreas y coordenadas.

En 0.4.11 la pestaña Red permanece visible y distingue archivo ausente, ilegible o inválido, clave rechazada, servicio inaccesible y respuesta incompatible. La comprobación solo consulta el recurso de interfaz mediante el puente autenticado.
