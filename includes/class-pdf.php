<?php
if ( ! defined( 'ABSPATH' ) ) exit;

use Dompdf\Dompdf;
use Dompdf\Options;

/**
 * Generación de PDF para WS Cotizador Pro.
 * - Renderiza una plantilla HTML (templates/pdf/{slug}.php) con variables.
 * - Guarda el PDF en /uploads/ws-cotizador/ y devuelve url + path.
 * - Permite personalización vía filters: wscp_pdf_template, wscp_pdf_upload_dir,
 *   wscp_pdf_filename, wscp_pdf_options, wscp_pdf_paper.
 */
class WSCP_PDF {

    /**
     * Genera el PDF de una cotización.
     *
     * @param int   $quote_id     ID del post wscp_quote (se usa para nombre/paths)
     * @param array $view         Variables para el template (cliente, totales, items, etc.)
     * @param string $template    Slug de template (sin .php). Default 'default'.
     * @return array              ['success'=>bool, 'url'=>string, 'path'=>string, 'filename'=>string, 'error'=>string]
     */
    public static function generate_quote_pdf( $quote_id, array $view, $template = 'default' ) {
        // 1) Cargar Dompdf si está disponible (Composer)
        if ( ! class_exists( '\Dompdf\Dompdf' ) ) {
            $autoload = WSCP_PATH . 'vendor/autoload.php';
            if ( file_exists( $autoload ) ) {
                require_once $autoload;
            }
        }
        if ( ! class_exists( '\Dompdf\Dompdf' ) ) {
            return [ 'success' => false, 'error' => __( 'Dompdf no está disponible. Instala la dependencia con Composer.', 'ws-cotizador-pro' ) ];
        }

        // 2) Preparar HTML
        $html = self::render_template( $template, $view );
        if ( $html === '' ) {
            return [ 'success' => false, 'error' => __( 'No se pudo renderizar la plantilla de PDF.', 'ws-cotizador-pro' ) ];
        }

        // 3) Opciones de Dompdf
        $opts = new Options();
        $opts->setIsHtml5ParserEnabled( true );
        $opts->setIsRemoteEnabled( true ); // permitir logos remotos (CDN/uploads)
        $opts = apply_filters( 'wscp_pdf_options', $opts, $quote_id, $view, $template );

        $dompdf = new Dompdf( $opts );
        $dompdf->loadHtml( $html, 'UTF-8' );

        // Tamaño/papel (A4 vertical por defecto)
        $paper = apply_filters( 'wscp_pdf_paper', [ 'A4', 'portrait' ], $quote_id, $view, $template );
        if ( is_array( $paper ) && count( $paper ) >= 2 ) {
            $dompdf->setPaper( $paper[0], $paper[1] );
        } else {
            $dompdf->setPaper( 'A4', 'portrait' );
        }

        // 4) Renderizar
        try {
            $dompdf->render();
        } catch ( \Throwable $e ) {
            return [ 'success' => false, 'error' => sprintf( __( 'Error al renderizar PDF: %s', 'ws-cotizador-pro' ), $e->getMessage() ) ];
        }

        $output = $dompdf->output();

        // 5) Guardar en uploads/ws-cotizador/
        $upload = self::ensure_upload_dir();
        if ( ! $upload['success'] ) {
            return $upload; // trae 'error'
        }

        // Nombre de archivo
        $filename = self::build_filename( $quote_id, $view );
        $path     = trailingslashit( $upload['basedir'] ) . $filename;
        $url      = trailingslashit( $upload['baseurl'] ) . $filename;

        // Permite sobreescribir antes de guardar
        $path = apply_filters( 'wscp_pdf_path', $path, $quote_id, $view, $template );
        $url  = apply_filters( 'wscp_pdf_url',  $url,  $quote_id, $view, $template );

        // Crear directorio si no existe
        if ( ! file_exists( dirname( $path ) ) ) {
            wp_mkdir_p( dirname( $path ) );
        }

        // Guardar archivo
        $ok = file_put_contents( $path, $output );
        if ( $ok === false ) {
            return [ 'success' => false, 'error' => __( 'No se pudo escribir el archivo PDF en disco.', 'ws-cotizador-pro' ) ];
        }

        // 6) (Opcional) anexar al Media Library
        // Si quieres anexarlo como adjunto WP, puedes usar wp_insert_attachment aquí.

        do_action( 'wscp_pdf_generated', $quote_id, $path, $url, $view, $template );

        return [
            'success'  => true,
            'url'      => $url,
            'path'     => $path,
            'filename' => $filename,
        ];
    }

    /**
     * Renderiza la plantilla de PDF desde /templates/pdf/{slug}.php
     *
     * @param string $slug  default|modern|otro (sin .php)
     * @param array  $vars  variables para el template
     * @return string HTML
     */
    public static function render_template( $slug, array $vars ) {
        $slug = sanitize_file_name( $slug ?: 'default' );
        $default_path = WSCP_PATH . 'templates/pdf/' . $slug . '.php';

        $template_path = apply_filters( 'wscp_pdf_template', $default_path, $slug, $vars );
        if ( ! file_exists( $template_path ) ) {
            // Fallback simple
            return self::fallback_html( $vars );
        }

        // Extraer variables al scope local
        extract( $vars, EXTR_SKIP );

        ob_start();
        include $template_path; // El template debe escapar variables sensibles
        $html = ob_get_clean();

        // Permitir post-procesamiento
        return (string) apply_filters( 'wscp_pdf_html', $html, $slug, $vars );
    }

    /**
     * Devuelve HTML básico si no hay plantilla; útil para debug.
     */
    public static function fallback_html( array $v ) {
        $title   = esc_html( get_bloginfo('name') . ' — ' . __( 'Cotización', 'ws-cotizador-pro' ) );
        $company = isset($v['client_company']) ? esc_html( (string)$v['client_company'] ) : '';
        $name    = isset($v['client_name']) ? esc_html( (string)$v['client_name'] ) : '';
        $concept = isset($v['service_concept']) ? esc_html( (string)$v['service_concept'] ) : '';
        $total   = isset($v['total_formatted']) ? esc_html( (string)$v['total_formatted'] ) : '';
        $date    = isset($v['date']) ? esc_html( (string)$v['date'] ) : date('Y-m-d');

        return '<!doctype html><html><head><meta charset="utf-8"><title>'.$title.'</title>'.
               '<style>body{font-family:Arial,Helvetica,sans-serif;color:#111} h1{font-size:22px}'.
               'table{width:100%;border-collapse:collapse} th,td{border:1px solid #e5e7eb;padding:8px}</style>'.
               '</head><body>'.
               '<h1>'. $title .'</h1>'.
               '<p><strong>'. $company .'</strong><br>'. $name .'</p>'.
               '<p>'. __( 'Servicio:', 'ws-cotizador-pro' ) .' '. $concept .'</p>'.
               '<p><strong>'. __( 'Total estimado:', 'ws-cotizador-pro' ) .'</strong> '. $total .'</p>'.
               '<p class="muted">'. esc_html( $date ) .'</p>'.
               '</body></html>';
    }

    /**
     * Asegura el subdirectorio de uploads para guardar PDFs.
     * @return array ['success'=>bool, 'basedir'=>string, 'baseurl'=>string, 'error'=>string]
     */
    public static function ensure_upload_dir() {
        $uploads = wp_upload_dir();
        if ( ! empty( $uploads['error'] ) ) {
            return [ 'success' => false, 'error' => $uploads['error'] ];
        }

        $subdir = 'ws-cotizador';
        $subdir = apply_filters( 'wscp_pdf_upload_dir', $subdir );
        $basedir = trailingslashit( $uploads['basedir'] ) . $subdir;
        $baseurl = trailingslashit( $uploads['baseurl'] ) . $subdir;

        if ( ! file_exists( $basedir ) ) {
            if ( ! wp_mkdir_p( $basedir ) ) {
                return [ 'success' => false, 'error' => __( 'No se pudo crear el directorio de uploads para PDFs.', 'ws-cotizador-pro' ) ];
            }
        }

        return [
            'success' => true,
            'basedir' => $basedir,
            'baseurl' => $baseurl,
        ];
    }

    /**
     * Construye un nombre de archivo legible y único.
     * @param int $quote_id
     * @param array $view
     */
    public static function build_filename( $quote_id, array $view ) {
        $company = isset( $view['client_company'] ) ? self::slugify( $view['client_company'] ) : 'cliente';
        $date    = date( 'Ymd-His' );
        $base    = "cotizacion-{$quote_id}-{$company}-{$date}.pdf";

        // Permitir modificar (e.g. agregar condición comercial)
        $base = apply_filters( 'wscp_pdf_filename', $base, $quote_id, $view );

        // Seguridad
        $base = sanitize_file_name( $base );
        if ( substr( $base, -4 ) !== '.pdf' ) $base .= '.pdf';

        return $base;
    }

    /**
     * Convierte texto a un slug seguro para nombres de archivo.
     */
    public static function slugify( $text ) {
        $text = remove_accents( (string)$text );
        $text = strtolower( preg_replace( '/[^a-zA-Z0-9\-_]+/', '-', $text ) );
        $text = trim( $text, '-' );
        return $text ?: 'archivo';
    }

    /**
     * Helper para formatear moneda en templates.
     */
    public static function money( $amount, $currency = null ) {
        $currency = $currency ?: get_option( 'wscp_currency', 'MXN' );
        if ( class_exists( 'NumberFormatter' ) ) {
            $fmt = numfmt_create( get_locale(), \NumberFormatter::CURRENCY );
            return numfmt_format_currency( $fmt, (float)$amount, $currency );
        }
        return $currency . ' ' . number_format( (float)$amount, 2 );
    }

    /**
     * Crea una tabla HTML de items agrupados por categoría (para usar en template).
     * $items_grouped = [ 'direct'=>[ ['concept'=>..., 'units'=>..., 'unit_cost'=>...], ... ], 'support'=>[], ... ]
     */
    public static function build_items_table_html( array $items_grouped, $labels = [], $currency = 'MXN' ) {
        $labels = wp_parse_args( $labels ?: [], [
            'direct'  => __( 'Recursos directos', 'ws-cotizador-pro' ),
            'support' => __( 'Recursos de apoyo', 'ws-cotizador-pro' ),
            'admin'   => __( 'Gastos administrativos', 'ws-cotizador-pro' ),
            'other'   => __( 'Otros', 'ws-cotizador-pro' ),
        ]);

        $out = '';
        foreach ( $labels as $cat => $label ) {
            $list = isset($items_grouped[$cat]) && is_array($items_grouped[$cat]) ? $items_grouped[$cat] : [];
            if ( empty( $list ) ) continue;

            $rows = '';
            $subtotal = 0.0;
            foreach ( $list as $it ) {
                $concept   = esc_html( (string) ( $it['concept'] ?? '' ) );
                $units     = (float) ( $it['units'] ?? 0 );
                $unit_cost = (float) ( $it['unit_cost'] ?? 0 );
                $line      = $units * $unit_cost;
                $subtotal += $line;

                $rows .= '<tr>'.
                    '<td>'. $concept .'</td>'.
                    '<td style="text-align:right;">'. esc_html( number_format( $units, 2 ) ) .'</td>'.
                    '<td style="text-align:right;">'. esc_html( self::money( $unit_cost, $currency ) ) .'</td>'.
                    '<td style="text-align:right;">'. esc_html( self::money( $line, $currency ) ) .'</td>'.
                '</tr>';
            }

            $out .= '<h3 style="margin:16px 0 8px 0;">'. esc_html( $label ) .'</h3>';
            $out .= '<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">'.
                '<thead><tr>'.
                    '<th style="text-align:left;border:1px solid #e5e7eb;padding:6px;">'. esc_html__( 'Concepto', 'ws-cotizador-pro' ) .'</th>'.
                    '<th style="text-align:right;border:1px solid #e5e7eb;padding:6px;">'. esc_html__( 'Unidades', 'ws-cotizador-pro' ) .'</th>'.
                    '<th style="text-align:right;border:1px solid #e5e7eb;padding:6px;">'. esc_html__( 'Costo unitario', 'ws-cotizador-pro' ) .'</th>'.
                    '<th style="text-align:right;border:1px solid #e5e7eb;padding:6px;">'. esc_html__( 'Total', 'ws-cotizador-pro' ) .'</th>'.
                '</tr></thead>'.
                '<tbody>'. $rows .'</tbody>'.
                '<tfoot><tr>'.
                    '<td colspan="3" style="text-align:right;border:1px solid #e5e7eb;padding:6px;"><strong>'. esc_html__( 'Subtotal', 'ws-cotizador-pro' ) .'</strong></td>'.
                    '<td style="text-align:right;border:1px solid #e5e7eb;padding:6px;"><strong>'. esc_html( self::money( $subtotal, $currency ) ) .'</strong></td>'.
                '</tr></tfoot>'.
            '</table>';
        }
        return $out;
    }
}
