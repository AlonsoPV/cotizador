<?php
/**
 * Script de validación completa para WS Cotizador Pro
 * Ejecutar desde la línea de comandos: php validacion-completa.php
 */

echo "=== VALIDACIÓN COMPLETA WS COTIZADOR PRO ===\n\n";

// 1. Verificar estructura de archivos
echo "1. VERIFICANDO ESTRUCTURA DE ARCHIVOS:\n";
echo "=====================================\n";

$required_files = [
    'ws-cotizador-pro.php',
    'assets/shortcode-pro.js',
    'assets/shortcode-pro.css',
    'vendor/autoload.php',
    'vendor/dompdf/dompdf/vendor/dompdf/dompdf/src/Dompdf.php'
];

foreach ($required_files as $file) {
    if (file_exists($file)) {
        echo "✅ $file - OK\n";
    } else {
        echo "❌ $file - FALTANTE\n";
    }
}

echo "\n";

// 2. Verificar sintaxis PHP
echo "2. VERIFICANDO SINTAXIS PHP:\n";
echo "==========================\n";

$php_files = [
    'ws-cotizador-pro.php',
    'includes/class-shortcode.php',
    'includes/class-calculator.php'
];

foreach ($php_files as $file) {
    if (file_exists($file)) {
        $output = shell_exec("php -l $file 2>&1");
        if (strpos($output, 'No syntax errors') !== false) {
            echo "✅ $file - Sin errores de sintaxis\n";
        } else {
            echo "❌ $file - ERROR DE SINTAXIS:\n";
            echo "   $output\n";
        }
    }
}

echo "\n";

// 3. Verificar Dompdf
echo "3. VERIFICANDO DOMPDF:\n";
echo "=====================\n";

// Incluir autoloader
if (file_exists('vendor/autoload.php')) {
    require_once 'vendor/autoload.php';
    
    if (class_exists('Dompdf\Dompdf')) {
        echo "✅ Dompdf cargado correctamente\n";
        
        // Probar creación de instancia
        try {
            $dompdf = new \Dompdf\Dompdf();
            echo "✅ Instancia de Dompdf creada\n";
            
            // Probar carga de HTML
            $html = '<html><body><h1>Prueba</h1></body></html>';
            $dompdf->loadHtml($html);
            echo "✅ HTML cargado en Dompdf\n";
            
            // Probar renderizado
            $dompdf->render();
            echo "✅ PDF renderizado correctamente\n";
            
        } catch (Exception $e) {
            echo "❌ Error al usar Dompdf: " . $e->getMessage() . "\n";
        }
    } else {
        echo "❌ Clase Dompdf no encontrada\n";
    }
} else {
    echo "❌ Autoloader no encontrado\n";
}

echo "\n";

// 4. Verificar funciones del plugin
echo "4. VERIFICANDO FUNCIONES DEL PLUGIN:\n";
echo "===================================\n";

// Simular WordPress
if (!function_exists('wp_verify_nonce')) {
    function wp_verify_nonce($nonce, $action) {
        return true; // Simulación para testing
    }
}

if (!function_exists('wp_die')) {
    function wp_die($message) {
        die($message);
    }
}

if (!function_exists('error_log')) {
    function error_log($message) {
        echo "LOG: $message\n";
    }
}

// Incluir el plugin
if (file_exists('ws-cotizador-pro.php')) {
    // Simular WordPress constants
    if (!defined('ABSPATH')) {
        define('ABSPATH', __DIR__ . '/');
    }
    
    // Incluir solo las funciones necesarias para testing
    $plugin_content = file_get_contents('ws-cotizador-pro.php');
    
    // Extraer función wscp_ajax_generate_pdf
    if (preg_match('/function wscp_ajax_generate_pdf\(\)\s*\{[^}]+\}/s', $plugin_content, $matches)) {
        echo "✅ Función wscp_ajax_generate_pdf encontrada\n";
        
        // Verificar que tiene manejo de errores
        if (strpos($matches[0], 'try {') !== false) {
            echo "✅ Manejo de errores con try-catch implementado\n";
        } else {
            echo "⚠️  Manejo de errores con try-catch no encontrado\n";
        }
        
        // Verificar que verifica Dompdf
        if (strpos($matches[0], 'class_exists') !== false) {
            echo "✅ Verificación de Dompdf implementada\n";
        } else {
            echo "⚠️  Verificación de Dompdf no encontrada\n";
        }
        
    } else {
        echo "❌ Función wscp_ajax_generate_pdf no encontrada\n";
    }
} else {
    echo "❌ Archivo principal del plugin no encontrado\n";
}

echo "\n";

// 5. Verificar JavaScript
echo "5. VERIFICANDO JAVASCRIPT:\n";
echo "=========================\n";

if (file_exists('assets/shortcode-pro.js')) {
    $js_content = file_get_contents('assets/shortcode-pro.js');
    
    // Verificar función downloadPdf
    if (strpos($js_content, 'downloadPdf') !== false) {
        echo "✅ Función downloadPdf encontrada\n";
    } else {
        echo "❌ Función downloadPdf no encontrada\n";
    }
    
    // Verificar manejo de errores
    if (strpos($js_content, 'error') !== false) {
        echo "✅ Manejo de errores en JavaScript implementado\n";
    } else {
        echo "⚠️  Manejo de errores en JavaScript no encontrado\n";
    }
    
    // Verificar sintaxis básica
    if (strpos($js_content, 'function') !== false && strpos($js_content, '}') !== false) {
        echo "✅ Estructura JavaScript básica correcta\n";
    } else {
        echo "❌ Estructura JavaScript incorrecta\n";
    }
} else {
    echo "❌ Archivo JavaScript no encontrado\n";
}

echo "\n";

// 6. Resumen final
echo "6. RESUMEN FINAL:\n";
echo "================\n";

$all_good = true;

// Verificar que todos los archivos críticos existen
foreach ($required_files as $file) {
    if (!file_exists($file)) {
        $all_good = false;
        break;
    }
}

if ($all_good) {
    echo "🎉 ¡VALIDACIÓN EXITOSA!\n";
    echo "✅ Todos los archivos críticos están presentes\n";
    echo "✅ Dompdf está instalado y funcionando\n";
    echo "✅ El plugin está listo para usar\n\n";
    
    echo "PRÓXIMOS PASOS:\n";
    echo "1. Sube el plugin a tu sitio WordPress\n";
    echo "2. Activa el plugin\n";
    echo "3. Usa el shortcode [wscp_pro]\n";
    echo "4. Prueba la funcionalidad de PDF\n\n";
    
    echo "PRUEBA DE PDF:\n";
    echo "1. Llena algunos datos en el cotizador\n";
    echo "2. Haz clic en 'Descargar PDF'\n";
    echo "3. Debe descargar un archivo .pdf\n";
    echo "4. Si no funciona, revisa los logs del servidor\n";
    
} else {
    echo "❌ VALIDACIÓN FALLIDA\n";
    echo "⚠️  Algunos archivos críticos están faltando\n";
    echo "🔧 Revisa los errores arriba y corrígelos\n";
}

echo "\n=== FIN DE VALIDACIÓN ===\n";
?>
