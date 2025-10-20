<?php
if ( ! defined( 'ABSPATH' ) ) exit;

class WSCP_Activator {

    const DB_VERSION = '0.1.0';
    const CAPABILITY = 'manage_quotes';
    const ROLE_SLUG  = 'commercial_editor';

    public static function activate() {
        self::create_tables();
        self::add_roles_and_caps();
        self::add_default_options();
        self::seed_default_terms();
        update_option( 'wscp_db_version', self::DB_VERSION );
    }

    /**
     * Crea tablas custom para ítems y términos usando dbDelta.
     */
    private static function create_tables() {
        global $wpdb;
        require_once ABSPATH . 'wp-admin/includes/upgrade.php';

        $charset_collate = $wpdb->get_charset_collate();
        $items_table = $wpdb->prefix . 'wscp_quote_items';
        $terms_table = $wpdb->prefix . 'wscp_terms';

        // Tabla de Items de la cotización
        $sql_items = "CREATE TABLE $items_table (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            quote_id BIGINT UNSIGNED NOT NULL,
            category VARCHAR(32) NOT NULL,            -- direct | support | admin | other
            concept VARCHAR(255) NOT NULL,
            units DECIMAL(18,4) NOT NULL DEFAULT 0,
            unit_cost DECIMAL(18,4) NOT NULL DEFAULT 0,
            total DECIMAL(18,4) NOT NULL DEFAULT 0,
            notes TEXT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (id),
            KEY quote_id (quote_id),
            KEY category (category)
        ) $charset_collate;";

        // Tabla de Variables (para funcionalidades del shortcode)
        $variables_table = $wpdb->prefix . 'wscp_variables';
        $sql_variables = "CREATE TABLE $variables_table (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(255) NOT NULL,
            category VARCHAR(32) NOT NULL,            -- direct | support | admin | other
            units DECIMAL(18,4) NOT NULL DEFAULT 0,
            unit_cost DECIMAL(18,4) NOT NULL DEFAULT 0,
            description TEXT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (id),
            KEY category (category),
            KEY name (name)
        ) $charset_collate;";

        // Tabla de Versiones (para funcionalidades del shortcode)
        $versions_table = $wpdb->prefix . 'wscp_versions';
        $sql_versions = "CREATE TABLE $versions_table (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(255) NOT NULL,
            description TEXT NULL,
            parent_quote_id BIGINT UNSIGNED NULL,     -- Referencia a cotización padre
            categories LONGTEXT NULL,                 -- Serialized array de categorías
            items LONGTEXT NULL,                      -- Serialized array de items
            params LONGTEXT NULL,                     -- Serialized array de parámetros
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (id),
            KEY parent_quote_id (parent_quote_id),
            KEY name (name)
        ) $charset_collate;";

        // Tabla de condiciones comerciales (términos)
        $sql_terms = "CREATE TABLE $terms_table (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(100) NOT NULL,
            multiplier DECIMAL(10,4) NOT NULL DEFAULT 1.0000,  -- ejemplo 0.95, 0.85, 1.00
            description VARCHAR(255) NULL,
            visible TINYINT(1) NOT NULL DEFAULT 1,
            sort_order INT NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (id),
            KEY visible (visible),
            KEY sort_order (sort_order)
        ) $charset_collate;";

        dbDelta( $sql_items );
        dbDelta( $sql_terms );
        dbDelta( $sql_variables );
        dbDelta( $sql_versions );
    }

    /**
     * Crea rol comercial y agrega capability a roles necesarios.
     */
    private static function add_roles_and_caps() {
        // Crear rol comercial si no existe
        if ( ! get_role( self::ROLE_SLUG ) ) {
            add_role( self::ROLE_SLUG, __( 'Comercial', 'ws-cotizador-pro' ), [
                'read' => true,
            ] );
        }

        // Agregar capability a administrador y comercial
        $admin = get_role( 'administrator' );
        if ( $admin && ! $admin->has_cap( self::CAPABILITY ) ) {
            $admin->add_cap( self::CAPABILITY );
        }

        $commercial = get_role( self::ROLE_SLUG );
        if ( $commercial && ! $commercial->has_cap( self::CAPABILITY ) ) {
            $commercial->add_cap( self::CAPABILITY );
        }
    }

    /**
     * Opciones iniciales del plugin.
     */
    private static function add_default_options() {
        $defaults = [
            'currency'       => 'MXN',
            'tax_rate'       => 0,        // IVA %
            'admin_pct'      => 0,        // Gastos administrativos %
            'util_pct'       => 0,        // Utilidad %
            'other_pcts'     => [],       // Otros %
            'yearly_factor'  => 12,       // mensual * 12
            'pdf_template'   => 'default',// templates/pdf/default.php
            'email_cc'       => '',       // cadena separada por comas
        ];

        foreach ( $defaults as $key => $val ) {
            $option_key = 'wscp_' . $key;
            if ( get_option( $option_key, null ) === null ) {
                add_option( $option_key, $val );
            }
        }
    }

    /**
     * Inserta condiciones comerciales base si la tabla está vacía.
     */
    private static function seed_default_terms() {
        global $wpdb;
        $table = $wpdb->prefix . 'wscp_terms';

        $count = (int) $wpdb->get_var( "SELECT COUNT(*) FROM $table" );
        if ( $count > 0 ) {
            return;
        }

        $rows = [
            [ 'name' => 'Precio de lista', 'multiplier' => 1.00, 'description' => 'Sin ajuste', 'visible' => 1, 'sort_order' => 1 ],
            [ 'name' => 'Pronto pago',     'multiplier' => 0.95, 'description' => 'Pago dentro de 5 días', 'visible' => 1, 'sort_order' => 2 ],
            [ 'name' => 'Anticipado',      'multiplier' => 0.85, 'description' => 'Pago 100% por adelantado', 'visible' => 1, 'sort_order' => 3 ],
        ];

        foreach ( $rows as $r ) {
            $wpdb->insert( $table, [
                'name'        => sanitize_text_field( $r['name'] ),
                'multiplier'  => floatval( $r['multiplier'] ),
                'description' => sanitize_text_field( $r['description'] ),
                'visible'     => intval( $r['visible'] ),
                'sort_order'  => intval( $r['sort_order'] ),
            ] );
        }
    }
}
