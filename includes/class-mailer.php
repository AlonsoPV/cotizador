<?php
if ( ! defined( 'ABSPATH' ) ) exit;

/**
 * Envío de correos para WS Cotizador Pro.
 *
 * - Renderiza una plantilla HTML (templates/email/quote.php)
 * - Adjunta PDF (ruta local)
 * - Respeta opciones globales: wscp_email_cc, wscp_from_name, wscp_from_email
 * - Usa filtros para permitir personalización avanzada
 */
class WSCP_Mailer {

    /**
     * Envía un email de cotización con el PDF adjunto.
     *
     * @param int    $quote_id         ID del post wscp_quote (opcional, para logs/filters)
     * @param string $to               Email destino (obligatorio)
     * @param string $subject          Asunto
     * @param array  $payload          Datos para el template (cliente, totales, etc.)
     * @param string $pdf_path_or_url  Ruta local absoluta al PDF o URL dentro de uploads
     * @param array  $extra_headers    ['cc'=>[], 'bcc'=>[], 'reply_to'=>'', 'from_name'=>'', 'from_email'=>'']
     * @return array { success: bool, message: string }
     */
    public static function send_quote_email( $quote_id, $to, $subject, array $payload, $pdf_path_or_url = '', array $extra_headers = [] ) {
        // 1) Validaciones básicas
        $to = trim( (string) $to );
        if ( ! is_email( $to ) ) {
            return [ 'success' => false, 'message' => __( 'Email destino inválido.', 'ws-cotizador-pro' ) ];
        }

        // 2) Render de plantilla HTML
        $html_body = self::render_template( 'quote.php', $payload );
        if ( $html_body === '' ) {
            // Fallback a texto plano
            $html_body = self::fallback_plain_text( $payload );
        }

        // 3) Headers
        $headers = self::build_headers( $extra_headers );

        // 4) Adjuntos
        $attachments = [];
        if ( ! empty( $pdf_path_or_url ) ) {
            $local = self::ensure_local_path( $pdf_path_or_url );
            if ( $local && file_exists( $local ) ) {
                $attachments[] = $local;
            }
        }

        /**
         * Permite modificar datos antes del envío.
         * @param array  $ctx  ['quote_id','to','subject','headers','attachments','payload']
         */
        $ctx = apply_filters( 'wscp_mail_context', [
            'quote_id'     => $quote_id,
            'to'           => $to,
            'subject'      => $subject,
            'headers'      => $headers,
            'attachments'  => $attachments,
            'payload'      => $payload,
        ] );

        // 5) Envío
        $sent = wp_mail( $ctx['to'], $ctx['subject'], $html_body, $ctx['headers'], $ctx['attachments'] );
        if ( ! $sent ) {
            return [ 'success' => false, 'message' => __( 'No se pudo enviar el correo (wp_mail falló). Revisa la configuración SMTP.', 'ws-cotizador-pro' ) ];
        }

        do_action( 'wscp_mail_sent', $quote_id, $ctx, $payload );
        return [ 'success' => true, 'message' => __( 'Correo enviado correctamente.', 'ws-cotizador-pro' ) ];
    }

    /**
     * Construye los headers para wp_mail con From/Content-Type/CC/BCC/Reply-To.
     */
    public static function build_headers( array $extra = [] ) {
        $headers = [];

        // From
        $from_name  = sanitize_text_field( $extra['from_name']  ?? get_option( 'wscp_from_name',  get_bloginfo( 'name' ) ) );
        $from_email = sanitize_email(      $extra['from_email'] ?? get_option( 'wscp_from_email', get_bloginfo( 'admin_email' ) ) );

        if ( $from_name && $from_email && is_email( $from_email ) ) {
            $headers[] = 'From: ' . sprintf( '%s <%s>', self::mime_header_encode( $from_name ), $from_email );
        }

        // Content-Type (HTML UTF-8)
        $headers[] = 'Content-Type: text/html; charset=UTF-8';

        // Reply-To
        if ( ! empty( $extra['reply_to'] ) && is_email( $extra['reply_to'] ) ) {
            $headers[] = 'Reply-To: ' . sanitize_email( $extra['reply_to'] );
        }

        // CC: opción global + extra
        $cc_global = get_option( 'wscp_email_cc', '' );
        $cc_list   = self::parse_emails_csv( $cc_global );
        if ( ! empty( $extra['cc'] ) && is_array( $extra['cc'] ) ) {
            $cc_list = array_merge( $cc_list, array_filter( array_map( 'sanitize_email', $extra['cc'] ), 'is_email' ) );
        }
        $cc_list = array_unique( array_filter( $cc_list, 'is_email' ) );
        foreach ( $cc_list as $cc ) {
            $headers[] = 'Cc: ' . $cc;
        }

        // BCC: solo extra
        if ( ! empty( $extra['bcc'] ) && is_array( $extra['bcc'] ) ) {
            $bcc_list = array_filter( array_map( 'sanitize_email', $extra['bcc'] ), 'is_email' );
            foreach ( $bcc_list as $bcc ) {
                $headers[] = 'Bcc: ' . $bcc;
            }
        }

        /**
         * Filtro final para headers de correo.
         * @param array $headers
         */
        return apply_filters( 'wscp_mail_headers', $headers, $extra );
    }

    /**
     * Renderiza una plantilla de email desde templates/email/.
     * Acepta variables del payload como $payload['client_name'], etc.
     */
    public static function render_template( $filename, array $payload = [] ) {
        $filename = sanitize_file_name( $filename );
        $template = apply_filters(
            'wscp_email_template_path',
            WSCP_PATH . 'templates/email/' . $filename,
            $filename,
            $payload
        );

        if ( ! file_exists( $template ) ) {
            return '';
        }

        // Extraer variables del payload al scope local del template
        extract( $payload, EXTR_SKIP );

        ob_start();
        include $template; // El template debe imprimir HTML seguro (escapar variables sensibles)
        $html = ob_get_clean();

        // Permite post-procesar el HTML (inlining CSS, etc.)
        return (string) apply_filters( 'wscp_email_html', $html, $filename, $payload );
    }

    /**
     * Fallback en texto plano si no existe plantilla.
     */
    public static function fallback_plain_text( array $payload ) {
        $lines = [];
        $lines[] = 'Cotización';
        $lines[] = '==============';
        if ( ! empty( $payload['client_company'] ) ) $lines[] = 'Empresa: ' . $payload['client_company'];
        if ( ! empty( $payload['client_name'] ) )    $lines[] = 'Contacto: ' . $payload['client_name'];
        if ( ! empty( $payload['service_concept'] ) )$lines[] = 'Servicio: ' . $payload['service_concept'];
        if ( ! empty( $payload['total_formatted'] ) )$lines[] = 'Total: ' . $payload['total_formatted'];
        if ( ! empty( $payload['valid_until'] ) )    $lines[] = 'Vigencia: ' . $payload['valid_until'];
        $lines[] = '';
        $lines[] = 'Adjuntamos el PDF con el detalle.';
        return esc_html( implode( "\n", $lines ) );
    }

    /**
     * Convierte una URL dentro de /uploads a ruta local absoluta.
     * Si ya es ruta local, la devuelve tal cual. Si no, null.
     */
    public static function ensure_local_path( $path_or_url ) {
        $path_or_url = (string) $path_or_url;

        // Ya es ruta local
        if ( strpos( $path_or_url, ABSPATH ) === 0 ) {
            return $path_or_url;
        }

        // ¿Es URL de uploads?
        $uploads = wp_upload_dir();
        if ( ! empty( $uploads['baseurl'] ) && strpos( $path_or_url, $uploads['baseurl'] ) === 0 ) {
            $rel = ltrim( str_replace( $uploads['baseurl'], '', $path_or_url ), '/' );
            return trailingslashit( $uploads['basedir'] ) . $rel;
        }

        // No es local / no se puede asegurar
        return null;
    }

    /**
     * Parsea CSV de emails a arreglo validado.
     */
    public static function parse_emails_csv( $csv ) {
        $out = [];
        foreach ( explode( ',', (string) $csv ) as $raw ) {
            $email = sanitize_email( trim( $raw ) );
            if ( is_email( $email ) ) $out[] = $email;
        }
        return $out;
    }

    /**
     * Codifica nombre en header MIME (UTF-8 seguro) para From: "Nombre"
     */
    private static function mime_header_encode( $text ) {
        // Evitar inyección
        $text = trim( preg_replace( "/[\r\n]+/", ' ', (string)$text ) );
        return '=?UTF-8?B?' . base64_encode( $text ) . '?=';
    }
}
