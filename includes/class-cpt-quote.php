<?php
if ( ! defined( 'ABSPATH' ) ) exit;

class WSCP_CPT_Quote {

    const POST_TYPE = 'wscp_quote';

    /**
     * Hook de arranque desde ws-cotizador-pro.php -> add_action('init', ['WSCP_CPT_Quote','register']);
     */
    public static function register() {
        self::register_cpt();
        self::register_statuses();

        // Columnas del listado
        add_filter( 'manage_edit-' . self::POST_TYPE . '_columns', [ __CLASS__, 'columns' ] );
        add_action( 'manage_' . self::POST_TYPE . '_posts_custom_column', [ __CLASS__, 'column_content' ], 10, 2 );

        // Metaboxes básicos (cliente y parámetros)
        add_action( 'add_meta_boxes', [ __CLASS__, 'add_metaboxes' ] );
        add_action( 'save_post_' . self::POST_TYPE, [ __CLASS__, 'save_meta' ], 10, 2 );

        // Quitar editor clásico
        add_action( 'admin_init', [ __CLASS__, 'remove_editor_support' ] );
    }

    /**
     * Registrar CPT wscp_quote
     */
    private static function register_cpt() {
        $labels = [
            'name'               => __( 'Cotizaciones', 'ws-cotizador-pro' ),
            'singular_name'      => __( 'Cotización', 'ws-cotizador-pro' ),
            'menu_name'          => __( 'Cotizaciones', 'ws-cotizador-pro' ),
            'name_admin_bar'     => __( 'Cotización', 'ws-cotizador-pro' ),
            'add_new'            => __( 'Añadir nueva', 'ws-cotizador-pro' ),
            'add_new_item'       => __( 'Añadir cotización', 'ws-cotizador-pro' ),
            'new_item'           => __( 'Nueva cotización', 'ws-cotizador-pro' ),
            'edit_item'          => __( 'Editar cotización', 'ws-cotizador-pro' ),
            'view_item'          => __( 'Ver cotización', 'ws-cotizador-pro' ),
            'all_items'          => __( 'Todas las cotizaciones', 'ws-cotizador-pro' ),
            'search_items'       => __( 'Buscar cotizaciones', 'ws-cotizador-pro' ),
            'not_found'          => __( 'No se encontraron cotizaciones', 'ws-cotizador-pro' ),
            'not_found_in_trash' => __( 'No hay cotizaciones en la papelera', 'ws-cotizador-pro' ),
        ];

        // Mapear capabilities a la única capability que usamos: manage_quotes
        $caps = [
            'edit_post'          => 'manage_quotes',
            'read_post'          => 'manage_quotes',
            'delete_post'        => 'manage_quotes',
            'edit_posts'         => 'manage_quotes',
            'edit_others_posts'  => 'manage_quotes',
            'publish_posts'      => 'manage_quotes',
            'read_private_posts' => 'manage_quotes',
            'delete_posts'       => 'manage_quotes',
            'delete_private_posts'=> 'manage_quotes',
            'delete_published_posts'=> 'manage_quotes',
            'delete_others_posts'=> 'manage_quotes',
            'edit_private_posts' => 'manage_quotes',
            'edit_published_posts'=> 'manage_quotes',
            'create_posts'       => 'manage_quotes',
        ];

        register_post_type( self::POST_TYPE, [
            'labels'            => $labels,
            'public'            => false,
            'show_ui'           => true,
            'show_in_menu'      => false, // lo mostramos bajo nuestro menú propio
            'show_in_admin_bar' => false,
            'show_in_nav_menus' => false,
            'supports'          => [ 'title', 'author' ],
            'capability_type'   => [ self::POST_TYPE, self::POST_TYPE . 's' ],
            'map_meta_cap'      => false, // usamos capabilities específicas arriba
            'capabilities'      => $caps,
            'hierarchical'      => false,
            'has_archive'       => false,
            'rewrite'           => false,
            'query_var'         => true,
            'menu_icon'         => 'dashicons-calculator',
        ] );
    }

    /**
     * (Opcional) Registrar estados personalizados si los quieres usar en el futuro.
     */
    private static function register_statuses() {
        // Ejemplos: borrador (core), enviado, aceptado
        register_post_status( 'sent', [
            'label'                     => _x( 'Enviada', 'post', 'ws-cotizador-pro' ),
            'public'                    => false,
            'exclude_from_search'       => true,
            'show_in_admin_all_list'    => true,
            'show_in_admin_status_list' => true,
            'label_count'               => _n_noop( 'Enviada <span class="count">(%s)</span>', 'Enviadas <span class="count">(%s)</span>' ),
        ] );

        register_post_status( 'accepted', [
            'label'                     => _x( 'Aceptada', 'post', 'ws-cotizador-pro' ),
            'public'                    => false,
            'exclude_from_search'       => true,
            'show_in_admin_all_list'    => true,
            'show_in_admin_status_list' => true,
            'label_count'               => _n_noop( 'Aceptada <span class="count">(%s)</span>', 'Aceptadas <span class="count">(%s)</span>' ),
        ] );
    }

    /**
     * Columnas del listado
     */
    public static function columns( $cols ) {
        $new = [];
        // Mantener checkbox y título
        $new['cb']    = $cols['cb'] ?? '<input type="checkbox" />';
        $new['title'] = __( 'Título', 'ws-cotizador-pro' );

        $new['client']      = __( 'Cliente', 'ws-cotizador-pro' );
        $new['company']     = __( 'Empresa', 'ws-cotizador-pro' );
        $new['periodicity'] = __( 'Periodicidad', 'ws-cotizador-pro' );
        $new['total']       = __( 'Total (c/ IVA)', 'ws-cotizador-pro' );
        $new['date']        = $cols['date'] ?? __( 'Fecha', 'ws-cotizador-pro' );

        return $new;
    }

    public static function column_content( $col, $post_id ) {
        switch ( $col ) {
            case 'client':
                echo esc_html( get_post_meta( $post_id, '_wscp_client_name', true ) );
                break;

            case 'company':
                echo esc_html( get_post_meta( $post_id, '_wscp_client_company', true ) );
                break;

            case 'periodicity':
                $p = get_post_meta( $post_id, '_wscp_periodicity', true );
                echo esc_html( $p ?: 'monthly' );
                break;

            case 'total':
                $currency = get_post_meta( $post_id, '_wscp_currency', true );
                $total    = get_post_meta( $post_id, '_wscp_total', true );
                if ( $total === '' ) {
                    echo '<span style="color:#888">' . esc_html__( '— sin calcular —', 'ws-cotizador-pro' ) . '</span>';
                } else {
                    $currency = $currency ?: get_option( 'wscp_currency', 'MXN' );
                    $fmt = function_exists('numfmt_create')
                        ? numfmt_format_currency( numfmt_create( get_locale(), NumberFormatter::CURRENCY ), (float)$total, $currency )
                        : $currency . ' ' . number_format( (float)$total, 2 );
                    echo esc_html( $fmt );
                }
                break;
        }
    }

    /**
     * Metaboxes básicos (cliente / proyecto y parámetros globales)
     */
    public static function add_metaboxes() {
        add_meta_box(
            'wscp_meta_client',
            __( 'Datos del cliente / proyecto', 'ws-cotizador-pro' ),
            [ __CLASS__, 'mb_client_render' ],
            self::POST_TYPE,
            'normal',
            'high'
        );

        add_meta_box(
            'wscp_meta_params',
            __( 'Parámetros del cálculo (resumen)', 'ws-cotizador-pro' ),
            [ __CLASS__, 'mb_params_render' ],
            self::POST_TYPE,
            'side',
            'default'
        );
    }

    public static function mb_client_render( $post ) {
        wp_nonce_field( 'wscp_save_meta', 'wscp_meta_nonce' );

        $client_name    = get_post_meta( $post->ID, '_wscp_client_name', true );
        $client_email   = get_post_meta( $post->ID, '_wscp_client_email', true );
        $client_company = get_post_meta( $post->ID, '_wscp_client_company', true );
        $service_concept= get_post_meta( $post->ID, '_wscp_service_concept', true );
        $valid_until    = get_post_meta( $post->ID, '_wscp_valid_until', true );
        $notes          = get_post_meta( $post->ID, '_wscp_notes', true );

        ?>
        <table class="form-table">
            <tr>
                <th><label for="wscp_client_company"><?php esc_html_e( 'Empresa', 'ws-cotizador-pro' ); ?></label></th>
                <td><input type="text" name="wscp_client_company" id="wscp_client_company" value="<?php echo esc_attr( $client_company ); ?>" class="regular-text" /></td>
            </tr>
            <tr>
                <th><label for="wscp_client_name"><?php esc_html_e( 'Contacto', 'ws-cotizador-pro' ); ?></label></th>
                <td><input type="text" name="wscp_client_name" id="wscp_client_name" value="<?php echo esc_attr( $client_name ); ?>" class="regular-text" /></td>
            </tr>
            <tr>
                <th><label for="wscp_client_email"><?php esc_html_e( 'Email', 'ws-cotizador-pro' ); ?></label></th>
                <td><input type="email" name="wscp_client_email" id="wscp_client_email" value="<?php echo esc_attr( $client_email ); ?>" class="regular-text" /></td>
            </tr>
            <tr>
                <th><label for="wscp_service_concept"><?php esc_html_e( 'Concepto de servicio', 'ws-cotizador-pro' ); ?></label></th>
                <td><input type="text" name="wscp_service_concept" id="wscp_service_concept" value="<?php echo esc_attr( $service_concept ); ?>" class="regular-text" /></td>
            </tr>
            <tr>
                <th><label for="wscp_valid_until"><?php esc_html_e( 'Vigencia (YYYY-MM-DD)', 'ws-cotizador-pro' ); ?></label></th>
                <td><input type="text" name="wscp_valid_until" id="wscp_valid_until" value="<?php echo esc_attr( $valid_until ); ?>" class="regular-text" placeholder="2025-12-31" /></td>
            </tr>
            <tr>
                <th><label for="wscp_notes"><?php esc_html_e( 'Notas internas', 'ws-cotizador-pro' ); ?></label></th>
                <td><textarea name="wscp_notes" id="wscp_notes" rows="4" class="large-text"><?php echo esc_textarea( $notes ); ?></textarea></td>
            </tr>
        </table>
        <?php
    }

    public static function mb_params_render( $post ) {
        $currency      = get_post_meta( $post->ID, '_wscp_currency', true );
        $periodicity   = get_post_meta( $post->ID, '_wscp_periodicity', true ) ?: 'monthly';
        $tax_rate      = get_post_meta( $post->ID, '_wscp_tax_rate', true );
        $admin_pct     = get_post_meta( $post->ID, '_wscp_admin_pct', true );
        $util_pct      = get_post_meta( $post->ID, '_wscp_util_pct', true );
        $other_pcts    = get_post_meta( $post->ID, '_wscp_other_pcts', true ); // guardar como CSV simple
        $total         = get_post_meta( $post->ID, '_wscp_total', true );

        ?>
        <p><label><?php esc_html_e( 'Moneda', 'ws-cotizador-pro' ); ?></label><br/>
            <input type="text" name="wscp_currency" value="<?php echo esc_attr( $currency ?: get_option('wscp_currency','MXN') ); ?>" class="regular-text" />
        </p>
        <p><label><?php esc_html_e( 'Periodicidad', 'ws-cotizador-pro' ); ?></label><br/>
            <select name="wscp_periodicity">
                <option value="monthly" <?php selected( $periodicity, 'monthly' ); ?>><?php esc_html_e( 'Mensual', 'ws-cotizador-pro' ); ?></option>
                <option value="yearly"  <?php selected( $periodicity, 'yearly' ); ?>><?php esc_html_e( 'Anual', 'ws-cotizador-pro' ); ?></option>
            </select>
        </p>
        <p><label><?php esc_html_e( 'IVA (%)', 'ws-cotizador-pro' ); ?></label><br/>
            <input type="number" step="0.01" name="wscp_tax_rate" value="<?php echo esc_attr( $tax_rate !== '' ? $tax_rate : get_option('wscp_tax_rate',0) ); ?>" />
        </p>
        <hr/>
        <p><label><?php esc_html_e( '% Gastos administrativos', 'ws-cotizador-pro' ); ?></label><br/>
            <input type="number" step="0.01" name="wscp_admin_pct" value="<?php echo esc_attr( $admin_pct !== '' ? $admin_pct : get_option('wscp_admin_pct',0) ); ?>" />
        </p>
        <p><label><?php esc_html_e( '% Utilidad', 'ws-cotizador-pro' ); ?></label><br/>
            <input type="number" step="0.01" name="wscp_util_pct" value="<?php echo esc_attr( $util_pct !== '' ? $util_pct : get_option('wscp_util_pct',0) ); ?>" />
        </p>
        <p><label><?php esc_html_e( 'Otros % (CSV)', 'ws-cotizador-pro' ); ?></label><br/>
            <input type="text" name="wscp_other_pcts" value="<?php echo esc_attr( $other_pcts ); ?>" placeholder="5, 2.5, 1" class="regular-text" />
        </p>
        <hr/>
        <p><strong><?php esc_html_e( 'Total (c/ IVA):', 'ws-cotizador-pro' ); ?></strong><br/>
            <?php
            if ( $total === '' ) {
                echo '<em style="color:#888;">' . esc_html__( 'Pendiente de cálculo', 'ws-cotizador-pro' ) . '</em>';
            } else {
                $cur = $currency ?: get_option('wscp_currency','MXN');
                if ( function_exists('numfmt_create') ) {
                    $fmt = numfmt_create( get_locale(), NumberFormatter::CURRENCY );
                    echo esc_html( numfmt_format_currency( $fmt, (float)$total, $cur ) );
                } else {
                    echo esc_html( $cur . ' ' . number_format( (float)$total, 2 ) );
                }
            }
            ?>
        </p>
        <?php
    }

    /**
     * Guardado de metadatos
     */
    public static function save_meta( $post_id, $post ) {
        if ( ! isset( $_POST['wscp_meta_nonce'] ) || ! wp_verify_nonce( $_POST['wscp_meta_nonce'], 'wscp_save_meta' ) ) {
            return;
        }
        if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) return;
        if ( ! current_user_can( 'manage_quotes' ) ) return;

        // Cliente
        update_post_meta( $post_id, '_wscp_client_company', sanitize_text_field( $_POST['wscp_client_company'] ?? '' ) );
        update_post_meta( $post_id, '_wscp_client_name',    sanitize_text_field( $_POST['wscp_client_name'] ?? '' ) );
        update_post_meta( $post_id, '_wscp_client_email',   sanitize_email( $_POST['wscp_client_email'] ?? '' ) );
        update_post_meta( $post_id, '_wscp_service_concept',sanitize_text_field( $_POST['wscp_service_concept'] ?? '' ) );
        update_post_meta( $post_id, '_wscp_valid_until',    sanitize_text_field( $_POST['wscp_valid_until'] ?? '' ) );
        update_post_meta( $post_id, '_wscp_notes',          wp_kses_post( $_POST['wscp_notes'] ?? '' ) );

        // Parámetros
        update_post_meta( $post_id, '_wscp_currency',     sanitize_text_field( $_POST['wscp_currency'] ?? get_option('wscp_currency','MXN') ) );
        $periodicity = in_array( ($_POST['wscp_periodicity'] ?? 'monthly'), ['monthly','yearly'], true ) ? $_POST['wscp_periodicity'] : 'monthly';
        update_post_meta( $post_id, '_wscp_periodicity',  $periodicity );
        update_post_meta( $post_id, '_wscp_tax_rate',     floatval( $_POST['wscp_tax_rate'] ?? get_option('wscp_tax_rate',0) ) );
        update_post_meta( $post_id, '_wscp_admin_pct',    floatval( $_POST['wscp_admin_pct'] ?? get_option('wscp_admin_pct',0) ) );
        update_post_meta( $post_id, '_wscp_util_pct',     floatval( $_POST['wscp_util_pct'] ?? get_option('wscp_util_pct',0) ) );

        // Otros % como CSV → guardamos directo; el cálculo los parseará
        $other_csv = sanitize_text_field( $_POST['wscp_other_pcts'] ?? '' );
        update_post_meta( $post_id, '_wscp_other_pcts', $other_csv );

        // Nota: _wscp_total se setea cuando corras el cálculo y guardes el resultado (vía REST).
    }

    /**
     * Quitar soporte de editor clásico para que no aparezca el área de contenido.
     */
    public static function remove_editor_support() {
        remove_post_type_support( self::POST_TYPE, 'editor' );
    }
}
