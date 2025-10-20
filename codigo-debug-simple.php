<?php
// Código de debug simplificado - Agregar al final de functions.php
// ELIMINAR DESPUÉS DE USAR

// Agregar menú de debug
add_action('admin_menu', 'add_debug_menu_simple');

function add_debug_menu_simple() {
    add_management_page(
        'Debug PDF Error -1',
        'Debug PDF Error',
        'manage_options',
        'debug-pdf-error',
        'debug_pdf_menu_page_simple'
    );
}

function debug_pdf_menu_page_simple() {
    ?>
    <div class="wrap">
        <h1>🔍 Debug PDF Error -1</h1>
        
        <div class="notice notice-info">
            <p><strong>📋 Esta página te ayuda a diagnosticar el error -1 en la descarga de PDF.</strong></p>
        </div>
        
        <h2>📊 Información del Sistema</h2>
        <table class="widefat">
            <tr><td><strong>PHP Version:</strong></td><td><?php echo PHP_VERSION; ?></td></tr>
            <tr><td><strong>WordPress Version:</strong></td><td><?php echo get_bloginfo('version'); ?></td></tr>
            <tr><td><strong>Memory Limit:</strong></td><td><?php echo ini_get('memory_limit'); ?></td></tr>
            <tr><td><strong>Max Execution Time:</strong></td><td><?php echo ini_get('max_execution_time'); ?></td></tr>
            <tr><td><strong>Current Memory Usage:</strong></td><td><?php echo size_format(memory_get_usage(true)); ?></td></tr>
        </table>
        
        <h2>🔧 Verificación del Plugin</h2>
        <table class="widefat">
            <tr><td><strong>Función wscp_ajax_generate_pdf:</strong></td><td><?php echo function_exists('wscp_ajax_generate_pdf') ? '✅ Existe' : '❌ No existe'; ?></td></tr>
            <tr><td><strong>Hook wp_ajax_wscp_generate_pdf:</strong></td><td><?php echo has_action('wp_ajax_wscp_generate_pdf') ? '✅ Registrado' : '❌ No registrado'; ?></td></tr>
            <tr><td><strong>Hook wp_ajax_nopriv_wscp_generate_pdf:</strong></td><td><?php echo has_action('wp_ajax_nopriv_wscp_generate_pdf') ? '✅ Registrado' : '❌ No registrado'; ?></td></tr>
        </table>
        
        <h2>📦 Verificación de Dompdf</h2>
        <table class="widefat">
            <tr><td><strong>Autoloader:</strong></td><td><?php echo file_exists(plugin_dir_path(__FILE__) . 'vendor/autoload.php') ? '✅ Existe' : '❌ No existe'; ?></td></tr>
            <tr><td><strong>Clase Dompdf:</strong></td><td><?php echo class_exists('Dompdf\Dompdf') ? '✅ Disponible' : '❌ No disponible'; ?></td></tr>
        </table>
        
        <h2>🚀 Acciones de Debug</h2>
        <p>Haz clic en los botones para ejecutar las pruebas:</p>
        
        <button onclick="runDebug()" class="button button-primary">🔍 Ejecutar Debug</button>
        <button onclick="testPDF()" class="button button-secondary">📄 Probar PDF</button>
        <button onclick="checkLogs()" class="button button-secondary">📋 Verificar Logs</button>
        
        <div id="debug-results" style="margin-top: 20px;"></div>
        
        <h2>📝 Instrucciones</h2>
        <ol>
            <li><strong>Ejecutar Debug:</strong> Genera logs detallados en el servidor</li>
            <li><strong>Probar PDF:</strong> Intenta generar un PDF de prueba</li>
            <li><strong>Verificar Logs:</strong> Muestra información sobre los logs del servidor</li>
        </ol>
        
        <h2>🔍 Logs a Revisar</h2>
        <p>Después de ejecutar las pruebas, revisa estos archivos de log:</p>
        <ul>
            <li><strong>WordPress:</strong> <code>wp-content/debug.log</code></li>
            <li><strong>Servidor:</strong> <code>/var/log/apache2/error.log</code> o <code>/var/log/nginx/error.log</code></li>
            <li><strong>PHP:</strong> <code>error_log</code></li>
        </ul>
    </div>
    
    <script>
    function runDebug() {
        showResult('Ejecutando debug...', 'info');
        
        jQuery.post(ajaxurl, {
            action: 'debug_pdf_error'
        }, function(response) {
            if (response.success) {
                showResult('✅ Debug ejecutado. Revisa los logs del servidor para más detalles.', 'success');
            } else {
                showResult('❌ Error en debug: ' + response.data, 'error');
            }
        }).fail(function(xhr, status, error) {
            showResult('❌ Error AJAX: ' + error + ' (Status: ' + xhr.status + ')', 'error');
        });
    }
    
    function testPDF() {
        showResult('Probando generación de PDF...', 'info');
        
        jQuery.post(ajaxurl, {
            action: 'wscp_generate_pdf',
            nonce: '<?php echo wp_create_nonce('wscp_pro_nonce'); ?>',
            quote_data: JSON.stringify({
                items: {
                    direct: [
                        {
                            concept: 'Producto de prueba',
                            units: 1,
                            unit_cost: 1000,
                            unit: 'pza'
                        }
                    ]
                },
                params: {
                    currency: 'MXN',
                    admin_pct: 10,
                    util_pct: 20,
                    tax_rate: 16
                },
                parameters: {
                    company_name: 'Empresa de Prueba',
                    company_email: 'test@empresa.com',
                    client: 'Cliente de Prueba'
                }
            })
        }, function(response) {
            if (response.success) {
                showResult('✅ PDF generado correctamente.', 'success');
            } else {
                showResult('❌ Error al generar PDF: ' + response.data, 'error');
            }
        }).fail(function(xhr, status, error) {
            showResult('❌ Error AJAX: ' + error + ' (Status: ' + xhr.status + ')', 'error');
        });
    }
    
    function checkLogs() {
        showResult('📋 Información sobre logs del servidor:<br>' +
                  '• WordPress: wp-content/debug.log<br>' +
                  '• Servidor: /var/log/apache2/error.log<br>' +
                  '• PHP: error_log<br><br>' +
                  'Busca mensajes que empiecen con "WSCP PDF:"', 'info');
    }
    
    function showResult(message, type) {
        const element = document.getElementById('debug-results');
        const className = type === 'success' ? 'notice-success' : 
                         type === 'error' ? 'notice-error' : 'notice-info';
        element.innerHTML = '<div class="notice ' + className + '"><p>' + message + '</p></div>';
    }
    </script>
    <?php
}

// Función de debug
add_action('wp_ajax_debug_pdf_error', 'debug_pdf_error_simple');
add_action('wp_ajax_nopriv_debug_pdf_error', 'debug_pdf_error_simple');

function debug_pdf_error_simple() {
    error_log('=== DEBUG PDF ERROR -1 ===');
    error_log('POST data: ' . print_r($_POST, true));
    error_log('User logged in: ' . (is_user_logged_in() ? 'yes' : 'no'));
    error_log('Current user ID: ' . get_current_user_id());
    
    // Verificar función
    if (function_exists('wscp_ajax_generate_pdf')) {
        error_log('✅ Función wscp_ajax_generate_pdf existe');
    } else {
        error_log('❌ Función wscp_ajax_generate_pdf NO existe');
    }
    
    // Verificar hooks
    if (has_action('wp_ajax_wscp_generate_pdf')) {
        error_log('✅ Hook wp_ajax_wscp_generate_pdf registrado');
    } else {
        error_log('❌ Hook wp_ajax_wscp_generate_pdf NO registrado');
    }
    
    // Verificar Dompdf
    if (class_exists('Dompdf\Dompdf')) {
        error_log('✅ Clase Dompdf disponible');
    } else {
        error_log('❌ Clase Dompdf NO disponible');
    }
    
    error_log('=== FIN DEBUG PDF ERROR -1 ===');
    
    wp_send_json_success('Debug completado. Revisa los logs del servidor.');
}
?>
