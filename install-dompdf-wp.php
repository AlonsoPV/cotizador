<?php
/**
 * Script de instalación de Dompdf que se ejecuta desde WordPress
 * Agregar este código a functions.php o crear un plugin temporal
 */

// Agregar este código a functions.php de tu tema o crear un plugin temporal
add_action('admin_menu', 'wscp_install_dompdf_menu');

function wscp_install_dompdf_menu() {
    add_management_page(
        'Instalar Dompdf',
        'Instalar Dompdf',
        'manage_options',
        'wscp-install-dompdf',
        'wscp_install_dompdf_page'
    );
}

function wscp_install_dompdf_page() {
    if (isset($_POST['install_dompdf'])) {
        wscp_install_dompdf_manual();
    }
    
    ?>
    <div class="wrap">
        <h1>Instalación de Dompdf para WS Cotizador Pro</h1>
        
        <?php if (class_exists('Dompdf\Dompdf')): ?>
            <div class="notice notice-success">
                <p>✅ <strong>Dompdf ya está instalado y funcionando.</strong></p>
            </div>
        <?php else: ?>
            <div class="notice notice-warning">
                <p>⚠️ <strong>Dompdf no está instalado.</strong> La descarga de PDF funcionará como HTML hasta que lo instales.</p>
            </div>
        <?php endif; ?>
        
        <h2>Método 1: Instalación Manual (Recomendado)</h2>
        <ol>
            <li>Descarga Dompdf desde: <a href="https://github.com/dompdf/dompdf/releases" target="_blank">https://github.com/dompdf/dompdf/releases</a></li>
            <li>Extrae el archivo ZIP</li>
            <li>Copia la carpeta <code>dompdf</code> a <code>wp-content/plugins/ws-cotizador-pro/vendor/dompdf/dompdf/</code></li>
            <li>La estructura debe quedar así:
                <pre>
ws-cotizador-pro/
├── vendor/
│   ├── autoload.php
│   └── dompdf/
│       └── dompdf/
│           ├── src/
│           ├── lib/
│           └── ...
                </pre>
            </li>
        </ol>
        
        <h2>Método 2: Usando Composer</h2>
        <ol>
            <li>Instala Composer desde: <a href="https://getcomposer.org/download/" target="_blank">https://getcomposer.org/download/</a></li>
            <li>Abre la terminal en la carpeta del plugin</li>
            <li>Ejecuta: <code>composer install</code></li>
        </ol>
        
        <h2>Método 3: Usando XAMPP/WAMP</h2>
        <ol>
            <li>Abre XAMPP/WAMP Control Panel</li>
            <li>Ve a la terminal</li>
            <li>Navega al plugin: <code>cd wp-content/plugins/ws-cotizador-pro</code></li>
            <li>Ejecuta: <code>composer install</code></li>
        </ol>
        
        <h2>Verificación</h2>
        <p>Después de instalar, ve a tu página con el shortcode <code>[wscp_pro]</code> y prueba el botón "Descargar PDF".</p>
        
        <h2>Estado Actual</h2>
        <p><strong>Dompdf disponible:</strong> <?php echo class_exists('Dompdf\Dompdf') ? '✅ Sí' : '❌ No'; ?></p>
        
        <?php if (!class_exists('Dompdf\Dompdf')): ?>
        <h2>Instalación Automática (Experimental)</h2>
        <p><strong>⚠️ Advertencia:</strong> Este método puede no funcionar en todos los servidores.</p>
        <form method="post">
            <?php wp_nonce_field('wscp_install_dompdf'); ?>
            <input type="submit" name="install_dompdf" value="Intentar Instalación Automática" class="button button-primary" />
        </form>
        <?php endif; ?>
    </div>
    <?php
}

function wscp_install_dompdf_manual() {
    if (!wp_verify_nonce($_POST['_wpnonce'], 'wscp_install_dompdf')) {
        wp_die('Nonce inválido');
    }
    
    $plugin_dir = plugin_dir_path(__FILE__);
    $vendor_dir = $plugin_dir . 'vendor';
    $dompdf_dir = $vendor_dir . '/dompdf/dompdf';
    
    // Crear directorios
    if (!is_dir($vendor_dir)) {
        mkdir($vendor_dir, 0755, true);
    }
    
    if (!is_dir($dompdf_dir)) {
        mkdir($dompdf_dir, 0755, true);
    }
    
    // Crear autoloader
    $autoload_content = '<?php
spl_autoload_register(function ($class) {
    $prefix = \'Dompdf\\\\\';
    $base_dir = __DIR__ . \'/dompdf/dompdf/\';
    
    $len = strlen($prefix);
    if (strncmp($prefix, $class, $len) !== 0) {
        return;
    }
    
    $relative_class = substr($class, $len);
    $file = $base_dir . str_replace(\'\\\\\', \'/\', $relative_class) . \'.php\';
    
    if (file_exists($file)) {
        require $file;
    }
});
';
    
    file_put_contents($vendor_dir . '/autoload.php', $autoload_content);
    
    // Intentar descargar Dompdf
    $dompdf_url = 'https://github.com/dompdf/dompdf/archive/refs/heads/master.zip';
    $zip_file = $plugin_dir . 'dompdf-master.zip';
    
    if (function_exists('curl_init')) {
        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $dompdf_url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_TIMEOUT, 300);
        
        $zip_content = curl_exec($ch);
        curl_close($ch);
        
        if ($zip_content) {
            file_put_contents($zip_file, $zip_content);
            
            if (class_exists('ZipArchive')) {
                $zip = new ZipArchive();
                if ($zip->open($zip_file) === TRUE) {
                    $zip->extractTo($vendor_dir);
                    $zip->close();
                    
                    // Mover archivos a la ubicación correcta
                    $extracted_dir = $vendor_dir . '/dompdf-master';
                    if (is_dir($extracted_dir)) {
                        rename($extracted_dir, $dompdf_dir);
                    }
                    
                    unlink($zip_file);
                    
                    echo '<div class="notice notice-success"><p>✅ Dompdf instalado automáticamente.</p></div>';
                    return;
                }
            }
        }
    }
    
    echo '<div class="notice notice-error"><p>❌ No se pudo instalar automáticamente. Usa el método manual.</p></div>';
}
?>
