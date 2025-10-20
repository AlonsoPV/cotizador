<?php
// Función de prueba simplificada para identificar el problema del error -1
// Agregar al final de functions.php

add_action('wp_ajax_test_pdf_simple', 'test_pdf_simple');
add_action('wp_ajax_nopriv_test_pdf_simple', 'test_pdf_simple');

function test_pdf_simple() {
    error_log('=== TEST PDF SIMPLE ===');
    
    try {
        // Log básico
        error_log('Test PDF Simple: Iniciando...');
        error_log('Test PDF Simple: POST data: ' . print_r($_POST, true));
        
        // Verificar nonce
        $nonce = $_POST['nonce'] ?? '';
        if (!wp_verify_nonce($nonce, 'wscp_pro_nonce')) {
            error_log('Test PDF Simple: Nonce inválido');
            wp_send_json_error('Nonce inválido');
            return;
        }
        
        error_log('Test PDF Simple: Nonce verificado');
        
        // Verificar Dompdf
        if (class_exists('Dompdf\Dompdf')) {
            error_log('Test PDF Simple: Dompdf disponible');
            
            // Crear HTML simple
            $html = '<html><body><h1>Test PDF</h1><p>Este es un test simple.</p></body></html>';
            
            // Generar PDF
            $dompdf = new \Dompdf\Dompdf();
            $dompdf->loadHtml($html);
            $dompdf->setPaper('A4', 'portrait');
            $dompdf->render();
            
            $pdf_content = $dompdf->output();
            error_log('Test PDF Simple: PDF generado, tamaño: ' . strlen($pdf_content) . ' bytes');
            
            // Limpiar output
            if (ob_get_level()) {
                ob_end_clean();
            }
            
            // Enviar PDF
            header('Content-Type: application/pdf');
            header('Content-Disposition: attachment; filename="test-simple.pdf"');
            header('Content-Length: ' . strlen($pdf_content));
            
            echo $pdf_content;
            exit;
            
        } else {
            error_log('Test PDF Simple: Dompdf no disponible');
            wp_send_json_error('Dompdf no disponible');
            return;
        }
        
    } catch (Exception $e) {
        error_log('Test PDF Simple: Excepción: ' . $e->getMessage());
        wp_send_json_error('Error: ' . $e->getMessage());
        return;
    } catch (Error $e) {
        error_log('Test PDF Simple: Error fatal: ' . $e->getMessage());
        wp_send_json_error('Error fatal: ' . $e->getMessage());
        return;
    }
}

// Agregar menú de test simple
add_action('admin_menu', 'add_test_simple_menu');

function add_test_simple_menu() {
    add_management_page(
        'Test PDF Simple',
        'Test PDF Simple',
        'manage_options',
        'test-pdf-simple',
        'test_simple_menu_page'
    );
}

function test_simple_menu_page() {
    ?>
    <div class="wrap">
        <h1>🧪 Test PDF Simple</h1>
        
        <div class="notice notice-info">
            <p><strong>📋 Esta página prueba la generación de PDF de forma simplificada.</strong></p>
        </div>
        
        <h2>📊 Estado del Sistema</h2>
        <table class="widefat">
            <tr><td><strong>PHP Version:</strong></td><td><?php echo PHP_VERSION; ?></td></tr>
            <tr><td><strong>WordPress Version:</strong></td><td><?php echo get_bloginfo('version'); ?></td></tr>
            <tr><td><strong>Dompdf disponible:</strong></td><td><?php echo class_exists('Dompdf\Dompdf') ? '✅ Sí' : '❌ No'; ?></td></tr>
            <tr><td><strong>Función test_pdf_simple:</strong></td><td><?php echo function_exists('test_pdf_simple') ? '✅ Existe' : '❌ No existe'; ?></td></tr>
        </table>
        
        <h2>🚀 Acciones de Prueba</h2>
        <button onclick="testSimplePDF()" class="button button-primary">🧪 Probar PDF Simple</button>
        <button onclick="testSimpleAJAX()" class="button button-secondary">🔗 Probar AJAX Simple</button>
        
        <div id="test-simple-results" style="margin-top: 20px;"></div>
        
        <h2>📝 Instrucciones</h2>
        <ol>
            <li><strong>Probar PDF Simple:</strong> Genera un PDF de prueba básico</li>
            <li><strong>Probar AJAX Simple:</strong> Ejecuta la función via AJAX</li>
        </ol>
        
        <h2>🔍 Logs a Revisar</h2>
        <p>Busca estos mensajes en los logs:</p>
        <ul>
            <li><code>=== TEST PDF SIMPLE ===</code></li>
            <li><code>Test PDF Simple: Iniciando...</code></li>
            <li><code>Test PDF Simple: Dompdf disponible</code></li>
            <li><code>Test PDF Simple: PDF generado</code></li>
        </ul>
    </div>
    
    <script>
    function testSimplePDF() {
        showResult('Probando PDF simple...', 'info');
        
        // Crear un enlace de descarga directa
        const link = document.createElement('a');
        link.href = ajaxurl + '?action=test_pdf_simple&nonce=<?php echo wp_create_nonce('wscp_pro_nonce'); ?>';
        link.download = 'test-simple.pdf';
        link.click();
        
        showResult('✅ Enlace de descarga creado. Revisa los logs del servidor.', 'success');
    }
    
    function testSimpleAJAX() {
        showResult('Probando AJAX simple...', 'info');
        
        jQuery.post(ajaxurl, {
            action: 'test_pdf_simple',
            nonce: '<?php echo wp_create_nonce('wscp_pro_nonce'); ?>'
        }, function(response) {
            if (response.success) {
                showResult('✅ AJAX simple ejecutado correctamente.', 'success');
            } else {
                showResult('❌ Error en AJAX simple: ' + response.data, 'error');
            }
        }).fail(function(xhr, status, error) {
            showResult('❌ Error AJAX: ' + error + ' (Status: ' + xhr.status + ')', 'error');
        });
    }
    
    function showResult(message, type) {
        const element = document.getElementById('test-simple-results');
        const className = type === 'success' ? 'notice-success' : 
                         type === 'error' ? 'notice-error' : 'notice-info';
        element.innerHTML = '<div class="notice ' + className + '"><p>' + message + '</p></div>';
    }
    </script>
    <?php
}
?>
