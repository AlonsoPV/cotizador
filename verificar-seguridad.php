<?php
/**
 * Script para verificar plugins de seguridad que puedan estar bloqueando AJAX
 * Incluir en functions.php temporalmente
 */

function verificar_plugins_seguridad() {
    echo '<h2>Verificación de Plugins de Seguridad</h2>';
    
    $plugins_activos = get_option('active_plugins', []);
    $plugins_seguridad = [
        'wordfence/wordfence.php' => 'Wordfence Security',
        'sucuri-scanner/sucuri.php' => 'Sucuri Security',
        'ithemes-security-pro/ithemes-security-pro.php' => 'iThemes Security Pro',
        'all-in-one-wp-security-and-firewall/wp-security.php' => 'All In One WP Security',
        'bulletproof-security/bulletproof-security.php' => 'BulletProof Security',
        'ninjafirewall/ninjafirewall.php' => 'NinjaFirewall',
        'security-ninja/security-ninja.php' => 'Security Ninja',
        'wp-cerber/wp-cerber.php' => 'WP Cerber Security',
        'limit-login-attempts-reloaded/limit-login-attempts-reloaded.php' => 'Limit Login Attempts Reloaded',
        'login-security-solution/login-security-solution.php' => 'Login Security Solution'
    ];
    
    $plugins_detectados = [];
    
    foreach ($plugins_activos as $plugin) {
        if (isset($plugins_seguridad[$plugin])) {
            $plugins_detectados[] = $plugins_seguridad[$plugin];
        }
    }
    
    if (!empty($plugins_detectados)) {
        echo '<h3 style="color: orange;">⚠️ Plugins de Seguridad Detectados:</h3>';
        echo '<ul>';
        foreach ($plugins_detectados as $plugin) {
            echo '<li>' . $plugin . '</li>';
        }
        echo '</ul>';
        echo '<p><strong>Estos plugins pueden estar bloqueando las peticiones AJAX.</strong></p>';
    } else {
        echo '<p style="color: green;">✅ No se detectaron plugins de seguridad conocidos</p>';
    }
    
    // Verificar reglas de .htaccess
    echo '<h3>Verificación de .htaccess</h3>';
    $htaccess_file = ABSPATH . '.htaccess';
    
    if (file_exists($htaccess_file)) {
        $htaccess_content = file_get_contents($htaccess_file);
        
        $reglas_sospechosas = [
            'RewriteRule.*admin-ajax.php',
            'Deny.*admin-ajax.php',
            'Block.*admin-ajax.php',
            'RewriteCond.*admin-ajax.php'
        ];
        
        $reglas_encontradas = [];
        foreach ($reglas_sospechosas as $regla) {
            if (strpos($htaccess_content, $regla) !== false) {
                $reglas_encontradas[] = $regla;
            }
        }
        
        if (!empty($reglas_encontradas)) {
            echo '<p style="color: orange;">⚠️ Reglas sospechosas en .htaccess:</p>';
            echo '<ul>';
            foreach ($reglas_encontradas as $regla) {
                echo '<li>' . $regla . '</li>';
            }
            echo '</ul>';
        } else {
            echo '<p style="color: green;">✅ No se encontraron reglas sospechosas en .htaccess</p>';
        }
    } else {
        echo '<p>Archivo .htaccess no encontrado</p>';
    }
    
    // Verificar configuración de PHP
    echo '<h3>Configuración de PHP</h3>';
    echo '<p>max_execution_time: ' . ini_get('max_execution_time') . '</p>';
    echo '<p>memory_limit: ' . ini_get('memory_limit') . '</p>';
    echo '<p>post_max_size: ' . ini_get('post_max_size') . '</p>';
    echo '<p>upload_max_filesize: ' . ini_get('upload_max_filesize') . '</p>';
    
    // Verificar errores de PHP
    echo '<h3>Errores de PHP</h3>';
    echo '<p>display_errors: ' . (ini_get('display_errors') ? 'On' : 'Off') . '</p>';
    echo '<p>log_errors: ' . (ini_get('log_errors') ? 'On' : 'Off') . '</p>';
    echo '<p>error_log: ' . ini_get('error_log') . '</p>';
}

// Agregar página de verificación
add_action('admin_menu', function() {
    add_management_page(
        'Verificar Seguridad WSCP',
        'Verificar Seguridad',
        'manage_options',
        'verificar-seguridad-wscp',
        'verificar_plugins_seguridad'
    );
});

// Hook para verificar si hay bloqueos de seguridad
add_action('wp_ajax_wscp_generate_pdf', function() {
    error_log('WSCP DEBUG: Hook de seguridad - wp_ajax_wscp_generate_pdf ejecutado');
}, 0);

add_action('wp_ajax_nopriv_wscp_generate_pdf', function() {
    error_log('WSCP DEBUG: Hook de seguridad - wp_ajax_nopriv_wscp_generate_pdf ejecutado');
}, 0);

// Verificar si hay filtros que bloqueen AJAX
add_filter('wp_die_handler', function($handler) {
    $backtrace = debug_backtrace(DEBUG_BACKTRACE_IGNORE_ARGS, 10);
    error_log('WSCP DEBUG: wp_die_handler llamado desde: ' . print_r($backtrace, true));
    return $handler;
});
