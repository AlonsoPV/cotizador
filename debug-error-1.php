<?php
/**
 * Script de debug específico para el error -1 en la descarga de PDF
 * Agregar este código a functions.php temporalmente para debugging
 */

// Agregar este código a functions.php de tu tema temporalmente
add_action('wp_ajax_debug_pdf_error', 'debug_pdf_error');
add_action('wp_ajax_nopriv_debug_pdf_error', 'debug_pdf_error');

function debug_pdf_error() {
    // Log detallado
    error_log('=== DEBUG PDF ERROR -1 ===');
    error_log('POST data: ' . print_r($_POST, true));
    error_log('GET data: ' . print_r($_GET, true));
    error_log('Server: ' . print_r($_SERVER, true));
    error_log('User logged in: ' . (is_user_logged_in() ? 'yes' : 'no'));
    error_log('Current user ID: ' . get_current_user_id());
    error_log('Request method: ' . $_SERVER['REQUEST_METHOD']);
    error_log('User agent: ' . $_SERVER['HTTP_USER_AGENT']);
    
    // Verificar si la función existe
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
    
    if (has_action('wp_ajax_nopriv_wscp_generate_pdf')) {
        error_log('✅ Hook wp_ajax_nopriv_wscp_generate_pdf registrado');
    } else {
        error_log('❌ Hook wp_ajax_nopriv_wscp_generate_pdf NO registrado');
    }
    
    // Verificar autoloader
    $plugin_dir = plugin_dir_path(__FILE__);
    $autoload_path = $plugin_dir . 'vendor/autoload.php';
    
    if (file_exists($autoload_path)) {
        error_log('✅ Autoloader existe en: ' . $autoload_path);
        
        if (class_exists('Dompdf\Dompdf')) {
            error_log('✅ Clase Dompdf disponible');
        } else {
            error_log('❌ Clase Dompdf NO disponible');
        }
    } else {
        error_log('❌ Autoloader NO existe en: ' . $autoload_path);
    }
    
    // Verificar memoria y tiempo
    error_log('Memory limit: ' . ini_get('memory_limit'));
    error_log('Max execution time: ' . ini_get('max_execution_time'));
    error_log('Current memory usage: ' . memory_get_usage(true));
    
    // Verificar errores PHP
    $errors = error_get_last();
    if ($errors) {
        error_log('Último error PHP: ' . print_r($errors, true));
    }
    
    error_log('=== FIN DEBUG PDF ERROR -1 ===');
    
    wp_send_json_success('Debug completado. Revisa los logs del servidor.');
}

// Función para probar la generación de PDF directamente
add_action('wp_ajax_test_pdf_generation', 'test_pdf_generation');
add_action('wp_ajax_nopriv_test_pdf_generation', 'test_pdf_generation');

function test_pdf_generation() {
    error_log('=== TEST PDF GENERATION ===');
    
    try {
        // Datos de prueba
        $test_data = [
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
        ];
        
        // Simular POST data
        $_POST['action'] = 'wscp_generate_pdf';
        $_POST['nonce'] = wp_create_nonce('wscp_pro_nonce');
        $_POST['quote_data'] = json_encode($test_data);
        
        // Llamar a la función
        if (function_exists('wscp_ajax_generate_pdf')) {
            error_log('Llamando a wscp_ajax_generate_pdf...');
            wscp_ajax_generate_pdf();
        } else {
            error_log('❌ Función wscp_ajax_generate_pdf no existe');
            wp_send_json_error('Función no existe');
        }
        
    } catch (Exception $e) {
        error_log('Error en test_pdf_generation: ' . $e->getMessage());
        wp_send_json_error('Error: ' . $e->getMessage());
    }
}

// Función para mostrar información de debug en el admin
add_action('admin_menu', 'add_debug_menu');

function add_debug_menu() {
    add_management_page(
        'Debug PDF Error -1',
        'Debug PDF Error',
        'manage_options',
        'debug-pdf-error',
        'debug_pdf_menu_page'
    );
}

function debug_pdf_menu_page() {
    ?>
    <div class="wrap">
        <h1>Debug PDF Error -1</h1>
        
        <h2>Información del Sistema</h2>
        <table class="widefat">
            <tr><td><strong>PHP Version:</strong></td><td><?php echo PHP_VERSION; ?></td></tr>
            <tr><td><strong>WordPress Version:</strong></td><td><?php echo get_bloginfo('version'); ?></td></tr>
            <tr><td><strong>Memory Limit:</strong></td><td><?php echo ini_get('memory_limit'); ?></td></tr>
            <tr><td><strong>Max Execution Time:</strong></td><td><?php echo ini_get('max_execution_time'); ?></td></tr>
            <tr><td><strong>Current Memory Usage:</strong></td><td><?php echo size_format(memory_get_usage(true)); ?></td></tr>
        </table>
        
        <h2>Verificación del Plugin</h2>
        <table class="widefat">
            <tr><td><strong>Función wscp_ajax_generate_pdf:</strong></td><td><?php echo function_exists('wscp_ajax_generate_pdf') ? '✅ Existe' : '❌ No existe'; ?></td></tr>
            <tr><td><strong>Hook wp_ajax_wscp_generate_pdf:</strong></td><td><?php echo has_action('wp_ajax_wscp_generate_pdf') ? '✅ Registrado' : '❌ No registrado'; ?></td></tr>
            <tr><td><strong>Hook wp_ajax_nopriv_wscp_generate_pdf:</strong></td><td><?php echo has_action('wp_ajax_nopriv_wscp_generate_pdf') ? '✅ Registrado' : '❌ No registrado'; ?></td></tr>
        </table>
        
        <h2>Verificación de Dompdf</h2>
        <table class="widefat">
            <tr><td><strong>Autoloader:</strong></td><td><?php echo file_exists(plugin_dir_path(__FILE__) . 'vendor/autoload.php') ? '✅ Existe' : '❌ No existe'; ?></td></tr>
            <tr><td><strong>Clase Dompdf:</strong></td><td><?php echo class_exists('Dompdf\Dompdf') ? '✅ Disponible' : '❌ No disponible'; ?></td></tr>
        </table>
        
        <h2>Acciones de Debug</h2>
        <button onclick="runDebug()" class="button button-primary">Ejecutar Debug</button>
        <button onclick="testPDF()" class="button button-secondary">Probar PDF</button>
        
        <div id="debug-results"></div>
    </div>
    
    <script>
    function runDebug() {
        jQuery.post(ajaxurl, {
            action: 'debug_pdf_error'
        }, function(response) {
            document.getElementById('debug-results').innerHTML = '<div class="notice notice-success"><p>Debug ejecutado. Revisa los logs del servidor.</p></div>';
        });
    }
    
    function testPDF() {
        jQuery.post(ajaxurl, {
            action: 'test_pdf_generation'
        }, function(response) {
            document.getElementById('debug-results').innerHTML = '<div class="notice notice-info"><p>Test de PDF ejecutado. Revisa los logs del servidor.</p></div>';
        });
    }
    </script>
    <?php
}
?>
