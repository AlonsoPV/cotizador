<?php
/**
 * Script de instalación para WS Cotizador Pro
 * 
 * Este archivo ayuda a verificar y configurar el plugin antes de la activación.
 * Puedes ejecutarlo directamente en el navegador o desde la línea de comandos.
 */

// Prevenir acceso directo si no es WordPress
if (!defined('ABSPATH') && !defined('WP_CLI')) {
    // Si se ejecuta directamente, simular entorno WordPress básico
    define('ABSPATH', dirname(__FILE__) . '/');
    define('WP_CLI', false);
}

echo "<h1>WS Cotizador Pro - Verificación de Instalación</h1>\n";

// Verificar requisitos del sistema
echo "<h2>🔍 Verificación de Requisitos</h2>\n";

// PHP Version
$php_version = PHP_VERSION;
$php_required = '7.4.0';
if (version_compare($php_version, $php_required, '>=')) {
    echo "✅ PHP $php_version (Requerido: $php_required)\n";
} else {
    echo "❌ PHP $php_version (Requerido: $php_required)\n";
}

// Extensions
$required_extensions = ['json', 'mbstring', 'xml', 'gd'];
foreach ($required_extensions as $ext) {
    if (extension_loaded($ext)) {
        echo "✅ Extensión $ext\n";
    } else {
        echo "❌ Extensión $ext faltante\n";
    }
}

// Permisos de directorios
echo "<h2>📁 Verificación de Directorios</h2>\n";

$directories = [
    'includes' => 'includes/',
    'templates' => 'templates/',
    'assets' => 'assets/',
    'templates/pdf' => 'templates/pdf/',
    'templates/email' => 'templates/email/'
];

foreach ($directories as $name => $path) {
    if (is_dir($path)) {
        echo "✅ Directorio $name existe\n";
        
        // Verificar permisos de escritura
        if (is_writable($path)) {
            echo "  ✅ Permisos de escritura OK\n";
        } else {
            echo "  ⚠️ Sin permisos de escritura\n";
        }
    } else {
        echo "❌ Directorio $name faltante\n";
    }
}

// Verificar archivos principales
echo "<h2>📄 Verificación de Archivos</h2>\n";

$required_files = [
    'ws-cotizador-pro.php' => 'Archivo principal del plugin',
    'includes/class-activator.php' => 'Clase de activación',
    'includes/class-calculator.php' => 'Clase de cálculo',
    'includes/class-pdf.php' => 'Clase de generación PDF',
    'includes/class-mailer.php' => 'Clase de envío de emails',
    'templates/pdf/default.php' => 'Plantilla PDF por defecto',
    'templates/email/quote.php' => 'Plantilla de email'
];

foreach ($required_files as $file => $description) {
    if (file_exists($file)) {
        $size = filesize($file);
        if ($size > 0) {
            echo "✅ $file ($description) - " . number_format($size) . " bytes\n";
        } else {
            echo "⚠️ $file ($description) - Archivo vacío\n";
        }
    } else {
        echo "❌ $file ($description) - Faltante\n";
    }
}

// Verificar Composer
echo "<h2>📦 Verificación de Composer</h2>\n";

if (file_exists('composer.json')) {
    echo "✅ composer.json existe\n";
    
    if (file_exists('vendor/autoload.php')) {
        echo "✅ vendor/autoload.php existe\n";
        
        // Verificar si Dompdf está disponible
        if (class_exists('Dompdf\Dompdf')) {
            echo "✅ Dompdf está disponible\n";
        } else {
            echo "⚠️ Dompdf no está disponible - ejecuta 'composer install'\n";
        }
    } else {
        echo "❌ vendor/autoload.php faltante - ejecuta 'composer install'\n";
    }
} else {
    echo "❌ composer.json faltante\n";
}

// Verificar WordPress (si está disponible)
if (defined('ABSPATH') && function_exists('get_bloginfo')) {
    echo "<h2>🔧 Verificación de WordPress</h2>\n";
    
    $wp_version = get_bloginfo('version');
    $wp_required = '5.0.0';
    
    if (version_compare($wp_version, $wp_required, '>=')) {
        echo "✅ WordPress $wp_version (Requerido: $wp_required)\n";
    } else {
        echo "❌ WordPress $wp_version (Requerido: $wp_required)\n";
    }
    
    // Verificar permisos de uploads
    $upload_dir = wp_upload_dir();
    if (!empty($upload_dir['error'])) {
        echo "❌ Error en directorio de uploads: " . $upload_dir['error'] . "\n";
    } else {
        echo "✅ Directorio de uploads accesible\n";
        
        $wscp_dir = $upload_dir['basedir'] . '/ws-cotizador/';
        if (is_dir($wscp_dir)) {
            echo "✅ Directorio ws-cotizador existe\n";
        } else {
            echo "⚠️ Directorio ws-cotizador no existe (se creará al activar)\n";
        }
    }
}

// Recomendaciones
echo "<h2>💡 Recomendaciones</h2>\n";

if (!file_exists('vendor/autoload.php')) {
    echo "1. Ejecuta 'composer install' para instalar dependencias\n";
}

if (!is_writable('templates/')) {
    echo "2. Asegúrate de que el directorio templates/ tenga permisos de escritura\n";
}

if (!is_writable('includes/')) {
    echo "3. Asegúrate de que el directorio includes/ tenga permisos de escritura\n";
}

echo "4. Verifica que tu servidor web tenga permisos para crear directorios\n";
echo "5. Asegúrate de que PHP tenga habilitadas las extensiones requeridas\n";

echo "<h2>🚀 Próximos Pasos</h2>\n";
echo "1. Instala las dependencias: composer install\n";
echo "2. Activa el plugin desde el panel de administración de WordPress\n";
echo "3. Ve a WS Cotizador > Ajustes para configurar opciones por defecto\n";
echo "4. Crea tu primera cotización desde WS Cotizador > Cotizaciones\n";

echo "<hr>\n";
echo "<p><em>Script de verificación completado. Revisa los resultados arriba.</em></p>\n";
?>
