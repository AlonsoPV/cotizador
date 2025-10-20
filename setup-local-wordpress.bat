@echo off
echo Configurando WordPress local para pruebas...

REM Crear directorio para WordPress
mkdir local-wordpress
cd local-wordpress

REM Descargar WordPress
echo Descargando WordPress...
curl -O https://wordpress.org/latest.zip

REM Extraer WordPress
echo Extrayendo WordPress...
powershell -command "Expand-Archive -Path latest.zip -DestinationPath ."

REM Mover archivos de WordPress
move wordpress\* .
rmdir wordpress
del latest.zip

REM Crear wp-config.php
echo Creando wp-config.php...
copy wp-config-sample.php wp-config.php

REM Configurar base de datos (modificar según tu configuración)
echo.
echo ========================================
echo CONFIGURACIÓN NECESARIA:
echo ========================================
echo 1. Instala XAMPP o WAMP
echo 2. Inicia Apache y MySQL
echo 3. Crea una base de datos llamada 'wordpress'
echo 4. Modifica wp-config.php con:
echo    - DB_NAME: wordpress
echo    - DB_USER: root
echo    - DB_PASSWORD: (vacío o tu contraseña)
echo    - DB_HOST: localhost
echo.
echo 5. Copia tu plugin a:
echo    %cd%\wp-content\plugins\ws-cotizador-pro\
echo.
echo 6. Accede a: http://localhost/wordpress
echo ========================================

pause
