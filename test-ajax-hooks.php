<?php
/**
 * Script de prueba para verificar hooks AJAX
 * Incluir en functions.php temporalmente
 */

// Función para verificar hooks AJAX
function test_wscp_ajax_hooks() {
    global $wp_filter;
    
    echo '<h2>Test de Hooks AJAX para WSCP</h2>';
    
    // Verificar si los hooks están registrados
    $ajax_hooks = [
        'wp_ajax_wscp_generate_pdf',
        'wp_ajax_nopriv_wscp_generate_pdf'
    ];
    
    foreach ($ajax_hooks as $hook) {
        echo '<h3>Hook: ' . $hook . '</h3>';
        
        if (isset($wp_filter[$hook])) {
            echo '<p style="color: green;">✅ Hook registrado</p>';
            
            $callbacks = $wp_filter[$hook]->callbacks;
            if (!empty($callbacks)) {
                echo '<p>Callbacks registrados:</p>';
                echo '<ul>';
                foreach ($callbacks as $priority => $functions) {
                    foreach ($functions as $function) {
                        if (is_array($function['function'])) {
                            echo '<li>Prioridad ' . $priority . ': ' . get_class($function['function'][0]) . '::' . $function['function'][1] . '</li>';
                        } else {
                            echo '<li>Prioridad ' . $priority . ': ' . $function['function'] . '</li>';
                        }
                    }
                }
                echo '</ul>';
            }
        } else {
            echo '<p style="color: red;">❌ Hook NO registrado</p>';
        }
    }
    
    // Verificar si la función existe
    echo '<h3>Función wscp_ajax_generate_pdf</h3>';
    if (function_exists('wscp_ajax_generate_pdf')) {
        echo '<p style="color: green;">✅ Función definida</p>';
    } else {
        echo '<p style="color: red;">❌ Función NO definida</p>';
    }
    
    // Verificar si el plugin está activo
    echo '<h3>Estado del Plugin</h3>';
    if (class_exists('WSCP_Activator')) {
        echo '<p style="color: green;">✅ Plugin activo</p>';
    } else {
        echo '<p style="color: red;">❌ Plugin NO activo</p>';
    }
}

// Agregar página de prueba en el admin
add_action('admin_menu', function() {
    add_management_page(
        'Test AJAX Hooks WSCP',
        'Test AJAX WSCP',
        'manage_options',
        'test-wscp-ajax',
        'test_wscp_ajax_hooks'
    );
});

// Función para probar AJAX directamente
function test_wscp_ajax_call() {
    echo '<h2>Test de Llamada AJAX</h2>';
    
    // Simular datos POST
    $_POST['action'] = 'wscp_generate_pdf';
    $_POST['nonce'] = wp_create_nonce('wscp_pro_nonce');
    $_POST['quote_data'] = json_encode([
        'items' => [],
        'parameters' => [],
        'totals' => ['subtotal' => 1000, 'tax' => 160, 'total' => 1160]
    ]);
    
    echo '<p>Datos POST simulados:</p>';
    echo '<pre>' . print_r($_POST, true) . '</pre>';
    
    echo '<p>Intentando llamar función...</p>';
    
    try {
        // Llamar directamente a la función
        if (function_exists('wscp_ajax_generate_pdf')) {
            wscp_ajax_generate_pdf();
        } else {
            echo '<p style="color: red;">Función no disponible</p>';
        }
    } catch (Exception $e) {
        echo '<p style="color: red;">Error: ' . $e->getMessage() . '</p>';
    }
}

// Agregar segunda página de prueba
add_action('admin_menu', function() {
    add_management_page(
        'Test AJAX Call WSCP',
        'Test AJAX Call WSCP',
        'manage_options',
        'test-wscp-ajax-call',
        'test_wscp_ajax_call'
    );
});
