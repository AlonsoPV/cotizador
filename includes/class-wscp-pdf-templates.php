<?php
if ( ! defined( 'ABSPATH' ) ) exit;

/**
 * Clase para manejo de plantillas PDF
 */
class WSCP_PDF_Templates {

    const POST_TYPE = 'wscp_pdf_template';
    const META_PREFIX = '_wscp_pdf_';

    /**
     * Inicializar
     */
    public static function init() {
        add_action( 'init', [ __CLASS__, 'register_post_type' ] );
        add_action( 'add_meta_boxes', [ __CLASS__, 'add_meta_boxes' ] );
        add_action( 'save_post', [ __CLASS__, 'save_template' ] );
        add_action( 'admin_enqueue_scripts', [ __CLASS__, 'enqueue_admin_scripts' ] );
        add_action( 'wp_ajax_wscp_generate_pdf', [ __CLASS__, 'ajax_generate_pdf' ] );
        add_action( 'wp_ajax_nopriv_wscp_generate_pdf', [ __CLASS__, 'ajax_generate_pdf' ] );
    }

    /**
     * Registrar post type para plantillas
     */
    public static function register_post_type() {
        register_post_type( self::POST_TYPE, [
            'labels' => [
                'name' => 'Plantillas PDF',
                'singular_name' => 'Plantilla PDF',
                'add_new' => 'Agregar Plantilla',
                'add_new_item' => 'Agregar Nueva Plantilla PDF',
                'edit_item' => 'Editar Plantilla PDF',
                'new_item' => 'Nueva Plantilla PDF',
                'view_item' => 'Ver Plantilla PDF',
                'search_items' => 'Buscar Plantillas PDF',
                'not_found' => 'No se encontraron plantillas PDF',
                'not_found_in_trash' => 'No se encontraron plantillas PDF en la papelera'
            ],
            'public' => false,
            'show_ui' => true,
            'show_in_menu' => false, // Se maneja desde el menú principal
            'show_in_admin_bar' => false,
            'show_in_nav_menus' => false,
            'supports' => [ 'title' ],
            'capability_type' => 'post',
            'map_meta_cap' => true,
            'capabilities' => [
                'create_posts' => 'manage_quotes',
                'edit_posts' => 'manage_quotes',
                'edit_others_posts' => 'manage_quotes',
                'publish_posts' => 'manage_quotes',
                'read_private_posts' => 'manage_quotes',
                'delete_posts' => 'manage_quotes',
                'delete_private_posts' => 'manage_quotes',
                'delete_published_posts' => 'manage_quotes',
                'delete_others_posts' => 'manage_quotes',
                'edit_private_posts' => 'manage_quotes',
                'read' => 'manage_quotes'
            ]
        ] );
    }

    /**
     * Agregar meta boxes
     */
    public static function add_meta_boxes() {
        add_meta_box(
            'wscp-pdf-template-editor',
            'Editor de Plantilla PDF',
            [ __CLASS__, 'template_editor_meta_box' ],
            self::POST_TYPE,
            'normal',
            'high'
        );
        
        add_meta_box(
            'wscp-pdf-template-variables',
            'Variables Disponibles',
            [ __CLASS__, 'variables_meta_box' ],
            self::POST_TYPE,
            'side',
            'default'
        );
    }

    /**
     * Meta box del editor
     */
    public static function template_editor_meta_box( $post ) {
        wp_nonce_field( 'wscp_pdf_template_nonce', 'wscp_pdf_template_nonce' );
        
        $html_content = get_post_meta( $post->ID, self::META_PREFIX . 'html_content', true );
        $css_content = get_post_meta( $post->ID, self::META_PREFIX . 'css_content', true );
        $is_default = get_post_meta( $post->ID, self::META_PREFIX . 'is_default', true );
        
        if ( empty( $html_content ) ) {
            $html_content = self::get_default_html_template();
        }
        if ( empty( $css_content ) ) {
            $css_content = self::get_default_css_template();
        }
        
        ?>
        <div class="wscp-pdf-template-editor">
            <div class="wscp-template-tabs">
                <button type="button" class="wscp-tab-button active" data-tab="html">HTML</button>
                <button type="button" class="wscp-tab-button" data-tab="css">CSS</button>
                <button type="button" class="wscp-tab-button" data-tab="preview">Vista Previa</button>
            </div>
            
            <div class="wscp-tab-content active" id="wscp-tab-html">
                <textarea name="wscp_html_content" id="wscp_html_content" rows="20" style="width: 100%; font-family: monospace;"><?php echo esc_textarea( $html_content ); ?></textarea>
            </div>
            
            <div class="wscp-tab-content" id="wscp-tab-css">
                <textarea name="wscp_css_content" id="wscp_css_content" rows="20" style="width: 100%; font-family: monospace;"><?php echo esc_textarea( $css_content ); ?></textarea>
            </div>
            
            <div class="wscp-tab-content" id="wscp-tab-preview">
                <div id="wscp-pdf-preview" style="border: 1px solid #ddd; padding: 20px; background: white; min-height: 400px;">
                    <!-- Vista previa aquí -->
                </div>
                <button type="button" id="wscp-refresh-preview" class="button">Actualizar Vista Previa</button>
            </div>
            
            <p>
                <label>
                    <input type="checkbox" name="wscp_is_default" value="1" <?php checked( $is_default, '1' ); ?>>
                    Usar como plantilla por defecto
                </label>
            </p>
        </div>
        
        <style>
        .wscp-template-tabs { margin-bottom: 15px; }
        .wscp-tab-button { padding: 8px 16px; margin-right: 5px; background: #f1f1f1; border: 1px solid #ccc; cursor: pointer; }
        .wscp-tab-button.active { background: #0073aa; color: white; }
        .wscp-tab-content { display: none; }
        .wscp-tab-content.active { display: block; }
        </style>
        
        <script>
        jQuery(document).ready(function($) {
            $('.wscp-tab-button').on('click', function() {
                $('.wscp-tab-button').removeClass('active');
                $('.wscp-tab-content').removeClass('active');
                $(this).addClass('active');
                $('#wscp-tab-' + $(this).data('tab')).addClass('active');
            });
            
            $('#wscp-refresh-preview').on('click', function() {
                var html = $('#wscp_html_content').val();
                var css = $('#wscp_css_content').val();
                $('#wscp-pdf-preview').html('<style>' + css + '</style>' + html);
            });
        });
        </script>
        <?php
    }

    /**
     * Meta box de variables
     */
    public static function variables_meta_box( $post ) {
        $variables = self::get_available_variables();
        
        echo '<div class="wscp-variables-list">';
        echo '<h4>Variables de Encabezado/Emisor:</h4>';
        echo '<ul>';
        foreach ( $variables['company'] as $var => $desc ) {
            echo '<li><code>{{' . $var . '}}</code> - ' . esc_html( $desc ) . '</li>';
        }
        echo '</ul>';
        
        echo '<h4>Variables de Destinatario:</h4>';
        echo '<ul>';
        foreach ( $variables['client'] as $var => $desc ) {
            echo '<li><code>{{' . $var . '}}</code> - ' . esc_html( $desc ) . '</li>';
        }
        echo '</ul>';
        
        echo '<h4>Variables de Cotización:</h4>';
        echo '<ul>';
        foreach ( $variables['quote'] as $var => $desc ) {
            echo '<li><code>{{' . $var . '}}</code> - ' . esc_html( $desc ) . '</li>';
        }
        echo '</ul>';
        
        echo '<h4>Variables de Firma/Legales:</h4>';
        echo '<ul>';
        foreach ( $variables['signature'] as $var => $desc ) {
            echo '<li><code>{{' . $var . '}}</code> - ' . esc_html( $desc ) . '</li>';
        }
        echo '</ul>';
        
        echo '<h4>Tabla de Items (Loop):</h4>';
        echo '<p><code>{{#items}}...{{/items}}</code></p>';
        echo '<ul>';
        foreach ( $variables['items'] as $var => $desc ) {
            echo '<li><code>{{' . $var . '}}</code> - ' . esc_html( $desc ) . '</li>';
        }
        echo '</ul>';
        echo '</div>';
    }

    /**
     * Guardar plantilla
     */
    public static function save_template( $post_id ) {
        if ( ! isset( $_POST['wscp_pdf_template_nonce'] ) || ! wp_verify_nonce( $_POST['wscp_pdf_template_nonce'], 'wscp_pdf_template_nonce' ) ) {
            return;
        }

        if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
            return;
        }

        if ( ! current_user_can( 'manage_quotes' ) ) {
            return;
        }

        if ( get_post_type( $post_id ) !== self::POST_TYPE ) {
            return;
        }

        // Guardar contenido HTML
        if ( isset( $_POST['wscp_html_content'] ) ) {
            $html_content = wp_kses_post( $_POST['wscp_html_content'] );
            update_post_meta( $post_id, self::META_PREFIX . 'html_content', $html_content );
        }

        // Guardar contenido CSS
        if ( isset( $_POST['wscp_css_content'] ) ) {
            $css_content = sanitize_textarea_field( $_POST['wscp_css_content'] );
            update_post_meta( $post_id, self::META_PREFIX . 'css_content', $css_content );
        }

        // Guardar si es plantilla por defecto
        $is_default = isset( $_POST['wscp_is_default'] ) ? '1' : '0';
        update_post_meta( $post_id, self::META_PREFIX . 'is_default', $is_default );

        // Si se marca como por defecto, desmarcar las demás
        if ( $is_default === '1' ) {
            global $wpdb;
            $wpdb->update(
                $wpdb->postmeta,
                [ 'meta_value' => '0' ],
                [
                    'meta_key' => self::META_PREFIX . 'is_default',
                    'meta_value' => '1'
                ]
            );
            update_post_meta( $post_id, self::META_PREFIX . 'is_default', '1' );
        }
    }

    /**
     * Enqueue admin scripts
     */
    public static function enqueue_admin_scripts( $hook ) {
        if ( get_post_type() !== self::POST_TYPE ) {
            return;
        }
        
        wp_enqueue_script( 'jquery' );
    }

    /**
     * Obtener plantilla por defecto
     */
    public static function get_default_template() {
        global $wpdb;
        
        $template_id = $wpdb->get_var( $wpdb->prepare(
            "SELECT post_id FROM {$wpdb->postmeta} WHERE meta_key = %s AND meta_value = '1'",
            self::META_PREFIX . 'is_default'
        ) );
        
        if ( $template_id ) {
            return get_post( $template_id );
        }
        
        // Si no hay plantilla por defecto, usar la primera disponible
        $templates = get_posts( [
            'post_type' => self::POST_TYPE,
            'post_status' => 'publish',
            'numberposts' => 1
        ] );
        
        return ! empty( $templates ) ? $templates[0] : null;
    }

    /**
     * Generar PDF desde cotización
     */
    public static function generate_pdf_from_quote( $quote_id, $template_id = null ) {
        if ( ! $template_id ) {
            $template = self::get_default_template();
            if ( ! $template ) {
                return new WP_Error( 'no_template', 'No hay plantilla PDF disponible' );
            }
            $template_id = $template->ID;
        }

        $template = get_post( $template_id );
        if ( ! $template ) {
            return new WP_Error( 'template_not_found', 'Plantilla no encontrada' );
        }

        $html_content = get_post_meta( $template_id, self::META_PREFIX . 'html_content', true );
        $css_content = get_post_meta( $template_id, self::META_PREFIX . 'css_content', true );

        if ( empty( $html_content ) ) {
            return new WP_Error( 'empty_template', 'La plantilla está vacía' );
        }

        // Obtener datos de la cotización
        $quote_data = self::build_quote_data( $quote_id );

        // Procesar merge tags
        $processed_html = self::process_merge_tags( $html_content, $quote_data );
        $processed_css = self::process_merge_tags( $css_content, $quote_data );

        // Generar PDF
        return self::generate_pdf( $processed_html, $processed_css );
    }

    /**
     * Construir datos de cotización
     */
    public static function build_quote_data( $quote_id = null ) {
        $data = [
            // Datos de la empresa
            'company_name' => get_option( 'wscp_company_name', 'Mi Empresa' ),
            'company_logo_url' => get_option( 'wscp_company_logo', '' ),
            'company_address_1' => get_option( 'wscp_company_address_1', '' ),
            'company_address_2' => get_option( 'wscp_company_address_2', '' ),
            'company_city' => get_option( 'wscp_company_city', '' ),
            'company_state' => get_option( 'wscp_company_state', '' ),
            'company_zip' => get_option( 'wscp_company_zip', '' ),
            'company_country' => get_option( 'wscp_company_country', 'México' ),
            'company_phone' => get_option( 'wscp_company_phone', '' ),
            'company_email' => get_option( 'wscp_company_email', '' ),
            
            // Datos del cliente
            'to_whom' => 'A quien corresponda',
            'client_name' => '',
            'client_company' => '',
            'client_address' => '',
            
            // Datos de la cotización
            'quote_number' => 'COT-' . date( 'Ymd' ) . '-001',
            'quote_date' => date( 'Y-m-d' ),
            'currency' => 'MXN',
            'subtotal' => '$0.00',
            'discount' => '$0.00',
            'tax' => '$0.00',
            'total' => '$0.00',
            'payment_terms' => '50% anticipo, 50% contra entrega',
            'validity' => '15 días',
            'notes' => 'Precios sin IVA. Tiempos de entrega estimados 7–10 días hábiles.',
            
            // Datos de firma
            'signature_name' => get_option( 'wscp_signature_name', 'Nombre' ),
            'signature_role' => get_option( 'wscp_signature_role', 'Puesto' ),
            'signature_image_url' => get_option( 'wscp_signature_image', '' ),
            'bank_account' => get_option( 'wscp_bank_account', '' ),
            'clabe' => get_option( 'wscp_clabe', '' ),
            'swift' => get_option( 'wscp_swift', '' ),
            
            // Items
            'items' => []
        ];

        if ( $quote_id ) {
            // Obtener datos reales de la cotización
            $quote = get_post( $quote_id );
            if ( $quote ) {
                $data['client_name'] = get_post_meta( $quote_id, '_wscp_client_name', true );
                $data['client_company'] = get_post_meta( $quote_id, '_wscp_client_company', true );
                $data['client_address'] = get_post_meta( $quote_id, '_wscp_client_address', true );
                $data['quote_number'] = get_post_meta( $quote_id, '_wscp_quote_number', true ) ?: $data['quote_number'];
                $data['quote_date'] = get_post_meta( $quote_id, '_wscp_quote_date', true ) ?: $data['quote_date'];
                
                // Obtener items de la cotización
                $data['items'] = self::get_quote_items( $quote_id );
                
                // Calcular totales
                $totals = self::calculate_quote_totals( $quote_id );
                $data = array_merge( $data, $totals );
            }
        }

        return $data;
    }

    /**
     * Obtener items de cotización
     */
    private static function get_quote_items( $quote_id ) {
        global $wpdb;
        
        $items_table = $wpdb->prefix . 'wscp_quote_items';
        $items = $wpdb->get_results( $wpdb->prepare(
            "SELECT * FROM {$items_table} WHERE quote_id = %d ORDER BY category, id",
            $quote_id
        ), ARRAY_A );
        
        $formatted_items = [];
        foreach ( $items as $item ) {
            $formatted_items[] = [
                'description' => $item['concept'],
                'qty' => number_format( $item['units'], 2 ),
                'unit' => 'pz',
                'unit_price' => '$' . number_format( $item['unit_cost'], 2 ),
                'line_total' => '$' . number_format( $item['total'], 2 ),
                'category' => $item['category']
            ];
        }
        
        return $formatted_items;
    }

    /**
     * Calcular totales de cotización
     */
    private static function calculate_quote_totals( $quote_id ) {
        global $wpdb;
        
        $items_table = $wpdb->prefix . 'wscp_quote_items';
        $subtotal = $wpdb->get_var( $wpdb->prepare(
            "SELECT SUM(total) FROM {$items_table} WHERE quote_id = %d",
            $quote_id
        ) );
        
        $subtotal = $subtotal ?: 0;
        $tax_rate = get_post_meta( $quote_id, '_wscp_tax_rate', true ) ?: 0;
        $tax = $subtotal * ( $tax_rate / 100 );
        $total = $subtotal + $tax;
        
        return [
            'subtotal' => '$' . number_format( $subtotal, 2 ),
            'discount' => '$0.00',
            'tax' => '$' . number_format( $tax, 2 ),
            'total' => '$' . number_format( $total, 2 )
        ];
    }

    /**
     * Procesar merge tags
     */
    private static function process_merge_tags( $content, $data ) {
        // Reemplazar variables simples
        foreach ( $data as $key => $value ) {
            if ( is_array( $value ) ) {
                continue; // Manejar arrays por separado
            }
            $content = str_replace( '{{' . $key . '}}', $value, $content );
        }
        
        // Procesar loop de items
        if ( isset( $data['items'] ) && is_array( $data['items'] ) ) {
            $content = self::process_items_loop( $content, $data['items'] );
        }
        
        return $content;
    }

    /**
     * Procesar loop de items
     */
    private static function process_items_loop( $content, $items ) {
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
     * Generar PDF
     */
    private static function generate_pdf( $html, $css ) {
        if ( ! class_exists( 'Dompdf\Dompdf' ) ) {
            return new WP_Error( 'dompdf_not_found', 'Dompdf no está disponible' );
        }
        
        $dompdf = new \Dompdf\Dompdf();
        $dompdf->loadHtml( '<style>' . $css . '</style>' . $html );
        $dompdf->setPaper( 'A4', 'portrait' );
        $dompdf->render();
        
        return $dompdf->output();
    }

    /**
     * AJAX para generar PDF
     */
    public static function ajax_generate_pdf() {
        check_ajax_referer( 'wscp_nonce', 'nonce' );
        
        $quote_id = intval( $_POST['quote_id'] ?? 0 );
        $template_id = intval( $_POST['template_id'] ?? 0 );
        
        if ( ! $quote_id ) {
            wp_die( 'ID de cotización requerido' );
        }
        
        $pdf_data = self::generate_pdf_from_quote( $quote_id, $template_id );
        
        if ( is_wp_error( $pdf_data ) ) {
            wp_die( $pdf_data->get_error_message() );
        }
        
        $filename = 'cotizacion-' . $quote_id . '.pdf';
        
        header( 'Content-Type: application/pdf' );
        header( 'Content-Disposition: attachment; filename="' . $filename . '"' );
        header( 'Content-Length: ' . strlen( $pdf_data ) );
        
        echo $pdf_data;
        exit;
    }

    /**
     * Obtener variables disponibles
     */
    private static function get_available_variables() {
        return [
            'company' => [
                'company_name' => 'Nombre de la empresa',
                'company_logo_url' => 'URL del logo',
                'company_address_1' => 'Dirección línea 1',
                'company_address_2' => 'Dirección línea 2',
                'company_city' => 'Ciudad',
                'company_state' => 'Estado',
                'company_zip' => 'Código postal',
                'company_country' => 'País',
                'company_phone' => 'Teléfono',
                'company_email' => 'Email'
            ],
            'client' => [
                'to_whom' => 'A quien corresponda',
                'client_name' => 'Nombre del cliente',
                'client_company' => 'Empresa del cliente',
                'client_address' => 'Dirección del cliente'
            ],
            'quote' => [
                'quote_number' => 'Número de cotización',
                'quote_date' => 'Fecha de cotización',
                'currency' => 'Moneda',
                'subtotal' => 'Subtotal',
                'discount' => 'Descuento',
                'tax' => 'Impuestos',
                'total' => 'Total',
                'payment_terms' => 'Términos de pago',
                'validity' => 'Vigencia',
                'notes' => 'Notas'
            ],
            'signature' => [
                'signature_name' => 'Nombre de firma',
                'signature_role' => 'Puesto de firma',
                'signature_image_url' => 'URL de imagen de firma',
                'bank_account' => 'Cuenta bancaria',
                'clabe' => 'CLABE',
                'swift' => 'SWIFT'
            ],
            'items' => [
                'description' => 'Descripción del item',
                'qty' => 'Cantidad',
                'unit' => 'Unidad',
                'unit_price' => 'Precio unitario',
                'line_total' => 'Total de línea',
                'category' => 'Categoría'
            ]
        ];
    }

    /**
     * Obtener plantilla HTML por defecto
     */
    private static function get_default_html_template() {
        return '<div class="header">
  <div><img src="{{company_logo_url}}" alt="Logo"></div>
  <div>
    <div><strong>{{company_name}}</strong></div>
    <div>{{company_address_1}} {{company_address_2}}</div>
    <div>{{company_city}}, {{company_state}} {{company_zip}}, {{company_country}}</div>
    <div>Tel: {{company_phone}} · {{company_email}}</div>
  </div>
</div>

<div class="meta">
  <strong>Cotización:</strong> {{quote_number}} · <strong>Fecha:</strong> {{quote_date}} · <strong>Moneda:</strong> {{currency}}
</div>

<div class="to">
  <strong>A quien corresponda:</strong> {{to_whom}}<br/>
  <strong>Cliente:</strong> {{client_name}} ({{client_company}})<br/>
  <strong>Dirección:</strong> {{client_address}}
</div>

<table>
  <thead>
    <tr>
      <th>Concepto</th><th class="right">Cant.</th><th>Unidad</th><th class="right">P. Unitario</th><th class="right">Importe</th>
    </tr>
  </thead>
  <tbody>
    {{#items}}
    <tr>
      <td>{{description}}</td>
      <td class="right">{{qty}}</td>
      <td>{{unit}}</td>
      <td class="right">{{unit_price}}</td>
      <td class="right">{{line_total}}</td>
    </tr>
    {{/items}}
  </tbody>
</table>

<table class="totals" style="margin-top:12px;">
  <tr><td class="right" style="width:80%"><strong>Subtotal:</strong></td><td class="right">{{subtotal}}</td></tr>
  <tr><td class="right"><strong>Descuento:</strong></td><td class="right">{{discount}}</td></tr>
  <tr><td class="right"><strong>Impuestos:</strong></td><td class="right">{{tax}}</td></tr>
  <tr><td class="right"><strong>Total:</strong></td><td class="right"><strong>{{total}}</strong></td></tr>
</table>

<div style="margin-top:12px;"><strong>Términos de pago:</strong> {{payment_terms}}</div>
<div><strong>Vigencia:</strong> {{validity}}</div>
<div><strong>Notas:</strong><br/>{{notes}}</div>

<div class="footer">
  <div>Atentamente,</div>
  <div><img src="{{signature_image_url}}" style="max-height:40px;"></div>
  <div>{{signature_name}} — {{signature_role}}</div>
  <div>Cuenta: {{bank_account}} · CLABE: {{clabe}} · SWIFT: {{swift}}</div>
</div>';
    }

    /**
     * Obtener plantilla CSS por defecto
     */
    private static function get_default_css_template() {
        return '@page { margin: 24mm 18mm; }
body { font-family: DejaVu Sans, Arial, sans-serif; font-size: 11pt; }
.header { display:flex; gap:16px; align-items:center; margin-bottom:16px; }
.header img { width: 150px; height: auto; }
.meta { margin-bottom: 12px; }
.to { margin: 16px 0; }
table { width:100%; border-collapse: collapse; }
th, td { border:1px solid #ddd; padding:8px; }
th { text-align:left; }
.right { text-align:right; }
.totals td { border:none; }
.footer { margin-top:24px; font-size:10pt; color:#666; }';
    }
}

// Inicializar
WSCP_PDF_Templates::init();
