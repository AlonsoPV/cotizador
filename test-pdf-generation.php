<?php
/**
 * Script de prueba para verificar la generación de PDF
 * Ejecutar desde la línea de comandos para probar la función
 */

// Simular datos de prueba
$test_data = [
    'action' => 'wscp_generate_pdf',
    'nonce' => 'test_nonce',
    'quote_data' => json_encode([
        'items' => [
            'categoria1' => [
                [
                    'description' => 'Producto de prueba',
                    'qty' => 2,
                    'unit' => 'pza',
                    'unit_cost' => 1000,
                    'line_total' => 2000
                ]
            ]
        ],
        'params' => [
            'currency' => 'MXN',
            'admin_pct' => 10,
            'util_pct' => 20,
            'tax_rate' => 16
        ],
        'parameters' => [
            'company_name' => 'Empresa de Prueba',
            'company_email' => 'test@empresa.com',
            'company_phone' => '+52 55 1234 5678',
            'company_address' => 'Dirección de prueba 123',
            'client' => 'Cliente de Prueba',
            'client_company' => 'Empresa Cliente',
            'client_address' => 'Dirección del cliente 456'
        ]
    ])
];

// Simular $_POST
$_POST = $test_data;

// Simular $_SERVER
$_SERVER['REQUEST_METHOD'] = 'POST';
$_SERVER['HTTP_USER_AGENT'] = 'Test Script';

// Incluir WordPress (ajustar la ruta según tu instalación)
// require_once('../../../wp-config.php');

echo "Script de prueba para generación de PDF\n";
echo "=====================================\n\n";

echo "Datos de prueba:\n";
echo json_encode($test_data, JSON_PRETTY_PRINT);
echo "\n\n";

echo "Para probar completamente, ejecuta este script desde WordPress:\n";
echo "1. Accede a tu sitio WordPress\n";
echo "2. Ve a la página con el shortcode [wscp_pro]\n";
echo "3. Llena algunos datos\n";
echo "4. Haz clic en 'Descargar PDF'\n";
echo "5. Verifica los logs del servidor para ver los mensajes de debug\n\n";

echo "Logs a buscar:\n";
echo "- WSCP PDF: Iniciando generación de PDF\n";
echo "- WSCP PDF: POST data: ...\n";
echo "- WSCP PDF: Nonce verificado correctamente\n";
echo "- WSCP PDF: Datos recibidos: ...\n";
echo "- WSCP PDF: Datos construidos: ...\n";
echo "- WSCP PDF: HTML generado, longitud: ...\n";
echo "- WSCP PDF: PDF generado, tamaño: ... bytes\n";
?>
