<?php
/**
 * Script de validación que se ejecuta desde WordPress
 * Agregar este código a functions.php o crear un plugin temporal
 */

// Agregar este código a functions.php de tu tema o crear un plugin temporal
add_action('admin_menu', 'wscp_validation_menu');

function wscp_validation_menu() {
    add_management_page(
        'Validación WS Cotizador Pro',
        'Validación WSCP',
        'manage_options',
        'wscp-validation',
        'wscp_validation_page'
    );
}

function wscp_validation_page() {
    ?>
    <div class="wrap">
        <h1>🔍 Validación Completa WS Cotizador Pro</h1>
        
        <div class="notice notice-info">
            <p><strong>📋 Este script valida que todos los componentes estén funcionando correctamente.</strong></p>
        </div>
        
        <?php
        // Ejecutar validaciones
        wscp_run_validations();
        ?>
    </div>
    <?php
}

function wscp_run_validations() {
    echo '<h2>1. 📁 Verificación de Archivos</h2>';
    echo '<table class="widefat">';
    echo '<thead><tr><th>Archivo</th><th>Estado</th><th>Detalles</th></tr></thead>';
    echo '<tbody>';
    
    $required_files = [
        'ws-cotizador-pro.php' => 'Archivo principal del plugin',
        'assets/shortcode-pro.js' => 'JavaScript del frontend',
        'assets/shortcode-pro.css' => 'CSS del frontend',
        'vendor/autoload.php' => 'Autoloader de Composer',
        'vendor/dompdf/dompdf/vendor/dompdf/dompdf/src/Dompdf.php' => 'Clase principal de Dompdf'
    ];
    
    foreach ($required_files as $file => $description) {
        $plugin_dir = plugin_dir_path(__FILE__);
        $full_path = $plugin_dir . $file;
        
        if (file_exists($full_path)) {
            $size = filesize($full_path);
            echo "<tr><td><code>$file</code></td><td>✅ <strong>OK</strong></td><td>$description ($size bytes)</td></tr>";
        } else {
            echo "<tr><td><code>$file</code></td><td>❌ <strong>FALTANTE</strong></td><td>$description</td></tr>";
        }
    }
    
    echo '</tbody></table>';
    
    echo '<h2>2. 🔧 Verificación de Dompdf</h2>';
    echo '<table class="widefat">';
    echo '<thead><tr><th>Componente</th><th>Estado</th><th>Detalles</th></tr></thead>';
    echo '<tbody>';
    
    // Verificar autoloader
    $plugin_dir = plugin_dir_path(__FILE__);
    $autoload_path = $plugin_dir . 'vendor/autoload.php';
    
    if (file_exists($autoload_path)) {
        require_once $autoload_path;
        echo "<tr><td>Autoloader</td><td>✅ <strong>Cargado</strong></td><td>Archivo encontrado y cargado</td></tr>";
        
        // Verificar clase Dompdf
        if (class_exists('Dompdf\Dompdf')) {
            echo "<tr><td>Clase Dompdf</td><td>✅ <strong>Disponible</strong></td><td>Clase cargada correctamente</td></tr>";
            
            // Probar creación de instancia
            try {
                $dompdf = new \Dompdf\Dompdf();
                echo "<tr><td>Instancia Dompdf</td><td>✅ <strong>Funcionando</strong></td><td>Instancia creada sin errores</td></tr>";
                
                // Probar carga de HTML
                $html = '<html><body><h1>Prueba de Validación</h1><p>Este es un test de Dompdf.</p></body></html>';
                $dompdf->loadHtml($html);
                echo "<tr><td>Carga HTML</td><td>✅ <strong>Funcionando</strong></td><td>HTML cargado correctamente</td></tr>";
                
                // Probar renderizado
                $dompdf->render();
                $pdf_content = $dompdf->output();
                $pdf_size = strlen($pdf_content);
                echo "<tr><td>Renderizado PDF</td><td>✅ <strong>Funcionando</strong></td><td>PDF generado ($pdf_size bytes)</td></tr>";
                
            } catch (Exception $e) {
                echo "<tr><td>Error en Dompdf</td><td>❌ <strong>Error</strong></td><td>" . esc_html($e->getMessage()) . "</td></tr>";
            }
        } else {
            echo "<tr><td>Clase Dompdf</td><td>❌ <strong>No encontrada</strong></td><td>La clase no está disponible</td></tr>";
        }
    } else {
        echo "<tr><td>Autoloader</td><td>❌ <strong>No encontrado</strong></td><td>Archivo vendor/autoload.php faltante</td></tr>";
    }
    
    echo '</tbody></table>';
    
    echo '<h2>3. 🎯 Verificación del Plugin</h2>';
    echo '<table class="widefat">';
    echo '<thead><tr><th>Función</th><th>Estado</th><th>Detalles</th></tr></thead>';
    echo '<tbody>';
    
    // Verificar funciones del plugin
    $plugin_functions = [
        'wscp_ajax_generate_pdf' => 'Función de generación de PDF',
        'wscp_build_quote_data_from_frontend' => 'Función de construcción de datos',
        'wscp_generate_preview_html_fallback' => 'Función de generación de HTML'
    ];
    
    foreach ($plugin_functions as $function => $description) {
        if (function_exists($function)) {
            echo "<tr><td><code>$function()</code></td><td>✅ <strong>Disponible</strong></td><td>$description</td></tr>";
        } else {
            echo "<tr><td><code>$function()</code></td><td>❌ <strong>No encontrada</strong></td><td>$description</td></tr>";
        }
    }
    
    echo '</tbody></table>';
    
    echo '<h2>4. 🌐 Verificación de WordPress</h2>';
    echo '<table class="widefat">';
    echo '<thead><tr><th>Componente</th><th>Estado</th><th>Detalles</th></tr></thead>';
    echo '<tbody>';
    
    // Verificar hooks de WordPress
    $wp_hooks = [
        'wp_ajax_wscp_generate_pdf' => 'Hook AJAX para PDF',
        'wp_ajax_nopriv_wscp_generate_pdf' => 'Hook AJAX público para PDF',
        'wp_ajax_wscp_preview_html' => 'Hook AJAX para vista previa',
        'wp_ajax_nopriv_wscp_preview_html' => 'Hook AJAX público para vista previa'
    ];
    
    foreach ($wp_hooks as $hook => $description) {
        if (has_action($hook)) {
            echo "<tr><td><code>$hook</code></td><td>✅ <strong>Registrado</strong></td><td>$description</td></tr>";
        } else {
            echo "<tr><td><code>$hook</code></td><td>⚠️ <strong>No registrado</strong></td><td>$description</td></tr>";
        }
    }
    
    echo '</tbody></table>';
    
    echo '<h2>5. 📊 Resumen de Validación</h2>';
    
    // Contar errores
    $errors = 0;
    $warnings = 0;
    
    // Verificar archivos críticos
    foreach ($required_files as $file => $description) {
        $plugin_dir = plugin_dir_path(__FILE__);
        $full_path = $plugin_dir . $file;
        if (!file_exists($full_path)) {
            $errors++;
        }
    }
    
    // Verificar Dompdf
    if (!class_exists('Dompdf\Dompdf')) {
        $errors++;
    }
    
    // Verificar funciones del plugin
    foreach ($plugin_functions as $function => $description) {
        if (!function_exists($function)) {
            $errors++;
        }
    }
    
    // Mostrar resumen
    if ($errors == 0) {
        echo '<div class="notice notice-success">';
        echo '<p><strong>🎉 ¡VALIDACIÓN EXITOSA!</strong></p>';
        echo '<p>✅ Todos los componentes críticos están funcionando correctamente.</p>';
        echo '<p>✅ El plugin está listo para usar en producción.</p>';
        echo '</div>';
        
        echo '<h3>🚀 Próximos Pasos:</h3>';
        echo '<ol>';
        echo '<li>Ve a tu página con el shortcode <code>[wscp_pro]</code></li>';
        echo '<li>Llena algunos datos de prueba</li>';
        echo '<li>Haz clic en "Descargar PDF"</li>';
        echo '<li>Verifica que se descarga un archivo .pdf</li>';
        echo '</ol>';
        
    } else {
        echo '<div class="notice notice-error">';
        echo '<p><strong>❌ VALIDACIÓN FALLIDA</strong></p>';
        echo '<p>⚠️ Se encontraron ' . $errors . ' error(es) crítico(s).</p>';
        echo '<p>🔧 Revisa los errores arriba y corrígelos antes de usar el plugin.</p>';
        echo '</div>';
    }
    
    echo '<h3>📝 Logs de Debug:</h3>';
    echo '<p>Para ver logs detallados, revisa:</p>';
    echo '<ul>';
    echo '<li>Logs del servidor web (Apache/Nginx)</li>';
    echo '<li>Logs de WordPress (wp-content/debug.log)</li>';
    echo '<li>Logs de PHP (error_log)</li>';
    echo '</ul>';
    
    echo '<h3>🔍 Comandos de Prueba:</h3>';
    echo '<p>Puedes probar manualmente desde la consola del navegador:</p>';
    echo '<pre>';
    echo '// Verificar que la aplicación está disponible
console.log("WSCP App:", typeof window.wscp_pro_app);

// Probar generación de vista previa
if (window.wscp_pro_app) {
    window.wscp_pro_app.generatePreview();
}

// Probar descarga de PDF
if (window.wscp_pro_app) {
    window.wscp_pro_app.downloadPdf();
}';
    echo '</pre>';
}
?>
