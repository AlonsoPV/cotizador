<?php
/**
 * Test de AJAX usando cURL para simular la petición del navegador
 * Acceder directamente: /wp-content/plugins/ws-cotizador-pro/test-curl-ajax.php
 */

// Cargar WordPress
$wp_load_paths = [
    dirname(dirname(dirname(__FILE__))) . '/wp-load.php',
    dirname(dirname(dirname(dirname(__FILE__)))) . '/wp-load.php',
    '../../../wp-load.php',
    '../../../../wp-load.php'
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
    die('WordPress no encontrado. Rutas probadas:<br>' . implode('<br>', $wp_load_paths));
}

echo '<h1>Test AJAX con cURL</h1>';

// Datos de prueba
$nonce = wp_create_nonce('wscp_pro_nonce');
$quote_data = json_encode([
    'items' => [
        'direct' => [
            [
                'concept' => 'Test Item',
                'units' => 1,
                'unit_cost' => 1000,
                'unit' => 'pza'
            ]
        ]
    ],
    'items_flat' => [
        [
            'category' => 'direct',
            'description' => 'Test Item',
            'qty' => 1,
            'unit_price' => 1000,
            'unit' => 'pza',
            'line_total' => 1000
        ]
    ],
    'parameters' => [
        'client' => 'Test Client',
        'email' => 'test@example.com',
        'project' => 'Test Project',
        'company_name' => 'Test Company',
        'company_email' => 'company@test.com'
    ],
    'totals' => [
        'subtotal' => 1000,
        'admin' => 150,
        'util' => 200,
        'base' => 1350,
        'tax' => 216,
        'total' => 1566
    ],
    'subtotal' => 1000,
    'tax' => 216,
    'total' => 1566,
    'currency' => 'MXN'
]);

$post_data = [
    'action' => 'wscp_generate_pdf',
    'nonce' => $nonce,
    'quote_data' => $quote_data
];

echo '<h2>Datos a enviar:</h2>';
echo '<pre>' . print_r($post_data, true) . '</pre>';

// URL de AJAX
$ajax_url = admin_url('admin-ajax.php');
echo '<h2>URL de AJAX:</h2>';
echo '<p>' . $ajax_url . '</p>';

// Configurar cURL
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $ajax_url);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($post_data));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 30);
curl_setopt($ch, CURLOPT_USERAGENT, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Content-Type: application/x-www-form-urlencoded',
    'X-Requested-With: XMLHttpRequest'
]);

// Ejecutar cURL
echo '<h2>Ejecutando cURL...</h2>';
$response = curl_exec($ch);
$http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);
curl_close($ch);

echo '<h2>Resultado:</h2>';
echo '<p>HTTP Code: ' . $http_code . '</p>';

if ($error) {
    echo '<p style="color: red;">Error cURL: ' . $error . '</p>';
} else {
    echo '<h3>Respuesta:</h3>';
    echo '<pre>' . htmlspecialchars($response) . '</pre>';
    
    // Verificar si es un error 403
    if ($http_code == 403) {
        echo '<h3 style="color: red;">❌ Error 403 Forbidden detectado</h3>';
        echo '<p>Esto indica que WordPress está bloqueando la petición antes de que llegue a nuestra función.</p>';
        
        // Verificar si hay plugins de seguridad
        $plugins_activos = get_option('active_plugins', []);
        $plugins_seguridad = [
            'wordfence/wordfence.php' => 'Wordfence Security',
            'sucuri-scanner/sucuri.php' => 'Sucuri Security',
            'ithemes-security-pro/ithemes-security-pro.php' => 'iThemes Security Pro',
            'all-in-one-wp-security-and-firewall/wp-security.php' => 'All In One WP Security'
        ];
        
        $plugins_detectados = [];
        foreach ($plugins_activos as $plugin) {
            if (isset($plugins_seguridad[$plugin])) {
                $plugins_detectados[] = $plugins_seguridad[$plugin];
            }
        }
        
        if (!empty($plugins_detectados)) {
            echo '<h4>Plugins de seguridad detectados:</h4>';
            echo '<ul>';
            foreach ($plugins_detectados as $plugin) {
                echo '<li>' . $plugin . '</li>';
            }
            echo '</ul>';
            echo '<p><strong>Recomendación:</strong> Desactiva temporalmente estos plugins para probar.</p>';
        }
    } elseif ($http_code == 200) {
        echo '<h3 style="color: green;">✅ Petición exitosa</h3>';
    } else {
        echo '<h3 style="color: orange;">⚠️ Código de respuesta inesperado: ' . $http_code . '</h3>';
    }
}

// Verificar logs del servidor
echo '<h2>Logs del servidor (últimas 10 líneas WSCP):</h2>';
$log_file = WP_CONTENT_DIR . '/debug.log';
if (file_exists($log_file)) {
    $logs = file_get_contents($log_file);
    $log_lines = explode("\n", $logs);
    $wscp_logs = array_filter($log_lines, function($line) {
        return strpos($line, 'WSCP') !== false;
    });
    
    $recent_logs = array_slice($wscp_logs, -10);
    
    if (!empty($recent_logs)) {
        echo '<pre>' . implode("\n", $recent_logs) . '</pre>';
    } else {
        echo '<p>No se encontraron logs de WSCP</p>';
    }
} else {
    echo '<p>Archivo de log no encontrado en: ' . $log_file . '</p>';
}

// Información del sistema
echo '<h2>Información del sistema:</h2>';
echo '<p>WordPress Version: ' . get_bloginfo('version') . '</p>';
echo '<p>PHP Version: ' . phpversion() . '</p>';
echo '<p>Usuario logueado: ' . (is_user_logged_in() ? 'Sí' : 'No') . '</p>';
echo '<p>User ID: ' . get_current_user_id() . '</p>';
echo '<p>Plugin activo: ' . (is_plugin_active('ws-cotizador-pro/ws-cotizador-pro.php') ? 'Sí' : 'No') . '</p>';
echo '<p>Función existe: ' . (function_exists('wscp_ajax_generate_pdf') ? 'Sí' : 'No') . '</p>';
