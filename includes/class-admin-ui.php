<?php
if ( ! defined( 'ABSPATH' ) ) exit;

class WSCP_Admin_UI {

    const MENU_SLUG = 'wscp_cotizador';

    /**
     * Registra el menú de administración.
     */
    public static function register_menu() {
        add_menu_page(
            __( 'WS Cotizador Pro', 'ws-cotizador-pro' ),
            __( 'WS Cotizador', 'ws-cotizador-pro' ),
            'manage_quotes', // capability personalizada creada en el activator
            self::MENU_SLUG,
            [ __CLASS__, 'render_page' ],
            'dashicons-calculator',
            26
        );

        // Submenú de Plantillas PDF
        add_submenu_page(
            self::MENU_SLUG,
            __( 'Plantillas PDF', 'ws-cotizador-pro' ),
            __( 'Plantillas PDF', 'ws-cotizador-pro' ),
            'manage_quotes',
            'edit.php?post_type=wscp_pdf_template'
        );

        // Submenú de Configuración de Empresa
        add_submenu_page(
            self::MENU_SLUG,
            __( 'Configuración Empresa', 'ws-cotizador-pro' ),
            __( 'Configuración Empresa', 'ws-cotizador-pro' ),
            'manage_quotes',
            self::MENU_SLUG . '_company',
            [ __CLASS__, 'render_company_settings_page' ]
        );

        // (Opcional) Submenú de Ajustes propios
        add_submenu_page(
            self::MENU_SLUG,
            __( 'Ajustes', 'ws-cotizador-pro' ),
            __( 'Ajustes', 'ws-cotizador-pro' ),
            'manage_quotes',
            self::MENU_SLUG . '_settings',
            [ __CLASS__, 'render_settings_page' ]
        );

        // Encolar assets solo en nuestras pantallas
        add_action( 'admin_enqueue_scripts', [ __CLASS__, 'enqueue' ] );
    }

    /**
     * Encola JS/CSS y pasa datos al script.
     */
    public static function enqueue( $hook_suffix ) {
        // Cargar solo en nuestras pantallas
        $allowed = [
            'toplevel_page_' . self::MENU_SLUG,
            self::MENU_SLUG . '_page_' . self::MENU_SLUG . '_settings',
        ];
        if ( ! in_array( $hook_suffix, $allowed, true ) ) {
            return;
        }

        // Estilos
        wp_enqueue_style(
            'wscp-admin',
            WSCP_URL . 'assets/admin.css',
            [],
            WSCP_VERSION
        );

        // Dependencias de WP (por si usas React en admin.js)
        wp_enqueue_script( 'wp-element' );
        wp_enqueue_script( 'wp-i18n' );
        wp_enqueue_script( 'wp-components' );
        wp_enqueue_script( 'wp-api-fetch' );

        // Nonce y configuración inicial para JS
        $localize = [
            'restUrl'      => esc_url_raw( rest_url( 'wscp/v1/' ) ),
            'nonce'        => wp_create_nonce( 'wp_rest' ),
            'version'      => WSCP_VERSION,
            'i18n'         => [
                'title'         => __( 'WS Cotizador Pro', 'ws-cotizador-pro' ),
                'tabCalc'       => __( 'Cálculos', 'ws-cotizador-pro' ),
                'tabResults'    => __( 'Resultados', 'ws-cotizador-pro' ),
                'saveDraft'     => __( 'Guardar borrador', 'ws-cotizador-pro' ),
                'goToResults'   => __( 'Ir a Resultados', 'ws-cotizador-pro' ),
                'generatePDF'   => __( 'Generar PDF', 'ws-cotizador-pro' ),
                'sendEmail'     => __( 'Enviar por email', 'ws-cotizador-pro' ),
                'duplicate'     => __( 'Duplicar', 'ws-cotizador-pro' ),
            ],
            // Ajustes por defecto (opciones guardadas al activar)
            'defaults'     => [
                'currency'      => get_option( 'wscp_currency', 'MXN' ),
                'tax_rate'      => floatval( get_option( 'wscp_tax_rate', 0 ) ),
                'admin_pct'     => floatval( get_option( 'wscp_admin_pct', 0 ) ),
                'util_pct'      => floatval( get_option( 'wscp_util_pct', 0 ) ),
                'other_pcts'    => (array) get_option( 'wscp_other_pcts', [] ),
                'yearly_factor' => intval( get_option( 'wscp_yearly_factor', 12 ) ),
                'pdf_template'  => get_option( 'wscp_pdf_template', 'default' ),
                'email_cc'      => get_option( 'wscp_email_cc', '' ),
            ],
        ];

        // Script principal admin
        wp_enqueue_script(
            'wscp-admin',
            WSCP_URL . 'assets/admin.js',
            [ 'wp-element', 'wp-i18n', 'wp-components', 'wp-api-fetch' ],
            WSCP_VERSION,
            true
        );

        // Localizar script después de enqueue
        wp_localize_script( 'wscp-admin', 'WSCP', $localize );
    }

    /**
     * Render principal: pestañas Cálculos / Resultados.
     * El contenido dinámico lo monta assets/admin.js.
     */
    public static function render_page() {
        if ( ! current_user_can( 'manage_quotes' ) ) {
            wp_die( esc_html__( 'No tienes permisos suficientes.', 'ws-cotizador-pro' ) );
        }
        ?>
        <div class="wrap wscp-wrap">
            <h1><?php echo esc_html__( 'WS Cotizador Pro', 'ws-cotizador-pro' ); ?></h1>

            <!-- <h2 class="nav-tab-wrapper wscp-tabs">
                <a href="#wscp-tab-calc" class="nav-tab nav-tab-active"><?php echo esc_html__( 'Cálculos', 'ws-cotizador-pro' ); ?></a>
                <a href="#wscp-tab-results" class="nav-tab"><?php echo esc_html__( 'Resultados', 'ws-cotizador-pro' ); ?></a>
            </h2> -->

            <div id="wscp-app" class="wscp-app">
                <!--
                    Tu admin.js debe montar aquí la UI (mini‑SPA).
                    Sugerencia: detectar hash (#wscp-tab-calc / #wscp-tab-results)
                    para alternar entre contenedores.
                -->
                <div id="wscp-tab-calc" class="wscp-tab is-active">
                    <!-- Placeholder inicial por si JS tarda -->
                    <p><?php echo esc_html__( 'Cargando editor de cálculos…', 'ws-cotizador-pro' ); ?></p>
                </div>

                <div id="wscp-tab-results" class="wscp-tab">
                    <p><?php echo esc_html__( 'Cargando vista de resultados…', 'ws-cotizador-pro' ); ?></p>
                </div>
            </div>
        </div>
        <?php
    }

    /**
     * (Opcional) Página de Ajustes simples para opciones globales.
     */
    public static function render_settings_page() {
        if ( ! current_user_can( 'manage_quotes' ) ) {
            wp_die( esc_html__( 'No tienes permisos suficientes.', 'ws-cotizador-pro' ) );
        }

        // Guardado simple (sin Settings API para mantener MVP)
        if ( isset( $_POST['wscp_settings_nonce'] ) && wp_verify_nonce( $_POST['wscp_settings_nonce'], 'wscp_save_settings' ) ) {
            update_option( 'wscp_currency',      sanitize_text_field( $_POST['currency'] ?? 'MXN' ) );
            update_option( 'wscp_tax_rate',      floatval( $_POST['tax_rate'] ?? 0 ) );
            update_option( 'wscp_admin_pct',     floatval( $_POST['admin_pct'] ?? 0 ) );
            update_option( 'wscp_util_pct',      floatval( $_POST['util_pct'] ?? 0 ) );
            // other_pcts como CSV → array
            $other_csv = sanitize_text_field( $_POST['other_pcts'] ?? '' );
            $other_arr = array_filter( array_map( 'floatval', array_map( 'trim', explode( ',', $other_csv ) ) ), 'is_numeric' );
            update_option( 'wscp_other_pcts',    $other_arr );
            update_option( 'wscp_yearly_factor', intval( $_POST['yearly_factor'] ?? 12 ) );
            update_option( 'wscp_pdf_template',  sanitize_text_field( $_POST['pdf_template'] ?? 'default' ) );
            update_option( 'wscp_email_cc',      sanitize_text_field( $_POST['email_cc'] ?? '' ) );

            echo '<div class="updated"><p>' . esc_html__( 'Ajustes guardados.', 'ws-cotizador-pro' ) . '</p></div>';
        }

        $currency      = esc_attr( get_option( 'wscp_currency', 'MXN' ) );
        $tax_rate      = esc_attr( get_option( 'wscp_tax_rate', 0 ) );
        $admin_pct     = esc_attr( get_option( 'wscp_admin_pct', 0 ) );
        $util_pct      = esc_attr( get_option( 'wscp_util_pct', 0 ) );
        $other_pcts    = (array) get_option( 'wscp_other_pcts', [] );
        $yearly_factor = esc_attr( get_option( 'wscp_yearly_factor', 12 ) );
        $pdf_template  = esc_attr( get_option( 'wscp_pdf_template', 'default' ) );
        $email_cc      = esc_attr( get_option( 'wscp_email_cc', '' ) );
        ?>
        <div class="wrap">
            <h1><?php echo esc_html__( 'Ajustes — WS Cotizador Pro', 'ws-cotizador-pro' ); ?></h1>
            <form method="post">
                <?php wp_nonce_field( 'wscp_save_settings', 'wscp_settings_nonce' ); ?>

                <table class="form-table" role="presentation">
                    <tbody>
                        <tr>
                            <th scope="row"><label for="currency"><?php echo esc_html__( 'Moneda', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="currency" id="currency" type="text" value="<?php echo $currency; ?>" class="regular-text" placeholder="MXN, USD, EUR" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="tax_rate"><?php echo esc_html__( 'IVA / Impuesto (%)', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="tax_rate" id="tax_rate" type="number" step="0.01" value="<?php echo $tax_rate; ?>" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="admin_pct"><?php echo esc_html__( '% Gastos administrativos', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="admin_pct" id="admin_pct" type="number" step="0.01" value="<?php echo $admin_pct; ?>" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="util_pct"><?php echo esc_html__( '% Utilidad', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="util_pct" id="util_pct" type="number" step="0.01" value="<?php echo $util_pct; ?>" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="other_pcts"><?php echo esc_html__( 'Otros % (CSV)', 'ws-cotizador-pro' ); ?></label></th>
                            <td>
                                <input name="other_pcts" id="other_pcts" type="text" value="<?php echo esc_attr( implode( ',', $other_pcts ) ); ?>" class="regular-text" placeholder="5, 2.5, 1" />
                                <p class="description"><?php echo esc_html__( 'Ingresa porcentajes separados por coma. Ej: 5, 2.5, 1', 'ws-cotizador-pro' ); ?></p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="yearly_factor"><?php echo esc_html__( 'Factor anual', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="yearly_factor" id="yearly_factor" type="number" step="1" value="<?php echo $yearly_factor; ?>" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="pdf_template"><?php echo esc_html__( 'Plantilla PDF', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="pdf_template" id="pdf_template" type="text" value="<?php echo $pdf_template; ?>" class="regular-text" placeholder="default" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="email_cc"><?php echo esc_html__( 'Emails CC (coma)', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="email_cc" id="email_cc" type="text" value="<?php echo $email_cc; ?>" class="regular-text" placeholder="ventas@tuempresa.com,admin@tuempresa.com" /></td>
                        </tr>
                    </tbody>
                </table>

                <?php submit_button( __( 'Guardar ajustes', 'ws-cotizador-pro' ) ); ?>
            </form>
        </div>
        <?php
    }

    /**
     * Renderizar página de configuración de empresa
     */
    public static function render_company_settings_page() {
        // Procesar formulario
        if ( isset( $_POST['submit'] ) && wp_verify_nonce( $_POST['wscp_company_nonce'], 'wscp_company_settings' ) ) {
            $company_fields = [
                'wscp_company_name', 'wscp_company_logo', 'wscp_company_address_1', 'wscp_company_address_2',
                'wscp_company_city', 'wscp_company_state', 'wscp_company_zip', 'wscp_company_country',
                'wscp_company_phone', 'wscp_company_email', 'wscp_signature_name', 'wscp_signature_role',
                'wscp_signature_image', 'wscp_bank_account', 'wscp_clabe', 'wscp_swift'
            ];
            
            foreach ( $company_fields as $field ) {
                $value = sanitize_text_field( $_POST[ $field ] ?? '' );
                update_option( $field, $value );
            }
            
            echo '<div class="notice notice-success"><p>Configuración guardada exitosamente.</p></div>';
        }

        // Obtener valores actuales
        $company_name = get_option( 'wscp_company_name', '' );
        $company_logo = get_option( 'wscp_company_logo', '' );
        $company_address_1 = get_option( 'wscp_company_address_1', '' );
        $company_address_2 = get_option( 'wscp_company_address_2', '' );
        $company_city = get_option( 'wscp_company_city', '' );
        $company_state = get_option( 'wscp_company_state', '' );
        $company_zip = get_option( 'wscp_company_zip', '' );
        $company_country = get_option( 'wscp_company_country', 'México' );
        $company_phone = get_option( 'wscp_company_phone', '' );
        $company_email = get_option( 'wscp_company_email', '' );
        $signature_name = get_option( 'wscp_signature_name', '' );
        $signature_role = get_option( 'wscp_signature_role', '' );
        $signature_image = get_option( 'wscp_signature_image', '' );
        $bank_account = get_option( 'wscp_bank_account', '' );
        $clabe = get_option( 'wscp_clabe', '' );
        $swift = get_option( 'wscp_swift', '' );
        ?>
        <div class="wrap">
            <h1><?php echo esc_html__( 'Configuración de Empresa', 'ws-cotizador-pro' ); ?></h1>
            <p><?php echo esc_html__( 'Configura los datos de tu empresa que aparecerán en las plantillas PDF.', 'ws-cotizador-pro' ); ?></p>
            
            <form method="post" action="">
                <?php wp_nonce_field( 'wscp_company_settings', 'wscp_company_nonce' ); ?>
                
                <table class="form-table">
                    <tbody>
                        <tr>
                            <th scope="row"><label for="company_name"><?php echo esc_html__( 'Nombre de la Empresa', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_company_name" id="company_name" type="text" value="<?php echo esc_attr( $company_name ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="company_logo"><?php echo esc_html__( 'URL del Logo', 'ws-cotizador-pro' ); ?></label></th>
                            <td>
                                <input name="wscp_company_logo" id="company_logo" type="url" value="<?php echo esc_url( $company_logo ); ?>" class="regular-text" />
                                <button type="button" class="button" id="upload_logo">Subir Logo</button>
                                <?php if ( $company_logo ) : ?>
                                    <div style="margin-top: 10px;">
                                        <img src="<?php echo esc_url( $company_logo ); ?>" style="max-height: 50px;" alt="Logo actual">
                                    </div>
                                <?php endif; ?>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="company_address_1"><?php echo esc_html__( 'Dirección Línea 1', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_company_address_1" id="company_address_1" type="text" value="<?php echo esc_attr( $company_address_1 ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="company_address_2"><?php echo esc_html__( 'Dirección Línea 2', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_company_address_2" id="company_address_2" type="text" value="<?php echo esc_attr( $company_address_2 ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="company_city"><?php echo esc_html__( 'Ciudad', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_company_city" id="company_city" type="text" value="<?php echo esc_attr( $company_city ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="company_state"><?php echo esc_html__( 'Estado', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_company_state" id="company_state" type="text" value="<?php echo esc_attr( $company_state ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="company_zip"><?php echo esc_html__( 'Código Postal', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_company_zip" id="company_zip" type="text" value="<?php echo esc_attr( $company_zip ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="company_country"><?php echo esc_html__( 'País', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_company_country" id="company_country" type="text" value="<?php echo esc_attr( $company_country ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="company_phone"><?php echo esc_html__( 'Teléfono', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_company_phone" id="company_phone" type="tel" value="<?php echo esc_attr( $company_phone ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="company_email"><?php echo esc_html__( 'Email', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_company_email" id="company_email" type="email" value="<?php echo esc_attr( $company_email ); ?>" class="regular-text" /></td>
                        </tr>
                    </tbody>
                </table>

                <h2><?php echo esc_html__( 'Información de Firma', 'ws-cotizador-pro' ); ?></h2>
                <table class="form-table">
                    <tbody>
                        <tr>
                            <th scope="row"><label for="signature_name"><?php echo esc_html__( 'Nombre para Firma', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_signature_name" id="signature_name" type="text" value="<?php echo esc_attr( $signature_name ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="signature_role"><?php echo esc_html__( 'Puesto para Firma', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_signature_role" id="signature_role" type="text" value="<?php echo esc_attr( $signature_role ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="signature_image"><?php echo esc_html__( 'URL de Imagen de Firma', 'ws-cotizador-pro' ); ?></label></th>
                            <td>
                                <input name="wscp_signature_image" id="signature_image" type="url" value="<?php echo esc_url( $signature_image ); ?>" class="regular-text" />
                                <button type="button" class="button" id="upload_signature">Subir Firma</button>
                                <?php if ( $signature_image ) : ?>
                                    <div style="margin-top: 10px;">
                                        <img src="<?php echo esc_url( $signature_image ); ?>" style="max-height: 50px;" alt="Firma actual">
                                    </div>
                                <?php endif; ?>
                            </td>
                        </tr>
                    </tbody>
                </table>

                <h2><?php echo esc_html__( 'Información Bancaria', 'ws-cotizador-pro' ); ?></h2>
                <table class="form-table">
                    <tbody>
                        <tr>
                            <th scope="row"><label for="bank_account"><?php echo esc_html__( 'Cuenta Bancaria', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_bank_account" id="bank_account" type="text" value="<?php echo esc_attr( $bank_account ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="clabe"><?php echo esc_html__( 'CLABE', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_clabe" id="clabe" type="text" value="<?php echo esc_attr( $clabe ); ?>" class="regular-text" /></td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="swift"><?php echo esc_html__( 'SWIFT', 'ws-cotizador-pro' ); ?></label></th>
                            <td><input name="wscp_swift" id="swift" type="text" value="<?php echo esc_attr( $swift ); ?>" class="regular-text" /></td>
                        </tr>
                    </tbody>
                </table>

                <?php submit_button( __( 'Guardar Configuración', 'ws-cotizador-pro' ) ); ?>
            </form>
        </div>

        <script>
        jQuery(document).ready(function($) {
            // Upload logo
            $('#upload_logo').on('click', function(e) {
                e.preventDefault();
                var frame = wp.media({
                    title: 'Seleccionar Logo',
                    button: { text: 'Usar este logo' },
                    multiple: false
                });
                frame.on('select', function() {
                    var attachment = frame.state().get('selection').first().toJSON();
                    $('#company_logo').val(attachment.url);
                });
                frame.open();
            });

            // Upload signature
            $('#upload_signature').on('click', function(e) {
                e.preventDefault();
                var frame = wp.media({
                    title: 'Seleccionar Imagen de Firma',
                    button: { text: 'Usar esta imagen' },
                    multiple: false
                });
                frame.on('select', function() {
                    var attachment = frame.state().get('selection').first().toJSON();
                    $('#signature_image').val(attachment.url);
                });
                frame.open();
            });
        });
        </script>
        <?php
    }
}
