<?php
if ( ! defined( 'ABSPATH' ) ) exit;

/**
 * Clase para el frontend público del cotizador
 * Maneja el shortcode [wscp_cotizador] y los assets públicos
 */
class WSCP_Frontend {

    /**
     * Inicializar la clase
     */
    public static function init() {
        add_shortcode( 'wscp_cotizador', [ __CLASS__, 'shortcode' ] );
        add_action( 'wp_enqueue_scripts', [ __CLASS__, 'enqueue' ] );
    }

    /**
     * Encolar scripts y estilos del frontend
     */
    public static function enqueue() {
        if ( ! is_singular() ) return;
        
        global $post;
        if ( empty($post->post_content) || (strpos( $post->post_content, '[wscp_cotizador' ) === false && strpos( $post->post_content, '[wscp' ) === false) ) return;

        // Usar los mismos assets del admin para funcionalidad completa
        wp_enqueue_style( 'wscp-frontend', WSCP_URL . 'assets/frontend.css', [], WSCP_VERSION );
        wp_enqueue_script( 'wscp-frontend', WSCP_URL . 'assets/admin.js', [], WSCP_VERSION, true );
        wp_enqueue_script( 'wscp-preview', WSCP_URL . 'assets/preview.js', ['wscp-frontend'], WSCP_VERSION, true );

        wp_localize_script( 'wscp-frontend', 'WSCPFrontend', [
            'restUrl' => esc_url_raw( rest_url( 'wscp/v1/' ) ),
            'ajaxUrl' => admin_url( 'admin-ajax.php' ),
            'nonce'   => wp_create_nonce( 'wscp_nonce' ),
            'i18n'    => [
                'title'      => __( 'Cotizador Público', 'ws-cotizador-pro' ),
                'calc'       => __( 'Calcular', 'ws-cotizador-pro' ),
                'send'       => __( 'Enviar solicitud', 'ws-cotizador-pro' ),
                'ok'         => __( 'Solicitud enviada. Te contactaremos pronto.', 'ws-cotizador-pro' ),
                'err'        => __( 'Ocurrió un error. Intenta nuevamente.', 'ws-cotizador-pro' ),
                'loading'    => __( 'Calculando...', 'ws-cotizador-pro' ),
                'sending'    => __( 'Enviando...', 'ws-cotizador-pro' ),
                'export'     => __( 'Exportar Excel', 'ws-cotizador-pro' ),
                'save'       => __( 'Guardar Variable', 'ws-cotizador-pro' ),
                'use'        => __( 'Usar', 'ws-cotizador-pro' ),
                'edit'       => __( 'Editar', 'ws-cotizador-pro' ),
                'delete'     => __( 'Eliminar', 'ws-cotizador-pro' ),
                'add_item'   => __( 'Agregar Item', 'ws-cotizador-pro' ),
                'create_var' => __( 'Crear Variable', 'ws-cotizador-pro' ),
            ]
        ] );
    }

    /**
     * Renderizar el shortcode [wscp_cotizador]
     */
    public static function shortcode( $atts = [] ) {
        // Parsear atributos del shortcode
        $atts = shortcode_atts( [
            'theme' => 'default',
            'height' => '800px',
            'currency' => 'MXN',
            'admin_pct' => '15',
            'util_pct' => '20',
            'tax_rate' => '16'
        ], $atts, 'wscp_cotizador' );

        // Generar ID único para la instancia del shortcode
        $app_id = 'wscp-app-' . uniqid();
        
        // Contenedor del app público con la misma estructura que el admin
        $html = '<div id="' . esc_attr($app_id) . '" class="wscp-app wscp-frontend-app" data-theme="' . esc_attr($atts['theme']) . '" style="height: ' . esc_attr($atts['height']) . ';">';
        $html .= '<div class="wscp-container">';
        
        // Header con información de la cotización
        $html .= '<div class="wscp-header">';
        $html .= '<div class="wscp-quote-info">';
        $html .= '<div class="wscp-quote-name-section">';
        $html .= '<input type="text" class="wscp-quote-name js-quote-name" placeholder="' . __('Nombre de la cotización', 'ws-cotizador-pro') . '" value="' . __('Cotización Pública', 'ws-cotizador-pro') . '">';
        $html .= '<span class="wscp-quote-version">v1.0</span>';
        $html .= '</div>';
        $html .= '<textarea class="wscp-quote-description js-quote-description" placeholder="' . __('Descripción de la cotización', 'ws-cotizador-pro') . '">' . __('Cotización generada desde el sitio público', 'ws-cotizador-pro') . '</textarea>';
        $html .= '</div>';
        
        // Pestañas principales (habilitadas para todos)
        $html .= '<div class="nav-tab-wrapper wscp-tabs">';
        $html .= '<a href="#" class="nav-tab wscp-tab nav-tab-active is-active" data-tab="calc">🧮 ' . __('Cálculos', 'ws-cotizador-pro') . '</a>';
        $html .= '<a href="#" class="nav-tab wscp-tab" data-tab="results">📊 ' . __('Resultados', 'ws-cotizador-pro') . '</a>';
        $html .= '<a href="#" class="nav-tab wscp-tab" data-tab="variables">💾 ' . __('Variables', 'ws-cotizador-pro') . '</a>';
        $html .= '<a href="#" class="nav-tab wscp-tab" data-tab="params">⚙️ ' . __('Parámetros', 'ws-cotizador-pro') . '</a>';
        $html .= '<a href="#" class="nav-tab wscp-tab" data-tab="preview">📄 ' . __('Vista Previa PDF', 'ws-cotizador-pro') . '</a>';
        $html .= '<a href="#" class="nav-tab wscp-tab" data-tab="history">📚 ' . __('Historial de Versiones', 'ws-cotizador-pro') . '</a>';
        $html .= '</div>';
        $html .= '</div>';
        
        // Contenido principal
        $html .= '<div class="wscp-content">';
        $html .= '<div class="wscp-loading">';
        $html .= '<div class="wscp-spinner"></div>';
        $html .= '<p>' . __('Inicializando cotizador público...', 'ws-cotizador-pro') . '</p>';
        $html .= '</div>';
        $html .= '</div>';
        
        $html .= '</div>'; // .wscp-container
        $html .= '</div>'; // .wscp-app
        
        // Script de inicialización específico para el frontend
        $html .= '<script>';
        $html .= 'document.addEventListener("DOMContentLoaded", function() {';
        $html .= '    if (typeof initWSCP === "function") {';
        $html .= '        initWSCP("' . esc_js($app_id) . '", {';
        $html .= '            currency: "' . esc_js($atts['currency']) . '",';
        $html .= '            admin_pct: ' . esc_js($atts['admin_pct']) . ',';
        $html .= '            util_pct: ' . esc_js($atts['util_pct']) . ',';
        $html .= '            tax_rate: ' . esc_js($atts['tax_rate']) . ',';
        $html .= '            is_public: true';
        $html .= '        });';
        $html .= '    } else {';
        $html .= '        console.error("initWSCP no está disponible");';
        $html .= '    }';
        $html .= '});';
        $html .= '</script>';

        return $html;
    }

    /**
     * Generar HTML para la pestaña de previsualización
     */
    public static function render_preview_tab_content() {
        $html = '<div class="wscp-preview-container wscp-pdf-preview-container">';
        
        // Header de previsualización PDF
        $html .= '<div class="wscp-preview-header">';
        $html .= '<h3 class="wscp-preview-title">';
        $html .= '📄 ' . __('Vista Previa del PDF', 'ws-cotizador-pro');
        $html .= '</h3>';
        $html .= '<div class="wscp-preview-actions">';
        $html .= '<button class="wscp-preview-btn wscp-refresh-preview" data-action="refresh">';
        $html .= '🔄 ' . __('Actualizar Vista', 'ws-cotizador-pro');
        $html .= '</button>';
        $html .= '<button class="wscp-preview-btn wscp-download-pdf" data-action="download-pdf">';
        $html .= '💾 ' . __('Descargar PDF', 'ws-cotizador-pro');
        $html .= '</button>';
        $html .= '<button class="wscp-preview-btn" data-action="print">';
        $html .= '🖨️ ' . __('Imprimir', 'ws-cotizador-pro');
        $html .= '</button>';
        $html .= '</div>';
        $html .= '</div>';
        
        // Contenido de previsualización
        $html .= '<div class="wscp-preview-content">';
        
        // Estado inicial
        $html .= '<div class="wscp-preview-loading-spinner">';
        $html .= '<div class="wscp-spinner"></div>';
        $html .= '<p>' . __('Generando vista previa del PDF...', 'ws-cotizador-pro') . '</p>';
        $html .= '</div>';
        
        // Contenedor del PDF
        $html .= '<div class="wscp-pdf-viewer-container" style="display: none;">';
        $html .= '<div class="wscp-pdf-toolbar">';
        $html .= '<button class="wscp-pdf-btn" data-action="zoom-in">🔍+</button>';
        $html .= '<button class="wscp-pdf-btn" data-action="zoom-out">🔍-</button>';
        $html .= '<button class="wscp-pdf-btn" data-action="zoom-fit">📐 ' . __('Ajustar', 'ws-cotizador-pro') . '</button>';
        $html .= '<span class="wscp-pdf-info">' . __('Vista previa HTML del PDF', 'ws-cotizador-pro') . '</span>';
        $html .= '</div>';
        $html .= '<div class="wscp-pdf-content">';
        $html .= '<iframe class="wscp-pdf-iframe" src="about:blank" frameborder="0"></iframe>';
        $html .= '</div>';
        $html .= '</div>';
        
        // Mensaje de error
        $html .= '<div class="wscp-preview-error" style="display: none;">';
        $html .= '<div class="wscp-error-icon">⚠️</div>';
        $html .= '<h4>' . __('Error al generar la vista previa', 'ws-cotizador-pro') . '</h4>';
        $html .= '<p class="wscp-error-message"></p>';
        $html .= '<button class="wscp-retry-btn">🔄 ' . __('Reintentar', 'ws-cotizador-pro') . '</button>';
        $html .= '</div>';
        
        // Nota informativa
        $html .= '<div class="wscp-preview-notice">';
        $html .= '<span class="wscp-preview-notice-icon">ℹ️</span>';
        $html .= '<span>' . __('Esta es una vista previa HTML del PDF. Los datos se actualizan automáticamente cuando modificas la cotización.', 'ws-cotizador-pro') . '</span>';
        $html .= '</div>';
        
        $html .= '</div>';
        
        $html .= '</div>';
        
        return $html;
    }
}
