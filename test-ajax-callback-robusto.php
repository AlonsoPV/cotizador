<?php
/**
 * Test del Callback AJAX Robusto
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/test-ajax-callback-robusto.php
 */

echo '<h1>🧪 Test Callback AJAX Robusto</h1>';

// Cargar WordPress
require_once dirname(dirname(dirname(__FILE__))) . '/wp-load.php';

echo '<p>✅ WordPress cargado</p>';

// Datos de prueba realistas
$test_data = [
    'items' => [
        'direct' => [
            [
                'concept' => 'Desarrollo Web Frontend',
                'units' => 20,
                'unit_cost' => 1800,
                'unit' => 'hr'
            ],
            [
                'concept' => 'Diseño UI/UX',
                'units' => 15,
                'unit_cost' => 1400,
                'unit' => 'hr'
            ]
        ],
        'support' => [],
        'admin' => [],
        'other' => []
    ],
    'items_flat' => [
        [
            'category' => 'direct',
            'description' => 'Desarrollo Web Frontend',
            'qty' => 20,
            'unit_price' => 1800,
            'unit' => 'hr',
            'line_total' => 36000
        ],
        [
            'category' => 'direct',
            'description' => 'Diseño UI/UX',
            'qty' => 15,
            'unit_price' => 1400,
            'unit' => 'hr',
            'line_total' => 21000
        ]
    ],
    'parameters' => [
        'client' => 'Cliente Test AJAX',
        'email' => 'cliente@testajax.com',
        'project' => 'Proyecto Test AJAX Robusto',
        'address' => 'Av. Test AJAX 123',
        'notes' => 'Proyecto de prueba para callback AJAX robusto',
        'company_name' => 'eMotion Sites',
        'company_email' => 'contacto@emotionsites.com',
        'company_phone' => '+52 55 1234 5678',
        'company_address' => 'Calle calle Ciudad de México CDMX 14370',
        'bank_name' => 'Santander',
        'bank_account' => '1234567890',
        'clabe' => '032180000118359719',
        'beneficiary' => 'eMotion Sites S.A. de C.V.',
        'signature_name' => 'Ing. Test AJAX',
        'signature_role' => 'Director de Desarrollo'
    ],
    'totals' => [
        'subtotal' => 57000,
        'admin' => 8550,
        'util' => 11400,
        'base' => 76950,
        'baseWithPayment' => 76950,
        'paymentDiscount' => 0,
        'tax' => 12312,
        'total' => 89262
    ],
    'subtotal' => 57000,
    'tax' => 12312,
    'total' => 89262,
    'currency' => 'MXN',
    'client_company' => 'Cliente Test AJAX',
    'client_name' => 'Cliente Test AJAX',
    'client_email' => 'cliente@testajax.com',
    'client_address' => 'Av. Test AJAX 123',
    'project_name' => 'Proyecto Test AJAX Robusto',
    'notes' => 'Proyecto de prueba para callback AJAX robusto',
    'quote_date' => date('Y-m-d'),
    'payment_terms' => 'Pago al contado',
    'validity' => '15 días',
    'paymentConditions' => [
        'type' => 'lista',
        'discountPercentage' => 0,
        'chargePercentage' => 0,
        'advancePercentage' => 50,
        'remainingDays' => 30,
        'creditDays' => 30,
        'customConditions' => '',
        'discountAmount' => 0,
        'chargeAmount' => 0,
        'advanceAmount' => 38475,
        'remainingAmount' => 38475,
        'finalAmount' => 76950
    ]
];

echo '<h2>📋 Test 1: Verificación de Hooks AJAX</h2>';

global $wp_filter;
$hooks_ajax = [
    'wp_ajax_wscp_export_pdf' => 'Hook para usuarios logueados',
    'wp_ajax_nopriv_wscp_export_pdf' => 'Hook para usuarios no logueados'
];

foreach ($hooks_ajax as $hook => $descripcion) {
    if (isset($wp_filter[$hook])) {
        echo '<p style="color: green;">✅ ' . $descripcion . '</p>';
    } else {
        echo '<p style="color: red;">❌ ' . $descripcion . '</p>';
    }
}

echo '<h2>🔧 Test 2: Verificación de Función Callback</h2>';

if (function_exists('wscp_export_pdf_cb')) {
    echo '<p style="color: green;">✅ Función wscp_export_pdf_cb disponible</p>';
} else {
    echo '<p style="color: red;">❌ Función wscp_export_pdf_cb no disponible</p>';
}

echo '<h2>📄 Test 3: Verificación de Dompdf</h2>';

// Verificar autoload paths
$autoload_paths = [
    WSCP_PATH . 'vendor/autoload.php',
    WSCP_PATH . 'lib/dompdf/autoload.inc.php'
];

foreach ($autoload_paths as $path) {
    if (file_exists($path)) {
        echo '<p style="color: green;">✅ Autoload encontrado: ' . basename($path) . '</p>';
    } else {
        echo '<p style="color: orange;">⚠️ Autoload no encontrado: ' . basename($path) . '</p>';
    }
}

// Verificar clases Dompdf
$dompdf_classes = [
    'Dompdf\\Dompdf' => 'Clase principal',
    'Dompdf\\Options' => 'Clase de opciones'
];

foreach ($dompdf_classes as $clase => $descripcion) {
    if (class_exists($clase)) {
        echo '<p style="color: green;">✅ ' . $descripcion . ' - ' . $clase . '</p>';
    } else {
        echo '<p style="color: red;">❌ ' . $descripcion . ' - ' . $clase . '</p>';
    }
}

echo '<h2>🔄 Test 4: Simulación de Request AJAX</h2>';

// Simular POST data
$_POST['action'] = 'wscp_export_pdf';
$_POST['nonce'] = wp_create_nonce('wscp_export_pdf');
$_POST['payload'] = json_encode($test_data);

echo '<p>✅ Datos POST configurados:</p>';
echo '<ul>';
echo '<li>Action: ' . $_POST['action'] . '</li>';
echo '<li>Nonce: ' . $_POST['nonce'] . '</li>';
echo '<li>Payload: ' . strlen($_POST['payload']) . ' caracteres</li>';
echo '</ul>';

echo '<h2>📥 Test 5: Ejecución del Callback</h2>';

if (function_exists('wscp_export_pdf_cb')) {
    try {
        // Capturar output
        ob_start();
        wscp_export_pdf_cb();
        $output = ob_get_clean();
        
        echo '<p style="color: green;">✅ Callback ejecutado</p>';
        echo '<p>Output recibido: ' . strlen($output) . ' bytes</p>';
        
        // Verificar tipo de contenido
        if (strpos($output, '%PDF') === 0) {
            echo '<p style="color: green;">✅ Output es un PDF válido</p>';
            
            // Botón de descarga
            echo '<form method="post" style="margin: 10px 0;">';
            echo '<input type="hidden" name="action" value="download_ajax_test_pdf">';
            echo '<button type="submit" style="background: #28a745; color: white; padding: 12px 24px; border: none; cursor: pointer; border-radius: 4px; font-size: 16px;">📥 Descargar PDF AJAX Test</button>';
            echo '</form>';
            
            // Manejar descarga
            if (isset($_POST['action']) && $_POST['action'] === 'download_ajax_test_pdf') {
                header('Content-Type: application/pdf');
                header('Content-Disposition: attachment; filename="test-ajax-callback-' . date('Y-m-d-H-i-s') . '.pdf"');
                header('Content-Length: ' . strlen($output));
                echo $output;
                exit;
            }
            
        } elseif (strpos($output, 'No se pudo generar el PDF') !== false) {
            echo '<p style="color: red;">❌ Error: No se pudo generar el PDF</p>';
            echo '<p>Mensaje: ' . htmlspecialchars($output) . '</p>';
        } else {
            echo '<p style="color: orange;">⚠️ Output no reconocido</p>';
            echo '<pre style="background: #f5f5f5; padding: 10px; max-height: 200px; overflow-y: auto;">';
            echo htmlspecialchars(substr($output, 0, 500));
            echo '</pre>';
        }
        
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error en callback: ' . $e->getMessage() . '</p>';
    }
} else {
    echo '<p style="color: red;">❌ Función callback no disponible</p>';
}

echo '<h2>📊 Test 6: Verificación de Headers</h2>';

// Verificar que los headers se envían correctamente
echo '<p>Headers enviados:</p>';
echo '<pre style="background: #f5f5f5; padding: 10px;">';
foreach (headers_list() as $header) {
    echo htmlspecialchars($header) . "\n";
}
echo '</pre>';

echo '<h2>✅ Test Completado</h2>';
echo '<p>Fecha: ' . date('Y-m-d H:i:s') . '</p>';
echo '<p>Plugin Version: ' . (defined('WSCP_VERSION') ? WSCP_VERSION : 'No definida') . '</p>';
?>
