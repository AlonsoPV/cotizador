<?php
/**
 * Debug del error 400
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/debug-400-error.php
 */

// Cargar WordPress
require_once dirname(dirname(dirname(__FILE__))) . '/wp-load.php';

echo '<h1>Debug Error 400 - AJAX PDF</h1>';

// Verificar logs recientes
echo '<h2>Logs Recientes del Plugin (últimas 20 líneas):</h2>';
$log_file = WP_CONTENT_DIR . '/debug.log';
if (file_exists($log_file)) {
    $logs = file_get_contents($log_file);
    $log_lines = explode("\n", $logs);
    $wscp_logs = array_filter($log_lines, function($line) {
        return strpos($line, 'WSCP') !== false;
    });
    
    $recent_logs = array_slice($wscp_logs, -20);
    
    if (!empty($recent_logs)) {
        echo '<pre style="background: #f5f5f5; padding: 10px; max-height: 400px; overflow-y: auto;">';
        foreach ($recent_logs as $log) {
            echo htmlspecialchars($log) . "\n";
        }
        echo '</pre>';
    } else {
        echo '<p>No se encontraron logs recientes de WSCP</p>';
    }
} else {
    echo '<p>Archivo de log no encontrado en: ' . $log_file . '</p>';
}

// Verificar hooks AJAX
echo '<h2>Verificación de Hooks AJAX:</h2>';
global $wp_filter;
$ajax_hooks = ['wp_ajax_wscp_export_pdf', 'wp_ajax_nopriv_wscp_export_pdf'];

foreach ($ajax_hooks as $hook) {
    if (isset($wp_filter[$hook])) {
        echo '<p style="color: green;">✅ Hook ' . $hook . ' registrado</p>';
        $callbacks = $wp_filter[$hook]->callbacks;
        echo '<p>Callbacks: ' . count($callbacks) . '</p>';
    } else {
        echo '<p style="color: red;">❌ Hook ' . $hook . ' NO registrado</p>';
    }
}

// Verificar función
echo '<h2>Verificación de Función:</h2>';
if (function_exists('wscp_export_pdf_cb')) {
    echo '<p style="color: green;">✅ Función wscp_export_pdf_cb existe</p>';
} else {
    echo '<p style="color: red;">❌ Función wscp_export_pdf_cb NO existe</p>';
}

// Test de nonce
echo '<h2>Test de Nonce:</h2>';
$nonce = wp_create_nonce('wscp_export_pdf');
echo '<p>Nonce creado: ' . $nonce . '</p>';
echo '<p>Nonce válido: ' . (wp_verify_nonce($nonce, 'wscp_export_pdf') ? 'Sí' : 'No') . '</p>';

// Simular petición AJAX
echo '<h2>Simulación de Petición AJAX:</h2>';

// Configurar datos POST como si vinieran del frontend
$_POST['action'] = 'wscp_export_pdf';
$_POST['nonce'] = $nonce;
$_POST['payload'] = json_encode([
    'items' => [
        'direct' => [
            [
                'concept' => 'Test Item',
                'units' => 1,
                'unit_cost' => 1000,
                'unit' => 'pza'
            ]
        ]
    ],
    'items_flat' => [
        [
            'category' => 'direct',
            'description' => 'Test Item',
            'qty' => 1,
            'unit_price' => 1000,
            'unit' => 'pza',
            'line_total' => 1000
        ]
    ],
    'parameters' => [
        'client' => 'Test Client',
        'email' => 'test@example.com',
        'project' => 'Test Project',
        'company_name' => 'Test Company',
        'company_email' => 'company@test.com'
    ],
    'totals' => [
        'subtotal' => 1000,
        'admin' => 150,
        'util' => 200,
        'base' => 1350,
        'tax' => 216,
        'total' => 1566
    ],
    'subtotal' => 1000,
    'tax' => 216,
    'total' => 1566,
    'currency' => 'MXN'
]);

echo '<p>Datos POST configurados:</p>';
echo '<pre>' . print_r($_POST, true) . '</pre>';

// Intentar llamar la función
echo '<h3>Intentando llamar función...</h3>';
try {
    ob_start();
    wscp_export_pdf_cb();
    $output = ob_get_clean();
    
    echo '<p style="color: green;">✅ Función ejecutada sin errores</p>';
    echo '<p>Output capturado: ' . strlen($output) . ' bytes</p>';
    
    if (strlen($output) > 0) {
        echo '<p>Primeros 200 caracteres del output:</p>';
        echo '<pre>' . htmlspecialchars(substr($output, 0, 200)) . '</pre>';
    }
    
} catch (Exception $e) {
    echo '<p style="color: red;">❌ Error al ejecutar función: ' . $e->getMessage() . '</p>';
    echo '<pre>' . $e->getTraceAsString() . '</pre>';
}

// Información del sistema
echo '<h2>Información del Sistema:</h2>';
echo '<p>Usuario logueado: ' . (is_user_logged_in() ? 'Sí (ID: ' . get_current_user_id() . ')' : 'No') . '</p>';
echo '<p>Plugin activo: ' . (is_plugin_active('ws-cotizador-pro/ws-cotizador-pro.php') ? 'Sí' : 'No') . '</p>';
echo '<p>WordPress Version: ' . get_bloginfo('version') . '</p>';
echo '<p>PHP Version: ' . phpversion() . '</p>';
