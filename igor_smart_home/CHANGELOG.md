## 0.4.11

- Sirve el recurso del emblema y mantiene visible Red con diagnóstico de vinculación local.
- La comprobación no revela ni modifica credenciales.

## 0.4.10

- Preserva el emblema Erebor al cambiar de tema.

## 0.4.9

- Soporte opcional para una extensión local independiente, conectada mediante un puente autenticado.
- Nueva identidad visual Erebor Smart Home y emblema del dragón.
- Planos con decoración temática sincronizada con el calendario global, sin alterar posiciones de las estancias.

# Cambios

## 0.4.8
- Planos V6 fijos, neutros y sin selector ni decoración de temporada. Conserva los controles.
- Inicio: escena panorámica a todo el ancho, seguida del resumen del vehículo. Accesos a habitaciones y favoritos debajo.
- Garaje: explicación del requisito de autoapagado; sin modificar las protecciones del pulsador ni inferir la posición de la puerta.

## 0.4.7
- Escenas acuareladas independientes de la vivienda para estaciones y fiestas, sin filtros de color.
- Calendario único de Europe/Madrid para Inicio, Energía, Temas y Planos, con fechas variables de Carnaval y Semana Santa.
- Planos conservan su geometría y los controles; el tema se sincroniza y contextualiza con la nueva escena.

## 0.4.6
- Domótica integrada en Planos: migración local de la distribución validada; incluye el inventario existente aunque no responda el registro de áreas. Nuevas entidades por área de HA.
- Lecturas agrupadas de V2C, fotovoltaica y NAS. Accesos a cámaras y controles existentes sin ampliar permisos.
- Cámaras: vistas por imágenes periódicas, directo MJPEG bajo demanda, recuperación de imágenes y reintentos espaciados con estado de error. Grabación Synology sin cambios.

## 0.4.5
- Nueva pestaña Planos integrada: tres plantas V6 aprobadas, jardín central de 108 m² y temas estacionales y festivos con geometría fija.
- Lectura de entidades por área de Home Assistant y asistente de creación/renombrado de áreas, con simulación y confirmación.
- Conserva el inventario privado, los controles autorizados y la aplicación existente. No acciona ni asigna dispositivos durante la actualización.

## 0.4.4
- Vivienda ilustrada con EQB negro sobre césped incorporada a la aplicación; Inicio, Energía y Temas actualizan la imagen sin copiar archivos por Samba.
- V2C: confirmación por estado y potencia real tras solicitar reanudación, aviso de pausa persistente y diagnóstico de restricciones disponibles, sin modificar límites ni control dinámico.
- Electricity Maps: lectura local de los sensores de carbono y generación fósil existentes en Home Assistant; sin guardar ni transmitir una segunda clave.
- Detección de nombres habituales de sensores de Forecast.Solar, con asignación explícita opcional. La previsión doméstica no se confunde con datos regionales.

## 0.4.3
- Ilustración de vivienda personalizada opcional en Inicio, Energía y previsualizaciones de temas.
- Reutiliza una sola imagen PNG privada de la configuración local con acabados por tema y flujos independientes.
- La imagen de la vivienda no forma parte del repositorio. Mantiene una imagen genérica si no se ha instalado.

## 0.4.2
- Cámaras en directo mediante el flujo MJPEG local de Home Assistant; reconexión automática, sin abrir puertos.
- Televisores retro de los años 70 con decoración por tema, ampliación y reconexión manual.
- Se cierran las conexiones al salir de Cámaras o esconder la aplicación. Grabaciones de Synology sin cambios.

## 0.4.0
- Nueva interfaz adaptada a tablet: vivienda ilustrada, navegación compacta, controles favoritos, habitaciones y resumen V2C al pie.
- Siete temas completos (Invierno, Navidad, Primavera, Verano, Otoño, Carnavales y San Valentín), Tierra Media y Contemporáneo. Selector automático estacional, modo claro/oscuro.
- Ocho escenarios originales locales. Cinco estilos independientes de diagrama e iconos por tema. No se descargan imágenes de terceros en ejecución.
- Flujos superpuestos según sensores; si no hay conexión, no se muestran flechas activas. Mantiene el balance, histórico, previsión solar y los controles autorizados.
- No cambia el inventario privado ni permisos de Ingress. 

## 0.3.4
- Garaje: V2C y estimaciones al 80 % y 100 % al final, con duración, hora y energía pendiente.
- SOC de Mercedes configurable; detección local solo cuando los sensores indican un vehículo único.
- Cinco estilos de iconos independientes para cada tema y decoración automática o manual de seis temporadas.
- Sin potencia de recarga real se muestra un escenario orientativo de 7,4 kW; nunca se modifica el límite del vehículo.

## 0.3.3
- Selector de temas con Original y Tierra Media; preferencia local por navegador.
- Ilustración propia del EQB y tarjeta de vehículo con sensores opcionales de MercedesME.
- Comparativa de producción medida y previsiones solares de hoy y mañana; necesita sensores configurados. Sin datos no se inventan cifras.

## 0.3.2
- Inicio más limpio: se eliminan los gráficos históricos de producción y recarga de la portada.
- Los gráficos permanecen en Energía y Garaje y V2C; el histórico solo se consulta en esos apartados.

## 0.3.1
- Diagrama rediseñado con ramas independientes y flechas direccionales para batería y red.
- Potencia de batería positiva: carga, negativa: descarga; EMMA positiva: importación.
- Se muestra una diferencia de balance si las lecturas no coinciden; no se inventan flujos.
- Meteorología con iconos ilustrados y detalle navideño estacional.

## 0.3.0
- Diagrama ilustrado original de la vivienda con placas, sol, red, batería y vehículo.
- Flujos animados según potencia real, con pulso neutro en sensores de signo no validado.
- Iconos vectoriales, tarjetas compactas y distribución adaptable a tablet y móvil.
- Conserva meteorología, histórico, favoritos, habitaciones y controles existentes.

## 0.2.1
- Preparación para distribución mediante repositorio de Home Assistant.
- Inventario de dispositivos separado del código, en la carpeta privada de configuración.
- Conserva la interfaz y comportamiento de 0.2.0.

## 0.2.0
- Meteorología, gráficas de potencia, favoritos y habitaciones.

## 0.4.1
- Garaje: EQB AMG Black Edition y cargador Trydan con cable y flujo condicionado a conexión y recarga.
- Potencia solicitada en kW nominales (monofásica, 230 V), con validación de los límites vivos y control dinámico activo; pausa y reanudación.
- Programa del vehículo en lectura; estimación exclusivamente durante carga real y hacia el objetivo configurado.
- Pulsador de garaje opcional, solo si se verifica el autoapagado físico, y memoria local del último estado confirmado visualmente.
