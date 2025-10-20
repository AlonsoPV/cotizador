<?php
// Código de debug detallado para el error -1
// Agregar al final de functions.php

add_action('wp_ajax_debug_error_1_detallado', 'debug_error_1_detallado');
add_action('wp_ajax_nopriv_debug_error_1_detallado', 'debug_error_1_detallado');

function debug_error_1_detallado() {
    error_log('=== DEBUG ERROR -1 DETALLADO ===');
    
    // 1. Verificar que la función se está llamando
    error_log('1. Función debug_error_1_detallado ejecutándose');
    
    // 2. Verificar POST data
    error_log('2. POST data: ' . print_r($_POST, true));
    error_log('2. GET data: ' . print_r($_GET, true));
    
    // 3. Verificar que la función wscp_ajax_generate_pdf existe y es callable
    if (function_exists('wscp_ajax_generate_pdf')) {
        error_log('3. ✅ Función wscp_ajax_generate_pdf existe');
        
        if (is_callable('wscp_ajax_generate_pdf')) {
            error_log('3. ✅ Función wscp_ajax_generate_pdf es callable');
        } else {
            error_log('3. ❌ Función wscp_ajax_generate_pdf NO es callable');
        }
    } else {
        error_log('3. ❌ Función wscp_ajax_generate_pdf NO existe');
    }
    
    // 4. Verificar hooks específicos
    global $wp_filter;
    if (isset($wp_filter['wp_ajax_wscp_generate_pdf'])) {
        error_log('4. ✅ Hook wp_ajax_wscp_generate_pdf registrado');
        error_log('4. Callbacks registrados: ' . print_r($wp_filter['wp_ajax_wscp_generate_pdf']->callbacks, true));
    } else {
        error_log('4. ❌ Hook wp_ajax_wscp_generate_pdf NO registrado');
    }
    
    // 5. Verificar si hay errores PHP
    $errors = error_get_last();
    if ($errors) {
        error_log('5. Último error PHP: ' . print_r($errors, true));
    } else {
        error_log('5. No hay errores PHP recientes');
    }
    
    // 6. Verificar memoria y tiempo
    error_log('6. Memory limit: ' . ini_get('memory_limit'));
    error_log('6. Max execution time: ' . ini_get('max_execution_time'));
    error_log('6. Current memory usage: ' . memory_get_usage(true));
    error_log('6. Peak memory usage: ' . memory_get_peak_usage(true));
    
    // 7. Verificar que no hay output previo
    if (ob_get_level() > 0) {
        error_log('7. ⚠️ Output buffer activo, nivel: ' . ob_get_level());
    } else {
        error_log('7. ✅ No hay output buffer activo');
    }
    
    // 8. Probar llamar directamente a la función
    error_log('8. Probando llamada directa a wscp_ajax_generate_pdf...');
    
    // Simular datos de POST
    $original_post = $_POST;
    $_POST = [
        'action' => 'wscp_generate_pdf',
        'nonce' => wp_create_nonce('wscp_pro_nonce'),
        'quote_data' => json_encode([
            'items' => [
                'direct' => [
                    [
                        'concept' => 'Producto de prueba',
                        'units' => 1,
                        'unit_cost' => 1000,
                        'unit' => 'pza'
                    ]
                ]
            ],
            'params' => [
                'currency' => 'MXN',
                'admin_pct' => 10,
                'util_pct' => 20,
                'tax_rate' => 16
            ],
            'parameters' => [
                'company_name' => 'Empresa de Prueba',
                'company_email' => 'test@empresa.com',
                'client' => 'Cliente de Prueba'
            ]
        ])
    ];
    
    try {
        // Capturar cualquier output
        ob_start();
        
        // Llamar a la función
        if (function_exists('wscp_ajax_generate_pdf')) {
            wscp_ajax_generate_pdf();
            error_log('8. ✅ Función ejecutada sin errores fatales');
        } else {
            error_log('8. ❌ Función no existe');
        }
        
        $output = ob_get_clean();
        if (!empty($output)) {
            error_log('8. Output capturado: ' . $output);
        }
        
    } catch (Exception $e) {
        error_log('8. ❌ Excepción al llamar función: ' . $e->getMessage());
        ob_end_clean();
    } catch (Error $e) {
        error_log('8. ❌ Error fatal al llamar función: ' . $e->getMessage());
        ob_end_clean();
    }
    
    // Restaurar POST original
    $_POST = $original_post;
    
    error_log('=== FIN DEBUG ERROR -1 DETALLADO ===');
    
    wp_send_json_success('Debug detallado completado. Revisa los logs del servidor.');
}

// Agregar menú de debug detallado
add_action('admin_menu', 'add_debug_detallado_menu');

function add_debug_detallado_menu() {
    add_management_page(
        'Debug Error -1 Detallado',
        'Debug Error -1 Detallado',
        'manage_options',
        'debug-error-1-detallado',
        'debug_detallado_menu_page'
    );
}

function debug_detallado_menu_page() {
    ?>
    <div class="wrap">
        <h1>🔍 Debug Error -1 Detallado</h1>
        
        <div class="notice notice-warning">
            <p><strong>⚠️ Este debug ejecutará pruebas más profundas para encontrar la causa del error -1.</strong></p>
        </div>
        
        <h2>📊 Información del Sistema</h2>
        <table class="widefat">
            <tr><td><strong>PHP Version:</strong></td><td><?php echo PHP_VERSION; ?></td></tr>
            <tr><td><strong>WordPress Version:</strong></td><td><?php echo get_bloginfo('version'); ?></td></tr>
            <tr><td><strong>Memory Limit:</strong></td><td><?php echo ini_get('memory_limit'); ?></td></tr>
            <tr><td><strong>Max Execution Time:</strong></td><td><?php echo ini_get('max_execution_time'); ?></td></tr>
            <tr><td><strong>Current Memory Usage:</strong></td><td><?php echo size_format(memory_get_usage(true)); ?></td></tr>
            <tr><td><strong>Peak Memory Usage:</strong></td><td><?php echo size_format(memory_get_peak_usage(true)); ?></td></tr>
        </table>
        
        <h2>🔧 Verificación de la Función</h2>
        <table class="widefat">
            <tr><td><strong>Función existe:</strong></td><td><?php echo function_exists('wscp_ajax_generate_pdf') ? '✅ Sí' : '❌ No'; ?></td></tr>
            <tr><td><strong>Función es callable:</strong></td><td><?php echo is_callable('wscp_ajax_generate_pdf') ? '✅ Sí' : '❌ No'; ?></td></tr>
            <tr><td><strong>Hook registrado:</strong></td><td><?php echo has_action('wp_ajax_wscp_generate_pdf') ? '✅ Sí' : '❌ No'; ?></td></tr>
        </table>
        
        <h2>🚀 Acciones de Debug</h2>
        <button onclick="runDebugDetallado()" class="button button-primary">🔍 Ejecutar Debug Detallado</button>
        <button onclick="testFunctionDirect()" class="button button-secondary">🧪 Probar Función Directa</button>
        <button onclick="checkHooks()" class="button button-secondary">🔗 Verificar Hooks</button>
        
        <div id="debug-detallado-results" style="margin-top: 20px;"></div>
        
        <h2>📝 Instrucciones</h2>
        <ol>
            <li><strong>Ejecutar Debug Detallado:</strong> Ejecuta todas las verificaciones</li>
            <li><strong>Probar Función Directa:</strong> Llama directamente a la función</li>
            <li><strong>Verificar Hooks:</strong> Muestra información sobre los hooks registrados</li>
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
    function runDebugDetallado() {
        showResult('Ejecutando debug detallado...', 'info');
        
        jQuery.post(ajaxurl, {
            action: 'debug_error_1_detallado'
        }, function(response) {
            if (response.success) {
                showResult('✅ Debug detallado completado. Revisa los logs del servidor para más detalles.', 'success');
            } else {
                showResult('❌ Error en debug detallado: ' + response.data, 'error');
            }
        }).fail(function(xhr, status, error) {
            showResult('❌ Error AJAX: ' + error + ' (Status: ' + xhr.status + ')', 'error');
        });
    }
    
    function testFunctionDirect() {
        showResult('Probando función directa...', 'info');
        
        // Simular datos de prueba
        const testData = {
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
        };
        
        jQuery.post(ajaxurl, testData, function(response) {
            showResult('✅ Función directa ejecutada. Respuesta: ' + JSON.stringify(response), 'success');
        }).fail(function(xhr, status, error) {
            showResult('❌ Error en función directa: ' + error + ' (Status: ' + xhr.status + ')', 'error');
        });
    }
    
    function checkHooks() {
        showResult('📋 Información sobre hooks:<br>' +
                  '• wp_ajax_wscp_generate_pdf: <?php echo has_action('wp_ajax_wscp_generate_pdf') ? 'Registrado' : 'No registrado'; ?><br>' +
                  '• wp_ajax_nopriv_wscp_generate_pdf: <?php echo has_action('wp_ajax_nopriv_wscp_generate_pdf') ? 'Registrado' : 'No registrado'; ?><br><br>' +
                  'Revisa los logs del servidor para más detalles.', 'info');
    }
    
    function showResult(message, type) {
        const element = document.getElementById('debug-detallado-results');
        const className = type === 'success' ? 'notice-success' : 
                         type === 'error' ? 'notice-error' : 'notice-info';
        element.innerHTML = '<div class="notice ' + className + '"><p>' + message + '</p></div>';
    }
    </script>
    <?php
}
?>
