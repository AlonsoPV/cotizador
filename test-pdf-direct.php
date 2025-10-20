<?php
/**
 * Test directo de generación de PDF sin AJAX
 * Acceder directamente: /wp-content/plugins/ws-cotizador-pro/test-pdf-direct.php
 */

// Cargar WordPress
$wp_load_paths = [
    dirname(dirname(dirname(__FILE__))) . '/wp-load.php',
    dirname(dirname(dirname(dirname(__FILE__)))) . '/wp-load.php',
    '../../../wp-load.php',
    '../../../../wp-load.php'
];

$wp_loaded = false;
foreach ($wp_load_paths as $path) {
    if (file_exists($path)) {
        require_once $path;
        $wp_loaded = true;
        break;
    }
}

if (!$wp_loaded) {
    die('WordPress no encontrado. Rutas probadas:<br>' . implode('<br>', $wp_load_paths));
}

// Verificar que el plugin esté activo
if (!function_exists('wscp_ajax_generate_pdf')) {
    die('Plugin WS Cotizador Pro no está activo o la función no existe');
}

echo '<h1>Test Directo de Generación de PDF</h1>';

// Simular datos POST
$_POST['action'] = 'wscp_generate_pdf';
$_POST['nonce'] = wp_create_nonce('wscp_pro_nonce');
$_POST['quote_data'] = json_encode([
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

echo '<h2>Datos de Prueba:</h2>';
echo '<pre>' . print_r($_POST, true) . '</pre>';

echo '<h2>Ejecutando función...</h2>';

try {
    // Capturar output
    ob_start();
    
    // Llamar a la función
    wscp_ajax_generate_pdf();
    
    $output = ob_get_clean();
    
    echo '<h3>Output capturado:</h3>';
    echo '<pre>' . htmlspecialchars($output) . '</pre>';
    
} catch (Exception $e) {
    echo '<h3>Error capturado:</h3>';
    echo '<p style="color: red;">' . $e->getMessage() . '</p>';
    echo '<pre>' . $e->getTraceAsString() . '</pre>';
}

echo '<h2>Logs del servidor (últimas 20 líneas):</h2>';
$log_file = WP_CONTENT_DIR . '/debug.log';
if (file_exists($log_file)) {
    $logs = file_get_contents($log_file);
    $log_lines = explode("\n", $logs);
    $wscp_logs = array_filter($log_lines, function($line) {
        return strpos($line, 'WSCP') !== false;
    });
    
    $recent_logs = array_slice($wscp_logs, -20);
    
    echo '<pre>' . implode("\n", $recent_logs) . '</pre>';
} else {
    echo '<p>Archivo de log no encontrado en: ' . $log_file . '</p>';
}

echo '<h2>Estado del sistema:</h2>';
echo '<p>Usuario logueado: ' . (is_user_logged_in() ? 'Sí' : 'No') . '</p>';
echo '<p>User ID: ' . get_current_user_id() . '</p>';
echo '<p>Plugin activo: ' . (is_plugin_active('ws-cotizador-pro/ws-cotizador-pro.php') ? 'Sí' : 'No') . '</p>';
echo '<p>Función existe: ' . (function_exists('wscp_ajax_generate_pdf') ? 'Sí' : 'No') . '</p>';

// Verificar hooks
global $wp_filter;
$ajax_hooks = ['wp_ajax_wscp_generate_pdf', 'wp_ajax_nopriv_wscp_generate_pdf'];
echo '<h3>Hooks AJAX:</h3>';
foreach ($ajax_hooks as $hook) {
    if (isset($wp_filter[$hook])) {
        echo '<p style="color: green;">✅ ' . $hook . ' - registrado</p>';
    } else {
        echo '<p style="color: red;">❌ ' . $hook . ' - NO registrado</p>';
    }
}
