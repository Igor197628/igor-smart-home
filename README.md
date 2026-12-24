# Erebor Smart Home

Repositorio de aplicaciones para Home Assistant OS. Panel local de energía, domótica, meteorología y cámaras. El código no contiene el inventario real de ninguna vivienda.

## Instalar

1. En Home Assistant, entrar en Configuración → Aplicaciones → Instalar aplicación.
2. En el menú de tres puntos, abrir Repositorios y añadir la URL de este repositorio.
3. Instalar Erebor Smart Home. No iniciarla todavía.
4. Copiar el archivo privado `devices.json` a la carpeta de configuración de esa instalación de la aplicación (Samba: recurso `app_configs`; carpeta cuyo nombre acaba en `_igor_smart_home` y corresponde al repositorio recién añadido). Ejemplo de formato: `igor_smart_home/devices.example.json`.
5. Iniciar y comprobar las entidades y los controles permitidos. Mantener sin cambios la instalación local anterior hasta validar la nueva.

El Supervisor detecta cambios de versión en `igor_smart_home/config.yaml`; una actualización reconstruye la imagen desde el Dockerfile. La configuración privada de la aplicación está montada en modo lectura y permanece fuera del contenedor. No se debe subir a GitHub.
El panel solo está disponible mediante Ingress autenticado. No exponer puertos. No habilitar controles de dispositivos sensibles sin validación.

Durante el desarrollo se recomienda dejar desactivada la instalación automática. Actualizar manualmente solo tras revisar cada versión.
