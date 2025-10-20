<?php
/**
 * Test Simple AJAX - Verificar si el problema es el nonce
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/test-simple-ajax.php
 */

echo '<h1>🧪 Test Simple AJAX</h1>';

// Cargar WordPress
require_once dirname(dirname(dirname(__FILE__))) . '/wp-load.php';

echo '<p>✅ WordPress cargado</p>';

echo '<h2>📋 Información del Test</h2>';
echo '<p><strong>Usuario logueado:</strong> ' . (is_user_logged_in() ? 'Sí (ID: ' . get_current_user_id() . ')' : 'No') . '</p>';

echo '<h2>🔧 Configuración de Nonce</h2>';
$test_nonce = wp_create_nonce('wscp_export_pdf');
echo '<p><strong>Nonce generado:</strong> ' . $test_nonce . '</p>';

echo '<h2>🧪 Test Manual de AJAX</h2>';

// Simular exactamente lo que envía el frontend
$_POST['action'] = 'wscp_export_pdf';
$_POST['nonce'] = $test_nonce;
$_POST['payload'] = json_encode(['test' => 'data']);

echo '<p>✅ Datos POST configurados:</p>';
echo '<ul>';
echo '<li>Action: ' . $_POST['action'] . '</li>';
echo '<li>Nonce: ' . $_POST['nonce'] . '</li>';
echo '<li>Payload: ' . $_POST['payload'] . '</li>';
echo '</ul>';

echo '<h3>Ejecutando test de wp_doing_ajax()...</h3>';
echo '<p>wp_doing_ajax(): ' . (wp_doing_ajax() ? 'true' : 'false') . '</p>';

echo '<h3>Ejecutando test de wp_verify_nonce()...</h3>';
$verify_result = wp_verify_nonce($test_nonce, 'wscp_export_pdf');
echo '<p>wp_verify_nonce(): ' . ($verify_result ? 'true' : 'false') . '</p>';

echo '<h3>Ejecutando test de check_ajax_referer()...</h3>';
$check_result = check_ajax_referer('wscp_export_pdf', 'nonce', false);
echo '<p>check_ajax_referer(): ' . ($check_result ? 'true' : 'false') . '</p>';

echo '<h2>🔗 Test de Hooks AJAX</h2>';
global $wp_filter;
if (isset($wp_filter['wp_ajax_wscp_export_pdf'])) {
    echo '<p style="color: green;">✅ Hook wp_ajax_wscp_export_pdf registrado</p>';
} else {
    echo '<p style="color: red;">❌ Hook wp_ajax_wscp_export_pdf NO registrado</p>';
}

if (isset($wp_filter['wp_ajax_nopriv_wscp_export_pdf'])) {
    echo '<p style="color: green;">✅ Hook wp_ajax_nopriv_wscp_export_pdf registrado</p>';
} else {
    echo '<p style="color: red;">❌ Hook wp_ajax_nopriv_wscp_export_pdf NO registrado</p>';
}

echo '<h2>📞 Test de Llamada AJAX Simulada</h2>';

// Simular llamada AJAX directamente
echo '<p>Simulando llamada AJAX...</p>';

// Interceptar wp_die para capturar la salida
function capture_wp_die($message, $title = '', $args = []) {
    global $captured_output;
    $captured_output = $message;
    return false; // No ejecutar wp_die real
}

add_filter('wp_die_handler', function() {
    return 'capture_wp_die';
});

// Ejecutar el callback
if (function_exists('wscp_export_pdf_cb')) {
    ob_start();
    wscp_export_pdf_cb();
    $output = ob_get_clean();
    
    echo '<p><strong>Output del callback:</strong></p>';
    echo '<pre style="background: #f5f5f5; padding: 10px; max-height: 300px; overflow-y: auto;">';
    echo htmlspecialchars($output);
    echo '</pre>';
} else {
    echo '<p style="color: red;">❌ Función wscp_export_pdf_cb no encontrada</p>';
}

echo '<h2>📊 Resumen</h2>';
echo '<div style="background: #f8f9fa; padding: 15px; border-radius: 5px;">';
echo '<p><strong>Si wp_doing_ajax() es false:</strong> El problema es que no se está ejecutando como AJAX</p>';
echo '<p><strong>Si wp_verify_nonce() es false:</strong> El problema es con la validación del nonce</p>';
echo '<p><strong>Si check_ajax_referer() es false:</strong> El problema es con el campo nonce en FormData</p>';
echo '<p><strong>Si los hooks no están registrados:</strong> El problema es que los hooks AJAX no se registraron</p>';
echo '</div>';

echo '<p>Fecha: ' . date('Y-m-d H:i:s') . '</p>';
?>
