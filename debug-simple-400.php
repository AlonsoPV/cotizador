<?php
/**
 * Debug simple del error 400
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/debug-simple-400.php
 */

echo '<h1>Debug Simple Error 400</h1>';

// Cargar WordPress de forma segura
$wp_paths = [
    '../../../wp-load.php',
    '../../../../wp-load.php',
    dirname(dirname(dirname(__FILE__))) . '/wp-load.php'
];

$loaded = false;
foreach ($wp_paths as $path) {
    if (file_exists($path)) {
        try {
            require_once $path;
            $loaded = true;
            break;
        } catch (Exception $e) {
            echo '<p style="color: red;">Error al cargar: ' . $path . ' - ' . $e->getMessage() . '</p>';
        }
    }
}

if (!$loaded) {
    echo '<p style="color: red;">No se pudo cargar WordPress</p>';
    echo '<p>Rutas probadas:</p><ul>';
    foreach ($wp_paths as $path) {
        echo '<li>' . $path . ' - ' . (file_exists($path) ? 'Existe' : 'No existe') . '</li>';
    }
    echo '</ul>';
    exit;
}

echo '<p style="color: green;">✅ WordPress cargado correctamente</p>';

// Verificar logs recientes
echo '<h2>Logs Recientes del Plugin:</h2>';
$log_file = WP_CONTENT_DIR . '/debug.log';
if (file_exists($log_file)) {
    $logs = file_get_contents($log_file);
    $log_lines = explode("\n", $logs);
    $wscp_logs = array_filter($log_lines, function($line) {
        return strpos($line, 'WSCP') !== false;
    });
    
    $recent_logs = array_slice($wscp_logs, -15);
    
    if (!empty($recent_logs)) {
        echo '<pre style="background: #f5f5f5; padding: 10px; max-height: 300px; overflow-y: auto;">';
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

// Información básica
echo '<h2>Información Básica:</h2>';
echo '<p>Usuario logueado: ' . (is_user_logged_in() ? 'Sí (ID: ' . get_current_user_id() . ')' : 'No') . '</p>';
echo '<p>Plugin activo: ' . (is_plugin_active('ws-cotizador-pro/ws-cotizador-pro.php') ? 'Sí' : 'No') . '</p>';
echo '<p>WordPress Version: ' . get_bloginfo('version') . '</p>';

echo '<h2>✅ Debug Completado</h2>';
