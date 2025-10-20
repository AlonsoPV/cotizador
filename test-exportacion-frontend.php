<?php
/**
 * Test específico de exportación desde el frontend
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/test-exportacion-frontend.php
 */

echo '<h1>🧪 Test de Exportación Frontend</h1>';

// Cargar WordPress
require_once dirname(dirname(dirname(__FILE__))) . '/wp-load.php';

echo '<p>WordPress cargado</p>';

// Simular exactamente lo que envía el frontend
$datos_frontend = [
    'items' => [
        'direct' => [
            [
                'concept' => 'Desarrollo Web',
                'units' => 40,
                'unit_cost' => 1500,
                'unit' => 'hr'
            ],
            [
                'concept' => 'Diseño UI/UX',
                'units' => 20,
                'unit_cost' => 1200,
                'unit' => 'hr'
            ]
        ],
        'support' => [
            [
                'concept' => 'Soporte Técnico',
                'units' => 10,
                'unit_cost' => 800,
                'unit' => 'hr'
            ]
        ],
        'admin' => [],
        'other' => []
    ],
    'items_flat' => [
        [
            'category' => 'direct',
            'description' => 'Desarrollo Web',
            'qty' => 40,
            'unit_price' => 1500,
            'unit' => 'hr',
            'line_total' => 60000
        ],
        [
            'category' => 'direct',
            'description' => 'Diseño UI/UX',
            'qty' => 20,
            'unit_price' => 1200,
            'unit' => 'hr',
            'line_total' => 24000
        ],
        [
            'category' => 'support',
            'description' => 'Soporte Técnico',
            'qty' => 10,
            'unit_price' => 800,
            'unit' => 'hr',
            'line_total' => 8000
        ]
    ],
    'parameters' => [
        'client' => 'Cliente de Prueba',
        'email' => 'cliente@test.com',
        'project' => 'Proyecto Web Completo',
        'address' => 'Av. Test 123, Ciudad Test',
        'notes' => 'Proyecto de desarrollo web completo con diseño y soporte',
        'company_name' => 'eMotion Sites',
        'company_email' => 'contacto@emotionsites.com',
        'company_phone' => '+52 55 1234 5678',
        'company_address' => 'Calle calle Ciudad de México CDMX 14370',
        'bank_name' => 'Santander',
        'bank_account' => '1234567890',
        'clabe' => '032180000118359719',
        'beneficiary' => 'eMotion Sites S.A. de C.V.',
        'signature_name' => 'Ing. Juan Pérez',
        'signature_role' => 'Director de Proyectos'
    ],
    'totals' => [
        'subtotal' => 92000,
        'admin' => 13800,
        'util' => 18400,
        'base' => 124200,
        'baseWithPayment' => 124200,
        'paymentDiscount' => 0,
        'tax' => 19872,
        'total' => 144072
    ],
    'subtotal' => 92000,
    'tax' => 19872,
    'total' => 144072,
    'currency' => 'MXN',
    'client_company' => 'Cliente de Prueba',
    'client_name' => 'Cliente de Prueba',
    'client_email' => 'cliente@test.com',
    'client_address' => 'Av. Test 123, Ciudad Test',
    'project_name' => 'Proyecto Web Completo',
    'notes' => 'Proyecto de desarrollo web completo con diseño y soporte',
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
        'advanceAmount' => 62010,
        'remainingAmount' => 62010,
        'finalAmount' => 124200
    ],
    'company_name' => 'eMotion Sites',
    'company_address_1' => 'Calle calle Ciudad de México CDMX 14370',
    'company_city' => 'Ciudad de México',
    'company_state' => 'CDMX',
    'company_zip' => '14370',
    'company_phone' => '+52 55 1234 5678',
    'company_email' => 'contacto@emotionsites.com',
    'company_logo_url' => 'https://emotionsites.com/wp-content/uploads/2025/08/eMotionSitesLogo.webp',
    'signature_name' => 'Ing. Juan Pérez',
    'signature_role' => 'Director de Proyectos',
    'bank_account' => '1234567890',
    'clabe' => '032180000118359719',
    'bank_name' => 'Santander',
    'beneficiary' => 'eMotion Sites S.A. de C.V.'
];

echo '<h2>📋 Datos de Prueba</h2>';
echo '<p>✅ Datos del frontend simulados correctamente</p>';
echo '<ul>';
echo '<li>Items: ' . count($datos_frontend['items_flat']) . '</li>';
echo '<li>Subtotal: $' . number_format($datos_frontend['subtotal'], 2) . '</li>';
echo '<li>Impuestos: $' . number_format($datos_frontend['tax'], 2) . '</li>';
echo '<li>Total: $' . number_format($datos_frontend['total'], 2) . '</li>';
echo '</ul>';

// Test 1: Verificar función de construcción de datos
echo '<h2>🔧 Test 1: Construcción de Datos</h2>';
if (function_exists('wscp_build_quote_data_from_frontend')) {
    try {
        $datos_construidos = wscp_build_quote_data_from_frontend($datos_frontend);
        echo '<p style="color: green;">✅ Datos construidos correctamente</p>';
        echo '<p>Campos principales:</p>';
        echo '<ul>';
        echo '<li>Company: ' . ($datos_construidos['company_name'] ?? 'N/A') . '</li>';
        echo '<li>Client: ' . ($datos_construidos['client_name'] ?? 'N/A') . '</li>';
        echo '<li>Items: ' . count($datos_construidos['items'] ?? []) . '</li>';
        echo '<li>Subtotal: ' . ($datos_construidos['subtotal'] ?? 'N/A') . '</li>';
        echo '<li>Total: ' . ($datos_construidos['total'] ?? 'N/A') . '</li>';
        echo '</ul>';
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error en construcción de datos: ' . $e->getMessage() . '</p>';
    }
} else {
    echo '<p style="color: red;">❌ Función de construcción no disponible</p>';
}

// Test 2: Verificar generación de HTML
echo '<h2>📄 Test 2: Generación de HTML</h2>';
if (function_exists('wscp_generate_preview_html_fallback')) {
    try {
        $html = wscp_generate_preview_html_fallback($datos_construidos ?? []);
        echo '<p style="color: green;">✅ HTML generado correctamente</p>';
        echo '<p>Tamaño del HTML: ' . strlen($html) . ' caracteres</p>';
        
        // Verificar elementos clave en el HTML
        $elementos_clave = [
            'company_name' => 'Nombre de empresa',
            'client_name' => 'Nombre de cliente',
            'table' => 'Tabla de items',
            'subtotal' => 'Subtotal',
            'total' => 'Total'
        ];
        
        echo '<p>Elementos verificados en HTML:</p>';
        foreach ($elementos_clave as $elemento => $descripcion) {
            if (strpos($html, $elemento) !== false) {
                echo '<p style="color: green;">✅ ' . $descripcion . '</p>';
            } else {
                echo '<p style="color: red;">❌ ' . $descripcion . '</p>';
            }
        }
        
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error en generación de HTML: ' . $e->getMessage() . '</p>';
    }
} else {
    echo '<p style="color: red;">❌ Función de HTML no disponible</p>';
}

// Test 3: Verificar generación de PDF
echo '<h2>📄 Test 3: Generación de PDF</h2>';
if (function_exists('wscp_generate_pdf_robust') && isset($html)) {
    try {
        $pdf_content = wscp_generate_pdf_robust($html);
        if ($pdf_content) {
            echo '<p style="color: green;">✅ PDF generado correctamente</p>';
            echo '<p>Tamaño del PDF: ' . strlen($pdf_content) . ' bytes</p>';
            
            // Botón de descarga
            echo '<form method="post" style="margin: 10px 0;">';
            echo '<input type="hidden" name="action" value="download_frontend_test_pdf">';
            echo '<button type="submit" style="background: #28a745; color: white; padding: 12px 24px; border: none; cursor: pointer; border-radius: 4px; font-size: 16px;">📥 Descargar PDF de Prueba Frontend</button>';
            echo '</form>';
            
            // Manejar descarga
            if (isset($_POST['action']) && $_POST['action'] === 'download_frontend_test_pdf') {
                header('Content-Type: application/pdf');
                header('Content-Disposition: attachment; filename="cotizacion-frontend-test-' . date('Y-m-d-H-i-s') . '.pdf"');
                header('Content-Length: ' . strlen($pdf_content));
                echo $pdf_content;
                exit;
            }
        } else {
            echo '<p style="color: red;">❌ Error: PDF no generado</p>';
        }
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error en generación de PDF: ' . $e->getMessage() . '</p>';
    }
} else {
    echo '<p style="color: red;">❌ Función de PDF no disponible o HTML no generado</p>';
}

// Test 4: Simular AJAX completo
echo '<h2>🔄 Test 4: Simulación AJAX Completa</h2>';

// Configurar datos POST como si vinieran del AJAX
$_POST['action'] = 'wscp_export_pdf';
$_POST['nonce'] = wp_create_nonce('wscp_export_pdf');
$_POST['payload'] = json_encode($datos_frontend);

echo '<p>✅ Datos AJAX configurados</p>';

if (function_exists('wscp_export_pdf_cb')) {
    try {
        ob_start();
        wscp_export_pdf_cb();
        $ajax_output = ob_get_clean();
        
        if (strlen($ajax_output) > 0) {
            echo '<p style="color: green;">✅ AJAX ejecutado correctamente</p>';
            echo '<p>Output: ' . strlen($ajax_output) . ' bytes</p>';
            
            // Verificar si es PDF o HTML
            if (strpos($ajax_output, '%PDF') === 0) {
                echo '<p style="color: green;">✅ Output es un PDF válido</p>';
            } elseif (strpos($ajax_output, '<html') !== false) {
                echo '<p style="color: orange;">⚠️ Output es HTML (fallback)</p>';
            } else {
                echo '<p style="color: red;">❌ Output no reconocido</p>';
            }
        } else {
            echo '<p style="color: orange;">⚠️ AJAX ejecutado sin output (posible redirección)</p>';
        }
        
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error en AJAX: ' . $e->getMessage() . '</p>';
    }
} else {
    echo '<p style="color: red;">❌ Función AJAX no disponible</p>';
}

echo '<h2>✅ Test de Exportación Frontend Completado</h2>';
echo '<p>Si todos los tests muestran ✅, el sistema está listo para exportar PDFs desde el frontend.</p>';
?>
