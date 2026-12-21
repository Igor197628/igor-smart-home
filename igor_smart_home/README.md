# Configuración

Instalar la aplicación, copiar el inventario privado `devices.json` a su carpeta `app_configs/<id>_igor_smart_home` y después iniciar. El archivo debe ser JSON válido y legible por el proceso del contenedor. El ejemplo incluido es únicamente una plantilla; no proporciona lecturas reales.

La aplicación usa el token interno que Supervisor le entrega al ejecutarse. No hay que crear ni copiar tokens. El acceso es exclusivo para administradores mediante Ingress. No se expone ningún puerto.
Los gráficos muestran datos históricos de las entidades configuradas y la meteorología proviene de la entidad weather asignada. Se permiten exclusivamente los controles de iluminación y los dos controles de cargador definidos en el código/configuración; mantener el garaje, potencia, batería y NAS en solo lectura.
