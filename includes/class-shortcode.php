<?php
/**
 * Clase para manejar el shortcode del WS Cotizador
 * 
 * @package WS_Cotizador_Pro
 * @since 0.1.7
 */

if (!defined('ABSPATH')) {
    exit; // Exit if accessed directly
}

class WSCP_Shortcode {
    
    /**
     * Constructor de la clase
     */
    public function __construct() {
        add_action('init', array($this, 'init'));
    }
    
    /**
     * Inicializar el shortcode
     */
    public function init() {
        add_shortcode('ws_cotizador', array($this, 'render_cotizador'));
        add_shortcode('wscp', array($this, 'render_cotizador')); // Shortcode alternativo
        add_shortcode('wscp_pro', array($this, 'render_pro_shortcode')); // Nuevo shortcode público aislado
    }
    
    /**
     * Renderizar el cotizador
     * 
     * @param array $atts Atributos del shortcode
     * @return string HTML del cotizador
     */
    public function render_cotizador($atts = array()) {
        // Verificar si el usuario tiene permisos (solo para funcionalidades avanzadas)
        $is_public = !current_user_can('manage_quotes');
        
        // Si es público, mostrar mensaje informativo
        if ($is_public) {
            // Log para debugging
            error_log('WS Cotizador Pro: Renderizando shortcode en modo público');
        }
        
        // Parsear atributos
        $atts = shortcode_atts(array(
            'theme' => 'modern',  // modern por defecto (siempre funciona)
            'height' => 'auto',   // auto, 600px, 800px, etc.
            'width' => '100%',    // 100%, 800px, etc.
            'class' => '',        // clases CSS adicionales
            'id' => 'wscp-app-' . uniqid(), // ID único para múltiples instancias
            'currency' => 'MXN',  // moneda por defecto
            'admin_pct' => '15',  // % gastos administrativos por defecto
            'util_pct' => '20',   // % utilidad por defecto
            'tax_rate' => '16',   // % IVA por defecto
            'yearly_factor' => '12' // factor anual por defecto
        ), $atts, 'ws_cotizador');
        
        // Enqueue scripts y estilos solo cuando se use el shortcode
        $this->enqueue_assets();
        
        // Localizar datos para JavaScript (unificado)
        $wscp_data = array(
            'nonce'     => wp_create_nonce('wscp_nonce'),
            'ajax_url'  => admin_url('admin-ajax.php'),
            'rest_url'  => rest_url('wscp/v1/'),
            'is_public' => !current_user_can('manage_quotes'),
            'defaults'  => array(
                'currency'      => $atts['currency'],
                'admin_pct'     => (float) $atts['admin_pct'],
                'util_pct'      => (float) $atts['util_pct'],
                'tax_rate'      => (float) $atts['tax_rate'],
                'yearly_factor' => (int) $atts['yearly_factor'],
            ),
            'strings'   => array(
                'save_success'   => __('Versión guardada exitosamente', 'ws-cotizador-pro'),
                'save_error'     => __('Error al guardar la versión', 'ws-cotizador-pro'),
                'delete_confirm' => __('¿Estás seguro de que quieres eliminar esta versión?', 'ws-cotizador-pro'),
                'export_success' => __('Cotización exportada exitosamente', 'ws-cotizador-pro'),
                'export_error'   => __('Error al exportar la cotización', 'ws-cotizador-pro'),
                'loading'        => __('Cargando...', 'ws-cotizador-pro'),
                'error'          => __('Error', 'ws-cotizador-pro'),
                'success'        => __('Éxito', 'ws-cotizador-pro'),
            ),
        );
        wp_localize_script('wscp-shortcode', 'WSCP', $wscp_data);
        
        // Agregar script de inicialización del shortcode
        wp_add_inline_script('wscp-shortcode', $this->get_shortcode_init_script($atts));
        
        // Construir el HTML del cotizador
        $html = $this->build_cotizador_html($atts);
        
        return $html;
    }
    
    /**
     * Construir el HTML del cotizador
     * 
     * @param array $atts Atributos del shortcode
     * @return string HTML del cotizador
     */
    private function build_cotizador_html($atts) {
        // Sanitizar height/width con regex estricto
        $height = preg_match('/^(auto|\d+(px|%)?)$/', $atts['height']) ? $atts['height'] : 'auto';
        $width  = preg_match('/^(\d+px|100%)$/', $atts['width']) ? $atts['width'] : '100%';
        
        $container_style = sprintf(
            'height: %s; width: %s;',
            esc_attr($height),
            esc_attr($width)
        );
        
        $container_class = 'wscp-shortcode-container';
        if (!empty($atts['class'])) {
            $container_class .= ' ' . esc_attr($atts['class']);
        }
        // Siempre aplicar el tema moderno (funciona mejor)
        $container_class .= ' wscp-theme-modern';
        
        // Determinar si es modo público o admin (habilitado para todos)
        $is_public = false; // Siempre modo admin para funcionalidad completa
        $readonly = '';
        $disabled = '';
        $public_class = '';
        
        $html = sprintf(
            '<div class="wscp">
                    <div class="wscp-container">
                    <div class="%s %s" style="%s" data-theme="modern" data-public="%s" data-currency="%s" data-admin-pct="%s" data-util-pct="%s" data-tax-rate="%s" data-yearly-factor="%s">
                        <div id="%s" class="wscp-app wscp-frontend-app">
                            <header class="wscp-header">
                                <h1 class="wscp-title">%s</h1>
                                <div class="wscp-toolbar">
                            <div class="wscp-quote-info">
                                <div class="wscp-quote-name-section">
                                    <input type="text" class="wscp-quote-name js-quote-name" placeholder="%s" value="%s" %s>
                                    <span class="wscp-quote-version">v1.0</span>
                                </div>
                                <textarea class="wscp-quote-description js-quote-description" placeholder="%s" %s>%s</textarea>
                            </div>
                                </div>
                            </header>
                            
                            <!-- Pestañas principales -->
                            <div class="wscp-tabs">
                                <button type="button" class="wscp-tab wscp-tab--active" data-tab="calc">
                                    🧮 Cálculos
                                </button>
                                <button type="button" class="wscp-tab" data-tab="results">
                                    📊 Resultados
                                </button>
                                %s
                                %s
                                %s
                                %s
                        </div>
                        
                        <div class="wscp-content">
                            <div class="wscp-loading">
                                <div class="wscp-spinner"></div>
                                <p>%s</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>',
            esc_attr($container_class),
            esc_attr($public_class),
            $container_style,
            $is_public ? 'true' : 'false',
            esc_attr($atts['currency']),
            esc_attr($atts['admin_pct']),
            esc_attr($atts['util_pct']),
            esc_attr($atts['tax_rate']),
            esc_attr($atts['yearly_factor']),
            esc_attr($atts['id']),
            esc_attr($atts['currency'] === 'USD' ? 'Quote Calculator' : 'Cotizador Pro'),
            esc_attr($atts['currency'] === 'USD' ? 'Quote name' : 'Nombre de la cotización'),
            esc_attr($atts['currency'] === 'USD' ? 'Quote' : 'Cotización'),
            $readonly,
            esc_attr($atts['currency'] === 'USD' ? 'Project description' : 'Descripción del proyecto'),
            $readonly,
            esc_attr($atts['currency'] === 'USD' ? 'Project description' : 'Descripción del proyecto'),
            // Pestaña de Variables (habilitada para todos)
            '<button type="button" class="wscp-tab" data-tab="variables">💾 Variables</button>',
            // Pestaña de Parámetros (habilitada para todos)
            '<button type="button" class="wscp-tab" data-tab="params">⚙️ Parámetros</button>',
            // Pestaña de Vista Previa PDF (habilitada para todos)
            '<button type="button" class="wscp-tab" data-tab="preview">📄 Vista Previa PDF</button>',
            // Pestaña de Historial (habilitada para todos)
            '<button type="button" class="wscp-tab" data-tab="history">📚 Historial de Versiones</button>',
            // Mensaje de loading
            'Inicializando cotizador...'
        );
        
        return $html;
    }
    
    /**
     * Enqueue de scripts y estilos
     */
    private function enqueue_assets() {
        // Verificar que las constantes estén definidas
        if (!defined('WSCP_URL') || !defined('WSCP_VERSION')) {
            error_log('WS Cotizador Pro: Constantes WSCP_URL o WSCP_VERSION no están definidas');
            return;
        }
        
        // Cache-busting con filemtime()
        $css_file = WSCP_PATH . 'assets/css/wscp.min.css';
        $js_responsive_file = WSCP_PATH . 'assets/js/wscp-responsive.js';
        $js_shortcode_file = WSCP_PATH . 'assets/shortcode-minimal.js';
        
        $ver_css = file_exists($css_file) ? filemtime($css_file) : WSCP_VERSION;
        $ver_js_responsive = file_exists($js_responsive_file) ? filemtime($js_responsive_file) : WSCP_VERSION;
        $ver_js_shortcode = file_exists($js_shortcode_file) ? filemtime($js_shortcode_file) : WSCP_VERSION;
        
        // Enqueue scripts específicos para shortcode
        wp_enqueue_script('wscp-shortcode', WSCP_URL . 'assets/shortcode-minimal.js', array('jquery'), $ver_js_shortcode, true);
        
        // Script responsivo (cargar en footer después de jQuery)
        wp_enqueue_script('wscp-responsive-js', WSCP_URL . 'assets/js/wscp-responsive.js', array('jquery'), $ver_js_responsive, true);
        
        // Debug: verificar que el script se está encolando
        error_log('[WSCP] Encolando wscp-responsive.js: ' . WSCP_URL . 'assets/js/wscp-responsive.js');
        
        // Script inline de emergencia para forzar comportamiento responsivo
        add_action('wp_footer', function() {
            if (is_admin()) return;
            ?>
            <script>
            console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #2563eb;');
            console.log('%c📁 WSCP Responsive JS (INLINE)', 'color: #2563eb; font-weight: bold; font-size: 14px;');
            console.log('%cArchivo: inline script de emergencia', 'color: #64748b; font-size: 12px;');
            console.log('%cVersión: 0.1.456', 'color: #10b981; font-weight: bold; font-size: 12px;');
            console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #2563eb;');
            
            // Verificar archivos CSS cargados - ejecutar cuando todo esté listo
            window.addEventListener('load', function() {
                console.log('%c🎨 Verificando CSS cargados...', 'color: #f59e0b; font-weight: bold;');
                const stylesheets = [...document.styleSheets].filter(sheet => {
                    try {
                        return sheet.href && (
                            sheet.href.includes('wscp') || 
                            sheet.href.includes('shortcode-pro') ||
                            sheet.href.includes('cotizador')
                        );
                    } catch(e) {
                        return false;
                    }
                });
                
                if (stylesheets.length === 0) {
                    console.warn('⚠️ No se encontraron archivos CSS de WSCP cargados');
                } else {
                    console.log(`✅ ${stylesheets.length} archivo(s) CSS de WSCP encontrado(s):`);
                    let shortcodeProFound = false;
                    stylesheets.forEach((sheet, i) => {
                        const url = new URL(sheet.href);
                        const filename = url.pathname.split('/').pop();
                        const version = url.searchParams.get('ver') || 'sin versión';
                        console.log(`  ${i + 1}. ${filename} → v${version}`);
                        console.log(`     URL: ${sheet.href}`);
                        
                        if (filename === 'shortcode-pro.css') {
                            shortcodeProFound = true;
                            console.log('%c     ✅ shortcode-pro.css ENCONTRADO', 'color: #10b981; font-weight: bold;');
                        }
                    });
                    
                    if (!shortcodeProFound) {
                        console.error('%c⚠️ CRÍTICO: shortcode-pro.css NO está cargado', 'color: #ef4444; font-weight: bold; font-size: 14px;');
                        console.error('   Los estilos de tarjetas NO se aplicarán correctamente');
                    }
                }
                
                // Verificar si existe la clase .wscp-pro-version-card en el CSS
                const hasVersionCardStyles = [...document.styleSheets].some(sheet => {
                    try {
                        return [...sheet.cssRules].some(rule => 
                            rule.selectorText && rule.selectorText.includes('wscp-pro-version-card')
                        );
                    } catch(e) {
                        return false;
                    }
                });
                
                if (hasVersionCardStyles) {
                    console.log('✅ Estilos de .wscp-pro-version-card encontrados en CSS');
                } else {
                    console.warn('⚠️ No se encontraron estilos de .wscp-pro-version-card');
                }
            });
            
            (function wscpEnsureResponsiveInline(){
                console.log('[WSCP] Ejecutando wscpEnsureResponsiveInline...');
                
                // 1) Envolver cualquier tabla del plugin que no tenga wrapper
                const tables = document.querySelectorAll('.wscp table');
                console.log('[WSCP] Tablas encontradas:', tables.length);
                
                tables.forEach(tbl => {
                    if (!tbl.closest('.wscp-table-wrap')) {
                        const wrap = document.createElement('div');
                        wrap.className = 'wscp-table-wrap';
                        tbl.parentNode.insertBefore(wrap, tbl);
                        wrap.appendChild(tbl);
                        console.log('[WSCP] Tabla envuelta:', tbl);
                    }
                    
                    // 2) Asegurar clase stack
                    if (!tbl.classList.contains('wscp-table')) {
                        tbl.classList.add('wscp-table');
                    }
                    if (!tbl.classList.contains('wscp-table--stack-sm')) {
                        tbl.classList.add('wscp-table--stack-sm');
                    }
                });

                // 3) Poner data-labels para el modo stack
                document.querySelectorAll('.wscp .wscp-table').forEach(table => {
                    const heads = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
                    table.querySelectorAll('tbody tr').forEach(tr => {
                        [...tr.children].forEach((td, i) => {
                            if (heads[i] && !td.hasAttribute('data-label')) {
                                td.setAttribute('data-label', heads[i]);
                            }
                        });
                    });
                });
                
                console.log('[WSCP] Responsive behavior enforced on all tables (INLINE)');
            })();
            
            // Ejecutar también con jQuery cuando esté listo
            if (typeof jQuery !== 'undefined') {
                jQuery(document).ready(function($) {
                    console.log('[WSCP] jQuery ready - ejecutando wscpEnsureResponsiveInline...');
                    setTimeout(function() {
                        wscpEnsureResponsiveInline();
                    }, 100);
                });
            }
            
            // Ejecutar después de load
            window.addEventListener('load', function() {
                setTimeout(function() {
                    console.log('[WSCP] Re-ejecutando wscpEnsureResponsiveInline después de load...');
                    wscpEnsureResponsiveInline();
                }, 500);
            });
            
            // MutationObserver para detectar contenido dinámico
            if (typeof MutationObserver !== 'undefined') {
                const observer = new MutationObserver(function(mutations) {
                    let shouldRun = false;
                    mutations.forEach(function(mutation) {
                        if (mutation.type === 'childList') {
                            mutation.addedNodes.forEach(function(node) {
                                if (node.nodeType === Node.ELEMENT_NODE) {
                                    if (node.classList && node.classList.contains('wscp-pro-container')) {
                                        shouldRun = true;
                                    } else if (node.querySelector && node.querySelector('.wscp-pro-container')) {
                                        shouldRun = true;
                                    }
                                }
                            });
                        }
                    });
                    if (shouldRun) {
                        console.log('[WSCP] Contenido dinámico detectado - ejecutando wscpEnsureResponsiveInline...');
                        setTimeout(wscpEnsureResponsiveInline, 100);
                    }
                });
                
                observer.observe(document.body, {
                    childList: true,
                    subtree: true
                });
            }
            </script>
            <?php
        });
        
        // CSS responsivo y aislado (con cache-busting por filemtime)
        wp_enqueue_style('wscp', WSCP_URL . 'assets/css/wscp.min.css', array(), $ver_css);
        
        // CSS principal del shortcode pro
        $ver_pro = file_exists(WSCP_PATH . 'assets/shortcode-pro.css') ? filemtime(WSCP_PATH . 'assets/shortcode-pro.css') : WSCP_VERSION;
        wp_enqueue_style('wscp-shortcode-pro', WSCP_URL . 'assets/shortcode-pro.css', array('wscp'), $ver_pro);
        
        // CSS legacy (mantener para compatibilidad)
        $ver_modern = file_exists(WSCP_PATH . 'assets/shortcode-modern.css') ? filemtime(WSCP_PATH . 'assets/shortcode-modern.css') : WSCP_VERSION;
        $ver_overrides = file_exists(WSCP_PATH . 'assets/shortcode-overrides.css') ? filemtime(WSCP_PATH . 'assets/shortcode-overrides.css') : WSCP_VERSION;
        $ver_force = file_exists(WSCP_PATH . 'assets/shortcode-force-styles.css') ? filemtime(WSCP_PATH . 'assets/shortcode-force-styles.css') : WSCP_VERSION;
        
        wp_enqueue_style('wscp-shortcode-modern', WSCP_URL . 'assets/shortcode-modern.css', array('wscp', 'wscp-shortcode-pro'), $ver_modern);
        wp_enqueue_style('wscp-shortcode-overrides', WSCP_URL . 'assets/shortcode-overrides.css', array('wscp', 'wscp-shortcode-pro', 'wscp-shortcode-modern'), $ver_overrides);
        wp_enqueue_style('wscp-shortcode-force', WSCP_URL . 'assets/shortcode-force-styles.css', array('wscp', 'wscp-shortcode-pro', 'wscp-shortcode-modern', 'wscp-shortcode-overrides'), $ver_force);
    }
    

    
    /**
     * Obtener estilos CSS específicos para el shortcode (solo overrides necesarios)
     * 
     * @return string CSS inline
     */
     
         /**
     * Obtener script de inicialización del shortcode
     * 
     * @param array $atts Atributos del shortcode
     * @return string JavaScript inline
     */
    private function get_shortcode_init_script($atts) {
        $app_id = esc_js($atts['id']);
        $currency = esc_js($atts['currency']);
        $admin_pct = floatval($atts['admin_pct']);
        $util_pct = floatval($atts['util_pct']);
        $tax_rate = floatval($atts['tax_rate']);
        $yearly_factor = intval($atts['yearly_factor']);
        $is_public = !current_user_can('manage_quotes');
        
        return "
        jQuery(document).ready(function($) {
            console.log('WS Cotizador Pro: Inicializando shortcode...', '{$app_id}');
            
            // Configuración del shortcode
            const shortcodeConfig = {
                currency: '{$currency}',
                admin_pct: {$admin_pct},
                util_pct: {$util_pct},
                tax_rate: {$tax_rate},
                yearly_factor: {$yearly_factor},
                theme: 'modern',
                is_public: " . ($is_public ? 'true' : 'false') . "
            };
            
            // Función de inicialización simplificada
            function initShortcode() {
                const app = document.getElementById('{$app_id}');
                if (!app) {
                    console.error('WS Cotizador Pro: No se encontró el elemento de la aplicación');
                    return;
                }
                
                console.log('WS Cotizador Pro: Iniciando shortcode...', shortcodeConfig);
                
                // Intentar inicializar con initWSCP (método principal)
                if (typeof window.initWSCP === 'function') {
                    try {
                        window.initWSCP('{$app_id}', shortcodeConfig);
                        console.log('WS Cotizador Pro: Inicializado con initWSCP - Diseño moderno aplicado');
                        return;
                    } catch (error) {
                        console.error('WS Cotizador Pro: Error con initWSCP:', error);
                    }
                }
                
                // Verificar si WSCPApps está disponible
                if (typeof window.WSCPApps !== 'undefined' && window.WSCPApps.init) {
                    try {
                        window.WSCPApps.init();
                        console.log('WS Cotizador Pro: Inicializado con WSCPApps.init');
                        return;
                    } catch (error) {
                        console.error('WS Cotizador Pro: Error con WSCPApps.init:', error);
                    }
                }
                
                // Fallback: Inicialización manual básica
                console.log('WS Cotizador Pro: Usando inicialización manual...');
                try {
                    // Ocultar loading
                    const loadingEl = app.querySelector('.wscp-loading');
                    if (loadingEl) {
                        loadingEl.style.display = 'none';
                    }
                    
                    // Mostrar contenido básico con layout de dos columnas
                    const contentEl = app.querySelector('.wscp-content');
                    if (contentEl) {
                        contentEl.innerHTML = `
                            <div class=\"wscp-calc\">
                                <!-- Columna principal -->
                                <div class=\"wscp-calc-main\">
                                    <!-- Sub-pestañas de categorías -->
                                    <div class=\"wscp-category-tabs\">
                                        <a href=\"#\" class=\"wscp-category-tab is-active\" data-category=\"direct\">Recursos directos</a>
                                        <a href=\"#\" class=\"wscp-category-tab\" data-category=\"support\">Recursos de apoyo</a>
                                        <a href=\"#\" class=\"wscp-category-tab\" data-category=\"admin\">Gastos administrativos</a>
                                        <a href=\"#\" class=\"wscp-category-tab\" data-category=\"other\">Otros cargos</a>
                                    </div>
                                    
                                    <!-- Contenido de categoría activa -->
                                    <div class=\"wscp-category-content\">
                                        <table class=\"wscp-items-table\">
                                            <thead>
                                                <tr>
                                                    <th>Concepto</th>
                                                    <th>Unidades</th>
                                                    <th>Costo Unitario</th>
                                                    <th>Total</th>
                                                    <th class=\"wscp-actions-cell\">Acciones</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                <tr>
                                                    <td><input type=\"text\" class=\"js-concept\" placeholder=\"Analista\" value=\"Analista\"></td>
                                                    <td><input type=\"number\" class=\"js-units\" value=\"3\" step=\"0.01\"></td>
                                                    <td><input type=\"number\" class=\"js-cost\" value=\"15000\" step=\"0.01\"></td>
                                                    <td class=\"js-line-total\">{$currency} 45,000.00</td>
                                                    <td class=\"wscp-actions-cell\">
                                                        <button class=\"wscp-action-btn js-remove-item\" title=\"Eliminar\">✕</button>
                                                        <button class=\"wscp-action-btn js-save-variable\" title=\"Guardar como variable\">💾</button>
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                        <button class=\"js-add-item\" data-category=\"direct\">+ Agregar ítem</button>
                                    </div>
                                </div>
                                
                                <!-- Sidebar -->
                                <div class=\"wscp-calc-sidebar\">
                                    <!-- Parámetros -->
                                    <div class=\"wscp-params\">
                                        <h3>⚙️ Parámetros</h3>
                                        <div class=\"wscp-param-group\">
                                            <label>% Gastos administrativos</label>
                                            <input type=\"number\" class=\"js-admin-pct\" value=\"{$admin_pct}\" step=\"0.1\">
                                        </div>
                                        <div class=\"wscp-param-group\">
                                            <label>% Utilidad</label>
                                            <input type=\"number\" class=\"js-util-pct\" value=\"{$util_pct}\" step=\"0.1\">
                                        </div>
                                        <div class=\"wscp-param-group\">
                                            <label>Periodicidad</label>
                                            <select class=\"js-periodicity\">
                                                <option value=\"monthly\">Mensual</option>
                                                <option value=\"yearly\">Anual</option>
                                            </select>
                                        </div>
                                        <div class=\"wscp-param-group\">
                                            <label>Factor anual</label>
                                            <input type=\"number\" class=\"js-yearly-factor\" value=\"{$yearly_factor}\" step=\"1\">
                                        </div>
                                        <div class=\"wscp-param-group\">
                                            <label>IVA %</label>
                                            <input type=\"number\" class=\"js-tax-rate\" value=\"{$tax_rate}\" step=\"0.1\">
                                        </div>
                                        <div class=\"wscp-param-group\">
                                            <label>Moneda</label>
                                            <input type=\"text\" class=\"js-currency\" value=\"{$currency}\">
                                        </div>
                                    </div>
                                    
                                    <!-- Variables guardadas -->
                                    <div class=\"wscp-saved-variables\">
                                        <h3>Variables Guardadas</h3>
                                        <div class=\"wscp-variable-tags\">
                                            <span class=\"wscp-variable-tag\">Analista (3 x {$currency} 15,000.00)</span>
                                            <span class=\"wscp-variable-tag\">Analistas (3 x {$currency} 15,000.00)</span>
                                        </div>
                                        <p class=\"wscp-variable-description\">Haz clic en cualquier variable para agregarla automáticamente</p>
                                    </div>
                                    
                                    <!-- Resumen de totales -->
                                    <div class=\"wscp-totals\">
                                        <h3>💰 Resumen de Totales</h3>
                                        <div class=\"wscp-total-item\">
                                            <span>Subtotal:</span>
                                            <span class=\"js-subtotal\">{$currency} 45,000.00</span>
                                        </div>
                                        <div class=\"wscp-total-item\">
                                            <span>Gastos administrativos ({$admin_pct}%):</span>
                                            <span class=\"js-admin-total\">{$currency} 6,750.00</span>
                                        </div>
                                        <div class=\"wscp-total-item\">
                                            <span>Utilidad ({$util_pct}%):</span>
                                            <span class=\"js-util-total\">{$currency} 9,000.00</span>
                                        </div>
                                        <div class=\"wscp-total-item\">
                                            <span>Base:</span>
                                            <span class=\"js-base-total\">{$currency} 60,750.00</span>
                                        </div>
                                        <div class=\"wscp-total-item\">
                                            <span>IVA ({$tax_rate}%):</span>
                                            <span class=\"js-tax-total\">{$currency} 9,720.00</span>
                                        </div>
                                        <div class=\"wscp-total-item wscp-total-final\">
                                            <span>Total:</span>
                                            <span class=\"js-final-total\">{$currency} 70,470.00</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        `;
                    }
                    
                    // Agregar funcionalidad para cambiar entre pestañas
                    const tabs = app.querySelectorAll('.wscp-tab');
                    tabs.forEach(tab => {
                        tab.addEventListener('click', (e) => {
                            e.preventDefault();
                            
                            // Remover clase activa de todas las pestañas
                            tabs.forEach(t => t.classList.remove('nav-tab-active', 'is-active'));
                            
                            // Agregar clase activa a la pestaña clickeada
                            tab.classList.add('nav-tab-active', 'is-active');
                            
                            const tabName = tab.dataset.tab;
                            const contentEl = app.querySelector('.wscp-content');
                            
                            if (tabName === 'results' && contentEl) {
                                contentEl.innerHTML = `
                                    <div class=\"wscp-results\">
                                        <!-- Columna principal -->
                                        <div class=\"wscp-results-main\">
                                            <h2 style=\"margin: 0 0 24px 0; color: var(--wscp-text-primary); font-size: 24px; font-weight: 600; display: flex; align-items: center; gap: 12px;\">
                                                📋 Resumen de la Cotización
                                            </h2>
                                            
                                            <!-- Cards lado a lado -->
                                            <div style=\"display: grid; grid-template-columns: 1fr 1fr; gap: 24px;\">
                                                <!-- Card 1: Desglose por Categoría -->
                                                <div class=\"wscp-results-card wscp-breakdown-card\">
                                                    <h3>Desglose por Categoría</h3>
                                                    <ul class=\"wscp-results-list\">
                                                        <li class=\"wscp-results-item\">
                                                            <span class=\"wscp-results-item-label\">Recursos directos</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 45,000.00</span>
                                                        </li>
                                                        <li class=\"wscp-results-item\">
                                                            <span class=\"wscp-results-item-label\">Recursos de apoyo</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 0.00</span>
                                                        </li>
                                                        <li class=\"wscp-results-item\">
                                                            <span class=\"wscp-results-item-label\">Gastos administrativos</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 0.00</span>
                                                        </li>
                                                        <li class=\"wscp-results-item\">
                                                            <span class=\"wscp-results-item-label\">Otros cargos</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 1,200.00</span>
                                                        </li>
                                                        <li class=\"wscp-results-item highlighted\">
                                                            <span class=\"wscp-results-item-label\">Subtotal</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 46,200.00</span>
                                                        </li>
                                                    </ul>
                                                </div>
                                                
                                                <!-- Card 2: Totales Detallados -->
                                                <div class=\"wscp-results-card wscp-totals-card\">
                                                    <h3>Totales Detallados</h3>
                                                    <ul class=\"wscp-results-list\">
                                                        <li class=\"wscp-results-item\">
                                                            <span class=\"wscp-results-item-label\">Subtotal</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 46,200.00</span>
                                                        </li>
                                                        <li class=\"wscp-results-item\">
                                                            <span class=\"wscp-results-item-label\">Gastos administrativos</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 4,620.00</span>
                                                        </li>
                                                        <li class=\"wscp-results-item\">
                                                            <span class=\"wscp-results-item-label\">Utilidad</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 0.00</span>
                                                        </li>
                                                        <li class=\"wscp-results-item\">
                                                            <span class=\"wscp-results-item-label\">Otros cargos</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 1,200.00</span>
                                                        </li>
                                                        <li class=\"wscp-results-item highlighted\">
                                                            <span class=\"wscp-results-item-label\">Base</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 50,820.00</span>
                                                        </li>
                                                        <li class=\"wscp-results-item\">
                                                            <span class=\"wscp-results-item-label\">IVA</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 8,131.20</span>
                                                        </li>
                                                        <li class=\"wscp-results-item highlighted\">
                                                            <span class=\"wscp-results-item-label\">Total c/ IVA</span>
                                                            <span class=\"wscp-results-item-value\">{$currency} 58,951.20</span>
                                                        </li>
                                                    </ul>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <!-- Sidebar -->
                                        <div class=\"wscp-results-sidebar\">
                                            <!-- Gestión de Versiones -->
                                            <div class=\"wscp-version-section wscp-version-management\">
                                                <h3>Gestión de Versiones</h3>
                                                <div class=\"wscp-version-buttons\">
                                                    <button class=\"wscp-version-btn\">
                                                        <span class=\"tag\">NEW</span>
                                                        Nueva Versión
                                                    </button>
                                                    <button class=\"wscp-version-btn\">
                                                        🔄 Duplicar
                                                    </button>
                                                    <button class=\"wscp-version-btn primary\">
                                                        💾 Guardar
                                                    </button>
                                                </div>
                                            </div>
                                            
                                            <!-- Versiones Disponibles -->
                                            <div class=\"wscp-version-section wscp-available-versions\">
                                                <h3>Versiones Disponibles</h3>
                                                <div class=\"wscp-version-item active\">
                                                    <div class=\"wscp-version-badge\">✓ Activa</div>
                                                    <div class=\"wscp-version-name\">Cotización Principal</div>
                                                    <div class=\"wscp-version-description\">Versión inicial de la cotización</div>
                                                    <div class=\"wscp-version-date\">6/9/2025</div>
                                                </div>
                                            </div>
                                            
                                            <!-- Acciones -->
                                            <div class=\"wscp-version-section wscp-actions-section\">
                                                <h3>Acciones</h3>
                                                <div class=\"wscp-action-buttons\">
                                                    <button class=\"wscp-action-btn\">
                                                        ← Volver a Cálculos
                                                    </button>
                                                    <button class=\"wscp-action-btn primary\">
                                                        📊 Exportar a Excel
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                `;
                            } else if (tabName === 'variables' && contentEl) {
                                contentEl.innerHTML = `
                                    <div class=\"wscp-variables\">
                                        <!-- Header de variables -->
                                        <div class=\"wscp-variables-header\">
                                            <h2 class=\"wscp-variables-title\">Gestión de Variables</h2>
                                            <p class=\"wscp-variables-description\">Aquí puedes gestionar todas las variables guardadas para reutilizar en diferentes cotizaciones.</p>
                                            <button class=\"wscp-create-variable-btn\">Crear Nueva Variable</button>
                                        </div>
                                        
                                        <!-- Grid de variables -->
                                        <div class=\"wscp-variables-grid\">
                                            <!-- Variable 1 -->
                                            <div class=\"wscp-variable-card\">
                                                <div class=\"wscp-variable-header\">
                                                    <h3 class=\"wscp-variable-name\">Analista</h3>
                                                    <span class=\"wscp-variable-category\">Recursos directos</span>
                                                </div>
                                                
                                                <div class=\"wscp-variable-details\">
                                                    <div class=\"wscp-variable-detail units\">3 unidades</div>
                                                    <div class=\"wscp-variable-detail cost\">{$currency} 15,000.00 por unidad</div>
                                                    <div class=\"wscp-variable-detail total wscp-variable-total\">Total: {$currency} 45,000.00</div>
                                                    <div class=\"wscp-variable-detail usage\">Usado 3 veces</div>
                                                    <div class=\"wscp-variable-detail date\">Creado 5/9/2025</div>
                                                </div>
                                                
                                                <div class=\"wscp-variable-actions\">
                                                    <button class=\"wscp-variable-action-btn use\">Usar</button>
                                                    <button class=\"wscp-variable-action-btn edit\">Editar</button>
                                                    <button class=\"wscp-variable-action-btn delete\">Eliminar</button>
                                                </div>
                                            </div>
                                            
                                            <!-- Variable 2 -->
                                            <div class=\"wscp-variable-card\">
                                                <div class=\"wscp-variable-header\">
                                                    <h3 class=\"wscp-variable-name\">AnalistaS</h3>
                                                    <span class=\"wscp-variable-category\">Recursos directos</span>
                                                </div>
                                                
                                                <div class=\"wscp-variable-details\">
                                                    <div class=\"wscp-variable-detail units\">3 unidades</div>
                                                    <div class=\"wscp-variable-detail cost\">{$currency} 15,000.00 por unidad</div>
                                                    <div class=\"wscp-variable-detail total wscp-variable-total\">Total: {$currency} 45,000.00</div>
                                                    <div class=\"wscp-variable-detail usage\">Usado 3 veces</div>
                                                    <div class=\"wscp-variable-detail date\">Creado 4/9/2025</div>
                                                </div>
                                                
                                                <div class=\"wscp-variable-actions\">
                                                    <button class=\"wscp-variable-action-btn use\">Usar</button>
                                                    <button class=\"wscp-variable-action-btn edit\">Editar</button>
                                                    <button class=\"wscp-variable-action-btn delete\">Eliminar</button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                `;
                            } else if (tabName === 'history' && contentEl) {
                                contentEl.innerHTML = `
                                    <div class=\"wscp-history\">
                                        <!-- Columna principal -->
                                        <div class=\"wscp-history-main\">
                                            <!-- Header del historial -->
                                            <div class=\"wscp-history-header\">
                                                <h2 class=\"wscp-history-title\">Historial de Versiones Guardadas</h2>
                                                <span class=\"wscp-history-count\">TOTAL: 1 VERSIONES</span>
                                            </div>
                                            
                                            <!-- Sección de versiones disponibles -->
                                            <div class=\"wscp-available-versions-section\">
                                                <h3 class=\"wscp-available-versions-title\">Versiones Disponibles</h3>
                                                
                                                <!-- Barra de búsqueda y filtros -->
                                                <div class=\"wscp-search-filters\">
                                                    <input type=\"text\" class=\"wscp-search-input\" placeholder=\"Buscar por nombre o descripción...\">
                                                    <select class=\"wscp-sort-select\">
                                                        <option value=\"recent\">Más recientes primero</option>
                                                        <option value=\"oldest\">Más antiguos primero</option>
                                                        <option value=\"name\">Por nombre</option>
                                                    </select>
                                                </div>
                                                
                                                <!-- Lista de versiones -->
                                                <div class=\"wscp-versions-list\">
                                                    <!-- Versión activa -->
                                                    <div class=\"wscp-version-card active\">
                                                        <div class=\"wscp-version-badge\">Activa</div>
                                                        
                                                        <div class=\"wscp-version-header\">
                                                            <h4 class=\"wscp-version-name\">Cotización Principal</h4>
                                                            <p class=\"wscp-version-description\">Versión inicial de la cotización</p>
                                                            
                                                            <div class=\"wscp-version-metadata\">
                                                                <div class=\"wscp-version-metadata-item date\">6/9/2025</div>
                                                                <div class=\"wscp-version-metadata-item time\">10:14:27 p.m.</div>
                                                            </div>
                                                        </div>
                                                        
                                                        <div class=\"wscp-version-actions\">
                                                            <button class=\"wscp-version-action-btn load\">Cargar</button>
                                                            <button class=\"wscp-version-action-btn duplicate\">Duplicar</button>
                                                            <button class=\"wscp-version-action-btn delete\">Eliminar</button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <!-- Sidebar -->
                                        <div class=\"wscp-history-sidebar\">
                                            <!-- Estadísticas del historial -->
                                            <div class=\"wscp-stats-section wscp-history-stats\">
                                                <h3>Estadísticas del Historial</h3>
                                                
                                                <div class=\"wscp-stats-grid\">
                                                    <div class=\"wscp-stat-card\">
                                                        <div class=\"wscp-stat-number\">1</div>
                                                        <div class=\"wscp-stat-label\">Versiones Totales</div>
                                                    </div>
                                                    <div class=\"wscp-stat-card\">
                                                        <div class=\"wscp-stat-number muted\">0</div>
                                                        <div class=\"wscp-stat-label\">Versiones Modificadas</div>
                                                    </div>
                                                </div>
                                                
                                                <div class=\"wscp-last-version\">
                                                    <div class=\"wscp-last-version-date\">6/9/2025</div>
                                                    <div class=\"wscp-last-version-label\">Última Versión</div>
                                                </div>
                                                
                                                <button class=\"wscp-clear-history-btn\">Limpiar Historial</button>
                                            </div>
                                            
                                            <!-- Acciones rápidas -->
                                            <div class=\"wscp-stats-section wscp-quick-actions\">
                                                <h3>Acciones Rápidas</h3>
                                                
                                                <div class=\"wscp-quick-actions-buttons\">
                                                    <button class=\"wscp-quick-action-btn back\">Volver a Cálculos</button>
                                                    <button class=\"wscp-quick-action-btn new primary\">
                                                        <span class=\"tag\">NEW</span>
                                                        Nueva Cotización
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                `;
                            } else if (tabName === 'calc' && contentEl) {
                                // Volver a la pestaña de cálculos
                                location.reload();
                            }
                        });
                    });
                    
                    console.log('WS Cotizador Pro: Inicialización manual completada');
                } catch (error) {
                    console.error('WS Cotizador Pro: Error en inicialización manual:', error);
                }
            }
            
            // Función de inicialización con múltiples intentos
            function initWithRetry(attempts = 0, maxAttempts = 5) {
                if (attempts >= maxAttempts) {
                    console.error('WS Cotizador Pro: Máximo de intentos alcanzado, usando fallback');
                    initShortcode();
                    return;
                }
                
                // Verificar si las funciones están disponibles
                if (typeof window.initWSCP === 'function' || 
                    (typeof window.WSCPApps !== 'undefined' && window.WSCPApps.init)) {
                    initShortcode();
                } else {
                    console.log('WS Cotizador Pro: Esperando funciones... intento ' + (attempts + 1));
                    setTimeout(() => initWithRetry(attempts + 1, maxAttempts), 500);
                }
            }
            
            // Intentar inicializar inmediatamente
            initShortcode();
            
            // También intentar con retry después de un delay
            setTimeout(() => initWithRetry(0, 5), 1000);
        });
        ";
    }
     
     /**
      * Obtener información del shortcode para la documentación
      * 
      * @return array Información del shortcode
      */
    public static function get_shortcode_info() {
        return array(
            'name' => 'WS Cotizador Pro',
            'shortcodes' => array(
                'ws_cotizador' => array(
                    'description' => 'Renderiza el cotizador completo',
                    'attributes' => array(
                        'theme' => 'Tema visual (default, modern, minimal)',
                        'height' => 'Altura del contenedor (auto, 600px, 800px)',
                        'width' => 'Ancho del contenedor (100%, 800px)',
                        'class' => 'Clases CSS adicionales',
                        'currency' => 'Moneda por defecto (MXN, USD, EUR)',
                        'admin_pct' => 'Porcentaje de gastos administrativos',
                        'util_pct' => 'Porcentaje de utilidad',
                        'tax_rate' => 'Porcentaje de IVA',
                        'yearly_factor' => 'Factor anual para cálculos'
                    ),
                    'examples' => array(
                        '[ws_cotizador]',
                        '[ws_cotizador theme="modern" height="800px"]',
                        '[ws_cotizador currency="USD" admin_pct="20" util_pct="25"]'
                    )
                ),
                'wscp' => array(
                    'description' => 'Shortcode alternativo para el cotizador',
                    'attributes' => 'Mismos que ws_cotizador',
                    'examples' => array(
                        '[wscp]',
                        '[wscp theme="minimal"]'
                    )
                )
            )
        );
    }
    
    /**
     * Renderizar el shortcode público profesional
     * 
     * @param array $atts Atributos del shortcode
     * @return string HTML del cotizador público
     */
    public function render_pro_shortcode($atts = array()) {
        error_log('WSCP Pro: render_pro_shortcode ejecutado');
        error_log('WSCP Pro: Atributos recibidos: ' . print_r($atts, true));
        
        // Parsear atributos con valores por defecto
        $atts = shortcode_atts(array(
            'theme' => 'pro',
            'height' => 'auto',
            'width' => '100%',
            'currency' => 'MXN',
            'admin_pct' => 15,
            'util_pct' => 20,
            'tax_rate' => 16,
            'yearly_factor' => 12,
            'public' => 'true'
        ), $atts, 'wscp_pro');
        
        // Encolar assets solo para este shortcode
        $this->enqueue_pro_assets();
        
        // Generar ID único para el contenedor
        $container_id = 'wscp-pro-' . uniqid();
        
        // Construir HTML del shortcode público
        $html = $this->build_pro_html($container_id, $atts);
        
        // Agregar script de inicialización
        $html .= $this->get_pro_init_script($container_id, $atts);
        
        error_log('WSCP Pro: HTML generado, longitud: ' . strlen($html));
        error_log('WSCP Pro: Contenedor ID: ' . $container_id);
        
        
        return $html;
    }
    
    /**
     * Encolar assets específicos para el shortcode público
     */
    private function enqueue_pro_assets() {
        error_log('WSCP Pro: enqueue_pro_assets ejecutado');
        
        // Verificar si ya se encolaron para evitar duplicados
        if (wp_script_is('wscp-pro-main', 'enqueued')) {
            error_log('WSCP Pro: Scripts ya encolados, saltando');
            return;
        }
        
        // CSS principal del shortcode público
        wp_enqueue_style(
            'wscp-pro-main',
            WSCP_URL . 'assets/shortcode-pro.css',
            array(),
            WSCP_VERSION
        );
        
        // Cargar SheetJS para exportación Excel
        wp_enqueue_script(
            'wscp-pro-xlsx',
            'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
            array(),
            '0.18.5',
            true
        );
        
        // JavaScript principal del shortcode público
        wp_enqueue_script(
            'wscp-pro-main',
            WSCP_URL . 'assets/shortcode-pro.js',
            array('jquery', 'wscp-pro-xlsx'),
            WSCP_VERSION,
            true // Cargar en footer para mejor orden de carga
        );
        error_log('WSCP Pro: Script shortcode-pro.js encolado');
        
        // JavaScript para vista previa PDF
        wp_enqueue_script(
            'wscp-pro-preview',
            WSCP_URL . 'assets/preview.js',
            array('wscp-pro-main'),
            WSCP_VERSION,
            true
        );
        error_log('WSCP Pro: Script preview.js encolado');
        
        // Variables JavaScript - Solo AJAX
        wp_localize_script('wscp-pro-main', 'wscpProConfig', array(
            'nonce' => wp_create_nonce('wscp_export_pdf'),
            'ajax_url' => admin_url('admin-ajax.php'),
            'is_public' => true,
            'strings' => array(
                'loading' => __('Cargando...', 'ws-cotizador-pro'),
                'error' => __('Error al procesar la solicitud', 'ws-cotizador-pro'),
                'success' => __('Operación exitosa', 'ws-cotizador-pro'),
                'save_success' => __('Cotización guardada exitosamente', 'ws-cotizador-pro'),
                'save_error' => __('Error al guardar la cotización', 'ws-cotizador-pro'),
                'delete_confirm' => __('¿Estás seguro de que quieres eliminar este elemento?', 'ws-cotizador-pro'),
                'export_success' => __('Archivo exportado exitosamente', 'ws-cotizador-pro'),
                'export_error' => __('Error al exportar el archivo', 'ws-cotizador-pro')
            )
        ));
        
        // Estilos inline para variables CSS
        $css_variables = $this->get_pro_css_variables();
        wp_add_inline_style('wscp-pro-main', $css_variables);
    }
    
    /**
     * Construir HTML del shortcode público
     */
    private function build_pro_html($container_id, $atts) {
        $html = sprintf(
            '<div id="%s" class="wscp-pro-container" data-theme="%s" data-currency="%s" data-admin-pct="%s" data-util-pct="%s" data-tax-rate="%s" data-yearly-factor="%s" data-public="true" style="width: %s; height: %s;">
                <div class="wscp-pro-app">
                    <div class="wscp-pro-header">
                        <div class="wscp-pro-title">
                            <h2 class="wscp-pro-main-title">%s</h2>
                            <p class="wscp-pro-subtitle">%s</p>
                        </div>
                    </div>
                    
                    <div class="wscp-pro-content">
                        <div class="wscp-pro-loading">
                            <div class="wscp-pro-spinner"></div>
                            <p>%s</p>
                        </div>
                    </div>
                </div>
            </div>',
            esc_attr($container_id),
            esc_attr($atts['theme']),
            esc_attr($atts['currency']),
            esc_attr($atts['admin_pct']),
            esc_attr($atts['util_pct']),
            esc_attr($atts['tax_rate']),
            esc_attr($atts['yearly_factor']),
            esc_attr($atts['width']),
            esc_attr($atts['height']),
            esc_html__('Cotizador Profesional', 'ws-cotizador-pro'),
            esc_html__('Sistema avanzado de cotizaciones con cálculo automático', 'ws-cotizador-pro'),
            esc_html__('Inicializando cotizador...', 'ws-cotizador-pro')
        );
        
        return $html;
    }
    
    /**
     * Obtener script de inicialización para el shortcode público
     */
    private function get_pro_init_script($container_id, $atts) {
        $config = array(
            'containerId' => $container_id,
            'theme' => $atts['theme'],
            'currency' => $atts['currency'],
            'admin_pct' => floatval($atts['admin_pct']),
            'util_pct' => floatval($atts['util_pct']),
            'tax_rate' => floatval($atts['tax_rate']),
            'yearly_factor' => floatval($atts['yearly_factor']),
            'is_public' => true
        );
        
        $config_json = wp_json_encode($config);
        if (json_last_error() !== JSON_ERROR_NONE) {
            error_log('WS Cotizador Pro: Error al codificar configuración JSON: ' . json_last_error_msg());
            return '<div class="wscp-error">Error de configuración del cotizador</div>';
        }
        
        return '<script type="text/javascript">
                (function() {
                    let retryCount = 0;
                    const maxRetries = 5;
                    const retryDelay = 1000;
                    
                function initWSCPPro() {
                    console.log("[WSCP Pro] Intentando inicializar... (intento " + (retryCount + 1) + ")");
                    console.log("[WSCP Pro] window.WSCPPro disponible:", typeof window.WSCPPro !== "undefined");
                    console.log("[WSCP Pro] window.WSCPPro.init disponible:", typeof window.WSCPPro !== "undefined" && typeof window.WSCPPro.init === "function");
                    console.log("[WSCP Pro] jQuery disponible:", typeof jQuery !== "undefined");
                    console.log("[WSCP Pro] document.readyState:", document.readyState);
                    console.log("[WSCP Pro] Scripts cargados:", document.querySelectorAll("script[src*=\"shortcode-pro.js\"]").length);
                    
                    // Verificar que tanto WSCPPro como jQuery estén disponibles
                    if (typeof window.WSCPPro !== "undefined" && 
                        typeof window.WSCPPro.init === "function" && 
                        typeof jQuery !== "undefined") {
                        try {
                            window.WSCPPro.init(' . $config_json . ');
                            console.log("[WSCP Pro] Inicializado correctamente");
                        } catch (error) {
                            console.error("[WSCP Pro] Error al inicializar:", error);
                        }
                    } else {
                        retryCount++;
                        if (retryCount <= maxRetries) {
                            console.warn("WS Cotizador Pro: JavaScript no está disponible. Reintentando... (" + retryCount + "/" + maxRetries + ")");
                            console.warn("WS Cotizador Pro: WSCPPro:", typeof window.WSCPPro, "jQuery:", typeof jQuery);
                            setTimeout(initWSCPPro, retryDelay);
                        } else {
                            console.error("WS Cotizador Pro: No se pudo cargar después de " + maxRetries + " intentos.");
                            console.error("WS Cotizador Pro: Verifica que el script shortcode-pro.js esté cargado correctamente.");
                            console.error("WS Cotizador Pro: Estado actual - WSCPPro:", typeof window.WSCPPro, "jQuery:", typeof jQuery);
                        }
                    }
                }
                    
                // Esperar a que el DOM esté listo y los scripts cargados
                if (document.readyState === "loading") {
                    document.addEventListener("DOMContentLoaded", function() {
                        setTimeout(initWSCPPro, 500);
                    });
                } else {
                    setTimeout(initWSCPPro, 500);
                }
                })();
            </script>';
    }
    
    /**
     * Obtener variables CSS para el shortcode público
     */
    private function get_pro_css_variables() {
        return '
            .wscp-pro-container {
                --wscp-pro-primary: #2563eb;
                --wscp-pro-primary-hover: #1d4ed8;
                --wscp-pro-secondary: #64748b;
                --wscp-pro-success: #059669;
                --wscp-pro-warning: #d97706;
                --wscp-pro-error: #dc2626;
                --wscp-pro-bg: #ffffff;
                --wscp-pro-bg-secondary: #f8fafc;
                --wscp-pro-text: #0f172a;
                --wscp-pro-text-secondary: #64748b;
                --wscp-pro-border: #e2e8f0;
                --wscp-pro-border-light: #f1f5f9;
                --wscp-pro-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
                --wscp-pro-shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
                --wscp-pro-radius: 8px;
                --wscp-pro-radius-lg: 12px;
                --wscp-pro-space-xs: 4px;
                --wscp-pro-space-sm: 8px;
                --wscp-pro-space-md: 16px;
                --wscp-pro-space-lg: 24px;
                --wscp-pro-space-xl: 32px;
                --wscp-pro-font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                --wscp-pro-font-size-xs: 12px;
                --wscp-pro-font-size-sm: 14px;
                --wscp-pro-font-size-base: 16px;
                --wscp-pro-font-size-lg: 18px;
                --wscp-pro-font-size-xl: 20px;
                --wscp-pro-transition: all 0.2s ease-in-out;
            }
        ';
    }
}

// Inicializar la clase
$wscp_shortcode = new WSCP_Shortcode();
$wscp_shortcode->init();
