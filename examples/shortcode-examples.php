<?php
/**
 * Ejemplos de uso del shortcode WS Cotizador Pro
 * 
 * Este archivo muestra diferentes formas de usar el shortcode
 * en tu tema o plugin de WordPress.
 * 
 * @package WS_Cotizador_Pro
 * @since 0.1.8
 */

// ========================================
// 🚀 EJEMPLOS DE USO DEL SHORTCODE
// ========================================

/**
 * 1. USO BÁSICO EN FUNCIONES PHP
 */
function mostrar_cotizador_basico() {
    return do_shortcode('[ws_cotizador]');
}

function mostrar_cotizador_moderno() {
    return do_shortcode('[ws_cotizador theme="modern"]');
}

function mostrar_cotizador_personalizado() {
    return do_shortcode('[ws_cotizador 
        theme="modern" 
        height="800px" 
        currency="USD" 
        admin_pct="20" 
        util_pct="25"
    ]');
}

/**
 * 2. USO EN TEMPLATES DE TEMA
 */
function template_cotizador_pagina() {
    ?>
    <div class="container">
        <h1>Cotizador de Servicios</h1>
        <div class="cotizador-wrapper">
            <?php echo do_shortcode('[ws_cotizador theme="modern" height="900px"]'); ?>
        </div>
    </div>
    <?php
}

/**
 * 3. USO EN WIDGETS PERSONALIZADOS
 */
class WSCP_Widget extends WP_Widget {
    
    public function __construct() {
        parent::__construct(
            'wscp_widget',
            'WS Cotizador Widget',
            array('description' => 'Muestra el cotizador en un widget')
        );
    }
    
    public function widget($args, $instance) {
        echo $args['before_widget'];
        echo $args['before_title'] . 'Cotizador' . $args['after_title'];
        
        // Renderizar el cotizador
        echo do_shortcode('[ws_cotizador theme="minimal" height="600px"]');
        
        echo $args['after_widget'];
    }
}

/**
 * 4. USO EN SHORTCODES ANIDADOS
 */
function shortcode_cotizador_con_titulo($atts, $content = null) {
    $atts = shortcode_atts(array(
        'titulo' => 'Cotizador de Servicios',
        'tema' => 'default',
        'altura' => 'auto'
    ), $atts);
    
    $html = '<div class="cotizador-con-titulo">';
    $html .= '<h2>' . esc_html($atts['titulo']) . '</h2>';
    $html .= do_shortcode('[ws_cotizador theme="' . esc_attr($atts['tema']) . '" height="' . esc_attr($atts['altura']) . '"]');
    $html .= '</div>';
    
    return $html;
}
add_shortcode('cotizador_con_titulo', 'shortcode_cotizador_con_titulo');

/**
 * 5. USO EN FUNCIONES AJAX
 */
function ajax_mostrar_cotizador() {
    // Verificar nonce
    if (!wp_verify_nonce($_POST['nonce'], 'wscp_nonce')) {
        wp_die('Error de seguridad');
    }
    
    $theme = isset($_POST['theme']) ? sanitize_text_field($_POST['theme']) : 'default';
    $currency = isset($_POST['currency']) ? sanitize_text_field($_POST['currency']) : 'MXN';
    
    $shortcode = sprintf(
        '[ws_cotizador theme="%s" currency="%s" height="800px"]',
        esc_attr($theme),
        esc_attr($currency)
    );
    
    wp_send_json_success(array(
        'html' => do_shortcode($shortcode)
    ));
}
add_action('wp_ajax_mostrar_cotizador', 'ajax_mostrar_cotizador');
add_action('wp_ajax_nopriv_mostrar_cotizador', 'ajax_mostrar_cotizador');

/**
 * 6. USO EN PÁGINAS DE ADMINISTRACIÓN
 */
function admin_page_cotizador() {
    ?>
    <div class="wrap">
        <h1>Cotizador en Admin</h1>
        <div class="cotizador-admin">
            <?php echo do_shortcode('[ws_cotizador theme="modern" height="700px"]'); ?>
        </div>
    </div>
    <?php
}

/**
 * 7. USO EN POSTS DINÁMICOS
 */
function crear_post_con_cotizador($titulo, $contenido) {
    $post_data = array(
        'post_title' => $titulo,
        'post_content' => $contenido . "\n\n" . '[ws_cotizador theme="modern"]',
        'post_status' => 'publish',
        'post_type' => 'post'
    );
    
    return wp_insert_post($post_data);
}

/**
 * 8. USO EN TEMPLATES DE PÁGINA PERSONALIZADOS
 */
function template_pagina_cotizador() {
    get_header();
    ?>
    
    <div class="page-cotizador">
        <div class="hero-section">
            <h1>Cotiza tus Servicios</h1>
            <p>Utiliza nuestro cotizador profesional para calcular costos</p>
        </div>
        
        <div class="cotizador-section">
            <?php echo do_shortcode('[ws_cotizador 
                theme="modern" 
                height="900px" 
                currency="MXN"
                class="cotizador-principal"
            ]'); ?>
        </div>
        
        <div class="info-section">
            <h2>¿Cómo funciona?</h2>
            <p>Nuestro cotizador te permite...</p>
        </div>
    </div>
    
    <?php
    get_footer();
}

/**
 * 9. USO EN FUNCIONES DE FILTRO
 */
function filtrar_contenido_con_cotizador($content) {
    // Buscar marcadores especiales y reemplazarlos con el cotizador
    if (strpos($content, '{{COTIZADOR}}') !== false) {
        $cotizador = do_shortcode('[ws_cotizador theme="default"]');
        $content = str_replace('{{COTIZADOR}}', $cotizador, $content);
    }
    
    if (strpos($content, '{{COTIZADOR_MODERNO}}') !== false) {
        $cotizador = do_shortcode('[ws_cotizador theme="modern" height="800px"]');
        $content = str_replace('{{COTIZADOR_MODERNO}}', $cotizador, $content);
    }
    
    return $content;
}
add_filter('the_content', 'filtrar_contenido_con_cotizador');

/**
 * 10. USO EN FUNCIONES DE BÚSQUEDA
 */
function buscar_y_mostrar_cotizador($query) {
    if (strpos($query, 'cotizador') !== false) {
        return do_shortcode('[ws_cotizador theme="minimal" height="600px"]');
    }
    return $query;
}

// ========================================
// 🎨 EJEMPLOS DE PERSONALIZACIÓN CSS
// ========================================

/**
 * Agregar estilos personalizados para el cotizador
 */
function estilos_personalizados_cotizador() {
    ?>
    <style>
        /* Estilos para el contenedor del cotizador */
        .wscp-shortcode-container {
            border: 3px solid #007cba;
            border-radius: 15px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
            margin: 30px 0;
        }
        
        /* Estilos para tema personalizado */
        .wscp-theme-custom .wscp-shortcode-container {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }
        
        /* Estilos para el cotizador en widgets */
        .widget .wscp-shortcode-container {
            border-radius: 8px;
            margin: 15px 0;
        }
        
        /* Estilos para el cotizador en páginas */
        .page .wscp-shortcode-container {
            max-width: 1200px;
            margin: 40px auto;
        }
        
        /* Estilos responsive */
        @media (max-width: 768px) {
            .wscp-shortcode-container {
                border-radius: 8px;
                margin: 20px 0;
            }
        }
    </style>
    <?php
}
add_action('wp_head', 'estilos_personalizados_cotizador');

// ========================================
// 📱 EJEMPLOS DE USO RESPONSIVE
// ========================================

/**
 * Función para mostrar el cotizador con altura responsive
 */
function cotizador_responsive($tema = 'default') {
    $shortcode = sprintf(
        '[ws_cotizador theme="%s" height="auto" class="cotizador-responsive"]',
        esc_attr($tema)
    );
    
    return do_shortcode($shortcode);
}

/**
 * Función para mostrar el cotizador en diferentes dispositivos
 */
function cotizador_adaptativo() {
    $shortcode = '[ws_cotizador 
        theme="modern" 
        height="auto" 
        class="cotizador-adaptativo"
    ]';
    
    return do_shortcode($shortcode);
}

// ========================================
// 🔧 FUNCIONES DE UTILIDAD
// ========================================

/**
 * Verificar si el shortcode está disponible
 */
function wscp_shortcode_disponible() {
    return shortcode_exists('ws_cotizador');
}

/**
 * Obtener información del shortcode
 */
function wscp_obtener_info() {
    if (class_exists('WSCP_Shortcode')) {
        return WSCP_Shortcode::get_shortcode_info();
    }
    return false;
}

/**
 * Limpiar shortcodes del contenido
 */
function wscp_limpiar_shortcodes($contenido) {
    return strip_shortcodes($contenido);
}

// ========================================
// 📋 EJEMPLOS DE IMPLEMENTACIÓN
// ========================================

/**
 * Ejemplo de implementación en un tema
 */
function implementar_cotizador_en_tema() {
    // Verificar si el plugin está activo
    if (!function_exists('wscp_shortcode_disponible') || !wscp_shortcode_disponible()) {
        return '<p>El plugin WS Cotizador Pro no está activo.</p>';
    }
    
    // Mostrar el cotizador
    return do_shortcode('[ws_cotizador theme="modern" height="800px"]');
}

/**
 * Ejemplo de uso en un hook personalizado
 */
function hook_cotizador_personalizado() {
    do_action('antes_del_cotizador');
    
    echo do_shortcode('[ws_cotizador theme="default"]');
    
    do_action('despues_del_cotizador');
}

// ========================================
// 🎯 EJEMPLOS DE USO REAL
// ========================================

/**
 * Ejemplo: Página de servicios con cotizador
 */
function pagina_servicios_con_cotizador() {
    ?>
    <div class="servicios-page">
        <header class="servicios-header">
            <h1>Nuestros Servicios</h1>
            <p>Calcula el costo de nuestros servicios profesionales</p>
        </header>
        
        <section class="servicios-lista">
            <h2>Servicios Disponibles</h2>
            <ul>
                <li>Desarrollo Web</li>
                <li>Diseño Gráfico</li>
                <li>Marketing Digital</li>
                <li>Consultoría IT</li>
            </ul>
        </section>
        
        <section class="cotizador-servicios">
            <h2>Cotiza tu Proyecto</h2>
            <?php echo do_shortcode('[ws_cotizador 
                theme="modern" 
                height="900px" 
                currency="MXN"
                admin_pct="18"
                util_pct="25"
            ]'); ?>
        </section>
        
        <footer class="servicios-footer">
            <p>¿Tienes dudas? <a href="/contacto">Contáctanos</a></p>
        </footer>
    </div>
    <?php
}

/**
 * Ejemplo: Widget de cotizador para sidebar
 */
function widget_cotizador_sidebar() {
    ?>
    <div class="widget-cotizador">
        <h3 class="widget-title">Cotizador Rápido</h3>
        <div class="widget-content">
            <?php echo do_shortcode('[ws_cotizador 
                theme="minimal" 
                height="500px"
                class="cotizador-sidebar"
            ]'); ?>
        </div>
    </div>
    <?php
}

// ========================================
// 🚀 INSTRUCCIONES DE USO
// ========================================

/*
INSTRUCCIONES DE USO:

1. COPIA ESTE ARCHIVO en tu tema o plugin
2. INCLUYE las funciones que necesites
3. USA las funciones en tus templates

EJEMPLOS DE USO:

// En un template de página:
<?php echo mostrar_cotizador_moderno(); ?>

// En un widget:
<?php echo cotizador_responsive('minimal'); ?>

// En un hook:
add_action('mi_hook_personalizado', 'hook_cotizador_personalizado');

// En un shortcode personalizado:
[mi_cotizador tema="moderno"]

// En JavaScript (AJAX):
jQuery.post(ajaxurl, {
    action: 'mostrar_cotizador',
    theme: 'modern',
    currency: 'USD',
    nonce: wscp_nonce
}, function(response) {
    if (response.success) {
        jQuery('#mi-contenedor').html(response.data.html);
    }
});

¡Disfruta usando el WS Cotizador Pro en cualquier lugar de tu sitio!
*/
