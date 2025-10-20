<?php
// Script para ver logs en tiempo real
// Agregar al final de functions.php

add_action('wp_ajax_get_recent_logs', 'get_recent_logs');
add_action('wp_ajax_nopriv_get_recent_logs', 'get_recent_logs');

function get_recent_logs() {
    $logs = [];
    
    // Logs de WordPress
    $wp_log_path = WP_CONTENT_DIR . '/debug.log';
    if (file_exists($wp_log_path)) {
        $wp_logs = file_get_contents($wp_log_path);
        $lines = explode("\n", $wp_logs);
        
        // Filtrar solo logs de WSCP
        $wscp_logs = [];
        foreach ($lines as $line) {
            if (strpos($line, 'WSCP') !== false) {
                $wscp_logs[] = $line;
            }
        }
        
        // Últimos 50 logs de WSCP
        $logs['wscp'] = array_slice($wscp_logs, -50);
    }
    
    // Logs de PHP
    $php_log_path = ABSPATH . 'error_log';
    if (file_exists($php_log_path)) {
        $php_logs = file_get_contents($php_log_path);
        $lines = explode("\n", $php_logs);
        
        // Últimas 50 líneas
        $logs['php'] = array_slice($lines, -50);
    }
    
    wp_send_json_success($logs);
}

// Agregar menú para logs en tiempo real
add_action('admin_menu', 'add_realtime_logs_menu');

function add_realtime_logs_menu() {
    add_management_page(
        'Logs en Tiempo Real',
        'Logs Tiempo Real',
        'manage_options',
        'realtime-logs',
        'realtime_logs_menu_page'
    );
}

function realtime_logs_menu_page() {
    ?>
    <div class="wrap">
        <h1>⏰ Logs en Tiempo Real</h1>
        
        <div class="notice notice-info">
            <p><strong>📋 Esta página muestra los logs de WSCP en tiempo real.</strong></p>
        </div>
        
        <h2>🚀 Controles</h2>
        <button onclick="startLogs()" class="button button-primary">▶️ Iniciar Monitoreo</button>
        <button onclick="stopLogs()" class="button button-secondary">⏹️ Detener Monitoreo</button>
        <button onclick="clearDisplay()" class="button button-secondary">🗑️ Limpiar Pantalla</button>
        
        <div style="margin-top: 20px;">
            <label>
                <input type="checkbox" id="auto-scroll" checked> Auto-scroll
            </label>
        </div>
        
        <div id="logs-container" style="margin-top: 20px; max-height: 600px; overflow-y: auto; background: #000; color: #0f0; padding: 15px; border-radius: 5px; font-family: monospace; font-size: 12px;">
            <div>Esperando logs...</div>
        </div>
        
        <h2>📝 Instrucciones</h2>
        <ol>
            <li><strong>Iniciar Monitoreo:</strong> Comienza a mostrar logs en tiempo real</li>
            <li><strong>Detener Monitoreo:</strong> Detiene el monitoreo</li>
            <li><strong>Limpiar Pantalla:</strong> Limpia la pantalla de logs</li>
            <li><strong>Auto-scroll:</strong> Mantiene el scroll automático</li>
        </ol>
        
        <h2>🔍 Cómo Usar</h2>
        <ol>
            <li>Haz clic en "Iniciar Monitoreo"</li>
            <li>Ve a tu página con el shortcode [wscp_pro]</li>
            <li>Intenta descargar un PDF</li>
            <li>Observa los logs que aparecen aquí</li>
        </ol>
    </div>
    
    <script>
    let logInterval;
    let isMonitoring = false;
    
    function startLogs() {
        if (isMonitoring) return;
        
        isMonitoring = true;
        document.querySelector('button[onclick="startLogs()"]').textContent = '⏸️ Monitoreando...';
        document.querySelector('button[onclick="startLogs()"]').disabled = true;
        
        // Limpiar pantalla
        clearDisplay();
        
        // Iniciar monitoreo
        logInterval = setInterval(function() {
            loadRecentLogs();
        }, 2000); // Cada 2 segundos
        
        // Cargar logs inmediatamente
        loadRecentLogs();
    }
    
    function stopLogs() {
        if (!isMonitoring) return;
        
        isMonitoring = false;
        clearInterval(logInterval);
        document.querySelector('button[onclick="startLogs()"]').textContent = '▶️ Iniciar Monitoreo';
        document.querySelector('button[onclick="startLogs()"]').disabled = false;
        
        addLogMessage('⏹️ Monitoreo detenido');
    }
    
    function clearDisplay() {
        document.getElementById('logs-container').innerHTML = '';
    }
    
    function loadRecentLogs() {
        jQuery.post(ajaxurl, {
            action: 'get_recent_logs'
        }, function(response) {
            if (response.success) {
                // Mostrar logs de WSCP
                if (response.data.wscp && response.data.wscp.length > 0) {
                    response.data.wscp.forEach(function(log) {
                        if (log.trim()) {
                            addLogMessage(log, 'wscp');
                        }
                    });
                }
                
                // Mostrar logs de PHP si hay errores
                if (response.data.php && response.data.php.length > 0) {
                    response.data.php.forEach(function(log) {
                        if (log.trim() && (log.includes('Error') || log.includes('Warning') || log.includes('Fatal'))) {
                            addLogMessage(log, 'php');
                        }
                    });
                }
                
                // Auto-scroll
                if (document.getElementById('auto-scroll').checked) {
                    const container = document.getElementById('logs-container');
                    container.scrollTop = container.scrollHeight;
                }
            }
        }).fail(function(xhr, status, error) {
            addLogMessage('❌ Error al cargar logs: ' + error, 'error');
        });
    }
    
    function addLogMessage(message, type = 'info') {
        const container = document.getElementById('logs-container');
        const timestamp = new Date().toLocaleTimeString();
        
        let color = '#0f0'; // Verde por defecto
        if (type === 'error') color = '#f00';
        if (type === 'php') color = '#ff0';
        if (type === 'wscp') color = '#0ff';
        
        const logEntry = document.createElement('div');
        logEntry.style.color = color;
        logEntry.style.marginBottom = '2px';
        logEntry.innerHTML = `[${timestamp}] ${message}`;
        
        container.appendChild(logEntry);
        
        // Limitar a 100 líneas
        while (container.children.length > 100) {
            container.removeChild(container.firstChild);
        }
    }
    
    // Detener monitoreo al cerrar la página
    window.addEventListener('beforeunload', function() {
        if (isMonitoring) {
            stopLogs();
        }
    });
    </script>
    <?php
}
?>
