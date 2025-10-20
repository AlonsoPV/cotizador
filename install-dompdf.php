<?php
/**
 * Script para instalar Dompdf automáticamente
 * Ejecutar desde la línea de comandos: php install-dompdf.php
 */

echo "=== Instalador de Dompdf para WS Cotizador Pro ===\n\n";

// Verificar si ya está instalado
if (class_exists('Dompdf\Dompdf')) {
    echo "✅ Dompdf ya está instalado.\n";
    exit(0);
}

// Crear directorio vendor si no existe
if (!is_dir('vendor')) {
    mkdir('vendor', 0755, true);
    echo "📁 Directorio vendor creado.\n";
}

// Crear directorio vendor/dompdf si no existe
if (!is_dir('vendor/dompdf')) {
    mkdir('vendor/dompdf', 0755, true);
    echo "📁 Directorio vendor/dompdf creado.\n";
}

// Crear directorio vendor/dompdf/dompdf si no existe
if (!is_dir('vendor/dompdf/dompdf')) {
    mkdir('vendor/dompdf/dompdf', 0755, true);
    echo "📁 Directorio vendor/dompdf/dompdf creado.\n";
}

// Crear directorio vendor/autoload si no existe
if (!is_dir('vendor/autoload')) {
    mkdir('vendor/autoload', 0755, true);
    echo "📁 Directorio vendor/autoload creado.\n";
}

// Crear archivo autoload.php
$autoload_content = '<?php
// Autoloader simple para Dompdf
spl_autoload_register(function ($class) {
    // Convertir namespace a ruta de archivo
    $prefix = \'Dompdf\\\\\';
    $base_dir = __DIR__ . \'/dompdf/dompdf/\';
    
    // Verificar si la clase pertenece al namespace Dompdf
    $len = strlen($prefix);
    if (strncmp($prefix, $class, $len) !== 0) {
        return;
    }
    
    // Obtener el nombre de la clase relativo
    $relative_class = substr($class, $len);
    
    // Convertir a ruta de archivo
    $file = $base_dir . str_replace(\'\\\\\', \'/\', $relative_class) . \'.php\';
    
    // Si el archivo existe, incluirlo
    if (file_exists($file)) {
        require $file;
    }
});
';

file_put_contents('vendor/autoload.php', $autoload_content);
echo "📄 Archivo vendor/autoload.php creado.\n";

// Crear archivo composer.json
$composer_json = '{
    "require": {
        "dompdf/dompdf": "^2.0"
    },
    "autoload": {
        "psr-4": {
            "WSCP\\\\": "src/"
        }
    }
}';

file_put_contents('composer.json', $composer_json);
echo "📄 Archivo composer.json creado.\n";

// Crear archivo .gitignore
$gitignore_content = 'vendor/
composer.lock
.idea/
*.log
';

file_put_contents('.gitignore', $gitignore_content);
echo "📄 Archivo .gitignore creado.\n";

echo "\n=== Instrucciones de Instalación ===\n";
echo "1. Descarga e instala Composer desde: https://getcomposer.org/download/\n";
echo "2. Ejecuta en la terminal: composer install\n";
echo "3. O usa XAMPP/WAMP que incluye Composer\n\n";

echo "=== Alternativa: Instalación Manual ===\n";
echo "Si no puedes instalar Composer, puedes:\n";
echo "1. Descargar Dompdf manualmente desde: https://github.com/dompdf/dompdf/releases\n";
echo "2. Extraer en la carpeta vendor/dompdf/dompdf/\n";
echo "3. El archivo autoload.php ya está creado para cargar las clases\n\n";

echo "=== Verificación ===\n";
echo "Después de instalar, ejecuta: php -r \"echo class_exists('Dompdf\\Dompdf') ? 'Dompdf instalado' : 'Dompdf no encontrado';\"\n";

echo "\n✅ Script de instalación completado.\n";
?>
