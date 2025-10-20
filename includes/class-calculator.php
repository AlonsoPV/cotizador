<?php
if ( ! defined( 'ABSPATH' ) ) exit;

/**
 * Motor de cálculo para WS Cotizador Pro.
 *
 * - Valida y normaliza ítems/params.
 * - Calcula subtotales por categoría, cargos (%), base, IVA y variantes (términos).
 * - No persiste nada; es puro cálculo.
 */
class WSCP_Calculator {

    /**
     * Categorías válidas (clave => etiqueta)
     * Nota: La etiqueta es informativa; el cálculo usa solo las claves.
     */
    public static function categories() {
        return [
            'direct' => __( 'Recursos directos', 'ws-cotizador-pro' ),
            'support'=> __( 'Recursos de apoyo', 'ws-cotizador-pro' ),
            'admin'  => __( 'Gastos administrativos', 'ws-cotizador-pro' ),
            'other'  => __( 'Otros', 'ws-cotizador-pro' ),
        ];
    }

    /**
     * Calcula el breakdown completo.
     *
     * @param array $items Estructura:
     *  [
     *    'direct' => [ [concept, units, unit_cost], ... ],
     *    'support'=> [ ... ],
     *    'admin'  => [ ... ],
     *    'other'  => [ ... ],
     *  ]
     * @param array $params Estructura:
     *  [
     *    'admin_pct'     => float,   // %
     *    'util_pct'      => float,   // %
     *    'other_pcts'    => float[], // % adicionales
     *    'periodicity'   => 'monthly'|'yearly',
     *    'yearly_factor' => int,     // p.ej. 12
     *    'tax_rate'      => float,   // IVA %
     *    'currency'      => 'MXN'|...
     *  ]
     * @param array $terms  Estructura: [ [id, name, multiplier], ... ]
     *
     * @return array
     *  [
     *    'by_category'  => ['direct'=>float, ...],
     *    'subtotal'     => float,
     *    'charges'      => ['admin'=>float,'util'=>float,'others'=>float],
     *    'base'         => float,
     *    'period_total' => float, // base ajustado por periodicidad
     *    'tax'          => float,
     *    'total'        => float, // con IVA (si aplica)
     *    'variants'     => [ ['id'=>..,'name'=>..,'multiplier'=>..,'total'=>..], ... ],
     *    'warnings'     => string[],
     *  ]
     */
    public static function compute( $items, $params = [], $terms = [] ) {
        $warnings = [];

        // 1) Normalizar entradas
        $items   = self::normalize_items( $items, $warnings );
        $params  = self::normalize_params( $params, $warnings );
        $terms   = self::normalize_terms( $terms, $warnings );

        // 2) Subtotales por categoría
        $by_category = [];
        $subtotal = 0.0;

        foreach ( self::categories() as $cat_key => $_label ) {
            $cat_items = isset($items[$cat_key]) && is_array($items[$cat_key]) ? $items[$cat_key] : [];
            $sum = 0.0;
            foreach ( $cat_items as $it ) {
                $units     = isset($it['units']) ? (float)$it['units'] : 0.0;
                $unit_cost = isset($it['unit_cost']) ? (float)$it['unit_cost'] : 0.0;
                $line      = max(0.0, $units) * max(0.0, $unit_cost);
                // Guardar total calculado (por si el llamador quiere reflejarlo)
                $it['total'] = $line;
                $sum += $line;
            }
            $by_category[ $cat_key ] = self::round_money( $sum );
            $subtotal += $sum;
        }
        $subtotal = self::round_money( $subtotal );

        // 3) Cargos porcentuales
        $admin_fee = $subtotal * ($params['admin_pct']/100.0);
        $profit    = $subtotal * ($params['util_pct']/100.0);

        $others = 0.0;
        if ( ! empty( $params['other_pcts'] ) ) {
            foreach ( $params['other_pcts'] as $p ) {
                $others += $subtotal * ( ((float)$p) / 100.0 );
            }
        }

        $charges = [
            'admin' => self::round_money( $admin_fee ),
            'util'  => self::round_money( $profit ),
            'others'=> self::round_money( $others ),
        ];

        // 4) Base
        $base = $subtotal + $admin_fee + $profit + $others;
        $base = self::round_money( $base );

        // 5) Periodicidad
        $period_total = $base;
        if ( $params['periodicity'] === 'yearly' ) {
            $factor = max(1, (int)$params['yearly_factor']);
            $period_total = self::round_money( $base * $factor );
        }

        // 6) Impuestos
        $tax = 0.0;
        if ( $params['tax_rate'] > 0 ) {
            $tax = $period_total * ( $params['tax_rate'] / 100.0 );
        }
        $tax   = self::round_money( $tax );
        $total = self::round_money( $period_total + $tax );

        // 7) Variantes por condiciones comerciales
        $variants = self::compute_variants( $terms, $total );

        return [
            'by_category'  => $by_category,
            'subtotal'     => $subtotal,
            'charges'      => $charges,
            'base'         => $base,
            'period_total' => $period_total,
            'tax'          => $tax,
            'total'        => $total,
            'variants'     => $variants,
            'warnings'     => $warnings,
        ];
    }

    /**
     * Redondeo consistente para montos (2 decimales).
     */
    public static function round_money( $n ) {
        // Puedes ajustar reglas de redondeo aquí si lo necesitas.
        // Dejar filtro para personalizar redondeo globalmente.
        $n = round( (float)$n, 2 );
        /**
         * Permite ajustar el redondeo de montos del cotizador.
         *
         * @param float $n Monto redondeado.
         */
        return (float) apply_filters( 'wscp_round_money', $n );
    }

    /**
     * Normaliza ítems de entrada a la forma esperada, añade categorías faltantes
     * y advierte si llegan categorías desconocidas.
     */
    public static function normalize_items( $items, array &$warnings ) {
        $norm = [];
        $valid_cats = array_keys( self::categories() );

        // Pre-crear arrays vacíos por categoría
        foreach ( $valid_cats as $c ) {
            $norm[ $c ] = [];
        }

        if ( ! is_array( $items ) ) {
            $warnings[] = __( 'Formato de ítems inválido; se usará una estructura vacía.', 'ws-cotizador-pro' );
            return $norm;
        }

        // Acepta forma agrupada por categoría o lista plana con 'category' en cada ítem.
        $is_grouped = false;
        foreach ( $items as $k => $v ) {
            if ( in_array( $k, $valid_cats, true ) ) {
                $is_grouped = true; break;
            }
        }

        if ( $is_grouped ) {
            foreach ( $items as $cat => $list ) {
                if ( ! in_array( $cat, $valid_cats, true ) ) {
                    $warnings[] = sprintf( __( 'Categoría desconocida ignorada: %s', 'ws-cotizador-pro' ), esc_html( (string)$cat ) );
                    continue;
                }
                if ( ! is_array( $list ) ) continue;

                foreach ( $list as $it ) {
                    if ( ! is_array( $it ) ) continue;
                    $norm[ $cat ][] = [
                        'concept'   => sanitize_text_field( $it['concept'] ?? '' ),
                        'units'     => max( 0.0, (float)($it['units'] ?? 0) ),
                        'unit_cost' => max( 0.0, (float)($it['unit_cost'] ?? 0) ),
                    ];
                }
            }
        } else {
            // Forma plana: cada ítem tiene 'category'
            foreach ( $items as $it ) {
                if ( ! is_array( $it ) ) continue;
                $cat = sanitize_text_field( $it['category'] ?? 'direct' );
                if ( ! in_array( $cat, $valid_cats, true ) ) {
                    $warnings[] = sprintf( __( 'Categoría desconocida en ítem: %s', 'ws-cotizador-pro' ), esc_html( (string)$cat ) );
                    $cat = 'direct'; // fallback
                }
                $norm[ $cat ][] = [
                    'concept'   => sanitize_text_field( $it['concept'] ?? '' ),
                    'units'     => max( 0.0, (float)($it['units'] ?? 0) ),
                    'unit_cost' => max( 0.0, (float)($it['unit_cost'] ?? 0) ),
                ];
            }
        }

        return $norm;
    }

    /**
     * Normaliza parámetros de entrada y aplica valores por defecto.
     */
    public static function normalize_params( $params, array &$warnings ) {
        $defaults = [
            'admin_pct'     => 0.0,
            'util_pct'      => 0.0,
            'other_pcts'    => [],
            'periodicity'   => 'monthly',
            'yearly_factor' => 12,
            'tax_rate'      => 0.0,
            'currency'      => 'MXN'
        ];

        if ( ! is_array( $params ) ) {
            $warnings[] = __( 'Formato de parámetros inválido; se usarán valores por defecto.', 'ws-cotizador-pro' );
            return $defaults;
        }

        $normalized = array_merge( $defaults, $params );

        // Validar y sanitizar
        $normalized['admin_pct'] = max( 0.0, min( 100.0, (float)$normalized['admin_pct'] ) );
        $normalized['util_pct']  = max( 0.0, min( 100.0, (float)$normalized['util_pct'] ) );
        $normalized['tax_rate']  = max( 0.0, min( 100.0, (float)$normalized['tax_rate'] ) );
        $normalized['yearly_factor'] = max( 1, (int)$normalized['yearly_factor'] );

        // Validar periodicidad
        if ( ! in_array( $normalized['periodicity'], ['monthly', 'yearly'], true ) ) {
            $warnings[] = __( 'Periodicidad inválida; se usará mensual.', 'ws-cotizador-pro' );
            $normalized['periodicity'] = 'monthly';
        }

        // Validar other_pcts
        if ( ! empty( $normalized['other_pcts'] ) && ! is_array( $normalized['other_pcts'] ) ) {
            $warnings[] = __( 'Formato de otros porcentajes inválido; se ignorarán.', 'ws-cotizador-pro' );
            $normalized['other_pcts'] = [];
        }

        return $normalized;
    }

    /**
     * Normaliza términos comerciales de entrada.
     */
    public static function normalize_terms( $terms, array &$warnings ) {
        if ( ! is_array( $terms ) ) {
            $warnings[] = __( 'Formato de términos inválido; se usará lista vacía.', 'ws-cotizador-pro' );
            return [];
        }

        $normalized = [];
        foreach ( $terms as $term ) {
            if ( ! is_array( $term ) ) continue;
            
            if ( isset( $term['id'], $term['name'], $term['multiplier'] ) ) {
                $normalized[] = [
                    'id'         => (int)$term['id'],
                    'name'       => sanitize_text_field( $term['name'] ),
                    'multiplier' => max( 0.0, (float)$term['multiplier'] )
                ];
            } else {
                $warnings[] = __( 'Término incompleto ignorado; requiere id, name y multiplier.', 'ws-cotizador-pro' );
            }
        }

        return $normalized;
    }

    /**
     * Calcula variantes por condiciones comerciales.
     */
    public static function compute_variants( $terms, $total ) {
        $variants = [];
        foreach ( $terms as $term ) {
            $variants[] = [
                'id'         => $term['id'],
                'name'       => $term['name'],
                'multiplier' => $term['multiplier'],
                'total'      => self::round_money( $total * $term['multiplier'] )
            ];
        }
        return $variants;
    }

    /**
     * Calcula indicadores de rentabilidad del proyecto.
     *
     * @param array $calculation_result Resultado de self::compute()
     * @param array $profitability_params Parámetros de rentabilidad:
     *  [
     *    'initial_investment' => float,  // Inversión inicial
     *    'project_days'       => int,    // Días del proyecto
     *    'total_hours'        => float,  // Horas totales
     *    'period_days'        => int,    // Días por período
     *    'exchange_rate'      => float,  // Tipo de cambio (default: 1)
     *  ]
     *
     * @return array
     *  [
     *    'net_profit'          => float,  // Utilidad neta
     *    'roi'                 => float,  // ROI del proyecto (%)
     *    'annualized_roi'      => float,  // ROI anualizado (%)
     *    'payback_periods'     => float,  // Períodos de recuperación
     *    'payback_days'        => float,  // Días de recuperación
     *    'effective_hourly_rate' => float, // Tarifa efectiva por hora
     *  ]
     */
    public static function compute_profitability_indicators( $calculation_result, $profitability_params = [] ) {
        $defaults = [
            'initial_investment' => 0.0,
            'project_days'       => 30,
            'total_hours'        => 40.0,
            'period_days'        => 30,
            'exchange_rate'      => 1.0,
        ];

        $params = array_merge( $defaults, $profitability_params );
        
        // Sanitizar parámetros
        $params['initial_investment'] = max( 0.0, (float)$params['initial_investment'] );
        $params['project_days']       = max( 1, (int)$params['project_days'] );
        $params['total_hours']        = max( 0.0, (float)$params['total_hours'] );
        $params['period_days']        = max( 1, (int)$params['period_days'] );
        $params['exchange_rate']      = max( 0.0, (float)$params['exchange_rate'] );

        // Utilidad neta = Total - Subtotal (incluye admin, utilidad e IVA)
        $net_profit = $calculation_result['total'] - $calculation_result['subtotal'];
        
        // ROI del proyecto = (Utilidad neta / Inversión inicial) × 100
        $roi = 0.0;
        if ( $params['initial_investment'] > 0 ) {
            $roi = ($net_profit / $params['initial_investment']) * 100;
        }
        
        // ROI anualizado = (1 + ROI)^(365/días del proyecto) - 1
        $roi_decimal = $roi / 100;
        $annualized_roi = 0.0;
        if ( $params['project_days'] > 0 ) {
            $annualized_roi = (pow(1 + $roi_decimal, 365 / $params['project_days']) - 1) * 100;
        }
        
        // Payback = Inversión inicial / Flujo neto promedio por período
        $avg_net_flow_per_period = 0.0;
        if ( $params['project_days'] > 0 ) {
            $avg_net_flow_per_period = ($net_profit * $params['period_days']) / $params['project_days'];
        }
        
        $payback_periods = 0.0;
        $payback_days = 0.0;
        if ( $avg_net_flow_per_period > 0 ) {
            $payback_periods = $params['initial_investment'] / $avg_net_flow_per_period;
            $payback_days = $payback_periods * $params['period_days'];
        }
        
        // Tarifa efectiva por hora = Utilidad neta / Horas totales
        $effective_hourly_rate = 0.0;
        if ( $params['total_hours'] > 0 ) {
            $effective_hourly_rate = $net_profit / $params['total_hours'];
        }

        return [
            'net_profit'            => self::round_money( $net_profit ),
            'roi'                   => self::round_money( $roi ),
            'annualized_roi'        => self::round_money( $annualized_roi ),
            'payback_periods'       => self::round_money( $payback_periods ),
            'payback_days'          => self::round_money( $payback_days ),
            'effective_hourly_rate' => self::round_money( $effective_hourly_rate ),
        ];
    }

    /**
     * Calcula condiciones de pago con descuentos y cargos.
     *
     * @param float $total Monto total base
     * @param array $payment_conditions Condiciones de pago:
     *  [
     *    'type'                => string,  // 'lista', 'pronto_pago', 'credito_30', 'credito_60', 'mixto', 'personalizado'
     *    'discount_percentage' => float,   // % de descuento para pronto pago
     *    'credit_30_percentage'=> float,   // % de cargo para crédito 30 días
     *    'credit_60_percentage'=> float,   // % de cargo para crédito 60 días
     *    'mix_percentage'      => float,   // % de descuento para pago mixto
     *    'custom_percentage'   => float,   // % personalizado
     *    'exchange_rate'       => float,   // Tipo de cambio (default: 1)
     *  ]
     *
     * @return array
     *  [
     *    'type'                => string,
     *    'base_amount'         => float,
     *    'discount_amount'     => float,
     *    'charge_amount'       => float,
     *    'final_amount'        => float,
     *    'percentage'          => float,
     *    'description'         => string,
     *  ]
     */
    public static function compute_payment_conditions( $total, $payment_conditions = [] ) {
        $defaults = [
            'type'                 => 'lista',
            'discount_percentage'  => 0.0,
            'credit_30_percentage' => 0.0,
            'credit_60_percentage' => 0.0,
            'mix_percentage'       => 0.0,
            'custom_percentage'    => 0.0,
            'exchange_rate'        => 1.0,
        ];

        $conditions = array_merge( $defaults, $payment_conditions );
        
        // Sanitizar parámetros
        $conditions['discount_percentage']  = max( 0.0, min( 100.0, (float)$conditions['discount_percentage'] ) );
        $conditions['credit_30_percentage'] = max( 0.0, min( 100.0, (float)$conditions['credit_30_percentage'] ) );
        $conditions['credit_60_percentage'] = max( 0.0, min( 100.0, (float)$conditions['credit_60_percentage'] ) );
        $conditions['mix_percentage']       = max( 0.0, min( 100.0, (float)$conditions['mix_percentage'] ) );
        $conditions['custom_percentage']    = max( 0.0, min( 100.0, (float)$conditions['custom_percentage'] ) );
        $conditions['exchange_rate']        = max( 0.0, (float)$conditions['exchange_rate'] );

        $base_amount = $total;
        $discount_amount = 0.0;
        $charge_amount = 0.0;
        $percentage = 0.0;
        $description = '';

        switch ( $conditions['type'] ) {
            case 'pronto_pago':
                $percentage = $conditions['discount_percentage'];
                $discount_amount = $base_amount * ($percentage / 100);
                $description = sprintf( 'Pronto Pago (%s%% descuento)', $percentage );
                break;
                
            case 'credito_30':
                $percentage = $conditions['credit_30_percentage'];
                $charge_amount = $base_amount * ($percentage / 100);
                $description = sprintf( 'Crédito 30 días (%s%% cargo)', $percentage );
                break;
                
            case 'credito_60':
                $percentage = $conditions['credit_60_percentage'];
                $charge_amount = $base_amount * ($percentage / 100);
                $description = sprintf( 'Crédito 60 días (%s%% cargo)', $percentage );
                break;
                
            case 'mixto':
                $percentage = $conditions['mix_percentage'];
                $discount_amount = $base_amount * ($percentage / 100);
                $description = sprintf( 'Pago Mixto (%s%% descuento)', $percentage );
                break;
                
            case 'personalizado':
                $percentage = $conditions['custom_percentage'];
                if ( $percentage > 0 ) {
                    $discount_amount = $base_amount * ($percentage / 100);
                    $description = sprintf( 'Condiciones Personalizadas (%s%% descuento)', $percentage );
                } else {
                    $description = 'Condiciones Personalizadas';
                }
                break;
                
            default: // 'lista'
                $description = 'Pago de Lista (Sin descuento)';
                break;
        }

        $final_amount = $base_amount - $discount_amount + $charge_amount;

        return [
            'type'            => $conditions['type'],
            'base_amount'     => self::round_money( $base_amount ),
            'discount_amount' => self::round_money( $discount_amount ),
            'charge_amount'   => self::round_money( $charge_amount ),
            'final_amount'    => self::round_money( $final_amount ),
            'percentage'      => $percentage,
            'description'     => $description,
        ];
    }

    /**
     * Calcula tipos de cambio para monedas.
     *
     * @param float $amount Monto a convertir
     * @param string $from_currency Moneda origen
     * @param string $to_currency Moneda destino
     * @param float $exchange_rate Tipo de cambio
     *
     * @return array
     *  [
     *    'original_amount' => float,
     *    'converted_amount' => float,
     *    'exchange_rate' => float,
     *    'from_currency' => string,
     *    'to_currency' => string,
     *  ]
     */
    public static function convert_currency( $amount, $from_currency = 'MXN', $to_currency = 'MXN', $exchange_rate = 1.0 ) {
        $original_amount = self::round_money( (float)$amount );
        $exchange_rate = max( 0.0, (float)$exchange_rate );
        
        $converted_amount = $original_amount;
        if ( $from_currency !== $to_currency && $exchange_rate > 0 ) {
            if ( $to_currency === 'MXN' ) {
                // Convertir a MXN (multiplicar por tipo de cambio)
                $converted_amount = $original_amount * $exchange_rate;
            } elseif ( $from_currency === 'MXN' ) {
                // Convertir desde MXN (dividir por tipo de cambio)
                $converted_amount = $original_amount / $exchange_rate;
            }
        }
        
        $converted_amount = self::round_money( $converted_amount );

        return [
            'original_amount' => $original_amount,
            'converted_amount' => $converted_amount,
            'exchange_rate' => $exchange_rate,
            'from_currency' => $from_currency,
            'to_currency' => $to_currency,
        ];
    }
}
