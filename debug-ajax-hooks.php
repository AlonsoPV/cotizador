<?php
/**
 * Debug script para verificar hooks AJAX y función callback
 * Acceder desde: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/debug-ajax-hooks.php
 */

// Cargar WordPress
$wp_load_paths = [
    __DIR__ . '/../../../../wp-load.php',
    __DIR__ . '/../../../wp-load.php',
    __DIR__ . '/../../wp-load.php',
    __DIR__ . '/../wp-load.php',
    __DIR__ . '/wp-load.php'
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
    die('❌ WordPress no encontrado');
}

echo "<h1>🔍 Debug AJAX Hooks</h1>";
echo "<p><strong>WordPress cargado:</strong> ✅</p>";

// Verificar si la función callback existe
echo "<h2>📋 Verificación de Función Callback</h2>";
if (function_exists('wscp_export_pdf_cb')) {
    echo "<p>✅ <code>wscp_export_pdf_cb()</code> está definida</p>";
} else {
    echo "<p>❌ <code>wscp_export_pdf_cb()</code> NO está definida</p>";
}

// Verificar hooks AJAX registrados
echo "<h2>🔗 Verificación de Hooks AJAX</h2>";

global $wp_filter;

$ajax_hooks = [
    'wp_ajax_wscp_export_pdf',
    'wp_ajax_nopriv_wscp_export_pdf'
];

foreach ($ajax_hooks as $hook) {
    if (isset($wp_filter[$hook])) {
        echo "<p>✅ Hook <code>$hook</code> está registrado</p>";
        
        // Mostrar callbacks registrados
        $callbacks = $wp_filter[$hook]->callbacks;
        if (!empty($callbacks)) {
            echo "<ul>";
            foreach ($callbacks as $priority => $priority_callbacks) {
                foreach ($priority_callbacks as $callback) {
                    if (is_array($callback['function'])) {
                        $callback_name = get_class($callback['function'][0]) . '::' . $callback['function'][1];
                    } else {
                        $callback_name = $callback['function'];
                    }
                    echo "<li>Prioridad $priority: <code>$callback_name</code></li>";
                }
            }
            echo "</ul>";
        }
    } else {
        echo "<p>❌ Hook <code>$hook</code> NO está registrado</p>";
    }
}

// Verificar si el plugin está activo
echo "<h2>🔌 Estado del Plugin</h2>";
if (function_exists('is_plugin_active')) {
    $plugin_file = 'ws-cotizador-pro/ws-cotizador-pro.php';
    if (is_plugin_active($plugin_file)) {
        echo "<p>✅ Plugin WS Cotizador Pro está activo</p>";
    } else {
        echo "<p>❌ Plugin WS Cotizador Pro NO está activo</p>";
    }
} else {
    echo "<p>⚠️ No se puede verificar el estado del plugin</p>";
}

// Verificar nonce
echo "<h2>🔐 Verificación de Nonce</h2>";
$nonce = wp_create_nonce('wscp_export_pdf');
echo "<p><strong>Nonce generado:</strong> <code>$nonce</code></p>";
echo "<p><strong>Nonce válido:</strong> " . (wp_verify_nonce($nonce, 'wscp_export_pdf') ? '✅' : '❌') . "</p>";

// Verificar AJAX URL
echo "<h2>🌐 URL AJAX</h2>";
$ajax_url = admin_url('admin-ajax.php');
echo "<p><strong>AJAX URL:</strong> <code>$ajax_url</code></p>";

// Test simple de AJAX
echo "<h2>🧪 Test Simple de AJAX</h2>";
echo "<form id='ajax-test-form' style='background: #f0f0f0; padding: 20px; border-radius: 8px;'>";
echo "<h3>Test con Nonce Válido</h3>";
echo "<input type='hidden' id='test-nonce' value='$nonce'>";
echo "<button type='button' onclick='testAjax(true)'>✅ Test Nonce Válido</button>";
echo "<h3>Test con Nonce Inválido</h3>";
echo "<button type='button' onclick='testAjax(false)'>❌ Test Nonce Inválido</button>";
echo "</form>";

echo "<div id='ajax-results' style='margin-top: 20px; padding: 20px; background: #f8f9fa; border-radius: 8px;'></div>";

?>

<script>
function testAjax(useValidNonce) {
    const nonce = useValidNonce ? document.getElementById('test-nonce').value : 'invalid_nonce';
    const resultsDiv = document.getElementById('ajax-results');
    
    resultsDiv.innerHTML = '<p>🔄 Enviando petición AJAX...</p>';
    
    const formData = new FormData();
    formData.append('action', 'wscp_export_pdf');
    formData.append('nonce', nonce);
    
    fetch('/wp-admin/admin-ajax.php', {
        method: 'POST',
        credentials: 'same-origin',
        body: formData
    })
    .then(response => {
        resultsDiv.innerHTML += `<p>📡 Status: ${response.status}</p>`;
        return response.text();
    })
    .then(text => {
        resultsDiv.innerHTML += `<p>📄 Response: "${text}"</p>`;
        
        if (useValidNonce) {
            if (response.status === 200 && text === 'nonce_ok') {
                resultsDiv.innerHTML += '<p>✅ CRITERIO CUMPLIDO: 200 "nonce_ok"</p>';
            } else if (response.status === 500 && text === 'No se pudo generar el PDF') {
                resultsDiv.innerHTML += '<p>✅ CRITERIO CUMPLIDO: 500 text si Dompdf ausente</p>';
            } else {
                resultsDiv.innerHTML += '<p>❌ CRITERIO NO CUMPLIDO</p>';
            }
        } else {
            if (response.status === 400 && text === 'nonce_bad') {
                resultsDiv.innerHTML += '<p>✅ CRITERIO CUMPLIDO: 400 "nonce_bad"</p>';
            } else {
                resultsDiv.innerHTML += '<p>❌ CRITERIO NO CUMPLIDO</p>';
            }
        }
    })
    .catch(error => {
        resultsDiv.innerHTML += `<p>❌ Error: ${error.message}</p>`;
    });
}
</script>

<style>
body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
code { background: #f1f1f1; padding: 2px 4px; border-radius: 3px; }
h1, h2 { color: #333; }
p { margin: 10px 0; }
ul { margin: 10px 0; padding-left: 20px; }
button { background: #0073aa; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; margin: 5px; }
button:hover { background: #005a87; }
</style>
