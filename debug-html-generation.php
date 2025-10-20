<?php
/**
 * Debug script para verificar generación de HTML
 * Acceder desde: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/debug-html-generation.php
 */

// Cargar WordPress
$wp_load_paths = [
    __DIR__ . '/../../../../wp-load.php',
    __DIR__ . '/../../../wp-load.php',
    __DIR__ . '/../../wp-load.php',
    __DIR__ . '/../wp-load.php',
    __DIR__ . '/wp-load.php'
];

$wp_loaded = false;
foreach ($wp_load_paths as $path) {
    if (file_exists($path)) {
        require_once $path;
        $wp_loaded = true;
        break;
    }
}

if (!$wp_loaded) {
    die('❌ WordPress no encontrado');
}

echo "<h1>🔍 Debug HTML Generation</h1>";
echo "<p><strong>WordPress cargado:</strong> ✅</p>";

// Verificar que las funciones existen
echo "<h2>📋 Verificación de Funciones</h2>";
if (function_exists('wscp_build_quote_data_from_frontend')) {
    echo "<p>✅ <code>wscp_build_quote_data_from_frontend()</code> está definida</p>";
} else {
    echo "<p>❌ <code>wscp_build_quote_data_from_frontend()</code> NO está definida</p>";
}

if (function_exists('wscp_generate_preview_html_fallback')) {
    echo "<p>✅ <code>wscp_generate_preview_html_fallback()</code> está definida</p>";
} else {
    echo "<p>❌ <code>wscp_generate_preview_html_fallback()</code> NO está definida</p>";
}

// Datos de test
echo "<h2>🧪 Test de Generación de HTML</h2>";
$test_data = [
    'items' => [
        'direct' => [
            [
                'concept' => "Test Item",
                'units' => 1,
                'unit_cost' => 1000,
                'unit' => "pza"
            ]
        ],
        'support' => [],
        'admin' => [],
        'other' => []
    ],
    'items_flat' => [
        [
            'category' => "direct",
            'description' => "Test Item",
            'qty' => 1,
            'unit_price' => 1000,
            'unit' => "pza",
            'line_total' => 1000
        ]
    ],
    'parameters' => [
        'client' => "Test Client",
        'email' => "test@example.com",
        'project' => "Test Project",
        'address' => "Test Address",
        'notes' => "Test Notes",
        'company_name' => "Test Company",
        'company_email' => "company@example.com",
        'company_phone' => "123-456-7890",
        'company_address' => "Company Address"
    ],
    'totals' => [
        'subtotal' => 1000,
        'admin' => 150,
        'util' => 200,
        'base' => 1350,
        'baseWithPayment' => 1350,
        'paymentDiscount' => 0,
        'tax' => 216,
        'total' => 1566
    ],
    'subtotal' => 1000,
    'tax' => 216,
    'total' => 1566,
    'currency' => "MXN",
    'client_company' => "Test Client",
    'client_name' => "Test Client",
    'client_email' => "test@example.com",
    'client_address' => "Test Address",
    'project_name' => "Test Project",
    'notes' => "Test Notes",
    'quote_date' => "2025-01-18",
    'payment_terms' => "Pago al contado",
    'validity' => "15 días",
    'paymentConditions' => [
        'type' => "lista",
        'discountPercentage' => 0,
        'chargePercentage' => 0,
        'advancePercentage' => 50,
        'remainingDays' => 30,
        'creditDays' => 30,
        'customConditions' => "",
        'discountAmount' => 0,
        'chargeAmount' => 0,
        'advanceAmount' => 0,
        'remainingAmount' => 0,
        'finalAmount' => 1350
    ],
    'company_name' => "Test Company",
    'company_address_1' => "Company Address",
    'company_city' => "Test City",
    'company_state' => "Test State",
    'company_zip' => "12345",
    'company_phone' => "123-456-7890",
    'company_email' => "company@example.com",
    'company_logo_url' => "",
    'signature_name' => "Test Signature",
    'signature_role' => "Test Role",
    'bank_account' => "1234567890",
    'clabe' => "123456789012345678",
    'bank_name' => "Test Bank",
    'beneficiary' => "Test Beneficiary"
];

echo "<h3>📊 Datos de Test:</h3>";
echo "<pre>" . print_r($test_data, true) . "</pre>";

// Test 1: Construir datos
echo "<h3>🔧 Test 1: Construir datos</h3>";
try {
    $data = wscp_build_quote_data_from_frontend($test_data);
    echo "<p>✅ Datos construidos exitosamente</p>";
    echo "<p><strong>Datos construidos:</strong></p>";
    echo "<pre>" . print_r($data, true) . "</pre>";
} catch (Exception $e) {
    echo "<p>❌ Error al construir datos: " . $e->getMessage() . "</p>";
}

// Test 2: Generar HTML
echo "<h3>🎨 Test 2: Generar HTML</h3>";
try {
    $html = wscp_generate_preview_html_fallback($data);
    echo "<p>✅ HTML generado exitosamente</p>";
    echo "<p><strong>Longitud del HTML:</strong> " . strlen($html) . " caracteres</p>";
    
    if (empty($html)) {
        echo "<p>❌ HTML generado está VACÍO</p>";
    } else {
        echo "<p>✅ HTML generado tiene contenido</p>";
        echo "<h4>📄 Primeros 1000 caracteres del HTML:</h4>";
        echo "<pre>" . htmlspecialchars(substr($html, 0, 1000)) . "</pre>";
        
        echo "<h4>📄 Últimos 500 caracteres del HTML:</h4>";
        echo "<pre>" . htmlspecialchars(substr($html, -500)) . "</pre>";
        
        // Mostrar HTML completo en un iframe
        echo "<h4>🖼️ Vista previa del HTML:</h4>";
        echo "<iframe src='data:text/html;base64," . base64_encode($html) . "' width='100%' height='600px' style='border: 1px solid #ccc;'></iframe>";
    }
} catch (Exception $e) {
    echo "<p>❌ Error al generar HTML: " . $e->getMessage() . "</p>";
}

// Test 3: Verificar Dompdf
echo "<h3>📄 Test 3: Verificar Dompdf</h3>";
$autoload = __DIR__ . '/vendor/autoload.php';
if (file_exists($autoload)) {
    require_once $autoload;
    echo "<p>✅ Dompdf cargado desde vendor/autoload.php</p>";
} elseif (file_exists(__DIR__.'/lib/dompdf/autoload.inc.php')) {
    require_once __DIR__.'/lib/dompdf/autoload.inc.php';
    echo "<p>✅ Dompdf cargado desde lib/dompdf/autoload.inc.php</p>";
} else {
    echo "<p>❌ No se encontró autoloader de Dompdf</p>";
}

if (class_exists('Dompdf\Dompdf')) {
    echo "<p>✅ Clase Dompdf\\Dompdf está disponible</p>";
    
    // Test simple de PDF
    if (!empty($html)) {
        try {
            $dompdf = new \Dompdf\Dompdf();
            $dompdf->loadHtml('<h1>Test PDF</h1><p>Este es un test simple de PDF.</p>');
            $dompdf->setPaper('A4', 'portrait');
            $dompdf->render();
            $pdf_content = $dompdf->output();
            
            echo "<p>✅ PDF de test generado exitosamente: " . strlen($pdf_content) . " bytes</p>";
            
            // Test con HTML real
            $dompdf2 = new \Dompdf\Dompdf();
            $dompdf2->loadHtml($html);
            $dompdf2->setPaper('A4', 'portrait');
            $dompdf2->render();
            $pdf_content2 = $dompdf2->output();
            
            echo "<p>✅ PDF con HTML real generado: " . strlen($pdf_content2) . " bytes</p>";
            
            if (strlen($pdf_content2) < 1000) {
                echo "<p>⚠️ PDF muy pequeño, posiblemente vacío</p>";
            }
            
        } catch (Exception $e) {
            echo "<p>❌ Error al generar PDF: " . $e->getMessage() . "</p>";
        }
    } else {
        echo "<p>⚠️ No se puede probar PDF porque HTML está vacío</p>";
    }
} else {
    echo "<p>❌ Clase Dompdf\\Dompdf NO está disponible</p>";
}

?>

<style>
body { font-family: Arial, sans-serif; max-width: 1200px; margin: 0 auto; padding: 20px; }
code { background: #f1f1f1; padding: 2px 4px; border-radius: 3px; }
h1, h2, h3 { color: #333; }
p { margin: 10px 0; }
pre { background: #f8f9fa; padding: 15px; border-radius: 5px; overflow-x: auto; max-height: 300px; }
iframe { margin: 10px 0; }
</style>
