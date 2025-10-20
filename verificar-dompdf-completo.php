<?php
/**
 * Verificación completa de Dompdf
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/verificar-dompdf-completo.php
 */

// Cargar WordPress
$wp_paths = [
    '../../../wp-load.php',
    '../../../../wp-load.php',
    dirname(dirname(dirname(__FILE__))) . '/wp-load.php'
];

$loaded = false;
foreach ($wp_paths as $path) {
    if (file_exists($path)) {
        require_once $path;
        $loaded = true;
        break;
    }
}

if (!$loaded) {
    die('No se pudo cargar WordPress. Rutas probadas:<br>' . implode('<br>', $wp_paths));
}

echo '<h1>Verificación Completa de Dompdf</h1>';

// 1. Verificar archivos principales
echo '<h2>1. Verificación de Archivos</h2>';

$files_to_check = [
    'vendor/dompdf/dompdf/vendor/autoload.php' => 'Autoload principal',
    'vendor/dompdf/dompdf/vendor/dompdf/dompdf/src/Dompdf.php' => 'Clase Dompdf',
    'vendor/dompdf/dompdf/vendor/dompdf/dompdf/src/Options.php' => 'Clase Options',
    'vendor/dompdf/dompdf/vendor/dompdf/dompdf/lib/fonts/DejaVuSans.ttf' => 'Fuente DejaVu Sans',
    'vendor/dompdf/dompdf/vendor/dompdf/dompdf/lib/html.css' => 'CSS base'
];

foreach ($files_to_check as $file => $description) {
    $full_path = __DIR__ . '/' . $file;
    if (file_exists($full_path)) {
        echo '<p style="color: green;">✅ ' . $description . ' - <code>' . $file . '</code></p>';
    } else {
        echo '<p style="color: red;">❌ ' . $description . ' - <code>' . $file . '</code></p>';
    }
}

// 2. Verificar autoloaders
echo '<h2>2. Verificación de Autoloaders</h2>';

$autoload_paths = [
    'vendor/dompdf/dompdf/vendor/autoload.php',
    'vendor/autoload.php'
];

foreach ($autoload_paths as $autoload_path) {
    $full_path = __DIR__ . '/' . $autoload_path;
    if (file_exists($full_path)) {
        echo '<p style="color: green;">✅ Autoload encontrado: <code>' . $autoload_path . '</code></p>';
        
        // Intentar cargar el autoload
        try {
            require_once $full_path;
            echo '<p style="color: green;">✅ Autoload cargado exitosamente</p>';
        } catch (Exception $e) {
            echo '<p style="color: red;">❌ Error al cargar autoload: ' . $e->getMessage() . '</p>';
        }
    } else {
        echo '<p style="color: orange;">⚠️ Autoload no encontrado: <code>' . $autoload_path . '</code></p>';
    }
}

// 3. Verificar clases de Dompdf
echo '<h2>3. Verificación de Clases</h2>';

$classes_to_check = [
    'Dompdf\\Dompdf' => 'Clase principal Dompdf',
    'Dompdf\\Options' => 'Clase Options',
    'Dompdf\\Canvas' => 'Clase Canvas',
    'Dompdf\\Frame' => 'Clase Frame',
    'Dompdf\\Css\\Style' => 'Clase CSS Style'
];

foreach ($classes_to_check as $class => $description) {
    if (class_exists($class)) {
        echo '<p style="color: green;">✅ ' . $description . ' - <code>' . $class . '</code></p>';
    } else {
        echo '<p style="color: red;">❌ ' . $description . ' - <code>' . $class . '</code></p>';
    }
}

// 4. Test de generación de PDF
echo '<h2>4. Test de Generación de PDF</h2>';

if (class_exists('Dompdf\\Dompdf')) {
    echo '<p style="color: green;">✅ Dompdf está disponible, probando generación...</p>';
    
    try {
        // HTML de prueba
        $test_html = '
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: DejaVu Sans; margin: 20px; }
                h1 { color: #333; }
                table { border-collapse: collapse; width: 100%; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f2f2f2; }
            </style>
        </head>
        <body>
            <h1>Test de Generación PDF</h1>
            <p>Fecha: ' . date('Y-m-d H:i:s') . '</p>
            <table>
                <tr><th>Item</th><th>Cantidad</th><th>Precio</th><th>Total</th></tr>
                <tr><td>Producto 1</td><td>2</td><td>$100.00</td><td>$200.00</td></tr>
                <tr><td>Producto 2</td><td>1</td><td>$150.00</td><td>$150.00</td></tr>
                <tr><td colspan="3"><strong>Total</strong></td><td><strong>$350.00</strong></td></tr>
            </table>
        </body>
        </html>';
        
        // Configurar opciones
        $options = new \Dompdf\Options();
        $options->set('isRemoteEnabled', true);
        $options->set('isHtml5ParserEnabled', true);
        $options->set('defaultFont', 'DejaVu Sans');
        $options->set('isPhpEnabled', false);
        $options->set('isJavascriptEnabled', false);
        
        // Crear instancia
        $dompdf = new \Dompdf\Dompdf($options);
        
        // Cargar HTML
        $dompdf->loadHtml($test_html, 'UTF-8');
        
        // Configurar papel
        $dompdf->setPaper('A4', 'portrait');
        
        // Renderizar
        $dompdf->render();
        
        // Obtener PDF
        $pdf_content = $dompdf->output();
        
        if ($pdf_content) {
            echo '<p style="color: green;">✅ PDF generado exitosamente - Tamaño: ' . strlen($pdf_content) . ' bytes</p>';
            
            // Mostrar botón de descarga
            echo '<form method="post">';
            echo '<input type="hidden" name="action" value="download_test_pdf">';
            echo '<button type="submit" style="background: #0073aa; color: white; padding: 10px 20px; border: none; cursor: pointer;">Descargar PDF de Prueba</button>';
            echo '</form>';
            
            // Manejar descarga
            if (isset($_POST['action']) && $_POST['action'] === 'download_test_pdf') {
                header('Content-Type: application/pdf');
                header('Content-Disposition: attachment; filename="test-dompdf-' . date('Y-m-d-H-i-s') . '.pdf"');
                header('Content-Length: ' . strlen($pdf_content));
                echo $pdf_content;
                exit;
            }
            
        } else {
            echo '<p style="color: red;">❌ Error: No se pudo generar contenido PDF</p>';
        }
        
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error al generar PDF: ' . $e->getMessage() . '</p>';
        echo '<p>Stack trace:</p>';
        echo '<pre>' . $e->getTraceAsString() . '</pre>';
    }
} else {
    echo '<p style="color: red;">❌ Dompdf no está disponible</p>';
}

// 5. Verificar función del plugin
echo '<h2>5. Verificación de Función del Plugin</h2>';

if (function_exists('wscp_generate_pdf_robust')) {
    echo '<p style="color: green;">✅ Función wscp_generate_pdf_robust disponible</p>';
    
    // Probar la función
    try {
        $test_html = '<html><body><h1>Test Plugin Function</h1><p>Fecha: ' . date('Y-m-d H:i:s') . '</p></body></html>';
        $result = wscp_generate_pdf_robust($test_html);
        
        if ($result) {
            echo '<p style="color: green;">✅ Función del plugin funciona - Tamaño: ' . strlen($result) . ' bytes</p>';
        } else {
            echo '<p style="color: red;">❌ Función del plugin no retornó contenido</p>';
        }
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error en función del plugin: ' . $e->getMessage() . '</p>';
    }
} else {
    echo '<p style="color: red;">❌ Función wscp_generate_pdf_robust no disponible</p>';
}

// 6. Información del sistema
echo '<h2>6. Información del Sistema</h2>';
echo '<p>PHP Version: ' . phpversion() . '</p>';
echo '<p>WordPress Version: ' . get_bloginfo('version') . '</p>';
echo '<p>Plugin Version: ' . (defined('WSCP_VERSION') ? WSCP_VERSION : 'No definida') . '</p>';
echo '<p>Memory Limit: ' . ini_get('memory_limit') . '</p>';
echo '<p>Max Execution Time: ' . ini_get('max_execution_time') . '</p>';
echo '<p>Upload Max Filesize: ' . ini_get('upload_max_filesize') . '</p>';

// 7. Logs recientes
echo '<h2>7. Logs Recientes del Plugin</h2>';
$log_file = WP_CONTENT_DIR . '/debug.log';
if (file_exists($log_file)) {
    $logs = file_get_contents($log_file);
    $log_lines = explode("\n", $logs);
    $wscp_logs = array_filter($log_lines, function($line) {
        return strpos($line, 'WSCP') !== false;
    });
    
    $recent_logs = array_slice($wscp_logs, -10);
    
    if (!empty($recent_logs)) {
        echo '<pre style="background: #f5f5f5; padding: 10px; max-height: 300px; overflow-y: auto;">';
        echo implode("\n", $recent_logs);
        echo '</pre>';
    } else {
        echo '<p>No se encontraron logs recientes de WSCP</p>';
    }
} else {
    echo '<p>Archivo de log no encontrado en: ' . $log_file . '</p>';
}

echo '<h2>✅ Verificación Completada</h2>';
echo '<p>Si todos los elementos están marcados con ✅, Dompdf está correctamente instalado y funcionando.</p>';
