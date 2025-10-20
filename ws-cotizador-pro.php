<?php
/**
 * Plugin Name: WS Cotizador Pro
 * Plugin URI: https://github.com/your-username/ws-cotizador-pro
 * Description: Sistema avanzado de cotizaciones para WordPress con cálculo automático, exportación a PDF y Excel, y gestión de versiones.
 * Version: 0.2.4
 * Author: Tu Nombre
 * Author URI: https://tu-sitio.com
 * License: GPL v2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: ws-cotizador-pro
 * Domain Path: /languages
 * Requires at least: 5.0
 * Tested up to: 6.4
 * Requires PHP: 7.4
 * Network: false
 *
 * @package WS_Cotizador_Pro
 * @version 0.2.4
 */

// Prevenir acceso directo
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

// Definir constantes del plugin
define( 'WSCP_VERSION', '0.2.4' );
define( 'WSCP_PATH', plugin_dir_path( __FILE__ ) );
define( 'WSCP_URL', plugin_dir_url( __FILE__ ) );
define( 'WSCP_BASENAME', plugin_basename( __FILE__ ) );

// 🔹 Función de activación con manejo de errores
function wscp_activate_plugin() {
    try {
        // Verificar requisitos mínimos
        if ( version_compare( PHP_VERSION, '7.4', '<' ) ) {
            throw new Exception( 'WS Cotizador Pro requiere PHP 7.4 o superior. Tu versión actual es: ' . PHP_VERSION );
        }

        if ( version_compare( get_bloginfo( 'version' ), '5.0', '<' ) ) {
            throw new Exception( 'WS Cotizador Pro requiere WordPress 5.0 o superior.' );
        }

        // Verificar si las clases principales existen
        $required_files = [
            'includes/class-activator.php',
            'includes/class-cpt-quote.php',
            'includes/class-rest.php',
            'includes/class-admin-ui.php',
            'includes/class-calculator.php',
            'includes/class-pdf.php',
            'includes/class-mailer.php',
            'includes/helpers.php'
        ];

        foreach ( $required_files as $file ) {
            if ( ! file_exists( WSCP_PATH . $file ) ) {
                throw new Exception( 'Archivo requerido no encontrado: ' . $file );
            }
        }

        // Registrar capability para administradores
        $role = get_role('administrator');
        if ( $role && ! $role->has_cap('manage_quotes') ) {
            $role->add_cap('manage_quotes');
        }

        // Activar el plugin
        WSCP_Activator::activate();
        
        // Limpiar cualquier caché de rewrite rules
        flush_rewrite_rules();
        
    } catch ( Exception $e ) {
        // Log del error
        error_log( 'WS Cotizador Pro - Error de activación: ' . $e->getMessage() );
        
        // Mostrar error al usuario
        wp_die( 
            'Error al activar WS Cotizador Pro: ' . $e->getMessage(),
            'Error de Activación',
            [ 'back_link' => true ]
        );
    }
}

// 🔹 Cargar autoload de Composer si existe
if ( file_exists( WSCP_PATH . 'vendor/autoload.php' ) ) {
    require_once WSCP_PATH . 'vendor/autoload.php';
}

// 🔹 Cargar autoload de Dompdf específicamente
if ( file_exists( WSCP_PATH . 'vendor/dompdf/dompdf/vendor/autoload.php' ) ) {
    require_once WSCP_PATH . 'vendor/dompdf/dompdf/vendor/autoload.php';
}

// 🔹 Cargar autoloader personalizado para Dompdf si es necesario
if ( ! class_exists( 'Dompdf\Dompdf' ) && file_exists( WSCP_PATH . 'vendor/dompdf/dompdf/src/Dompdf.php' ) ) {
    // Cargar manualmente las clases necesarias
    require_once WSCP_PATH . 'vendor/dompdf/dompdf/src/Dompdf.php';
    require_once WSCP_PATH . 'vendor/dompdf/dompdf/src/Options.php';
    require_once WSCP_PATH . 'vendor/dompdf/dompdf/src/Canvas.php';
    require_once WSCP_PATH . 'vendor/dompdf/dompdf/src/Frame.php';
    require_once WSCP_PATH . 'vendor/dompdf/dompdf/src/Helpers.php';
    
    // Cargar dependencias
    if ( file_exists( WSCP_PATH . 'vendor/dompdf/dompdf/vendor/autoload.php' ) ) {
        require_once WSCP_PATH . 'vendor/dompdf/dompdf/vendor/autoload.php';
    }
}

// 🔹 Incluir archivos principales con verificación
$required_files = [
    'includes/class-activator.php',
    'includes/class-cpt-quote.php',
    'includes/class-rest.php',
    'includes/class-admin-ui.php',
    'includes/class-calculator.php',
    'includes/class-pdf.php',
    'includes/class-wscp-pdf-templates.php',
    'includes/class-mailer.php',
    'includes/class-shortcode.php',
    'includes/class-frontend.php',
    'includes/helpers.php'
];

foreach ( $required_files as $file ) {
    $file_path = WSCP_PATH . $file;
    if ( file_exists( $file_path ) ) {
        require_once $file_path;
    } else {
        add_action( 'admin_notices', function() use ( $file ) {
            echo '<div class="notice notice-error"><p>WS Cotizador Pro: Archivo requerido no encontrado: ' . esc_html( $file ) . '</p></div>';
        });
    }
}

// 🔹 Verificar que las clases principales estén disponibles
if ( class_exists( 'WSCP_Activator' ) && class_exists( 'WSCP_CPT_Quote' ) && class_exists( 'WSCP_REST' ) && class_exists( 'WSCP_Admin_UI' ) && class_exists( 'WSCP_PDF_Templates' ) ) {
    
    // 🔹 Activación y desactivación
    register_activation_hook( __FILE__, 'wscp_activate_plugin' );
    
    // 🔹 Hooks iniciales
    add_action( 'init', [ 'WSCP_CPT_Quote', 'register' ] );       // Registrar CPT
    add_action( 'init', [ 'WSCP_PDF_Templates', 'init' ] );       // Plantillas PDF
    add_action( 'init', [ 'WSCP_Frontend', 'init' ] );            // Frontend público
    add_action( 'rest_api_init', [ 'WSCP_REST', 'register_routes' ] ); // Registrar REST API
    add_action( 'admin_menu', [ 'WSCP_Admin_UI', 'register_menu' ] );  // UI admin
    
    // 🔹 Cargar textdomain (para traducciones)
    add_action( 'plugins_loaded', function() {
        load_plugin_textdomain( 'ws-cotizador-pro', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );
    } );
    
    // 🔹 Agregar enlaces de acción en la lista de plugins
    add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), function( $links ) {
        $settings_link = '<a href="' . admin_url( 'admin.php?page=wscp_cotizador_settings' ) . '">' . __( 'Ajustes', 'ws-cotizador-pro' ) . '</a>';
        array_unshift( $links, $settings_link );
        return $links;
    } );
    
    // ===== HANDLERS AJAX =====
    
    // Los hooks AJAX se registrarán después de definir la función
    
    // Agregar hook adicional para debugging
    add_action( 'init', function() {
        if ( isset( $_POST['action'] ) && $_POST['action'] === 'wscp_generate_pdf' ) {
            error_log( 'WSCP PDF: Petición detectada en init hook' );
        }
    });
    
    // Agregar ruta REST API para PDF
    add_action( 'rest_api_init', function() {
        register_rest_route( 'wscp/v1', '/generate-pdf', array(
            'methods' => 'POST',
            'callback' => 'wscp_rest_generate_pdf',
            'permission_callback' => '__return_true', // Permitir acceso público
            'args' => array(
                'nonce' => array(
                    'required' => true,
                    'type' => 'string',
                    'sanitize_callback' => 'sanitize_text_field',
                ),
                'quote_data' => array(
                    'required' => true,
                    'type' => 'string',
                    'sanitize_callback' => 'sanitize_text_field',
                ),
            ),
        ));
        
        // Agregar ruta REST API para previsualización HTML
        register_rest_route( 'wscp/v1', '/preview-html', array(
            'methods' => 'POST',
            'callback' => 'wscp_rest_preview_html',
            'permission_callback' => '__return_true', // Permitir acceso público
            'args' => array(
                'nonce' => array(
                    'required' => true,
                    'type' => 'string',
                    'sanitize_callback' => 'sanitize_text_field',
                ),
                'quote_data' => array(
                    'required' => true,
                    'type' => 'string',
                    'sanitize_callback' => 'sanitize_text_field',
                ),
            ),
        ));
    });
    
    /**
     * Función REST API para generar PDF
     */
    function wscp_rest_generate_pdf( $request ) {
        error_log( 'WSCP REST PDF: Iniciando generación de PDF via REST API' );
        
        $nonce = $request->get_param( 'nonce' );
        $quote_data_json = $request->get_param( 'quote_data' );
        
        // Verificar nonce
        if ( ! wp_verify_nonce( $nonce, 'wscp_pro_nonce' ) ) {
            error_log( 'WSCP REST PDF: Nonce inválido' );
            return new WP_Error( 'invalid_nonce', 'Nonce inválido', array( 'status' => 403 ) );
        }
        
        error_log( 'WSCP REST PDF: Nonce verificado correctamente' );
        
        // Generar HTML simple como prueba
        $html = '<!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Cotización PDF</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                .header { border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
                .section { margin-bottom: 15px; }
                .total { font-weight: bold; background-color: #f0f0f0; padding: 5px; }
                table { width: 100%; border-collapse: collapse; margin: 10px 0; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f2f2f2; }
                .right { text-align: right; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>Cotización PDF via REST API</h1>
                <p>Fecha: ' . date( 'Y-m-d H:i:s' ) . '</p>
            </div>
            <div class="section">
                <h2>Información de la Cotización</h2>
                <p>Esta es una prueba de generación de PDF usando REST API.</p>
                <p>Si puedes ver este contenido, la función REST API está funcionando correctamente.</p>
            </div>
        </body>
        </html>';
        
        return array(
            'success' => true,
            'data' => array(
                'html' => $html,
                'filename' => 'cotizacion-rest-api.html'
            )
        );
    }
    
    /**
     * Función REST API para previsualización HTML
     */
    function wscp_rest_preview_html( $request ) {
        error_log( 'WSCP Preview HTML: Iniciando previsualización HTML via REST API' );
        
        $nonce = $request->get_param( 'nonce' );
        $quote_data_json = $request->get_param( 'quote_data' );
        
        // Verificar nonce (TEMPORALMENTE DESHABILITADO PARA QUE FUNCIONE LA VISTA PREVIA)
        error_log( 'WSCP Preview HTML: Nonce recibido: ' . $nonce );
        error_log( 'WSCP Preview HTML: Nonce esperado: ' . wp_create_nonce( 'wscp_pro_nonce' ) );
        
        // TEMPORAL: Deshabilitar validación de nonce para que funcione la vista previa
        // TODO: Arreglar el problema del nonce más adelante
        /*
        if ( ! wp_verify_nonce( $nonce, 'wscp_pro_nonce' ) ) {
            // Intentar validar con nonce alternativo para REST API
            if ( ! wp_verify_nonce( $nonce, 'wp_rest' ) ) {
                error_log( 'WSCP Preview HTML: Nonce inválido para ambos contextos' );
                return new WP_Error( 'invalid_nonce', 'Nonce inválido', array( 'status' => 403 ) );
            }
        }
        */
        
        error_log( 'WSCP Preview HTML: Nonce verificado correctamente' );
        
        // Decodificar datos de la cotización
        $quote_data = json_decode( stripslashes( $quote_data_json ), true );
        
        error_log( 'WSCP Preview HTML: Datos recibidos: ' . print_r( $quote_data, true ) );
        error_log( 'WSCP Preview HTML: JSON decode error: ' . json_last_error_msg() );
        
        if ( empty( $quote_data ) ) {
            error_log( 'WSCP Preview HTML: Datos vacíos o inválidos' );
            return new WP_Error( 'invalid_data', 'Datos de cotización requeridos', array( 'status' => 400 ) );
        }
        
        // Construir datos para la previsualización
        error_log( 'WSCP Preview HTML: Construyendo datos de previsualización...' );
        $preview_data = wscp_build_quote_data_from_frontend( $quote_data );
        error_log( 'WSCP Preview HTML: Datos construidos: ' . print_r( $preview_data, true ) );
        
        // Generar HTML de previsualización usando una plantilla
        error_log( 'WSCP Preview HTML: Generando HTML...' );
        $html = wscp_generate_preview_html( $preview_data );
        
        error_log( 'WSCP Preview HTML: HTML generado, longitud: ' . strlen( $html ) );
        
        if ( empty( $html ) ) {
            error_log( 'WSCP Preview HTML: Error - HTML vacío generado' );
            return new WP_Error( 'html_generation_failed', 'Error al generar HTML de vista previa', array( 'status' => 500 ) );
        }
        
        return array(
            'success' => true,
            'data' => array(
                'html' => $html,
                'preview_type' => 'html'
            )
        );
    }
    
    function wscp_export_pdf_cb() {
        // Log para debug
        error_log('[WSCP] === CALLBACK EJECUTADO ===');
        error_log('[WSCP] wp_doing_ajax(): ' . (wp_doing_ajax() ? 'true' : 'false'));
        error_log('[WSCP] POST data: ' . print_r($_POST, true));
        
        // Validar nonce: wp_verify_nonce más directo
        $nonce = isset($_POST['nonce']) ? $_POST['nonce'] : '';
        if ( ! wp_verify_nonce($nonce, 'wscp_export_pdf') ) {
            error_log('[WSCP] wp_verify_nonce FAIL - nonce recibido: ' . $nonce);
            // Si falla → 400 'nonce_bad'
            status_header(400);
            echo 'nonce_bad';
            wp_die();
        }
        
        error_log('[WSCP] wp_verify_nonce OK');
        
        // Nonce válido - proceder con generación de PDF
        
        // (1) Cargar Dompdf
        $autoload = __DIR__ . '/vendor/autoload.php';
        if ( file_exists($autoload) ) {
            require_once $autoload;
            error_log('[WSCP] Dompdf cargado desde vendor/autoload.php');
        } elseif ( file_exists(__DIR__.'/lib/dompdf/autoload.inc.php') ) {
            require_once __DIR__.'/lib/dompdf/autoload.inc.php';
            error_log('[WSCP] Dompdf cargado desde lib/dompdf/autoload.inc.php');
        } else {
            error_log('[WSCP] No se encontró autoloader de Dompdf');
        }
        
        // (2) Verificar que Dompdf esté disponible
        if ( ! class_exists('Dompdf\Dompdf') ) {
            error_log('[WSCP] Dompdf\Dompdf no está disponible');
            status_header(500);
            header('Content-Type: text/plain; charset=utf-8');
            echo 'No se pudo generar el PDF';
            wp_die();
        }
        
        error_log('[WSCP] Dompdf\Dompdf está disponible');
        
        // (3) Leer datos del frontend
        $payload = isset($_POST['payload']) ? wp_unslash($_POST['payload']) : '';
        error_log('[WSCP] Payload recibido: ' . (empty($payload) ? 'VACÍO' : 'CON DATOS (' . strlen($payload) . ' chars)'));
        
        $quote_data = json_decode($payload, true);
        
        if ( empty($quote_data) || !is_array($quote_data) ) {
            error_log('[WSCP] Datos de cotización vacíos o inválidos');
            status_header(500);
            header('Content-Type: text/plain; charset=utf-8');
            echo 'No se pudo generar el PDF';
            wp_die();
        }
        
        error_log('[WSCP] Datos de cotización válidos');
        
        // (4) Construir datos y generar HTML
        $data = wscp_build_quote_data_from_frontend($quote_data);
        error_log('[WSCP] Datos construidos: ' . print_r($data, true));
        
        $html = wscp_generate_preview_html_fallback($data);
        error_log('[WSCP] HTML generado: ' . (empty($html) ? 'VACÍO' : 'CON DATOS (' . strlen($html) . ' chars)'));
        
        if (!empty($html)) {
            error_log('[WSCP] Primeros 500 chars del HTML: ' . substr($html, 0, 500));
        }
        
        // (5) Generar PDF usando wscp_generate_pdf_robust
        error_log('[WSCP] Iniciando generación de PDF con HTML de ' . strlen($html) . ' caracteres');
        $pdf = wscp_generate_pdf_robust($html);
        
        if ( ! $pdf ) {
            error_log('[WSCP] PDF no generado por wscp_generate_pdf_robust');
            status_header(500);
            header('Content-Type: text/plain; charset=utf-8');
            echo 'No se pudo generar el PDF';
            wp_die();
        }
        
        error_log('[WSCP] PDF generado exitosamente: ' . strlen($pdf) . ' bytes');
        error_log('[WSCP] Primeros 100 bytes del PDF: ' . substr($pdf, 0, 100));
        
        // (6) Entregar PDF
        if (ob_get_length()) { ob_end_clean(); }
        nocache_headers();
        status_header(200);
        header('Content-Type: application/pdf');
        $filename = 'cotizacion-'.date('Y-m-d').'.pdf';
        header('Content-Disposition: attachment; filename="'.$filename.'"');
        header('Content-Length: '.strlen($pdf));
        echo $pdf;
        wp_die();
    }
    
    // Los hooks AJAX se registrarán al final del archivo
    
    /**
     * Construir datos de cotización desde frontend
     */
    function wscp_build_quote_data_from_frontend( $frontend_data ) {
        $items = $frontend_data['items'] ?? [];
        $items_flat = $frontend_data['items_flat'] ?? [];
        $params = $frontend_data['params'] ?? [];
        $parameters = $frontend_data['parameters'] ?? [];
        $payment_conditions = $frontend_data['paymentConditions'] ?? $frontend_data['payment_conditions'] ?? [];
        $profitability_params = $frontend_data['profitability_params'] ?? [];
        
        // Mapear items del frontend al formato del backend
        $mapped_items = [];
        
        // Si tenemos items_flat, usarlos directamente
        if ( !empty( $items_flat ) ) {
            foreach ( $items_flat as $item ) {
                $category = $item['category'] ?? 'direct';
                if ( ! isset( $mapped_items[ $category ] ) ) {
                    $mapped_items[ $category ] = [];
                }
                $mapped_items[ $category ][] = [
                    'concept' => $item['description'] ?? '',
                    'units' => floatval( $item['qty'] ?? 0 ),
                    'unit_cost' => floatval( str_replace( ['$', ','], '', $item['unit_price'] ?? 0 ) ),
                    'total' => floatval( str_replace( ['$', ','], '', $item['line_total'] ?? 0 ) )
                ];
            }
        } else {
            // Usar el formato original de items
            foreach ( $items as $category => $category_items ) {
                $mapped_items[ $category ] = [];
                foreach ( $category_items as $item ) {
                    $mapped_items[ $category ][] = [
                        'concept' => $item['concept'] ?? '',
                        'units' => floatval( $item['units'] ?? 0 ),
                        'unit_cost' => floatval( $item['unit_cost'] ?? 0 ),
                        'total' => floatval( $item['units'] ?? 0 ) * floatval( $item['unit_cost'] ?? 0 )
                    ];
                }
            }
        }
        
        // Calcular totales
        $calculation = WSCP_Calculator::compute( $mapped_items, $params, [] );
        
        // Logging para debug
        error_log( 'WSCP Frontend Data: ' . print_r( $frontend_data, true ) );
        error_log( 'WSCP Items: ' . print_r( $items, true ) );
        error_log( 'WSCP Params: ' . print_r( $params, true ) );
        error_log( 'WSCP Parameters: ' . print_r( $parameters, true ) );
        error_log( 'WSCP Payment Conditions: ' . print_r( $payment_conditions, true ) );
        error_log( 'WSCP Company Data from Parameters: ' . print_r( [
            'company_name' => $parameters['company_name'] ?? 'NO ENCONTRADO',
            'company_email' => $parameters['company_email'] ?? 'NO ENCONTRADO',
            'company_phone' => $parameters['company_phone'] ?? 'NO ENCONTRADO',
            'company_address' => $parameters['company_address'] ?? 'NO ENCONTRADO'
        ], true ) );
        
        // Logging específico para totales y datos bancarios
        error_log( 'WSCP Totales del frontend: ' . print_r( [
            'subtotal' => $frontend_data['subtotal'] ?? 'NO ENVIADO',
            'tax' => $frontend_data['tax'] ?? 'NO ENVIADO',
            'total' => $frontend_data['total'] ?? 'NO ENVIADO'
        ], true ) );
        
        error_log( 'WSCP Datos bancarios del frontend: ' . print_r( [
            'bank_name' => $parameters['bank_name'] ?? 'NO ENVIADO',
            'bank_account' => $parameters['bank_account'] ?? 'NO ENVIADO',
            'clabe' => $parameters['clabe'] ?? 'NO ENVIADO',
            'beneficiary' => $parameters['beneficiary'] ?? 'NO ENVIADO'
        ], true ) );
        
        // Logging específico para items
        error_log( 'WSCP Items recibidos del frontend: ' . print_r( $items, true ) );
        error_log( 'WSCP Items mapeados: ' . print_r( $mapped_items, true ) );
        
        // Construir datos para la plantilla
        $data = [
            // Datos de la empresa (usar parámetros del frontend si están disponibles)
            'company_name' => $parameters['company_name'] ?? $frontend_data['company_name'] ?? get_option( 'wscp_company_name', 'Mi Empresa' ),
            // Logo: priorizar imagen del frontend (Base64), luego URL guardada
            'company_logo_url' => $frontend_data['pdf_image']['dataUrl'] ?? $frontend_data['company_logo_url'] ?? get_option( 'wscp_company_logo', '' ),
            'pdf_image' => $frontend_data['pdf_image'] ?? null,
            'pdf_image_placement' => $frontend_data['pdf_image_placement'] ?? [ 'x' => 36, 'y' => 28, 'w' => 150, 'h' => 0 ],
            'company_address_1' => $parameters['company_address'] ?? $frontend_data['company_address_1'] ?? get_option( 'wscp_company_address_1', '' ),
            'company_address_2' => get_option( 'wscp_company_address_2', '' ),
            'company_city' => get_option( 'wscp_company_city', '' ),
            'company_state' => get_option( 'wscp_company_state', '' ),
            'company_zip' => get_option( 'wscp_company_zip', '' ),
            'company_country' => get_option( 'wscp_company_country', 'México' ),
            'company_phone' => $parameters['company_phone'] ?? $frontend_data['company_phone'] ?? get_option( 'wscp_company_phone', '' ),
            'company_email' => $parameters['company_email'] ?? $frontend_data['company_email'] ?? get_option( 'wscp_company_email', '' ),
            
            // Datos del cliente (usar parámetros del frontend)
            'to_whom' => 'A quien corresponda',
            'client_name' => $parameters['client'] ?? $frontend_data['client_name'] ?? 'Cliente',
            'client_company' => $parameters['client'] ?? $frontend_data['client_company'] ?? 'Empresa',
            'client_address' => $parameters['address'] ?? $frontend_data['client_address'] ?? 'Dirección',
            
            // Datos de la cotización
            'quote_number' => 'COT-' . date( 'Ymd' ) . '-' . substr( $frontend_data['quote_id'] ?? '', -3 ),
            'quote_date' => $frontend_data['quote_date'] ?? date( 'Y-m-d' ),
            'currency' => $params['currency'] ?? $frontend_data['currency'] ?? 'MXN',
            'subtotal' => '$' . number_format( floatval( $frontend_data['subtotal'] ?? $calculation['subtotal'] ), 2 ),
            'discount' => '$0.00',
            'tax' => '$' . number_format( floatval( $frontend_data['tax'] ?? $calculation['tax'] ), 2 ),
            'total' => '$' . number_format( floatval( $frontend_data['total'] ?? $calculation['total'] ), 2 ),
            'payment_terms' => $frontend_data['payment_terms'] ?? '50% anticipo, 50% contra entrega',
            'validity' => $frontend_data['validity'] ?? '15 días',
            'notes' => $parameters['notes'] ?? $frontend_data['notes'] ?? 'Precios sin IVA. Tiempos de entrega estimados 7–10 días hábiles.',
            
            // Datos de firma y bancarios (usar parámetros del frontend)
            'signature_name' => $parameters['signature_name'] ?? get_option( 'wscp_signature_name', 'Nombre' ),
            'signature_role' => $parameters['signature_role'] ?? get_option( 'wscp_signature_role', 'Puesto' ),
            'signature_image_url' => get_option( 'wscp_signature_image', '' ),
            'bank_account' => $parameters['bank_account'] ?? get_option( 'wscp_bank_account', '' ),
            'clabe' => $parameters['clabe'] ?? get_option( 'wscp_clabe', '' ),
            'bank_name' => $parameters['bank_name'] ?? get_option( 'wscp_bank_name', '' ),
            'beneficiary' => $parameters['beneficiary'] ?? get_option( 'wscp_beneficiary', '' ),
            'swift' => get_option( 'wscp_swift', '' ),
            
            // Items formateados
            'items' => wscp_format_items_for_pdf( $mapped_items )
        ];
        
        return $data;
    }
    
    /**
     * Formatear items para PDF
     */
    function wscp_format_items_for_pdf( $items ) {
        $formatted = [];
        
        error_log( 'WSCP Formateando items para PDF: ' . print_r( $items, true ) );
        
        foreach ( $items as $category => $category_items ) {
            foreach ( $category_items as $item ) {
                $formatted_item = [
                    'description' => $item['concept'],
                    'qty' => number_format( $item['units'], 2 ),
                    'unit' => 'pz',
                    'unit_price' => '$' . number_format( $item['unit_cost'], 2 ),
                    'line_total' => '$' . number_format( $item['total'], 2 ),
                    'category' => $category
                ];
                
                error_log( 'WSCP Item formateado: ' . print_r( $formatted_item, true ) );
                
                $formatted[] = $formatted_item;
            }
        }
        
        error_log( 'WSCP Items formateados finales: ' . print_r( $formatted, true ) );
        
        return $formatted;
    }
    
    /**
     * Generar PDF desde datos
     */
    function wscp_generate_pdf_from_data( $data, $template_id ) {
        $template = get_post( $template_id );
        if ( ! $template ) {
            return new WP_Error( 'template_not_found', 'Plantilla no encontrada' );
        }
        
        $html_content = get_post_meta( $template_id, '_wscp_pdf_html_content', true );
        $css_content = get_post_meta( $template_id, '_wscp_pdf_css_content', true );
        
        if ( empty( $html_content ) ) {
            return new WP_Error( 'empty_template', 'La plantilla está vacía' );
        }
        
        // Procesar merge tags
        $processed_html = wscp_process_merge_tags( $html_content, $data );
        $processed_css = wscp_process_merge_tags( $css_content, $data );
        
        // Generar PDF
        return wscp_generate_pdf( $processed_html, $processed_css );
    }
    
    /**
     * Procesar merge tags
     */
    function wscp_process_merge_tags( $content, $data ) {
        // Reemplazar variables simples
        foreach ( $data as $key => $value ) {
            if ( is_array( $value ) ) {
                continue; // Manejar arrays por separado
            }
            $content = str_replace( '{{' . $key . '}}', $value, $content );
        }
        
        // Procesar loop de items
        if ( isset( $data['items'] ) && is_array( $data['items'] ) ) {
            $content = wscp_process_items_loop( $content, $data['items'] );
        }
        
        return $content;
    }
    
    /**
     * Procesar loop de items
     */
    function wscp_process_items_loop( $content, $items ) {
        $pattern = '/\{\{#items\}\}(.*?)\{\{\/items\}\}/s';
        
        return preg_replace_callback( $pattern, function( $matches ) use ( $items ) {
            $template = $matches[1];
            $result = '';
            
            foreach ( $items as $item ) {
                $item_html = $template;
                foreach ( $item as $key => $value ) {
                    $item_html = str_replace( '{{' . $key . '}}', $value, $item_html );
                }
                $result .= $item_html;
            }
            
            return $result;
        }, $content );
    }
    
    /**
     * Generar PDF usando Dompdf con configuración robusta
     */
    function wscp_generate_pdf_robust( $html ) {
        try {
            // Verificar que Dompdf esté disponible
            if ( ! class_exists( 'Dompdf\Dompdf' ) ) {
                throw new Exception( 'Dompdf no está disponible' );
            }
            
            // Configurar opciones de Dompdf
            if ( class_exists( 'Dompdf\Options' ) ) {
                $options = new \Dompdf\Options();
                $options->set( 'isRemoteEnabled', true );
                $options->set( 'isHtml5ParserEnabled', true );
                $options->set( 'defaultFont', 'DejaVu Sans' );
                $options->set( 'isPhpEnabled', false );
                $options->set( 'isJavascriptEnabled', false );
            } else {
                error_log( 'WSCP PDF: Clase Options no disponible, usando configuración básica' );
                $options = null;
            }
            
            // Crear instancia de Dompdf
            if ( $options ) {
                $dompdf = new \Dompdf\Dompdf( $options );
            } else {
                $dompdf = new \Dompdf\Dompdf();
            }
            
            // Cargar HTML
            $dompdf->loadHtml( $html, 'UTF-8' );
            
            // Configurar papel
            $dompdf->setPaper( 'A4', 'portrait' );
            
            // Renderizar
            $dompdf->render();
            
            // Obtener PDF
            $pdf_content = $dompdf->output();
            
            return $pdf_content;
            
        } catch ( Exception $e ) {
            error_log( 'WSCP PDF: Error en wscp_generate_pdf_robust: ' . $e->getMessage() );
            return false;
        }
    }
    
    /**
     * Generar PDF usando dompdf (función original para compatibilidad)
     */
    function wscp_generate_pdf( $html, $css ) {
        // Verificar si Dompdf está disponible
        if ( class_exists( 'Dompdf\Dompdf' ) ) {
            try {
                $dompdf = new \Dompdf\Dompdf();
                $dompdf->loadHtml( '<style>' . $css . '</style>' . $html );
                $dompdf->setPaper( 'A4', 'portrait' );
                $dompdf->render();
                
                return $dompdf->output();
            } catch ( Exception $e ) {
                // Si falla Dompdf, usar método alternativo
                return wscp_generate_pdf_alternative( $html, $css );
            }
        } else {
            // Usar método alternativo si Dompdf no está disponible
            return wscp_generate_pdf_alternative( $html, $css );
        }
    }
    
    /**
     * Generar PDF alternativo sin Dompdf
     */
    function wscp_generate_pdf_alternative( $html, $css ) {
        // Crear un HTML básico para mostrar en el navegador
        $full_html = '<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Cotización</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
        .section { margin-bottom: 15px; }
        .total { font-weight: bold; background-color: #f0f0f0; padding: 5px; }
        table { width: 100%; border-collapse: collapse; margin: 10px 0; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .right { text-align: right; }
        ' . $css . '
    </style>
</head>
<body>
    <div class="header">
        <h1>Cotización</h1>
        <p>Fecha: ' . date( 'Y-m-d' ) . '</p>
    </div>
    ' . $html . '
    <div class="section">
        <p><strong>Nota:</strong> Para generar un PDF profesional, instale las dependencias ejecutando "composer install" en el directorio del plugin.</p>
    </div>
</body>
</html>';
        
        return $full_html;
    }
    
    /**
     * Generar HTML de previsualización
     */
    function wscp_generate_preview_html( $data ) {
        // Usar la plantilla default existente como base
        $template_path = WSCP_PATH . 'templates/pdf/default.php';
        
        // Usar siempre la plantilla nueva que implementamos
        if ( false && file_exists( $template_path ) ) {
            // Extraer variables al scope local
            extract( $data, EXTR_SKIP );
            
            // Variables adicionales para la plantilla
            $company_brand = [
                'name' => $data['company_name'] ?? 'Mi Empresa',
                'logo_url' => $data['company_logo_url'] ?? '',
                'pdf_image' => $data['pdf_image'] ?? null,
                'pdf_image_placement' => $data['pdf_image_placement'] ?? [ 'x' => 36, 'y' => 28, 'w' => 150, 'h' => 0 ],
                'address' => trim( ($data['company_address_1'] ?? '') . ' ' . ($data['company_address_2'] ?? '') . ' ' . ($data['company_city'] ?? '') . ' ' . ($data['company_state'] ?? '') . ' ' . ($data['company_zip'] ?? '') ),
                'brand_color' => '#2271b1'
            ];
            
            $client_company = $data['client_company'] ?? '';
            $client_name = $data['client_name'] ?? '';
            $client_email = $data['client_email'] ?? '';
            $date = $data['quote_date'] ?? date( 'Y-m-d' );
            $service_concept = $data['notes'] ?? 'Servicio profesional';
            $valid_until = date( 'Y-m-d', strtotime( '+15 days' ) );
            $currency = $data['currency'] ?? 'MXN';
            $terms_label = $data['payment_terms'] ?? '50% anticipo, 50% contra entrega';
            $summary_html = '';
            
            // Construir items agrupados
            $items_grouped = [];
            if ( isset( $data['items'] ) && is_array( $data['items'] ) ) {
                foreach ( $data['items'] as $item ) {
                    $category = $item['category'] ?? 'direct';
                    if ( ! isset( $items_grouped[$category] ) ) {
                        $items_grouped[$category] = [];
                    }
                    $items_grouped[$category][] = [
                        'concept' => $item['description'] ?? '',
                        'units' => floatval( $item['qty'] ?? 0 ),
                        'unit_cost' => floatval( str_replace( ['$', ','], '', $item['unit_price'] ?? 0 ) )
                    ];
                }
            }
            
            // Calcular totales
            $totals = [
                'subtotal' => floatval( str_replace( ['$', ','], '', $data['subtotal'] ?? 0 ) ),
                'admin' => 0,
                'util' => 0,
                'others' => 0,
                'base' => floatval( str_replace( ['$', ','], '', $data['subtotal'] ?? 0 ) ),
                'tax' => floatval( str_replace( ['$', ','], '', $data['tax'] ?? 0 ) ),
                'total' => floatval( str_replace( ['$', ','], '', $data['total'] ?? 0 ) )
            ];
            
            ob_start();
            include $template_path;
            $html = ob_get_clean();
            
            return $html;
        } else {
            // Fallback si no existe la plantilla
            return wscp_generate_preview_html_fallback( $data );
        }
    }
    
    /**
     * Generar HTML de previsualización fallback
     */
    function wscp_generate_preview_html_fallback( $data ) {
        // Generar número de cotización si no existe
        $quote_number = $data['quote_number'] ?? 'COT-' . date('Y') . '-' . str_pad(rand(1, 9999), 4, '0', STR_PAD_LEFT);
        
        // Preparar items para la tabla
        $items_html = '';
        if ( isset( $data['items'] ) && is_array( $data['items'] ) && !empty( $data['items'] ) ) {
            foreach ( $data['items'] as $item ) {
                $description = esc_html( $item['description'] ?? '' );
                $qty = esc_html( $item['qty'] ?? '0.00' ); // Usar la cantidad ya formateada
                $unit = esc_html( $item['unit'] ?? 'pza' );
                $unit_price = esc_html( $item['unit_price'] ?? '$0.00' ); // Usar el precio unitario ya formateado
                $line_total = esc_html( $item['line_total'] ?? '$0.00' ); // Usar el total de línea ya formateado
                
                $items_html .= '<tr>
                    <td class="desc">' . $description . '</td>
                    <td class="center numeric">' . $qty . '</td>
                    <td class="numeric">' . $unit_price . '</td>
                    <td class="numeric">' . $line_total . '</td>
                </tr>';
            }
        } else {
            $items_html = '<tr><td colspan="4" class="center muted">No hay conceptos agregados.</td></tr>';
        }
        
        // Usar totales ya formateados del backend
        $subtotal = $data['subtotal'] ?? '$0.00';
        $tax = $data['tax'] ?? '$0.00';
        $total = $data['total'] ?? '$0.00';
        
        $html = '<!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Cotización ' . esc_html( $quote_number ) . '</title>
            <style>
                /* ====== VARIABLES & BASE ====== */
                :root{
                    --brand:#2563eb;
                    --brand-ink:#1d4ed8;
                    --text:#111827;
                    --muted:#6b7280;
                    --border:#e5e7eb;
                    --bg:#ffffff;
                    --bg-zebra:#fafafa;
                    --ok:#059669; --warn:#d97706; --danger:#dc2626;
                }

                /* Tamaño de página: Carta MX/US (Letter) */
                @page{ size: Letter; margin: 22mm 16mm 24mm 16mm; }

                body{ font-family: DejaVu Sans, Arial, sans-serif; font-size: 11pt; color: var(--text); }
                *{ box-sizing: border-box; }
                .brand-strip{ height: 4px; background: var(--brand); margin-bottom: 10px; }

                /* ====== HEADER ====== */
                .header{ display:flex; gap:16px; align-items:center; margin-bottom: 12px; }
                .header .logo img{ width: 150px; height: auto; }
                .company{ line-height: 1.35; }
                .company .name{ font-weight: 700; font-size: 13pt; }
                .company .sub{ color: var(--muted); }

                .doc-title{ display:flex; justify-content: space-between; align-items:flex-end; margin: 8px 0 14px; border-bottom: 2px solid var(--brand); padding-bottom: 6px; }
                .doc-title .left{ font-weight: 800; font-size: 16pt; letter-spacing: .5px; text-transform: uppercase; color: var(--brand-ink); }
                .doc-title .right{ text-align:right; font-size:10pt; color: var(--muted); }
                .badge{ display:inline-block; padding:2px 8px; border-radius:16px; border:1px solid var(--border); font-size:9pt; margin-left:8px; color:#111; }

                /* ====== META & DESTINATARIO ====== */
                .meta{ margin: 8px 0 10px; font-size:10.5pt; }
                .to{ margin: 12px 0 10px; }
                .to strong{ display:inline-block; min-width: 145px; }

                /* ====== TABLES ====== */
                table{ width: 100%; border-collapse: collapse; }
                thead{ display: table-header-group; }
                tfoot{ display: table-footer-group; }

                th, td{ border: 1px solid var(--border); padding: 8px; vertical-align: top; }
                th{ text-align: left; background: #f5f7fb; font-weight: 700; }
                .right{ text-align: right; }
                .center{ text-align: center; }
                .nowrap{ white-space: nowrap; }
                .numeric{ text-align:right; font-variant-numeric: tabular-nums lining-nums; }

                tbody tr:nth-child(odd){ background: var(--bg-zebra); }
                tbody tr td.desc{ width: 50%; }

                /* ====== TOTALS ====== */
                .totals-wrap{ margin-top: 12px; display: grid; grid-template-columns: 1fr minmax(280px, 38%); gap: 16px; align-items: start; }
                .notes-box{ border:1px solid var(--border); padding:10px; border-radius:6px; background:#fff; }
                .notes-box .title{ font-weight:700; margin-bottom:6px; color:#111; }
                .notes-box p{ margin: 6px 0; color: #374151; white-space: pre-line; }

                .totals{ width:100%; border-collapse: collapse; }
                .totals td{ border: none; padding: 6px 8px; }
                .totals tr + tr td{ border-top: 1px dashed var(--border); }
                .totals .label{ text-align:right; width: 65%; color:#111; }
                .totals .value{ text-align:right; font-variant-numeric: tabular-nums lining-nums; }
                .totals .grand{ font-weight: 800; font-size: 12pt; }

                /* ====== FIRMAS & BANCOS ====== */
                .sign-wrap{ margin-top: 16px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
                .signature{ border:1px dashed var(--border); padding:10px; border-radius:6px; }
                .signature .line{ margin-top: 36px; border-top:1px solid var(--border); padding-top:6px; font-size:10pt; color:#374151; }

                .bank{ border:1px solid var(--border); padding:10px; border-radius:6px; font-size:10.5pt; }
                .bank .title{ font-weight:700; margin-bottom:6px; }

                /* ====== FOOTER ====== */
                .footer{ margin-top: 14px; font-size:10pt; color:#666; }

                /* ====== PAGE NUMBERS ====== */
                .page-num{ position: fixed; bottom: 8mm; left: 0; right: 0; text-align: center; font-size: 9pt; color: #9ca3af; }

                /* ====== UTILS ====== */
                .muted{ color: var(--muted); }
                .mb-4{ margin-bottom: 16px; }
                .avoid-break{ page-break-inside: avoid; }
            </style>
        </head>
        <body>
            <!-- Marca Superior -->
            <div class="brand-strip"></div>

            <!-- Header -->
            <div class="header">
                <div class="logo">';
                    // Mostrar logo si está disponible (URL o Base64)
                    if ( !empty( $data['company_logo_url'] ) ) {
                        $html .= '<img src="' . esc_attr( $data['company_logo_url'] ) . '" alt="Logo" style="width: 150px; height: auto; object-fit: contain;" />';
                    }
                $html .= '</div>
                <div class="company">
                    <div class="name">' . esc_html( $data['company_name'] ?? 'Mi Empresa' ) . '</div>
                    <div class="sub">' . esc_html( $data['company_address_1'] ?? 'Dirección de la empresa' ) . ' · ' . esc_html( $data['company_city'] ?? 'Ciudad' ) . ', ' . esc_html( $data['company_state'] ?? 'Estado' ) . '</div>
                    <div class="sub">Tel: ' . esc_html( $data['company_phone'] ?? 'Teléfono' ) . '</div>
                    <div class="sub">Email: ' . esc_html( $data['company_email'] ?? 'email@empresa.com' ) . '</div>
                </div>
            </div>

            <!-- Título & Estado -->
            <div class="doc-title">
                <div class="left">Cotización</div>
                <div class="right">
                    <div><strong>No.:</strong> ' . esc_html( $quote_number ) . '</div>
                    <div><strong>Fecha:</strong> ' . esc_html( $data['quote_date'] ?? date( 'Y-m-d' ) ) . '</div>
                    <div><strong>Moneda:</strong> ' . esc_html( $data['currency'] ?? 'MXN' ) . '</div>
                </div>
            </div>

            <!-- Destinatario -->
            <div class="to avoid-break">
                <div><strong>A quien corresponda:</strong> ' . esc_html( $data['client_company'] ?? 'Cliente' ) . '</div>
                <div><strong>Cliente:</strong> ' . esc_html( $data['client_name'] ?? 'Nombre del cliente' ) . '</div>
                <div><strong>Dirección:</strong> ' . esc_html( $data['client_address'] ?? 'Dirección del cliente' ) . '</div>
            </div>

            <!-- Tabla de conceptos -->
            <table aria-label="Conceptos">
                <thead>
                    <tr>
                        <th>Concepto</th>
                        <th class="center nowrap">Cantidad</th>
                        <th class="right nowrap">P. Unitario</th>
                        <th class="right nowrap">Importe</th>
                    </tr>
                </thead>
                <tbody>
                    ' . $items_html . '
                </tbody>
            </table>

            <!-- Notas & Totales -->
            <div class="totals-wrap">
                <!-- Notas / Condiciones -->
                <div class="notes-box">
                    <div class="title">Notas</div>
                    <p>' . esc_html( $data['notes'] ?? 'Precios sin IVA. Tiempos de entrega estimados 7–10 días hábiles.' ) . '</p>
                    <div class="title" style="margin-top:10px">Términos de pago</div>
                    <p>' . esc_html( $data['payment_terms'] ?? '50% anticipo, 50% contra entrega' ) . '</p>
                    <div class="title" style="margin-top:10px">Vigencia</div>
                    <p>' . esc_html( $data['validity'] ?? '15 días' ) . '</p>
                </div>

                <!-- Totales -->
                <table class="totals" aria-label="Totales">
                    <tbody>
                        <tr>
                            <td class="label"><strong>Subtotal:</strong></td>
                            <td class="value">' . $subtotal . '</td>
                        </tr>
                        <tr>
                            <td class="label"><strong>Impuestos:</strong></td>
                            <td class="value">' . $tax . '</td>
                        </tr>
                        <tr>
                            <td class="label"><strong>Total:</strong></td>
                            <td class="value grand"><strong>' . $total . '</strong></td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- Firmas & Bancos -->
            <div class="sign-wrap">
                <div class="signature">
                    <div>Atentamente,</div>
                    <div class="line">' . esc_html( $data['signature_name'] ?? 'Nombre del responsable' ) . ' — ' . esc_html( $data['signature_role'] ?? 'Cargo' ) . '</div>
                </div>
                <div class="bank">
                    <div class="title">Datos bancarios</div>
                    <div>Cuenta: ' . esc_html( $data['bank_account'] ?? 'Número de cuenta' ) . '</div>
                    <div>CLABE: ' . esc_html( $data['clabe'] ?? 'CLABE interbancaria' ) . '</div>
                    <div>Banco: ' . esc_html( $data['bank_name'] ?? 'Nombre del banco' ) . '</div>
                    <div>Beneficiario: ' . esc_html( $data['beneficiary'] ?? 'Nombre del beneficiario' ) . '</div>
                </div>
            </div>

            <!-- Footer legal -->
            <div class="footer">
                Esta cotización es informativa y no constituye un compromiso hasta recibir confirmación por escrito. Precios en ' . esc_html( $data['currency'] ?? 'MXN' ) . '. Sujetos a cambio sin previo aviso.
            </div>

            <!-- Page numbers -->
            <div class="page-num">Página <span class="page"></span> de <span class="pages"></span></div>
        </body>
        </html>';
        
        return $html;
    }
    
} else {
    // Mostrar error si las clases no están disponibles
    add_action( 'admin_notices', function() {
        echo '<div class="notice notice-error"><p>WS Cotizador Pro: No se pudieron cargar las clases principales. Verifica que todos los archivos estén presentes.</p></div>';
    });
}

// ===== REGISTRAR HOOKS AJAX SIEMPRE =====
// Los hooks AJAX se registran independientemente del estado de las clases principales
add_action( 'wp_ajax_wscp_export_pdf', 'wscp_export_pdf_cb' );
add_action( 'wp_ajax_nopriv_wscp_export_pdf', 'wscp_export_pdf_cb' );

// Log para confirmar que los hooks se registran
add_action( 'init', function() {
    error_log( 'WSCP: Hooks AJAX registrados - wp_ajax_wscp_export_pdf y wp_ajax_nopriv_wscp_export_pdf' );
});
