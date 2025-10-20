<?php
if ( ! defined( 'ABSPATH' ) ) exit;

class WSCP_REST {

    /**
     * Registrar rutas REST.
     */
    public static function register_routes() {

        // Healthcheck simple
        register_rest_route( 'wscp/v1', '/ping', [
            'methods'  => 'GET',
            'callback' => function() { return rest_ensure_response([ 'pong' => true, 'version' => WSCP_VERSION ]); },
            'permission_callback' => function() { return current_user_can('manage_quotes'); },
        ] );

        // Preview de cálculo (no persiste)
        register_rest_route( 'wscp/v1', '/calc/preview', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'calc_preview' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
        ] );

        // Crear / actualizar cotización
        register_rest_route( 'wscp/v1', '/quotes', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'save_quote' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
        ] );

        // Leer cotización
        register_rest_route( 'wscp/v1', '/quotes/(?P<id>\d+)', [
            'methods'  => 'GET',
            'callback' => [ __CLASS__, 'get_quote' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
            'args' => [ 'id' => [ 'validate_callback' => 'is_numeric' ] ],
        ] );

        // Generar PDF
        register_rest_route( 'wscp/v1', '/quotes/(?P<id>\d+)/pdf', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'generate_pdf' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
            'args' => [ 'id' => [ 'validate_callback' => 'is_numeric' ] ],
        ] );

        // Enviar por email
        register_rest_route( 'wscp/v1', '/quotes/(?P<id>\d+)/email', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'send_email' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
            'args' => [ 'id' => [ 'validate_callback' => 'is_numeric' ] ],
        ] );

        // Cálculo público (preview sin persistir)
        register_rest_route( 'wscp/v1', '/public/calc', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'public_calc' ],
            'permission_callback' => '__return_true',
        ] );

        // Solicitud pública (notifica por email, no guarda CPT)
        register_rest_route( 'wscp/v1', '/public/request', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'public_request' ],
            'permission_callback' => '__return_true',
        ] );

        // ===== NUEVAS RUTAS PARA FUNCIONALIDADES DEL SHORTCODE =====

        // Indicadores de rentabilidad
        register_rest_route( 'wscp/v1', '/profitability/indicators', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'compute_profitability_indicators' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
        ] );

        // Condiciones de pago
        register_rest_route( 'wscp/v1', '/payment/conditions', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'compute_payment_conditions' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
        ] );

        // Conversión de moneda
        register_rest_route( 'wscp/v1', '/currency/convert', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'convert_currency' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
        ] );

        // Variables - CRUD completo
        register_rest_route( 'wscp/v1', '/variables', [
            'methods'  => 'GET',
            'callback' => [ __CLASS__, 'get_variables' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
        ] );

        register_rest_route( 'wscp/v1', '/variables', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'create_variable' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
        ] );

        register_rest_route( 'wscp/v1', '/variables/(?P<id>\d+)', [
            'methods'  => 'GET',
            'callback' => [ __CLASS__, 'get_variable' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
            'args' => [ 'id' => [ 'validate_callback' => 'is_numeric' ] ],
        ] );

        register_rest_route( 'wscp/v1', '/variables/(?P<id>\d+)', [
            'methods'  => 'PUT',
            'callback' => [ __CLASS__, 'update_variable' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
            'args' => [ 'id' => [ 'validate_callback' => 'is_numeric' ] ],
        ] );

        register_rest_route( 'wscp/v1', '/variables/(?P<id>\d+)', [
            'methods'  => 'DELETE',
            'callback' => [ __CLASS__, 'delete_variable' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
            'args' => [ 'id' => [ 'validate_callback' => 'is_numeric' ] ],
        ] );

        // Versiones - CRUD completo
        register_rest_route( 'wscp/v1', '/versions', [
            'methods'  => 'GET',
            'callback' => [ __CLASS__, 'get_versions' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
        ] );

        register_rest_route( 'wscp/v1', '/versions', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'create_version' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
        ] );

        register_rest_route( 'wscp/v1', '/versions/(?P<id>\d+)', [
            'methods'  => 'GET',
            'callback' => [ __CLASS__, 'get_version' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
            'args' => [ 'id' => [ 'validate_callback' => 'is_numeric' ] ],
        ] );

        register_rest_route( 'wscp/v1', '/versions/(?P<id>\d+)', [
            'methods'  => 'PUT',
            'callback' => [ __CLASS__, 'update_version' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
            'args' => [ 'id' => [ 'validate_callback' => 'is_numeric' ] ],
        ] );

        register_rest_route( 'wscp/v1', '/versions/(?P<id>\d+)', [
            'methods'  => 'DELETE',
            'callback' => [ __CLASS__, 'delete_version' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
            'args' => [ 'id' => [ 'validate_callback' => 'is_numeric' ] ],
        ] );

        // Exportar a Excel
        register_rest_route( 'wscp/v1', '/export/excel', [
            'methods'  => 'POST',
            'callback' => [ __CLASS__, 'export_to_excel' ],
            'permission_callback' => [ __CLASS__, 'can_manage' ],
        ] );
    }

    /** Permisos */
    public static function can_manage() {
        return current_user_can('manage_quotes');
    }

    /**
     * POST /wscp/v1/calc/preview
     * Body: { items, params, terms }
     */
    public static function calc_preview( WP_REST_Request $req ) {
        $items  = $req->get_param('items') ?: [];
        $params = $req->get_param('params') ?: [];
        $terms  = $req->get_param('terms') ?: [];

        $result = WSCP_Calculator::compute( $items, $params, $terms );
        return rest_ensure_response( $result );
    }

    /**
     * POST /wscp/v1/quotes
     * Crea o actualiza una cotización con ítems.
     *
     * Body JSON esperado:
     * {
     *   "id": 0|post_id, // opcional: si viene, actualiza
     *   "title": "string", // opcional
     *   "client": { "company":"", "name":"", "email":"", "service_concept":"", "valid_until":"YYYY-MM-DD", "notes":"" },
     *   "items": { "direct":[...], "support":[...], "admin":[...], "other":[...] },
     *   "params": { "admin_pct":.., "util_pct":.., "other_pcts":[..], "periodicity":"monthly|yearly", "yearly_factor":12, "tax_rate":.., "currency":"MXN" },
     *   "terms": [ { "id":1,"name":"Pronto pago","multiplier":0.95 }, ... ],
     *   "selected_term_id": 1 // opcional
     * }
     */
    public static function save_quote( WP_REST_Request $req ) {
        global $wpdb;

        $post_id = absint( $req->get_param('id') );
        $title   = sanitize_text_field( $req->get_param('title') ?: '' );

        $client = (array) $req->get_param('client');
        $items  = (array) $req->get_param('items');
        $params = (array) $req->get_param('params');
        $terms  = (array) $req->get_param('terms');
        $selected_term_id = $req->get_param('selected_term_id');

        // 1) Calcular totales (server-side autoridad)
        $calc = WSCP_Calculator::compute( $items, $params, $terms );

        // 2) Crear/actualizar post
        $postarr = [
            'post_type'   => WSCP_CPT_Quote::POST_TYPE,
            'post_status' => 'publish',
        ];
        if ( $title ) $postarr['post_title'] = $title;

        if ( $post_id ) {
            $postarr['ID'] = $post_id;
            $post_id = wp_update_post( $postarr, true );
        } else {
            $post_id = wp_insert_post( $postarr, true );
        }
        if ( is_wp_error( $post_id ) ) {
            return new WP_Error( 'wscp_save_failed', __( 'No se pudo guardar la cotización.', 'ws-cotizador-pro' ), [ 'status' => 500 ] );
        }

        // 3) Guardar metadatos cliente
        update_post_meta( $post_id, '_wscp_client_company', sanitize_text_field( $client['company'] ?? '' ) );
        update_post_meta( $post_id, '_wscp_client_name',    sanitize_text_field( $client['name']    ?? '' ) );
        update_post_meta( $post_id, '_wscp_client_email',   sanitize_email(      $client['email']   ?? '' ) );
        update_post_meta( $post_id, '_wscp_service_concept',sanitize_text_field( $client['service_concept'] ?? '' ) );
        update_post_meta( $post_id, '_wscp_valid_until',    sanitize_text_field( $client['valid_until'] ?? '' ) );
        update_post_meta( $post_id, '_wscp_notes',          wp_kses_post(       $client['notes'] ?? '' ) );

        // 4) Guardar parámetros
        update_post_meta( $post_id, '_wscp_currency',    sanitize_text_field( $params['currency'] ?? get_option('wscp_currency','MXN') ) );
        $periodicity = in_array( ($params['periodicity'] ?? 'monthly'), ['monthly','yearly'], true ) ? $params['periodicity'] : 'monthly';
        update_post_meta( $post_id, '_wscp_periodicity', $periodicity );
        update_post_meta( $post_id, '_wscp_tax_rate',    floatval( $params['tax_rate'] ?? get_option('wscp_tax_rate',0) ) );
        update_post_meta( $post_id, '_wscp_admin_pct',   floatval( $params['admin_pct'] ?? 0 ) );
        update_post_meta( $post_id, '_wscp_util_pct',    floatval( $params['util_pct'] ?? 0 ) );
        // Guardamos others como CSV (más simple); el cálculo ya sabe leer array
        $other_csv = '';
        if ( ! empty( $params['other_pcts'] ) && is_array( $params['other_pcts'] ) ) {
            $clean = array_filter( array_map( 'floatval', $params['other_pcts'] ), fn($n)=>$n>0 );
            $other_csv = implode(',', $clean);
        }
        update_post_meta( $post_id, '_wscp_other_pcts', $other_csv );

        // 5) Guardar totales básicos para listado
        update_post_meta( $post_id, '_wscp_total',     (float) $calc['total'] );
        update_post_meta( $post_id, '_wscp_subtotal',  (float) $calc['subtotal'] );

        // 6) Guardar ítems (tabla custom)
        self::replace_items( $post_id, $items );

        // 7) Guardar términos aplicados (ids como CSV y/o JSON)
        $terms_ids = [];
        foreach ( $terms as $t ) {
            if ( isset($t['id']) && $t['id'] !== '' ) $terms_ids[] = sanitize_text_field( (string)$t['id'] );
        }
        update_post_meta( $post_id, '_wscp_terms_json', wp_json_encode( $terms ) );
        update_post_meta( $post_id, '_wscp_terms_ids',  implode(',', $terms_ids) );
        if ( $selected_term_id !== null ) {
            update_post_meta( $post_id, '_wscp_selected_term_id', sanitize_text_field( (string)$selected_term_id ) );
        }

        $resp = [
            'id'     => $post_id,
            'status' => 'ok',
            'calc'   => $calc,
        ];
        return rest_ensure_response( $resp );
    }

    /**
     * GET /wscp/v1/quotes/{id}
     * Devuelve metadata, items y un recálculo (server-side).
     */
    public static function get_quote( WP_REST_Request $req ) {
        global $wpdb;
        $post_id = absint( $req['id'] );
        $post = get_post( $post_id );
        if ( ! $post || $post->post_type !== WSCP_CPT_Quote::POST_TYPE ) {
            return new WP_Error( 'wscp_not_found', __( 'Cotización no encontrada.', 'ws-cotizador-pro' ), [ 'status' => 404 ] );
        }

        // Metas
        $client = [
            'company'         => get_post_meta( $post_id, '_wscp_client_company', true ),
            'name'            => get_post_meta( $post_id, '_wscp_client_name', true ),
            'email'           => get_post_meta( $post_id, '_wscp_client_email', true ),
            'service_concept' => get_post_meta( $post_id, '_wscp_service_concept', true ),
            'valid_until'     => get_post_meta( $post_id, '_wscp_valid_until', true ),
            'notes'           => get_post_meta( $post_id, '_wscp_notes', true ),
        ];

        $params = [
            'currency'      => get_post_meta( $post_id, '_wscp_currency', true ) ?: get_option('wscp_currency','MXN'),
            'periodicity'   => get_post_meta( $post_id, '_wscp_periodicity', true ) ?: 'monthly',
            'tax_rate'      => (float) get_post_meta( $post_id, '_wscp_tax_rate', true ),
            'admin_pct'     => (float) get_post_meta( $post_id, '_wscp_admin_pct', true ),
            'util_pct'      => (float) get_post_meta( $post_id, '_wscp_util_pct', true ),
            'other_pcts'    => self::csv_to_float_array( get_post_meta( $post_id, '_wscp_other_pcts', true ) ),
            'yearly_factor' => (int) get_option('wscp_yearly_factor', 12),
        ];

        $items = self::load_items_grouped( $post_id );

        // Términos (condiciones)
        $terms_json = get_post_meta( $post_id, '_wscp_terms_json', true );
        $terms = $terms_json ? json_decode( $terms_json, true ) : [];
        $selected_term_id = get_post_meta( $post_id, '_wscp_selected_term_id', true );

        // Recalcular
        $calc = WSCP_Calculator::compute( $items, $params, $terms );

        return rest_ensure_response( [
            'id'       => $post_id,
            'title'    => get_the_title( $post_id ),
            'client'   => $client,
            'params'   => $params,
            'items'    => $items,
            'terms'    => $terms,
            'selected_term_id' => $selected_term_id,
            'calc'     => $calc,
            'date'     => get_the_date( 'Y-m-d', $post_id ),
        ] );
    }

    /**
     * POST /wscp/v1/quotes/{id}/pdf
     * Body opcional: { "template":"default", "terms_label":"...", "summary_html":"...", "brand":{...} }
     */
    public static function generate_pdf( WP_REST_Request $req ) {
        $post_id = absint( $req['id'] );
        $post = get_post( $post_id );
        if ( ! $post || $post->post_type !== WSCP_CPT_Quote::POST_TYPE ) {
            return new WP_Error( 'wscp_not_found', __( 'Cotización no encontrada.', 'ws-cotizador-pro' ), [ 'status' => 404 ] );
        }

        // Cargar datos de la cotización (reutiliza get_quote internamente)
        $q = self::get_quote( $req );
        if ( is_wp_error( $q ) ) return $q;
        $q = $q->get_data();

        $template  = sanitize_text_field( $req->get_param('template') ?: get_option('wscp_pdf_template', 'default') );
        $brand     = (array) $req->get_param('brand'); // logo, nombre, address, color
        $summary   = wp_kses_post( $req->get_param('summary_html') ?: '' );
        $terms_lbl = sanitize_text_field( $req->get_param('terms_label') ?: '' );

        // Preparar view para template PDF
        $view = [
            'company_brand'  => [
                'logo_url'    => esc_url_raw( $brand['logo_url'] ?? '' ),
                'name'        => sanitize_text_field( $brand['name'] ?? get_bloginfo('name') ),
                'address'     => sanitize_text_field( $brand['address'] ?? '' ),
                'brand_color' => sanitize_hex_color( $brand['brand_color'] ?? '#111827' ),
            ],
            'client_company' => $q['client']['company'],
            'client_name'    => $q['client']['name'],
            'client_email'   => $q['client']['email'],
            'service_concept'=> $q['client']['service_concept'],
            'date'           => current_time('Y-m-d'),
            'valid_until'    => $q['client']['valid_until'],
            'currency'       => $q['params']['currency'],
            'items_grouped'  => $q['items'],
            'totals'         => [
                'subtotal' => $q['calc']['subtotal'],
                'admin'    => $q['calc']['charges']['admin'],
                'util'     => $q['calc']['charges']['util'],
                'others'   => $q['calc']['charges']['others'],
                'base'     => $q['calc']['base'],
                'tax'      => $q['calc']['tax'],
                'total'    => $q['calc']['total'],
            ],
            'terms_label'    => $terms_lbl,
            'summary_html'   => $summary,
        ];

        $pdf = WSCP_PDF::generate_quote_pdf( $post_id, $view, $template );
        if ( ! $pdf['success'] ) {
            return new WP_Error( 'wscp_pdf_error', $pdf['error'], [ 'status' => 500 ] );
        }

        // Guardar última URL en meta por conveniencia
        update_post_meta( $post_id, '_wscp_pdf_url',  esc_url_raw( $pdf['url'] ) );
        update_post_meta( $post_id, '_wscp_pdf_path', $pdf['path'] );

        return rest_ensure_response( [
            'id'       => $post_id,
            'url'      => $pdf['url'],
            'path'     => $pdf['path'],
            'filename' => $pdf['filename'],
        ] );
    }

    /**
     * POST /wscp/v1/quotes/{id}/email
     * Body: { "to":"cliente@...", "subject":"...", "terms_label":"...", "pdf_url":"...", "cc":[...], "bcc":[...], "reply_to":"...", "brand":{...} }
     */
    public static function send_email( WP_REST_Request $req ) {
        $post_id = absint( $req['id'] );
        $post = get_post( $post_id );
        if ( ! $post || $post->post_type !== WSCP_CPT_Quote::POST_TYPE ) {
            return new WP_Error( 'wscp_not_found', __( 'Cotización no encontrada.', 'ws-cotizador-pro' ), [ 'status' => 404 ] );
        }

        $to       = sanitize_email( $req->get_param('to') ?: get_post_meta( $post_id, '_wscp_client_email', true ) );
        $subject  = sanitize_text_field( $req->get_param('subject') ?: sprintf( __('Cotización — %s', 'ws-cotizador-pro'), get_bloginfo('name') ) );
        $terms_lb = sanitize_text_field( $req->get_param('terms_label') ?: '' );
        $pdf_url  = esc_url_raw( $req->get_param('pdf_url') ?: get_post_meta( $post_id, '_wscp_pdf_url', true ) );

        // Cargar datos y cálculo
        $q = self::get_quote( $req );
        if ( is_wp_error( $q ) ) return $q;
        $q = $q->get_data();

        // Formateo total seleccionado (si nos pasan el selected_term_id recalcula, si no usa total base)
        $selected_term = null;
        $selected_term_id = $q['selected_term_id'];
        if ( $selected_term_id && ! empty( $q['terms'] ) ) {
            foreach ( $q['terms'] as $t ) {
                if ( (string)$t['id'] === (string)$selected_term_id ) { $selected_term = $t; break; }
            }
        }
        $total = (float) $q['calc']['total'];
        if ( $selected_term ) {
            $total = $total * (float)$selected_term['multiplier'];
        }

        // Pretty money
        $total_formatted = WSCP_PDF::money( $total, $q['params']['currency'] );

        // Tablas resumen opcionales (simple)
        $summary_html = WSCP_PDF::build_items_table_html( $q['items'], [], $q['params']['currency'] );

        $payload = [
            'client_company'  => $q['client']['company'],
            'client_name'     => $q['client']['name'],
            'service_concept' => $q['client']['service_concept'],
            'valid_until'     => $q['client']['valid_until'],
            'total_formatted' => $total_formatted,
            'terms_label'     => $terms_lb ?: ( $selected_term ? $selected_term['name'] : __('Precio de lista','ws-cotizador-pro') ),
            'summary_html'    => $summary_html,
        ];

        $extra = [
            'reply_to' => sanitize_email( $req->get_param('reply_to') ?: '' ),
            'cc'       => array_filter( (array) $req->get_param('cc'), 'is_email' ),
            'bcc'      => array_filter( (array) $req->get_param('bcc'), 'is_email' ),
        ];

        $sent = WSCP_Mailer::send_quote_email( $post_id, $to, $subject, $payload, $pdf_url, $extra );
        if ( ! $sent['success'] ) {
            return new WP_Error( 'wscp_email_error', $sent['message'], [ 'status' => 500 ] );
        }

        return rest_ensure_response( [ 'ok' => true, 'message' => $sent['message'] ] );
    }

    /* -------------------- Helpers internos -------------------- */

    /** Inserta/actualiza ítems: borra existentes y carga los nuevos. */
    private static function replace_items( $post_id, array $items_grouped ) {
        global $wpdb;
        $table = $wpdb->prefix . 'wscp_quote_items';

        // Delete all previous rows for this quote
        $wpdb->delete( $table, [ 'quote_id' => $post_id ], [ '%d' ] );

        $valid = array_keys( WSCP_Calculator::categories() );
        foreach ( $valid as $cat ) {
            $list = isset($items_grouped[$cat]) && is_array($items_grouped[$cat]) ? $items_grouped[$cat] : [];
            foreach ( $list as $it ) {
                $concept   = sanitize_text_field( $it['concept']   ?? '' );
                $units     = (float) ( $it['units']     ?? 0 );
                $unit_cost = (float) ( $it['unit_cost'] ?? 0 );
                $total     = $units * $unit_cost;

                if ( $concept === '' && $units <= 0 && $unit_cost <= 0 ) continue;

                $wpdb->insert( $table, [
                    'quote_id'  => $post_id,
                    'category'  => $cat,
                    'concept'   => $concept,
                    'units'     => $units,
                    'unit_cost' => $unit_cost,
                    'total'     => $total,
                    'notes'     => '',
                ], [ '%d','%s','%s','%f','%f','%f','%s' ] );
            }
        }
    }

    /** Carga ítems agrupados por categoría para un quote. */
    private static function load_items_grouped( $post_id ) {
        global $wpdb;
        $table = $wpdb->prefix . 'wscp_quote_items';

        $rows = $wpdb->get_results( $wpdb->prepare(
            "SELECT category, concept, units, unit_cost FROM $table WHERE quote_id=%d ORDER BY id ASC",
            $post_id
        ), ARRAY_A );

        $out = [];
        foreach ( array_keys( WSCP_Calculator::categories() ) as $cat ) $out[$cat] = [];

        foreach ( (array) $rows as $r ) {
            $cat = in_array( $r['category'], array_keys( WSCP_Calculator::categories() ), true ) ? $r['category'] : 'direct';
            $out[$cat][] = [
                'concept'   => $r['concept'],
                'units'     => (float)$r['units'],
                'unit_cost' => (float)$r['unit_cost'],
            ];
        }
        return $out;
    }

    /** CSV -> array<float> */
    private static function csv_to_float_array( $csv ) {
        $out = [];
        foreach ( explode( ',', (string) $csv ) as $raw ) {
            $v = floatval( trim( $raw ) );
            if ( $v > 0 ) $out[] = $v;
        }
        return $out;
    }

    /**
     * POST /wscp/v1/public/calc
     * Cálculo público (preview sin persistir)
     */
    public static function public_calc( WP_REST_Request $req ) {
        $body = $req->get_json_params() ?: [];
        
        // límite simple de tamaño
        if ( strlen( wp_json_encode( $body ) ) > 200 * 1024 ) {
            return new WP_Error('wscp_payload_too_large', 'Payload demasiado grande.', [ 'status' => 413 ]);
        }

        // Sanitizar y recortar
        $items  = is_array($body['items'] ?? null) ? $body['items'] : [];
        $params = is_array($body['params'] ?? null) ? $body['params'] : [];
        $terms  = is_array($body['terms'] ?? null) ? $body['terms']  : [];

        // (Opcional) antispam/honeypot
        do_action('wscp_public_calc_request', $req);

        $result = WSCP_Calculator::compute( $items, $params, $terms );
        return rest_ensure_response( $result );
    }

    /**
     * POST /wscp/v1/public/request
     * Solicitud pública (notifica por email, no guarda CPT)
     */
    public static function public_request( WP_REST_Request $req ) {
        $body = $req->get_json_params() ?: [];

        // Límite de tamaño
        if ( strlen( wp_json_encode( $body ) ) > 200 * 1024 ) {
            return new WP_Error('wscp_payload_too_large', 'Payload demasiado grande.', [ 'status' => 413 ]);
        }

        // Datos cliente
        $client = [
            'company' => sanitize_text_field( $body['company'] ?? '' ),
            'name'    => sanitize_text_field( $body['name'] ?? '' ),
            'email'   => sanitize_email( $body['email'] ?? '' ),
            'notes'   => wp_kses_post( $body['notes'] ?? '' ),
        ];
        if ( empty($client['email']) || ! is_email($client['email']) ) {
            return new WP_Error('wscp_bad_email', 'Email inválido.', [ 'status' => 400 ]);
        }

        // Datos de cálculo
        $items  = is_array($body['items'] ?? null) ? $body['items'] : [];
        $params = is_array($body['params'] ?? null) ? $body['params'] : [];
        $terms  = is_array($body['terms'] ?? null) ? $body['terms']  : [];

        // (Opcional) antispam/honeypot/rate-limit
        do_action('wscp_public_request_pre', $req);

        $calc = WSCP_Calculator::compute( $items, $params, $terms );
        $currency = $params['currency'] ?? get_option('wscp_currency','MXN');

        // Construir payload del email
        $payload = [
            'client_company'  => $client['company'],
            'client_name'     => $client['name'],
            'service_concept' => __( 'Solicitud desde el sitio', 'ws-cotizador-pro' ),
            'valid_until'     => '',
            'total_formatted' => WSCP_PDF::money( $calc['total'], $currency ),
            'summary_html'    => WSCP_PDF::build_items_table_html( $items, [], $currency ),
            'terms_label'     => __('Simulación pública','ws-cotizador-pro'),
        ];

        $to = get_option( 'admin_email' );
        $sent = WSCP_Mailer::send_quote_email( 0, $to, __('Nueva solicitud de cotización','ws-cotizador-pro'), $payload, '' );

        if ( ! $sent['success'] ) {
            return new WP_Error('wscp_email_failed', $sent['message'], [ 'status' => 500 ]);
        }

        do_action('wscp_public_request_done', $client, $calc);

        return rest_ensure_response([ 'ok' => true, 'message' => $sent['message'] ]);
    }

    // ===== NUEVOS MÉTODOS PARA FUNCIONALIDADES DEL SHORTCODE =====

    /**
     * POST /wscp/v1/profitability/indicators
     * Calcula indicadores de rentabilidad
     */
    public static function compute_profitability_indicators( WP_REST_Request $req ) {
        $calculation_result = $req->get_param('calculation_result');
        $profitability_params = $req->get_param('profitability_params') ?: [];

        if ( empty( $calculation_result ) ) {
            return new WP_Error( 'wscp_missing_data', __( 'Se requiere el resultado del cálculo.', 'ws-cotizador-pro' ), [ 'status' => 400 ] );
        }

        try {
            $indicators = WSCP_Calculator::compute_profitability_indicators( $calculation_result, $profitability_params );
            return rest_ensure_response( $indicators );
        } catch ( Exception $e ) {
            return new WP_Error( 'wscp_calc_error', $e->getMessage(), [ 'status' => 500 ] );
        }
    }

    /**
     * POST /wscp/v1/payment/conditions
     * Calcula condiciones de pago
     */
    public static function compute_payment_conditions( WP_REST_Request $req ) {
        $total = (float) $req->get_param('total');
        $payment_conditions = $req->get_param('payment_conditions') ?: [];

        if ( $total <= 0 ) {
            return new WP_Error( 'wscp_invalid_total', __( 'El monto total debe ser mayor a 0.', 'ws-cotizador-pro' ), [ 'status' => 400 ] );
        }

        try {
            $result = WSCP_Calculator::compute_payment_conditions( $total, $payment_conditions );
            return rest_ensure_response( $result );
        } catch ( Exception $e ) {
            return new WP_Error( 'wscp_calc_error', $e->getMessage(), [ 'status' => 500 ] );
        }
    }

    /**
     * POST /wscp/v1/currency/convert
     * Convierte moneda
     */
    public static function convert_currency( WP_REST_Request $req ) {
        $amount = (float) $req->get_param('amount');
        $from_currency = sanitize_text_field( $req->get_param('from_currency') ?: 'MXN' );
        $to_currency = sanitize_text_field( $req->get_param('to_currency') ?: 'MXN' );
        $exchange_rate = (float) $req->get_param('exchange_rate') ?: 1.0;

        if ( $amount < 0 ) {
            return new WP_Error( 'wscp_invalid_amount', __( 'El monto no puede ser negativo.', 'ws-cotizador-pro' ), [ 'status' => 400 ] );
        }

        try {
            $result = WSCP_Calculator::convert_currency( $amount, $from_currency, $to_currency, $exchange_rate );
            return rest_ensure_response( $result );
        } catch ( Exception $e ) {
            return new WP_Error( 'wscp_calc_error', $e->getMessage(), [ 'status' => 500 ] );
        }
    }

    /**
     * GET /wscp/v1/variables
     * Obtiene todas las variables
     */
    public static function get_variables( WP_REST_Request $req ) {
        global $wpdb;
        
        $category = sanitize_text_field( $req->get_param('category') );
        
        $table = $wpdb->prefix . 'wscp_variables';
        $where = '';
        $params = [];
        
        if ( $category ) {
            $where = 'WHERE category = %s';
            $params[] = $category;
        }
        
        $query = "SELECT * FROM $table $where ORDER BY created_at DESC";
        
        if ( ! empty( $params ) ) {
            $query = $wpdb->prepare( $query, $params );
        }
        
        $variables = $wpdb->get_results( $query, ARRAY_A );
        
        return rest_ensure_response( $variables ?: [] );
    }

    /**
     * POST /wscp/v1/variables
     * Crea una nueva variable
     */
    public static function create_variable( WP_REST_Request $req ) {
        global $wpdb;
        
        $name = sanitize_text_field( $req->get_param('name') );
        $category = sanitize_text_field( $req->get_param('category') );
        $units = (float) $req->get_param('units');
        $unit_cost = (float) $req->get_param('unit_cost');
        $description = sanitize_textarea_field( $req->get_param('description') );
        
        if ( empty( $name ) ) {
            return new WP_Error( 'wscp_missing_name', __( 'El nombre es requerido.', 'ws-cotizador-pro' ), [ 'status' => 400 ] );
        }
        
        if ( empty( $category ) ) {
            return new WP_Error( 'wscp_missing_category', __( 'La categoría es requerida.', 'ws-cotizador-pro' ), [ 'status' => 400 ] );
        }
        
        $table = $wpdb->prefix . 'wscp_variables';
        
        $result = $wpdb->insert(
            $table,
            [
                'name' => $name,
                'category' => $category,
                'units' => $units,
                'unit_cost' => $unit_cost,
                'description' => $description,
                'created_at' => current_time( 'mysql' ),
                'updated_at' => current_time( 'mysql' ),
            ],
            [ '%s', '%s', '%f', '%f', '%s', '%s', '%s' ]
        );
        
        if ( $result === false ) {
            return new WP_Error( 'wscp_create_failed', __( 'No se pudo crear la variable.', 'ws-cotizador-pro' ), [ 'status' => 500 ] );
        }
        
        $variable_id = $wpdb->insert_id;
        
        return rest_ensure_response([
            'id' => $variable_id,
            'message' => __( 'Variable creada exitosamente.', 'ws-cotizador-pro' )
        ]);
    }

    /**
     * GET /wscp/v1/variables/{id}
     * Obtiene una variable específica
     */
    public static function get_variable( WP_REST_Request $req ) {
        global $wpdb;
        
        $id = (int) $req->get_param('id');
        $table = $wpdb->prefix . 'wscp_variables';
        
        $variable = $wpdb->get_row(
            $wpdb->prepare( "SELECT * FROM $table WHERE id = %d", $id ),
            ARRAY_A
        );
        
        if ( ! $variable ) {
            return new WP_Error( 'wscp_variable_not_found', __( 'Variable no encontrada.', 'ws-cotizador-pro' ), [ 'status' => 404 ] );
        }
        
        return rest_ensure_response( $variable );
    }

    /**
     * PUT /wscp/v1/variables/{id}
     * Actualiza una variable
     */
    public static function update_variable( WP_REST_Request $req ) {
        global $wpdb;
        
        $id = (int) $req->get_param('id');
        $name = sanitize_text_field( $req->get_param('name') );
        $category = sanitize_text_field( $req->get_param('category') );
        $units = (float) $req->get_param('units');
        $unit_cost = (float) $req->get_param('unit_cost');
        $description = sanitize_textarea_field( $req->get_param('description') );
        
        $table = $wpdb->prefix . 'wscp_variables';
        
        // Verificar que la variable existe
        $exists = $wpdb->get_var( $wpdb->prepare( "SELECT id FROM $table WHERE id = %d", $id ) );
        if ( ! $exists ) {
            return new WP_Error( 'wscp_variable_not_found', __( 'Variable no encontrada.', 'ws-cotizador-pro' ), [ 'status' => 404 ] );
        }
        
        $result = $wpdb->update(
            $table,
            [
                'name' => $name,
                'category' => $category,
                'units' => $units,
                'unit_cost' => $unit_cost,
                'description' => $description,
                'updated_at' => current_time( 'mysql' ),
            ],
            [ 'id' => $id ],
            [ '%s', '%s', '%f', '%f', '%s', '%s' ],
            [ '%d' ]
        );
        
        if ( $result === false ) {
            return new WP_Error( 'wscp_update_failed', __( 'No se pudo actualizar la variable.', 'ws-cotizador-pro' ), [ 'status' => 500 ] );
        }
        
        return rest_ensure_response([
            'message' => __( 'Variable actualizada exitosamente.', 'ws-cotizador-pro' )
        ]);
    }

    /**
     * DELETE /wscp/v1/variables/{id}
     * Elimina una variable
     */
    public static function delete_variable( WP_REST_Request $req ) {
        global $wpdb;
        
        $id = (int) $req->get_param('id');
        $table = $wpdb->prefix . 'wscp_variables';
        
        $result = $wpdb->delete(
            $table,
            [ 'id' => $id ],
            [ '%d' ]
        );
        
        if ( $result === false ) {
            return new WP_Error( 'wscp_delete_failed', __( 'No se pudo eliminar la variable.', 'ws-cotizador-pro' ), [ 'status' => 500 ] );
        }
        
        if ( $result === 0 ) {
            return new WP_Error( 'wscp_variable_not_found', __( 'Variable no encontrada.', 'ws-cotizador-pro' ), [ 'status' => 404 ] );
        }
        
        return rest_ensure_response([
            'message' => __( 'Variable eliminada exitosamente.', 'ws-cotizador-pro' )
        ]);
    }

    /**
     * GET /wscp/v1/versions
     * Obtiene todas las versiones
     */
    public static function get_versions( WP_REST_Request $req ) {
        global $wpdb;
        
        $parent_id = (int) $req->get_param('parent_id');
        
        $table = $wpdb->prefix . 'wscp_versions';
        $where = '';
        $params = [];
        
        if ( $parent_id > 0 ) {
            $where = 'WHERE parent_quote_id = %d';
            $params[] = $parent_id;
        }
        
        $query = "SELECT * FROM $table $where ORDER BY created_at DESC";
        
        if ( ! empty( $params ) ) {
            $query = $wpdb->prepare( $query, $params );
        }
        
        $versions = $wpdb->get_results( $query, ARRAY_A );
        
        return rest_ensure_response( $versions ?: [] );
    }

    /**
     * POST /wscp/v1/versions
     * Crea una nueva versión
     */
    public static function create_version( WP_REST_Request $req ) {
        global $wpdb;
        
        $name = sanitize_text_field( $req->get_param('name') );
        $description = sanitize_textarea_field( $req->get_param('description') );
        $parent_quote_id = (int) $req->get_param('parent_quote_id');
        $categories = $req->get_param('categories') ?: [];
        $items = $req->get_param('items') ?: [];
        $params = $req->get_param('params') ?: [];
        
        if ( empty( $name ) ) {
            return new WP_Error( 'wscp_missing_name', __( 'El nombre es requerido.', 'ws-cotizador-pro' ), [ 'status' => 400 ] );
        }
        
        $table = $wpdb->prefix . 'wscp_versions';
        
        $result = $wpdb->insert(
            $table,
            [
                'name' => $name,
                'description' => $description,
                'parent_quote_id' => $parent_quote_id,
                'categories' => maybe_serialize( $categories ),
                'items' => maybe_serialize( $items ),
                'params' => maybe_serialize( $params ),
                'created_at' => current_time( 'mysql' ),
                'updated_at' => current_time( 'mysql' ),
            ],
            [ '%s', '%s', '%d', '%s', '%s', '%s', '%s', '%s' ]
        );
        
        if ( $result === false ) {
            return new WP_Error( 'wscp_create_failed', __( 'No se pudo crear la versión.', 'ws-cotizador-pro' ), [ 'status' => 500 ] );
        }
        
        $version_id = $wpdb->insert_id;
        
        return rest_ensure_response([
            'id' => $version_id,
            'message' => __( 'Versión creada exitosamente.', 'ws-cotizador-pro' )
        ]);
    }

    /**
     * GET /wscp/v1/versions/{id}
     * Obtiene una versión específica
     */
    public static function get_version( WP_REST_Request $req ) {
        global $wpdb;
        
        $id = (int) $req->get_param('id');
        $table = $wpdb->prefix . 'wscp_versions';
        
        $version = $wpdb->get_row(
            $wpdb->prepare( "SELECT * FROM $table WHERE id = %d", $id ),
            ARRAY_A
        );
        
        if ( ! $version ) {
            return new WP_Error( 'wscp_version_not_found', __( 'Versión no encontrada.', 'ws-cotizador-pro' ), [ 'status' => 404 ] );
        }
        
        // Deserializar campos
        $version['categories'] = maybe_unserialize( $version['categories'] );
        $version['items'] = maybe_unserialize( $version['items'] );
        $version['params'] = maybe_unserialize( $version['params'] );
        
        return rest_ensure_response( $version );
    }

    /**
     * PUT /wscp/v1/versions/{id}
     * Actualiza una versión
     */
    public static function update_version( WP_REST_Request $req ) {
        global $wpdb;
        
        $id = (int) $req->get_param('id');
        $name = sanitize_text_field( $req->get_param('name') );
        $description = sanitize_textarea_field( $req->get_param('description') );
        $parent_quote_id = (int) $req->get_param('parent_quote_id');
        $categories = $req->get_param('categories') ?: [];
        $items = $req->get_param('items') ?: [];
        $params = $req->get_param('params') ?: [];
        
        $table = $wpdb->prefix . 'wscp_versions';
        
        // Verificar que la versión existe
        $exists = $wpdb->get_var( $wpdb->prepare( "SELECT id FROM $table WHERE id = %d", $id ) );
        if ( ! $exists ) {
            return new WP_Error( 'wscp_version_not_found', __( 'Versión no encontrada.', 'ws-cotizador-pro' ), [ 'status' => 404 ] );
        }
        
        $result = $wpdb->update(
            $table,
            [
                'name' => $name,
                'description' => $description,
                'parent_quote_id' => $parent_quote_id,
                'categories' => maybe_serialize( $categories ),
                'items' => maybe_serialize( $items ),
                'params' => maybe_serialize( $params ),
                'updated_at' => current_time( 'mysql' ),
            ],
            [ 'id' => $id ],
            [ '%s', '%s', '%d', '%s', '%s', '%s', '%s' ],
            [ '%d' ]
        );
        
        if ( $result === false ) {
            return new WP_Error( 'wscp_update_failed', __( 'No se pudo actualizar la versión.', 'ws-cotizador-pro' ), [ 'status' => 500 ] );
        }
        
        return rest_ensure_response([
            'message' => __( 'Versión actualizada exitosamente.', 'ws-cotizador-pro' )
        ]);
    }

    /**
     * DELETE /wscp/v1/versions/{id}
     * Elimina una versión
     */
    public static function delete_version( WP_REST_Request $req ) {
        global $wpdb;
        
        $id = (int) $req->get_param('id');
        $table = $wpdb->prefix . 'wscp_versions';
        
        $result = $wpdb->delete(
            $table,
            [ 'id' => $id ],
            [ '%d' ]
        );
        
        if ( $result === false ) {
            return new WP_Error( 'wscp_delete_failed', __( 'No se pudo eliminar la versión.', 'ws-cotizador-pro' ), [ 'status' => 500 ] );
        }
        
        if ( $result === 0 ) {
            return new WP_Error( 'wscp_version_not_found', __( 'Versión no encontrada.', 'ws-cotizador-pro' ), [ 'status' => 404 ] );
        }
        
        return rest_ensure_response([
            'message' => __( 'Versión eliminada exitosamente.', 'ws-cotizador-pro' )
        ]);
    }

    /**
     * POST /wscp/v1/export/excel
     * Exporta datos a Excel
     */
    public static function export_to_excel( WP_REST_Request $req ) {
        $data = $req->get_param('data');
        $filename = sanitize_file_name( $req->get_param('filename') ?: 'cotizacion' );
        
        if ( empty( $data ) ) {
            return new WP_Error( 'wscp_missing_data', __( 'Se requieren datos para exportar.', 'ws-cotizador-pro' ), [ 'status' => 400 ] );
        }
        
        try {
            // Aquí implementarías la lógica de exportación a Excel
            // Por ahora devolvemos un placeholder
            
            return rest_ensure_response([
                'success' => true,
                'message' => __( 'Exportación a Excel preparada.', 'ws-cotizador-pro' ),
                'download_url' => '#', // URL temporal
                'filename' => $filename . '.xlsx'
            ]);
        } catch ( Exception $e ) {
            return new WP_Error( 'wscp_export_failed', $e->getMessage(), [ 'status' => 500 ] );
        }
    }
}
