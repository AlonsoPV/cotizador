<?php
/**
 * Script para verificar la carga de Dompdf
 * Agregar este código a functions.php temporalmente
 */

// Función para verificar Dompdf
add_action('wp_ajax_verify_dompdf', 'verify_dompdf');
add_action('wp_ajax_nopriv_verify_dompdf', 'verify_dompdf');

function verify_dompdf() {
    error_log('=== VERIFICACIÓN DOMPDF ===');
    
    // Verificar archivos
    $plugin_dir = plugin_dir_path(__FILE__);
    $files_to_check = [
        'vendor/autoload.php' => $plugin_dir . 'vendor/autoload.php',
        'vendor/dompdf/dompdf/vendor/autoload.php' => $plugin_dir . 'vendor/dompdf/dompdf/vendor/autoload.php',
        'vendor/dompdf/dompdf/src/Dompdf.php' => $plugin_dir . 'vendor/dompdf/dompdf/src/Dompdf.php',
        'vendor/dompdf/dompdf/src/Options.php' => $plugin_dir . 'vendor/dompdf/dompdf/src/Options.php',
        'vendor/dompdf/dompdf/src/Canvas.php' => $plugin_dir . 'vendor/dompdf/dompdf/src/Canvas.php',
        'vendor/dompdf/dompdf/src/Frame.php' => $plugin_dir . 'vendor/dompdf/dompdf/src/Frame.php',
        'vendor/dompdf/dompdf/src/Helpers.php' => $plugin_dir . 'vendor/dompdf/dompdf/src/Helpers.php'
    ];
    
    foreach ($files_to_check as $name => $path) {
        if (file_exists($path)) {
            error_log("✅ $name existe");
        } else {
            error_log("❌ $name NO existe en: $path");
        }
    }
    
    // Verificar clases
    $classes_to_check = [
        'Dompdf\\Dompdf',
        'Dompdf\\Options',
        'Dompdf\\Canvas',
        'Dompdf\\Frame',
        'Dompdf\\Helpers'
    ];
    
    foreach ($classes_to_check as $class) {
        if (class_exists($class)) {
            error_log("✅ Clase $class disponible");
        } else {
            error_log("❌ Clase $class NO disponible");
        }
    }
    
    // Intentar cargar manualmente
    if (!class_exists('Dompdf\\Dompdf')) {
        error_log('Intentando cargar Dompdf manualmente...');
        
        $dompdf_path = $plugin_dir . 'vendor/dompdf/dompdf/src/Dompdf.php';
        if (file_exists($dompdf_path)) {
            try {
                require_once $dompdf_path;
                error_log('✅ Dompdf.php cargado manualmente');
                
                if (class_exists('Dompdf\\Dompdf')) {
                    error_log('✅ Clase Dompdf ahora disponible');
                } else {
                    error_log('❌ Clase Dompdf aún no disponible después de cargar');
                }
            } catch (Exception $e) {
                error_log('❌ Error al cargar Dompdf: ' . $e->getMessage());
            }
        }
    }
    
    error_log('=== FIN VERIFICACIÓN DOMPDF ===');
    
    wp_send_json_success('Verificación completada. Revisa los logs del servidor.');
}

// Agregar menú de verificación
add_action('admin_menu', 'add_verify_dompdf_menu');

function add_verify_dompdf_menu() {
    add_management_page(
        'Verificar Dompdf',
        'Verificar Dompdf',
        'manage_options',
        'verify-dompdf',
        'verify_dompdf_menu_page'
    );
}

function verify_dompdf_menu_page() {
    ?>
    <div class="wrap">
        <h1>🔍 Verificación de Dompdf</h1>
        
        <div class="notice notice-info">
            <p><strong>📋 Esta página verifica la carga de Dompdf y sus dependencias.</strong></p>
        </div>
        
        <h2>📁 Verificación de Archivos</h2>
        <table class="widefat">
            <?php
            $plugin_dir = plugin_dir_path(__FILE__);
            $files_to_check = [
                'vendor/autoload.php' => $plugin_dir . 'vendor/autoload.php',
                'vendor/dompdf/dompdf/vendor/autoload.php' => $plugin_dir . 'vendor/dompdf/dompdf/vendor/autoload.php',
                'vendor/dompdf/dompdf/src/Dompdf.php' => $plugin_dir . 'vendor/dompdf/dompdf/src/Dompdf.php',
                'vendor/dompdf/dompdf/src/Options.php' => $plugin_dir . 'vendor/dompdf/dompdf/src/Options.php',
                'vendor/dompdf/dompdf/src/Canvas.php' => $plugin_dir . 'vendor/dompdf/dompdf/src/Canvas.php',
                'vendor/dompdf/dompdf/src/Frame.php' => $plugin_dir . 'vendor/dompdf/dompdf/src/Frame.php',
                'vendor/dompdf/dompdf/src/Helpers.php' => $plugin_dir . 'vendor/dompdf/dompdf/src/Helpers.php'
            ];
            
            foreach ($files_to_check as $name => $path) {
                $exists = file_exists($path);
                $status = $exists ? '✅ Existe' : '❌ No existe';
                $color = $exists ? 'green' : 'red';
                echo "<tr><td><strong>$name</strong></td><td style='color: $color;'>$status</td></tr>";
            }
            ?>
        </table>
        
        <h2>🔧 Verificación de Clases</h2>
        <table class="widefat">
            <?php
            $classes_to_check = [
                'Dompdf\\Dompdf',
                'Dompdf\\Options',
                'Dompdf\\Canvas',
                'Dompdf\\Frame',
                'Dompdf\\Helpers'
            ];
            
            foreach ($classes_to_check as $class) {
                $exists = class_exists($class);
                $status = $exists ? '✅ Disponible' : '❌ No disponible';
                $color = $exists ? 'green' : 'red';
                echo "<tr><td><strong>$class</strong></td><td style='color: $color;'>$status</td></tr>";
            }
            ?>
        </table>
        
        <h2>🚀 Acciones</h2>
        <button onclick="verifyDompdf()" class="button button-primary">🔍 Verificar Dompdf</button>
        <button onclick="testDompdf()" class="button button-secondary">🧪 Probar Dompdf</button>
        
        <div id="verify-results" style="margin-top: 20px;"></div>
        
        <h2>📝 Información</h2>
        <p><strong>Plugin Path:</strong> <?php echo $plugin_dir; ?></p>
        <p><strong>PHP Version:</strong> <?php echo PHP_VERSION; ?></p>
        <p><strong>Memory Limit:</strong> <?php echo ini_get('memory_limit'); ?></p>
    </div>
    
    <script>
    function verifyDompdf() {
        showResult('Verificando Dompdf...', 'info');
        
        jQuery.post(ajaxurl, {
            action: 'verify_dompdf'
        }, function(response) {
            if (response.success) {
                showResult('✅ Verificación completada. Revisa los logs del servidor para más detalles.', 'success');
            } else {
                showResult('❌ Error en verificación: ' + response.data, 'error');
            }
        }).fail(function(xhr, status, error) {
            showResult('❌ Error AJAX: ' + error + ' (Status: ' + xhr.status + ')', 'error');
        });
    }
    
    function testDompdf() {
        showResult('Probando Dompdf...', 'info');
        
        try {
            if (typeof Dompdf !== 'undefined') {
                showResult('✅ Dompdf disponible en JavaScript', 'success');
            } else {
                showResult('❌ Dompdf no disponible en JavaScript', 'error');
            }
        } catch (error) {
            showResult('❌ Error al probar Dompdf: ' + error.message, 'error');
        }
    }
    
    function showResult(message, type) {
        const element = document.getElementById('verify-results');
        const className = type === 'success' ? 'notice-success' : 
                         type === 'error' ? 'notice-error' : 'notice-info';
        element.innerHTML = '<div class="notice ' + className + '"><p>' + message + '</p></div>';
    }
    </script>
    <?php
}
?>
