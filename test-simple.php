<?php
/**
 * Test simple para verificar que la función AJAX funciona
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/test-simple.php
 */

// Intentar cargar WordPress de diferentes formas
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
    die('No se pudo cargar WordPress. Archivos probados:<br>' . implode('<br>', $wp_paths));
}

echo '<h1>Test Simple WSCP</h1>';

// Verificar función
if (function_exists('wscp_ajax_generate_pdf')) {
    echo '<p style="color: green;">✅ Función wscp_ajax_generate_pdf existe</p>';
} else {
    echo '<p style="color: red;">❌ Función wscp_ajax_generate_pdf NO existe</p>';
}

// Verificar hooks
global $wp_filter;
$hooks = ['wp_ajax_wscp_generate_pdf', 'wp_ajax_nopriv_wscp_generate_pdf'];

foreach ($hooks as $hook) {
    if (isset($wp_filter[$hook])) {
        echo '<p style="color: green;">✅ Hook ' . $hook . ' registrado</p>';
    } else {
        echo '<p style="color: red;">❌ Hook ' . $hook . ' NO registrado</p>';
    }
}

// Test de nonce
$nonce = wp_create_nonce('wscp_pro_nonce');
echo '<p>Nonce creado: ' . $nonce . '</p>';
echo '<p>Nonce válido: ' . (wp_verify_nonce($nonce, 'wscp_pro_nonce') ? 'Sí' : 'No') . '</p>';

// Simular petición AJAX
echo '<h2>Simulando petición AJAX...</h2>';

$_POST['action'] = 'wscp_generate_pdf';
$_POST['nonce'] = $nonce;
$_POST['quote_data'] = json_encode([
    'items' => [],
    'parameters' => [],
    'totals' => ['subtotal' => 1000, 'tax' => 160, 'total' => 1160]
]);

echo '<p>Datos POST configurados:</p>';
echo '<pre>' . print_r($_POST, true) . '</pre>';

// Intentar llamar la función
try {
    ob_start();
    wscp_ajax_generate_pdf();
    $output = ob_get_clean();
    
    echo '<h3>Resultado:</h3>';
    echo '<pre>' . htmlspecialchars($output) . '</pre>';
    
} catch (Exception $e) {
    echo '<h3>Error:</h3>';
    echo '<p style="color: red;">' . $e->getMessage() . '</p>';
}

echo '<h2>Información del sistema:</h2>';
echo '<p>WordPress: ' . get_bloginfo('version') . '</p>';
echo '<p>PHP: ' . phpversion() . '</p>';
echo '<p>Usuario: ' . (is_user_logged_in() ? 'Logueado (ID: ' . get_current_user_id() . ')' : 'No logueado') . '</p>';
