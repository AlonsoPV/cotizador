<?php
/**
 * Debug Simple - Versión robusta
 */

// Cargar WordPress de forma más robusta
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
    die('<h1>Error: No se pudo cargar WordPress</h1>');
}

echo '<h1>🔍 Debug Simple - Error 400</h1>';
echo '<p>✅ WordPress cargado correctamente</p>';

echo '<h2>📋 Información Básica</h2>';
echo '<p><strong>WordPress Version:</strong> ' . get_bloginfo('version') . '</p>';
echo '<p><strong>Plugin Version:</strong> ' . (defined('WSCP_VERSION') ? WSCP_VERSION : 'No definida') . '</p>';
echo '<p><strong>Usuario Logueado:</strong> ' . (is_user_logged_in() ? 'Sí (ID: ' . get_current_user_id() . ')' : 'No') . '</p>';

echo '<h2>🔧 Test de Nonce</h2>';
$test_nonce = wp_create_nonce('wscp_export_pdf');
echo '<p><strong>Nonce generado:</strong> ' . $test_nonce . '</p>';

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

echo '<h2>🧪 Test de Función</h2>';
if (function_exists('wscp_export_pdf_cb')) {
    echo '<p style="color: green;">✅ Función wscp_export_pdf_cb existe</p>';
} else {
    echo '<p style="color: red;">❌ Función wscp_export_pdf_cb NO existe</p>';
}

echo '<h2>📞 Test de AJAX Simulado</h2>';

// Simular datos POST
$_POST['action'] = 'wscp_export_pdf';
$_POST['nonce'] = $test_nonce;
$_POST['payload'] = json_encode(['test' => 'data']);

echo '<p>✅ Datos POST configurados</p>';

echo '<h3>Test de wp_doing_ajax()</h3>';
echo '<p>Resultado: ' . (wp_doing_ajax() ? 'true' : 'false') . '</p>';

echo '<h3>Test de wp_verify_nonce()</h3>';
$verify_result = wp_verify_nonce($test_nonce, 'wscp_export_pdf');
echo '<p>Resultado: ' . ($verify_result ? 'true' : 'false') . '</p>';

echo '<h3>Test de check_ajax_referer()</h3>';
$check_result = check_ajax_referer('wscp_export_pdf', 'nonce', false);
echo '<p>Resultado: ' . ($check_result ? 'true' : 'false') . '</p>';

echo '<h2>📊 Resumen</h2>';
echo '<div style="background: #f8f9fa; padding: 15px; border-radius: 5px;">';

if (wp_doing_ajax()) {
    echo '<p style="color: green;">✅ wp_doing_ajax() = true</p>';
} else {
    echo '<p style="color: red;">❌ wp_doing_ajax() = false (Este es el problema)</p>';
}

if ($verify_result) {
    echo '<p style="color: green;">✅ wp_verify_nonce() = true</p>';
} else {
    echo '<p style="color: red;">❌ wp_verify_nonce() = false (Problema con nonce)</p>';
}

if ($check_result) {
    echo '<p style="color: green;">✅ check_ajax_referer() = true</p>';
} else {
    echo '<p style="color: red;">❌ check_ajax_referer() = false (Problema con campo nonce)</p>';
}

echo '</div>';

echo '<h2>🔧 Solución</h2>';
echo '<p>Si wp_doing_ajax() es false, el problema es que no se está ejecutando como AJAX.</p>';
echo '<p>Esto puede ser porque:</p>';
echo '<ul>';
echo '<li>El request no viene de admin-ajax.php</li>';
echo '<li>Falta el header X-Requested-With</li>';
echo '<li>Hay un problema con la configuración de WordPress</li>';
echo '</ul>';

echo '<p>Fecha: ' . date('Y-m-d H:i:s') . '</p>';
?>
