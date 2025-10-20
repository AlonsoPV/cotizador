<?php
/**
 * Test directo de AJAX
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/test-ajax-direct.php
 */

echo '<h1>Test Directo AJAX</h1>';

// Cargar WordPress
require_once dirname(dirname(dirname(__FILE__))) . '/wp-load.php';

echo '<p>WordPress cargado</p>';

// Verificar función
if (function_exists('wscp_export_pdf_cb')) {
    echo '<p style="color: green;">✅ Función existe</p>';
    
    // Configurar datos POST
    $_POST['action'] = 'wscp_export_pdf';
    $_POST['nonce'] = wp_create_nonce('wscp_export_pdf');
    $_POST['payload'] = json_encode([
        'items' => [],
        'parameters' => [],
        'totals' => ['subtotal' => 1000, 'tax' => 160, 'total' => 1160]
    ]);
    
    echo '<p>Datos configurados</p>';
    
    // Llamar función
    try {
        wscp_export_pdf_cb();
        echo '<p style="color: green;">✅ Función ejecutada</p>';
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error: ' . $e->getMessage() . '</p>';
    }
} else {
    echo '<p style="color: red;">❌ Función no existe</p>';
}
