<?php
if ( ! defined( 'ABSPATH' ) ) exit;

/**
 * Helpers globales para WS Cotizador Pro
 */

/**
 * Formatea dinero según configuración de WordPress.
 *
 * @param float  $amount
 * @param string $currency
 * @return string
 */
function wscp_money( $amount, $currency = null ) {
    $currency = $currency ?: get_option( 'wscp_currency', 'MXN' );

    if ( class_exists( 'NumberFormatter' ) ) {
        $fmt = numfmt_create( get_locale(), NumberFormatter::CURRENCY );
        return numfmt_format_currency( $fmt, (float)$amount, $currency );
    }

    return $currency . ' ' . number_format( (float)$amount, 2 );
}

/**
 * Convierte CSV de números a array<float>.
 *
 * @param string $csv
 * @return float[]
 */
function wscp_csv_to_floats( $csv ) {
    $out = [];
    foreach ( explode(',', (string)$csv) as $raw ) {
        $v = floatval( trim($raw) );
        if ( $v > 0 ) $out[] = $v;
    }
    return $out;
}

/**
 * Convierte array<float> a string CSV.
 *
 * @param float[] $arr
 * @return string
 */
function wscp_floats_to_csv( $arr ) {
    $arr = array_filter( array_map( 'floatval', (array)$arr ), fn($n)=>$n>0 );
    return implode(',', $arr);
}

/**
 * Devuelve URL absoluta de un asset del plugin.
 *
 * @param string $file
 * @return string
 */
function wscp_asset_url( $file ) {
    return esc_url( WSCP_URL . ltrim( $file, '/' ) );
}

/**
 * Devuelve path absoluto de un asset del plugin.
 *
 * @param string $file
 * @return string
 */
function wscp_asset_path( $file ) {
    return WSCP_PATH . ltrim( $file, '/' );
}

/**
 * Sanitiza string a slug.
 *
 * @param string $text
 * @return string
 */
function wscp_slugify( $text ) {
    $text = remove_accents( strtolower( (string)$text ) );
    $text = preg_replace( '/[^a-z0-9]+/', '-', $text );
    $text = trim( $text, '-' );
    return $text ?: 'item';
}

/**
 * Retorna fecha/hora local en formato YYYY-MM-DD HH:ii:ss
 *
 * @return string
 */
function wscp_now() {
    return current_time( 'mysql' );
}

/**
 * Logger simple a debug.log (si WP_DEBUG_LOG está activado).
 *
 * @param mixed $data
 */
function wscp_log( $data ) {
    if ( defined('WP_DEBUG') && WP_DEBUG ) {
        if ( is_array($data) || is_object($data) ) {
            error_log( '[WSCP] ' . print_r($data,true) );
        } else {
            error_log( '[WSCP] ' . $data );
        }
    }
}
