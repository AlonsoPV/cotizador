<?php
/**
 * Test de Debug de Nonce - 10 segundos
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/test-nonce-debug.php
 */

echo '<h1>🔍 Test de Debug de Nonce (10 segundos)</h1>';

// Cargar WordPress
require_once dirname(dirname(dirname(__FILE__))) . '/wp-load.php';

echo '<p>✅ WordPress cargado</p>';

// Función temporal para test de nonce
function wscp_export_pdf_cb_test() {
    if ( ! check_ajax_referer('wscp_export_pdf', 'nonce', false) ) {
        status_header(400);
        echo 'nonce_bad';
        wp_die();
    }
    status_header(200);
    echo 'nonce_ok';
    wp_die();
}

echo '<h2>📋 Configuración Actual</h2>';

// Verificar configuración en wp_localize_script
echo '<p><strong>Nonce generado:</strong> ' . wp_create_nonce('wscp_export_pdf') . '</p>';
echo '<p><strong>Action string:</strong> wscp_export_pdf</p>';
echo '<p><strong>Campo FormData:</strong> nonce</p>';

echo '<h2>🧪 Test de Nonce</h2>';

// Test 1: Nonce válido
echo '<h3>Test 1: Nonce Válido</h3>';
$_POST['action'] = 'wscp_export_pdf';
$_POST['nonce'] = wp_create_nonce('wscp_export_pdf');

echo '<p>Nonce enviado: ' . $_POST['nonce'] . '</p>';

ob_start();
wscp_export_pdf_cb_test();
$output1 = ob_get_clean();

echo '<p>Resultado: <strong>' . $output1 . '</strong></p>';

// Test 2: Nonce inválido
echo '<h3>Test 2: Nonce Inválido</h3>';
$_POST['action'] = 'wscp_export_pdf';
$_POST['nonce'] = 'nonce_invalido_123';

echo '<p>Nonce enviado: ' . $_POST['nonce'] . '</p>';

ob_start();
wscp_export_pdf_cb_test();
$output2 = ob_get_clean();

echo '<p>Resultado: <strong>' . $output2 . '</strong></p>';

// Test 3: Campo nonce faltante
echo '<h3>Test 3: Campo Nonce Faltante</h3>';
$_POST['action'] = 'wscp_export_pdf';
unset($_POST['nonce']);

echo '<p>Nonce enviado: (ninguno)</p>';

ob_start();
wscp_export_pdf_cb_test();
$output3 = ob_get_clean();

echo '<p>Resultado: <strong>' . $output3 . '</strong></p>';

// Test 4: Action incorrecto
echo '<h3>Test 4: Action Incorrecto</h3>';
$_POST['action'] = 'wscp_export_pdf_wrong';
$_POST['nonce'] = wp_create_nonce('wscp_export_pdf');

echo '<p>Action enviado: ' . $_POST['action'] . '</p>';
echo '<p>Nonce enviado: ' . $_POST['nonce'] . '</p>';

ob_start();
wscp_export_pdf_cb_test();
$output4 = ob_get_clean();

echo '<p>Resultado: <strong>' . $output4 . '</strong></p>';

echo '<h2>📊 Resumen de Tests</h2>';
echo '<table border="1" style="border-collapse: collapse; width: 100%;">';
echo '<tr><th>Test</th><th>Nonce</th><th>Resultado</th><th>Esperado</th></tr>';
echo '<tr><td>1. Nonce válido</td><td>' . wp_create_nonce('wscp_export_pdf') . '</td><td>' . $output1 . '</td><td>nonce_ok</td></tr>';
echo '<tr><td>2. Nonce inválido</td><td>nonce_invalido_123</td><td>' . $output2 . '</td><td>nonce_bad</td></tr>';
echo '<tr><td>3. Campo faltante</td><td>(ninguno)</td><td>' . $output3 . '</td><td>nonce_bad</td></tr>';
echo '<tr><td>4. Action incorrecto</td><td>' . wp_create_nonce('wscp_export_pdf') . '</td><td>' . $output4 . '</td><td>nonce_bad</td></tr>';
echo '</table>';

echo '<h2>🔧 Configuración JavaScript</h2>';
echo '<p>Verificar que en <code>includes/class-shortcode.php</code> línea 866-867:</p>';
echo '<pre style="background: #f5f5f5; padding: 10px;">';
echo "wp_localize_script('wscp-pro-main', 'wscpProConfig', array(\n";
echo "    'nonce' => wp_create_nonce('wscp_export_pdf'),\n";
echo "    'ajax_url' => admin_url('admin-ajax.php'),\n";
echo "    // ...\n";
echo "));";
echo '</pre>';

echo '<h2>🔧 Configuración Frontend</h2>';
echo '<p>Verificar que en <code>assets/shortcode-pro.js</code> se use:</p>';
echo '<pre style="background: #f5f5f5; padding: 10px;">';
echo "formData.append('action', 'wscp_export_pdf');\n";
echo "formData.append('nonce', nonce);  // <- nombre del campo\n";
echo "formData.append('payload', JSON.stringify(quoteData));";
echo '</pre>';

echo '<h2>✅ Diagnóstico</h2>';

if ($output1 === 'nonce_ok') {
    echo '<p style="color: green;">✅ <strong>Nonce válido funciona correctamente</strong></p>';
} else {
    echo '<p style="color: red;">❌ <strong>Problema con nonce válido</strong></p>';
}

if ($output2 === 'nonce_bad') {
    echo '<p style="color: green;">✅ <strong>Nonce inválido detectado correctamente</strong></p>';
} else {
    echo '<p style="color: red;">❌ <strong>Problema detectando nonce inválido</strong></p>';
}

if ($output3 === 'nonce_bad') {
    echo '<p style="color: green;">✅ <strong>Campo nonce faltante detectado correctamente</strong></p>';
} else {
    echo '<p style="color: red;">❌ <strong>Problema detectando campo nonce faltante</strong></p>';
}

echo '<p><strong>Conclusión:</strong> ';
if ($output1 === 'nonce_ok' && $output2 === 'nonce_bad' && $output3 === 'nonce_bad') {
    echo '<span style="color: green;">Sistema de nonce funcionando correctamente</span>';
} else {
    echo '<span style="color: red;">Hay problemas con el sistema de nonce que necesitan corrección</span>';
}
echo '</p>';

echo '<p>Fecha: ' . date('Y-m-d H:i:s') . '</p>';
?>
