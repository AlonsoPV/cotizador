<?php
/**
 * Test básico de AJAX sin funciones del plugin
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/test-basic-ajax.php
 */

echo '<h1>Test Básico AJAX</h1>';

// Cargar WordPress
require_once dirname(dirname(dirname(__FILE__))) . '/wp-load.php';

echo '<p>WordPress cargado correctamente</p>';

// Verificar si las clases de Dompdf están disponibles
echo '<h2>Verificación de Clases Dompdf:</h2>';
$classes = [
    'Dompdf\\Dompdf',
    'Dompdf\\Options'
];

foreach ($classes as $class) {
    if (class_exists($class)) {
        echo '<p style="color: green;">✅ ' . $class . '</p>';
    } else {
        echo '<p style="color: red;">❌ ' . $class . '</p>';
    }
}

// Test básico de generación PDF
echo '<h2>Test Básico de PDF:</h2>';
if (class_exists('Dompdf\\Dompdf')) {
    try {
        $html = '<html><body><h1>Test</h1><p>Fecha: ' . date('Y-m-d H:i:s') . '</p></body></html>';
        
        $dompdf = new \Dompdf\Dompdf();
        $dompdf->loadHtml($html);
        $dompdf->setPaper('A4', 'portrait');
        $dompdf->render();
        $pdf = $dompdf->output();
        
        if ($pdf) {
            echo '<p style="color: green;">✅ PDF generado - Tamaño: ' . strlen($pdf) . ' bytes</p>';
        } else {
            echo '<p style="color: red;">❌ No se generó PDF</p>';
        }
        
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error: ' . $e->getMessage() . '</p>';
    }
} else {
    echo '<p style="color: red;">❌ Dompdf no disponible</p>';
}

// Verificar función del plugin
echo '<h2>Verificación de Función del Plugin:</h2>';
if (function_exists('wscp_export_pdf_cb')) {
    echo '<p style="color: green;">✅ Función wscp_export_pdf_cb existe</p>';
} else {
    echo '<p style="color: red;">❌ Función wscp_export_pdf_cb NO existe</p>';
}

// Test de nonce
echo '<h2>Test de Nonce:</h2>';
$nonce = wp_create_nonce('wscp_export_pdf');
echo '<p>Nonce: ' . $nonce . '</p>';
echo '<p>Válido: ' . (wp_verify_nonce($nonce, 'wscp_export_pdf') ? 'Sí' : 'No') . '</p>';

echo '<h2>✅ Test Completado</h2>';
