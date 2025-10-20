<?php
/**
 * Debug Error 400 Final - Diagnóstico Completo
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/debug-400-error-final.php
 */

echo '<h1>🔍 Debug Error 400 Final</h1>';

// Cargar WordPress
require_once dirname(dirname(dirname(__FILE__))) . '/wp-load.php';

echo '<p>✅ WordPress cargado</p>';

// Función temporal de debug
function wscp_export_pdf_cb_debug() {
    error_log('[WSCP DEBUG] === CALLBACK EJECUTADO ===');
    error_log('[WSCP DEBUG] Request method: ' . $_SERVER['REQUEST_METHOD']);
    error_log('[WSCP DEBUG] POST data: ' . print_r($_POST, true));
    error_log('[WSCP DEBUG] wp_doing_ajax(): ' . (wp_doing_ajax() ? 'true' : 'false'));
    
    // (A) Confirmar que es AJAX
    if ( ! wp_doing_ajax() ) {
        error_log('[WSCP DEBUG] No es AJAX request');
        status_header(400);
        echo 'no_ajax';
        wp_die();
    }

    // (B) Verificar nonce paso a paso
    $nonce_received = isset($_POST['nonce']) ? $_POST['nonce'] : '';
    $nonce_expected = wp_create_nonce('wscp_export_pdf');
    
    error_log('[WSCP DEBUG] Nonce recibido: ' . $nonce_received);
    error_log('[WSCP DEBUG] Nonce esperado: ' . $nonce_expected);
    error_log('[WSCP DEBUG] wp_verify_nonce(): ' . (wp_verify_nonce($nonce_received, 'wscp_export_pdf') ? 'true' : 'false'));
    
    // Verificar check_ajax_referer
    $check_result = check_ajax_referer('wscp_export_pdf', 'nonce', false);
    error_log('[WSCP DEBUG] check_ajax_referer result: ' . ($check_result ? 'true' : 'false'));
    
    if ( ! $check_result ) {
        error_log('[WSCP DEBUG] check_ajax_referer FAIL');
        status_header(400);
        echo 'nonce_fail';
        wp_die();
    }

    // (C) Verificar payload
    $payload = isset($_POST['payload']) ? wp_unslash($_POST['payload']) : '';
    error_log('[WSCP DEBUG] Payload recibido: ' . $payload);
    
    $quote_data = json_decode($payload, true);
    error_log('[WSCP DEBUG] JSON decode error: ' . json_last_error_msg());
    
    if ( empty($quote_data) || !is_array($quote_data) ) {
        error_log('[WSCP DEBUG] payload vacío o inválido');
        status_header(400);
        echo 'payload_invalid';
        wp_die();
    }

    // Si llegamos aquí, todo está bien
    status_header(200);
    echo 'success';
    wp_die();
}

echo '<h2>📋 Información del Sistema</h2>';
echo '<p><strong>WordPress Version:</strong> ' . get_bloginfo('version') . '</p>';
echo '<p><strong>Plugin Version:</strong> ' . (defined('WSCP_VERSION') ? WSCP_VERSION : 'No definida') . '</p>';
echo '<p><strong>Usuario Logueado:</strong> ' . (is_user_logged_in() ? 'Sí (ID: ' . get_current_user_id() . ')' : 'No') . '</p>';

echo '<h2>🔧 Configuración de Nonce</h2>';
$test_nonce = wp_create_nonce('wscp_export_pdf');
echo '<p><strong>Nonce generado:</strong> ' . $test_nonce . '</p>';
echo '<p><strong>Action string:</strong> wscp_export_pdf</p>';

echo '<h2>🔗 Hooks AJAX Registrados</h2>';
global $wp_filter;
$hooks_ajax = [
    'wp_ajax_wscp_export_pdf' => 'Hook para usuarios logueados',
    'wp_ajax_nopriv_wscp_export_pdf' => 'Hook para usuarios no logueados'
];

foreach ($hooks_ajax as $hook => $descripcion) {
    if (isset($wp_filter[$hook])) {
        echo '<p style="color: green;">✅ ' . $descripcion . '</p>';
    } else {
        echo '<p style="color: red;">❌ ' . $descripcion . '</p>';
    }
}

echo '<h2>🧪 Test de Callback con Datos Reales</h2>';

// Datos de prueba reales
$test_data = [
    'items' => [
        'direct' => [],
        'support' => [],
        'admin' => [],
        'other' => []
    ],
    'items_flat' => [],
    'parameters' => [
        'client' => '',
        'email' => '',
        'project' => '',
        'company_name' => 'eMotion Sites',
        'company_email' => 'contacto@emotionsites.com'
    ],
    'totals' => [
        'subtotal' => 0,
        'tax' => 0,
        'total' => 0
    ],
    'subtotal' => 0,
    'tax' => 0,
    'total' => 0,
    'currency' => 'MXN'
];

// Simular request AJAX
$_POST['action'] = 'wscp_export_pdf';
$_POST['nonce'] = $test_nonce;
$_POST['payload'] = json_encode($test_data);

echo '<p>✅ Datos POST configurados:</p>';
echo '<ul>';
echo '<li>Action: ' . $_POST['action'] . '</li>';
echo '<li>Nonce: ' . $_POST['nonce'] . '</li>';
echo '<li>Payload: ' . strlen($_POST['payload']) . ' caracteres</li>';
echo '</ul>';

echo '<h3>Ejecutando callback de debug...</h3>';

// Ejecutar callback de debug
ob_start();
wscp_export_pdf_cb_debug();
$output = ob_get_clean();

echo '<p><strong>Resultado del callback:</strong> ' . $output . '</p>';

if ($output === 'success') {
    echo '<p style="color: green;">✅ Callback funcionando correctamente</p>';
} else {
    echo '<p style="color: red;">❌ Callback fallando: ' . $output . '</p>';
}

echo '<h2>🔍 Test de Callback Real</h2>';

// Ahora probar el callback real
echo '<h3>Ejecutando callback real...</h3>';

if (function_exists('wscp_export_pdf_cb')) {
    ob_start();
    wscp_export_pdf_cb();
    $real_output = ob_get_clean();
    
    echo '<p><strong>Resultado del callback real:</strong> ' . htmlspecialchars(substr($real_output, 0, 200)) . '</p>';
    
    if (strlen($real_output) > 1000) {
        echo '<p style="color: green;">✅ Callback real ejecutado (PDF generado)</p>';
    } else {
        echo '<p style="color: red;">❌ Callback real fallando o retornando poco contenido</p>';
        echo '<pre>' . htmlspecialchars($real_output) . '</pre>';
    }
} else {
    echo '<p style="color: red;">❌ Función wscp_export_pdf_cb no encontrada</p>';
}

echo '<h2>📊 Diagnóstico Final</h2>';

echo '<div style="background: #f8f9fa; padding: 15px; border-radius: 5px;">';
echo '<h3>Posibles Causas del Error 400:</h3>';
echo '<ol>';
echo '<li><strong>Nonce inválido:</strong> El nonce no coincide entre frontend y backend</li>';
echo '<li><strong>Campo faltante:</strong> El campo "nonce" no se está enviando correctamente</li>';
echo '<li><strong>Action incorrecto:</strong> El action no es "wscp_export_pdf"</li>';
echo '<li><strong>Hook no registrado:</strong> Los hooks AJAX no están registrados</li>';
echo '<li><strong>Cache de nonce:</strong> El nonce está cacheado y es viejo</li>';
echo '</ol>';

echo '<h3>Soluciones:</h3>';
echo '<ol>';
echo '<li><strong>Verificar wp_localize_script:</strong> Asegurar que el nonce se genera con "wscp_export_pdf"</li>';
echo '<li><strong>Verificar FormData:</strong> Asegurar que se envía "nonce" como nombre del campo</li>';
echo '<li><strong>Limpiar cache:</strong> Limpiar cache de WordPress y del navegador</li>';
echo '<li><strong>Verificar hooks:</strong> Asegurar que los hooks están registrados al final del archivo</li>';
echo '</ol>';
echo '</div>';

echo '<h2>📝 Logs de WordPress</h2>';
echo '<p>Revisa los logs de WordPress para ver los mensajes de debug con prefijo [WSCP DEBUG]</p>';

echo '<p>Fecha: ' . date('Y-m-d H:i:s') . '</p>';
?>
