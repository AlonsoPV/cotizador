<?php
// Script para ver logs directamente desde WordPress
// Agregar al final de functions.php

add_action('wp_ajax_view_logs', 'view_logs');
add_action('wp_ajax_nopriv_view_logs', 'view_logs');

function view_logs() {
    error_log('=== VIEW LOGS REQUESTED ===');
    
    $logs = [];
    
    // 1. Logs de WordPress
    $wp_log_path = WP_CONTENT_DIR . '/debug.log';
    if (file_exists($wp_log_path)) {
        $wp_logs = file_get_contents($wp_log_path);
        $logs['wordpress'] = [
            'path' => $wp_log_path,
            'size' => filesize($wp_log_path),
            'last_modified' => date('Y-m-d H:i:s', filemtime($wp_log_path)),
            'content' => substr($wp_logs, -5000) // Últimos 5000 caracteres
        ];
    }
    
    // 2. Logs de PHP
    $php_log_path = ABSPATH . 'error_log';
    if (file_exists($php_log_path)) {
        $php_logs = file_get_contents($php_log_path);
        $logs['php'] = [
            'path' => $php_log_path,
            'size' => filesize($php_log_path),
            'last_modified' => date('Y-m-d H:i:s', filemtime($php_log_path)),
            'content' => substr($php_logs, -5000) // Últimos 5000 caracteres
        ];
    }
    
    // 3. Verificar si hay logs recientes de WSCP
    $recent_logs = [];
    foreach ($logs as $type => $log_data) {
        if (strpos($log_data['content'], 'WSCP') !== false) {
            $lines = explode("\n", $log_data['content']);
            foreach ($lines as $line) {
                if (strpos($line, 'WSCP') !== false) {
                    $recent_logs[] = $line;
                }
            }
        }
    }
    
    wp_send_json_success([
        'logs' => $logs,
        'recent_wscp_logs' => array_slice($recent_logs, -20), // Últimos 20 logs de WSCP
        'php_error_log' => ini_get('log_errors') ? ini_get('error_log') : 'No configurado'
    ]);
}

// Agregar menú para ver logs
add_action('admin_menu', 'add_view_logs_menu');

function add_view_logs_menu() {
    add_management_page(
        'Ver Logs del Servidor',
        'Ver Logs',
        'manage_options',
        'view-logs',
        'view_logs_menu_page'
    );
}

function view_logs_menu_page() {
    ?>
    <div class="wrap">
        <h1>📋 Ver Logs del Servidor</h1>
        
        <div class="notice notice-info">
            <p><strong>📋 Esta página te permite ver los logs del servidor directamente desde WordPress.</strong></p>
        </div>
        
        <h2>🚀 Acciones</h2>
        <button onclick="loadLogs()" class="button button-primary">📋 Cargar Logs</button>
        <button onclick="clearLogs()" class="button button-secondary">🗑️ Limpiar Logs</button>
        
        <div id="logs-results" style="margin-top: 20px;"></div>
        
        <h2>📝 Información del Sistema</h2>
        <table class="widefat">
            <tr><td><strong>WordPress Log Path:</strong></td><td><?php echo WP_CONTENT_DIR . '/debug.log'; ?></td></tr>
            <tr><td><strong>PHP Error Log:</strong></td><td><?php echo ini_get('log_errors') ? ini_get('error_log') : 'No configurado'; ?></td></tr>
            <tr><td><strong>Log Errors:</strong></td><td><?php echo ini_get('log_errors') ? 'Activado' : 'Desactivado'; ?></td></tr>
            <tr><td><strong>Display Errors:</strong></td><td><?php echo ini_get('display_errors') ? 'Activado' : 'Desactivado'; ?></td></tr>
        </table>
        
        <h2>🔍 Instrucciones</h2>
        <ol>
            <li><strong>Cargar Logs:</strong> Muestra los logs del servidor</li>
            <li><strong>Limpiar Logs:</strong> Limpia los logs de WordPress</li>
        </ol>
    </div>
    
    <script>
    function loadLogs() {
        showResult('Cargando logs...', 'info');
        
        jQuery.post(ajaxurl, {
            action: 'view_logs'
        }, function(response) {
            if (response.success) {
                let html = '<h3>📋 Logs del Servidor</h3>';
                
                // Mostrar logs de WordPress
                if (response.data.logs.wordpress) {
                    html += '<h4>WordPress Debug Log</h4>';
                    html += '<p><strong>Ubicación:</strong> ' + response.data.logs.wordpress.path + '</p>';
                    html += '<p><strong>Tamaño:</strong> ' + response.data.logs.wordpress.size + ' bytes</p>';
                    html += '<p><strong>Última modificación:</strong> ' + response.data.logs.wordpress.last_modified + '</p>';
                    html += '<pre style="background: #f8f9fa; padding: 15px; border-radius: 5px; max-height: 400px; overflow-y: auto;">';
                    html += response.data.logs.wordpress.content;
                    html += '</pre>';
                }
                
                // Mostrar logs de PHP
                if (response.data.logs.php) {
                    html += '<h4>PHP Error Log</h4>';
                    html += '<p><strong>Ubicación:</strong> ' + response.data.logs.php.path + '</p>';
                    html += '<p><strong>Tamaño:</strong> ' + response.data.logs.php.size + ' bytes</p>';
                    html += '<p><strong>Última modificación:</strong> ' + response.data.logs.php.last_modified + '</p>';
                    html += '<pre style="background: #f8f9fa; padding: 15px; border-radius: 5px; max-height: 400px; overflow-y: auto;">';
                    html += response.data.logs.php.content;
                    html += '</pre>';
                }
                
                // Mostrar logs recientes de WSCP
                if (response.data.recent_wscp_logs && response.data.recent_wscp_logs.length > 0) {
                    html += '<h4>🔍 Logs Recientes de WSCP</h4>';
                    html += '<pre style="background: #fff3cd; padding: 15px; border-radius: 5px; max-height: 300px; overflow-y: auto;">';
                    response.data.recent_wscp_logs.forEach(function(log) {
                        html += log + '\n';
                    });
                    html += '</pre>';
                } else {
                    html += '<h4>🔍 Logs Recientes de WSCP</h4>';
                    html += '<p>No se encontraron logs recientes de WSCP.</p>';
                }
                
                showResult(html, 'info');
            } else {
                showResult('❌ Error al cargar logs: ' + response.data, 'error');
            }
        }).fail(function(xhr, status, error) {
            showResult('❌ Error AJAX: ' + error + ' (Status: ' + xhr.status + ')', 'error');
        });
    }
    
    function clearLogs() {
        if (confirm('¿Estás seguro de que quieres limpiar los logs de WordPress?')) {
            showResult('Limpiando logs...', 'info');
            
            jQuery.post(ajaxurl, {
                action: 'clear_logs'
            }, function(response) {
                if (response.success) {
                    showResult('✅ Logs limpiados correctamente.', 'success');
                } else {
                    showResult('❌ Error al limpiar logs: ' + response.data, 'error');
                }
            }).fail(function(xhr, status, error) {
                showResult('❌ Error AJAX: ' + error + ' (Status: ' + xhr.status + ')', 'error');
            });
        }
    }
    
    function showResult(message, type) {
        const element = document.getElementById('logs-results');
        const className = type === 'success' ? 'notice-success' : 
                         type === 'error' ? 'notice-error' : 'notice-info';
        element.innerHTML = '<div class="notice ' + className + '"><p>' + message + '</p></div>';
    }
    
    // Cargar logs automáticamente
    window.addEventListener('load', function() {
        loadLogs();
    });
    </script>
    <?php
}

// Función para limpiar logs
add_action('wp_ajax_clear_logs', 'clear_logs');

function clear_logs() {
    $wp_log_path = WP_CONTENT_DIR . '/debug.log';
    if (file_exists($wp_log_path)) {
        if (unlink($wp_log_path)) {
            wp_send_json_success('Logs limpiados correctamente');
        } else {
            wp_send_json_error('No se pudieron limpiar los logs');
        }
    } else {
        wp_send_json_error('No se encontró el archivo de logs');
    }
}
?>
