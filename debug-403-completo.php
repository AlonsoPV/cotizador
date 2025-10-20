<?php
/**
 * Script de diagnóstico completo para error 403
 * Incluir en functions.php temporalmente
 */

// Hook para capturar TODAS las peticiones AJAX
add_action('wp_ajax_wscp_generate_pdf', 'debug_wscp_ajax_handler', 1);
add_action('wp_ajax_nopriv_wscp_generate_pdf', 'debug_wscp_ajax_handler', 1);

function debug_wscp_ajax_handler() {
    error_log('=== DIAGNÓSTICO AJAX WSCP ===');
    error_log('Timestamp: ' . current_time('mysql'));
    error_log('Hook ejecutado: ' . current_action());
    error_log('User logged in: ' . (is_user_logged_in() ? 'yes' : 'no'));
    error_log('User ID: ' . get_current_user_id());
    error_log('POST data: ' . print_r($_POST, true));
    error_log('GET data: ' . print_r($_GET, true));
    error_log('Server data: ' . print_r($_SERVER, true));
    error_log('=== FIN DIAGNÓSTICO ===');
    
    // Continuar con la función original
    if (function_exists('wscp_ajax_generate_pdf')) {
        wscp_ajax_generate_pdf();
    } else {
        error_log('ERROR: Función wscp_ajax_generate_pdf no existe');
        wp_die('Función no encontrada', 'Error', array('response' => 500));
    }
}

// Hook para capturar errores 403
add_action('wp_die_handler', 'debug_wp_die_handler');
function debug_wp_die_handler($function) {
    error_log('WSCP DEBUG: wp_die_handler llamado con: ' . $function);
    return $function;
}

// Hook para capturar todas las peticiones AJAX
add_action('init', function() {
    if (defined('DOING_AJAX') && DOING_AJAX) {
        error_log('WSCP DEBUG: Petición AJAX detectada en init');
        error_log('WSCP DEBUG: Action: ' . ($_POST['action'] ?? 'no action'));
        error_log('WSCP DEBUG: User: ' . (is_user_logged_in() ? 'logged in' : 'not logged in'));
    }
});

// Hook para capturar errores de WordPress
add_action('wp_ajax_wscp_generate_pdf', function() {
    error_log('WSCP DEBUG: Hook wp_ajax_wscp_generate_pdf ejecutado');
}, 0);

add_action('wp_ajax_nopriv_wscp_generate_pdf', function() {
    error_log('WSCP DEBUG: Hook wp_ajax_nopriv_wscp_generate_pdf ejecutado');
}, 0);

// Función para probar AJAX manualmente
function test_wscp_ajax_manual() {
    echo '<h2>Test Manual AJAX WSCP</h2>';
    
    // Verificar si los hooks están registrados
    global $wp_filter;
    $hooks = ['wp_ajax_wscp_generate_pdf', 'wp_ajax_nopriv_wscp_generate_pdf'];
    
    foreach ($hooks as $hook) {
        echo '<h3>' . $hook . '</h3>';
        if (isset($wp_filter[$hook])) {
            echo '<p style="color: green;">✅ Hook registrado</p>';
            $callbacks = $wp_filter[$hook]->callbacks;
            echo '<p>Callbacks: ' . count($callbacks) . '</p>';
        } else {
            echo '<p style="color: red;">❌ Hook NO registrado</p>';
        }
    }
    
    // Verificar función
    echo '<h3>Función wscp_ajax_generate_pdf</h3>';
    if (function_exists('wscp_ajax_generate_pdf')) {
        echo '<p style="color: green;">✅ Función existe</p>';
    } else {
        echo '<p style="color: red;">❌ Función NO existe</p>';
    }
    
    // Test de nonce
    echo '<h3>Test de Nonce</h3>';
    $nonce = wp_create_nonce('wscp_pro_nonce');
    echo '<p>Nonce creado: ' . $nonce . '</p>';
    echo '<p>Nonce válido: ' . (wp_verify_nonce($nonce, 'wscp_pro_nonce') ? 'Sí' : 'No') . '</p>';
    
    // Test de permisos
    echo '<h3>Test de Permisos</h3>';
    echo '<p>Usuario logueado: ' . (is_user_logged_in() ? 'Sí' : 'No') . '</p>';
    echo '<p>User ID: ' . get_current_user_id() . '</p>';
    echo '<p>Capacidades: ' . implode(', ', array_keys(wp_get_current_user()->allcaps)) . '</p>';
    
    // Test de AJAX URL
    echo '<h3>Test de AJAX URL</h3>';
    echo '<p>AJAX URL: ' . admin_url('admin-ajax.php') . '</p>';
    echo '<p>REST URL: ' . rest_url('wscp/v1/') . '</p>';
    
    // Formulario de prueba
    echo '<h3>Formulario de Prueba</h3>';
    echo '<form id="test-wscp-form" method="post">';
    echo '<input type="hidden" name="action" value="wscp_generate_pdf">';
    echo '<input type="hidden" name="nonce" value="' . $nonce . '">';
    echo '<input type="hidden" name="quote_data" value=\'{"items":[],"totals":{"subtotal":1000,"tax":160,"total":1160}}\'>';
    echo '<button type="submit">Probar AJAX</button>';
    echo '</form>';
    
    // JavaScript para el formulario
    echo '<script>
    document.getElementById("test-wscp-form").addEventListener("submit", function(e) {
        e.preventDefault();
        
        var formData = new FormData(this);
        
        fetch("' . admin_url('admin-ajax.php') . '", {
            method: "POST",
            body: formData
        })
        .then(response => {
            console.log("Response status:", response.status);
            console.log("Response headers:", response.headers);
            return response.text();
        })
        .then(data => {
            console.log("Response data:", data);
            alert("Respuesta: " + data.substring(0, 200));
        })
        .catch(error => {
            console.error("Error:", error);
            alert("Error: " + error);
        });
    });
    </script>';
}

// Agregar página de prueba
add_action('admin_menu', function() {
    add_management_page(
        'Debug 403 WSCP',
        'Debug 403 WSCP',
        'manage_options',
        'debug-403-wscp',
        'test_wscp_ajax_manual'
    );
});

// Hook para capturar errores de seguridad
add_filter('wp_die_ajax_handler', function($handler) {
    error_log('WSCP DEBUG: wp_die_ajax_handler llamado');
    return $handler;
});

// Hook para capturar errores de nonce
add_filter('wp_verify_nonce', function($result, $nonce, $action) {
    if ($action === 'wscp_pro_nonce') {
        error_log('WSCP DEBUG: Verificando nonce ' . $nonce . ' para acción ' . $action . ' - Resultado: ' . ($result ? 'válido' : 'inválido'));
    }
    return $result;
}, 10, 3);
