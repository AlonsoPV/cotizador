<?php
/**
 * Validación Completa del Sistema PDF
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/validacion-completa-sistema.php
 */

echo '<h1>🔍 Validación Completa del Sistema PDF</h1>';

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
    die('<p style="color: red;">❌ No se pudo cargar WordPress</p>');
}

echo '<p style="color: green;">✅ WordPress cargado correctamente</p>';

// ===== 1. VERIFICACIÓN DE ARCHIVOS =====
echo '<h2>📁 1. Verificación de Archivos</h2>';

$archivos_criticos = [
    'vendor/dompdf/dompdf/vendor/autoload.php' => 'Autoload principal',
    'vendor/dompdf/dompdf/vendor/dompdf/dompdf/src/Dompdf.php' => 'Clase Dompdf',
    'vendor/dompdf/dompdf/vendor/dompdf/dompdf/src/Options.php' => 'Clase Options',
    'vendor/dompdf/dompdf/vendor/dompdf/dompdf/lib/fonts/DejaVuSans.ttf' => 'Fuente DejaVu Sans',
    'assets/shortcode-pro.js' => 'JavaScript del plugin',
    'includes/class-shortcode.php' => 'Clase shortcode'
];

$archivos_ok = 0;
foreach ($archivos_criticos as $archivo => $descripcion) {
    if (file_exists(__DIR__ . '/' . $archivo)) {
        echo '<p style="color: green;">✅ ' . $descripcion . '</p>';
        $archivos_ok++;
    } else {
        echo '<p style="color: red;">❌ ' . $descripcion . ' - <code>' . $archivo . '</code></p>';
    }
}

echo '<p><strong>Archivos críticos: ' . $archivos_ok . '/' . count($archivos_criticos) . '</strong></p>';

// ===== 2. VERIFICACIÓN DE CLASES DOMPDF =====
echo '<h2>🔧 2. Verificación de Clases Dompdf</h2>';

$clases_dompdf = [
    'Dompdf\\Dompdf' => 'Clase principal',
    'Dompdf\\Options' => 'Clase de opciones',
    'Dompdf\\Canvas' => 'Clase de canvas',
    'Dompdf\\Frame' => 'Clase de frame'
];

$clases_ok = 0;
foreach ($clases_dompdf as $clase => $descripcion) {
    if (class_exists($clase)) {
        echo '<p style="color: green;">✅ ' . $descripcion . ' - <code>' . $clase . '</code></p>';
        $clases_ok++;
    } else {
        echo '<p style="color: red;">❌ ' . $descripcion . ' - <code>' . $clase . '</code></p>';
    }
}

echo '<p><strong>Clases Dompdf: ' . $clases_ok . '/' . count($clases_dompdf) . '</strong></p>';

// ===== 3. VERIFICACIÓN DE FUNCIONES DEL PLUGIN =====
echo '<h2>⚙️ 3. Verificación de Funciones del Plugin</h2>';

$funciones_plugin = [
    'wscp_export_pdf_cb' => 'Función AJAX principal',
    'wscp_generate_pdf_robust' => 'Función robusta de PDF',
    'wscp_build_quote_data_from_frontend' => 'Constructor de datos',
    'wscp_generate_preview_html_fallback' => 'Generador de HTML'
];

$funciones_ok = 0;
foreach ($funciones_plugin as $funcion => $descripcion) {
    if (function_exists($funcion)) {
        echo '<p style="color: green;">✅ ' . $descripcion . '</p>';
        $funciones_ok++;
    } else {
        echo '<p style="color: red;">❌ ' . $descripcion . '</p>';
    }
}

echo '<p><strong>Funciones del plugin: ' . $funciones_ok . '/' . count($funciones_plugin) . '</strong></p>';

// ===== 4. VERIFICACIÓN DE HOOKS AJAX =====
echo '<h2>🔗 4. Verificación de Hooks AJAX</h2>';

global $wp_filter;
$hooks_ajax = [
    'wp_ajax_wscp_export_pdf' => 'Hook para usuarios logueados',
    'wp_ajax_nopriv_wscp_export_pdf' => 'Hook para usuarios no logueados'
];

$hooks_ok = 0;
foreach ($hooks_ajax as $hook => $descripcion) {
    if (isset($wp_filter[$hook])) {
        echo '<p style="color: green;">✅ ' . $descripcion . '</p>';
        $hooks_ok++;
    } else {
        echo '<p style="color: red;">❌ ' . $descripcion . '</p>';
    }
}

echo '<p><strong>Hooks AJAX: ' . $hooks_ok . '/' . count($hooks_ajax) . '</strong></p>';

// ===== 5. TEST DE GENERACIÓN DE PDF =====
echo '<h2>📄 5. Test de Generación de PDF</h2>';

if (class_exists('Dompdf\\Dompdf')) {
    try {
        $html_test = '
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: DejaVu Sans; margin: 20px; }
                h1 { color: #333; text-align: center; }
                table { border-collapse: collapse; width: 100%; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f2f2f2; }
                .total { font-weight: bold; background-color: #e9ecef; }
            </style>
        </head>
        <body>
            <h1>🧪 Test de Validación PDF</h1>
            <p><strong>Fecha:</strong> ' . date('Y-m-d H:i:s') . '</p>
            <p><strong>Plugin:</strong> WS Cotizador Pro v' . (defined('WSCP_VERSION') ? WSCP_VERSION : 'N/A') . '</p>
            
            <table>
                <tr><th>Concepto</th><th>Cantidad</th><th>Precio Unit.</th><th>Total</th></tr>
                <tr><td>Servicio de Prueba</td><td>1</td><td>$1,000.00</td><td>$1,000.00</td></tr>
                <tr><td>Producto Test</td><td>2</td><td>$500.00</td><td>$1,000.00</td></tr>
                <tr class="total"><td colspan="3">Total</td><td>$2,000.00</td></tr>
            </table>
            
            <p style="margin-top: 30px; text-align: center; color: #666;">
                Este es un documento de prueba generado por el sistema de validación.
            </p>
        </body>
        </html>';
        
        // Test con función robusta
        if (function_exists('wscp_generate_pdf_robust')) {
            $pdf_content = wscp_generate_pdf_robust($html_test);
            if ($pdf_content) {
                echo '<p style="color: green;">✅ PDF generado con función robusta - Tamaño: ' . strlen($pdf_content) . ' bytes</p>';
                
                // Botón de descarga
                echo '<form method="post" style="margin: 10px 0;">';
                echo '<input type="hidden" name="action" value="download_test_pdf">';
                echo '<button type="submit" style="background: #0073aa; color: white; padding: 10px 20px; border: none; cursor: pointer; border-radius: 4px;">📥 Descargar PDF de Prueba</button>';
                echo '</form>';
                
                // Manejar descarga
                if (isset($_POST['action']) && $_POST['action'] === 'download_test_pdf') {
                    header('Content-Type: application/pdf');
                    header('Content-Disposition: attachment; filename="test-validacion-' . date('Y-m-d-H-i-s') . '.pdf"');
                    header('Content-Length: ' . strlen($pdf_content));
                    echo $pdf_content;
                    exit;
                }
            } else {
                echo '<p style="color: red;">❌ Error: Función robusta no generó contenido</p>';
            }
        } else {
            echo '<p style="color: red;">❌ Función robusta no disponible</p>';
        }
        
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error en generación de PDF: ' . $e->getMessage() . '</p>';
    }
} else {
    echo '<p style="color: red;">❌ Dompdf no disponible</p>';
}

// ===== 6. TEST DE AJAX SIMULADO =====
echo '<h2>🔄 6. Test de AJAX Simulado</h2>';

// Simular datos del frontend
$datos_test = [
    'items' => [
        'direct' => [
            [
                'concept' => 'Servicio de Validación',
                'units' => 1,
                'unit_cost' => 1500,
                'unit' => 'hr'
            ]
        ]
    ],
    'items_flat' => [
        [
            'category' => 'direct',
            'description' => 'Servicio de Validación',
            'qty' => 1,
            'unit_price' => 1500,
            'unit' => 'hr',
            'line_total' => 1500
        ]
    ],
    'parameters' => [
        'client' => 'Cliente de Prueba',
        'email' => 'test@example.com',
        'project' => 'Proyecto de Validación',
        'company_name' => 'Empresa Test',
        'company_email' => 'empresa@test.com'
    ],
    'totals' => [
        'subtotal' => 1500,
        'admin' => 225,
        'util' => 300,
        'base' => 2025,
        'tax' => 324,
        'total' => 2349
    ],
    'subtotal' => 1500,
    'tax' => 324,
    'total' => 2349,
    'currency' => 'MXN'
];

// Configurar datos POST
$_POST['action'] = 'wscp_export_pdf';
$_POST['nonce'] = wp_create_nonce('wscp_export_pdf');
$_POST['payload'] = json_encode($datos_test);

echo '<p>✅ Datos de prueba configurados</p>';

// Test de función AJAX
if (function_exists('wscp_export_pdf_cb')) {
    try {
        ob_start();
        wscp_export_pdf_cb();
        $output = ob_get_clean();
        
        if (strlen($output) > 0) {
            echo '<p style="color: green;">✅ Función AJAX ejecutada - Output: ' . strlen($output) . ' bytes</p>';
        } else {
            echo '<p style="color: orange;">⚠️ Función AJAX ejecutada sin output (posible redirección)</p>';
        }
        
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error en función AJAX: ' . $e->getMessage() . '</p>';
    }
} else {
    echo '<p style="color: red;">❌ Función AJAX no disponible</p>';
}

// ===== 7. VERIFICACIÓN DE CONFIGURACIÓN =====
echo '<h2>⚙️ 7. Verificación de Configuración</h2>';

echo '<p><strong>WordPress:</strong> ' . get_bloginfo('version') . '</p>';
echo '<p><strong>PHP:</strong> ' . phpversion() . '</p>';
echo '<p><strong>Plugin Version:</strong> ' . (defined('WSCP_VERSION') ? WSCP_VERSION : 'No definida') . '</p>';
echo '<p><strong>Memory Limit:</strong> ' . ini_get('memory_limit') . '</p>';
echo '<p><strong>Max Execution Time:</strong> ' . ini_get('max_execution_time') . ' segundos</p>';
echo '<p><strong>Usuario Logueado:</strong> ' . (is_user_logged_in() ? 'Sí (ID: ' . get_current_user_id() . ')' : 'No') . '</p>';
echo '<p><strong>Plugin Activo:</strong> ' . (is_plugin_active('ws-cotizador-pro/ws-cotizador-pro.php') ? 'Sí' : 'No') . '</p>';

// ===== 8. LOGS RECIENTES =====
echo '<h2>📋 8. Logs Recientes del Plugin</h2>';

$log_file = WP_CONTENT_DIR . '/debug.log';
if (file_exists($log_file)) {
    $logs = file_get_contents($log_file);
    $log_lines = explode("\n", $logs);
    $wscp_logs = array_filter($log_lines, function($line) {
        return strpos($line, 'WSCP') !== false;
    });
    
    $recent_logs = array_slice($wscp_logs, -10);
    
    if (!empty($recent_logs)) {
        echo '<pre style="background: #f5f5f5; padding: 10px; max-height: 200px; overflow-y: auto; font-size: 12px;">';
        foreach ($recent_logs as $log) {
            echo htmlspecialchars($log) . "\n";
        }
        echo '</pre>';
    } else {
        echo '<p>No se encontraron logs recientes de WSCP</p>';
    }
} else {
    echo '<p>Archivo de log no encontrado</p>';
}

// ===== RESUMEN FINAL =====
echo '<h2>📊 Resumen de Validación</h2>';

$total_checks = count($archivos_criticos) + count($clases_dompdf) + count($funciones_plugin) + count($hooks_ajax);
$total_ok = $archivos_ok + $clases_ok + $funciones_ok + $hooks_ok;

$percentage = round(($total_ok / $total_checks) * 100, 1);

echo '<div style="background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid ' . ($percentage >= 90 ? '#28a745' : ($percentage >= 70 ? '#ffc107' : '#dc3545')) . ';">';
echo '<h3>Estado General del Sistema</h3>';
echo '<p><strong>Elementos verificados:</strong> ' . $total_ok . '/' . $total_checks . ' (' . $percentage . '%)</p>';

if ($percentage >= 90) {
    echo '<p style="color: green;"><strong>🎉 Sistema en excelente estado</strong></p>';
    echo '<p>El sistema está listo para generar PDFs correctamente.</p>';
} elseif ($percentage >= 70) {
    echo '<p style="color: orange;"><strong>⚠️ Sistema en buen estado con advertencias</strong></p>';
    echo '<p>El sistema debería funcionar, pero hay algunos elementos que revisar.</p>';
} else {
    echo '<p style="color: red;"><strong>❌ Sistema con problemas críticos</strong></p>';
    echo '<p>Hay elementos críticos que necesitan atención antes de que el sistema funcione correctamente.</p>';
}

echo '</div>';

echo '<h3>✅ Validación Completada</h3>';
echo '<p>Fecha de validación: ' . date('Y-m-d H:i:s') . '</p>';
?>
