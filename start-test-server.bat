@echo off
echo Iniciando servidor de pruebas para WS Cotizador Pro...

REM Verificar si PHP está instalado
php -v >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ PHP no está instalado o no está en el PATH
    echo.
    echo 📥 OPCIONES PARA INSTALAR PHP:
    echo 1. XAMPP: https://www.apachefriends.org/download.html
    echo 2. PHP directo: https://windows.php.net/download/
    echo 3. Chocolatey: choco install php
    echo.
    pause
    exit /b 1
)

echo ✅ PHP encontrado
echo.

REM Crear archivo de prueba HTML
echo Creando archivo de prueba...
(
echo ^<!DOCTYPE html^>
echo ^<html lang="es"^>
echo ^<head^>
echo     ^<meta charset="UTF-8"^>
echo     ^<meta name="viewport" content="width=device-width, initial-scale=1.0"^>
echo     ^<title^>WS Cotizador Pro - Prueba^</title^>
echo     ^<style^>
echo         body { font-family: Arial, sans-serif; margin: 20px; }
echo         .container { max-width: 1200px; margin: 0 auto; }
echo         .test-section { margin: 20px 0; padding: 20px; border: 1px solid #ddd; border-radius: 8px; }
echo         .success { color: #28a745; }
echo         .error { color: #dc3545; }
echo         .info { color: #17a2b8; }
echo     ^</style^>
echo ^</head^>
echo ^<body^>
echo     ^<div class="container"^>
echo         ^<h1^>🧪 WS Cotizador Pro - Pruebas^</h1^>
echo         ^<div class="test-section"^>
echo             ^<h2^>📋 Información del Plugin^</h2^>
echo             ^<p^>Versión: 0.1.228^</p^>
echo             ^<p^>Estado: ✅ Listo para pruebas^</p^>
echo         ^</div^>
echo         ^<div class="test-section"^>
echo             ^<h2^>🔧 Pruebas de Funcionalidad^</h2^>
echo             ^<p^>Ejecuta: ^<code^>php test-plugin.php^</code^>^</p^>
echo         ^</div^>
echo         ^<div class="test-section"^>
echo             ^<h2^>📁 Estructura del Plugin^</h2^>
echo             ^<ul^>
echo                 ^<li^>✅ ws-cotizador-pro.php - Archivo principal^</li^>
echo                 ^<li^>✅ includes/class-shortcode.php - Clase del shortcode^</li^>
echo                 ^<li^>✅ assets/admin.js - JavaScript principal^</li^>
echo                 ^<li^>✅ assets/frontend.css - Estilos del frontend^</li^>
echo             ^</ul^>
echo         ^</div^>
echo         ^<div class="test-section"^>
echo             ^<h2^>🚀 Próximos Pasos^</h2^>
echo             ^<ol^>
echo                 ^<li^>Instalar XAMPP o WAMP^</li^>
echo                 ^<li^>Configurar WordPress local^</li^>
echo                 ^<li^>Copiar plugin a wp-content/plugins/^</li^>
echo                 ^<li^>Activar plugin en WordPress^</li^>
echo                 ^<li^>Probar shortcode [wscp]^</li^>
echo             ^</ol^>
echo         ^</div^>
echo     ^</div^>
echo ^</body^>
echo ^</html^>
) > test.html

echo ✅ Archivo de prueba creado: test.html
echo.

REM Iniciar servidor
echo 🌐 Iniciando servidor en http://localhost:8000
echo 📝 Presiona Ctrl+C para detener el servidor
echo.

php -S localhost:8000
