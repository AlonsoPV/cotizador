<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cotización - <?php echo esc_html($company_brand['name'] ?? 'Empresa'); ?></title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: 'Arial', sans-serif; 
            font-size: 12px; 
            line-height: 1.4; 
            color: #333; 
            background: #fff;
        }
        .container { max-width: 800px; margin: 0 auto; padding: 20px; }
        .header { 
            text-align: center; 
            margin-bottom: 30px; 
            padding-bottom: 20px;
            border-bottom: 2px solid #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#111827', 1)); ?>;
        }
        .company-name { 
            font-size: 24px; 
            font-weight: bold; 
            color: #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#111827', 1)); ?>;
            margin-bottom: 10px;
        }
        .company-address { 
            font-size: 11px; 
            color: #666; 
            margin-bottom: 5px;
        }
        .quote-title { 
            font-size: 18px; 
            font-weight: bold; 
            margin: 15px 0;
        }
        .client-section { 
            margin-bottom: 25px; 
            padding: 15px; 
            background: #f9f9f9; 
            border-radius: 5px;
        }
        .client-grid { 
            display: grid; 
            grid-template-columns: 1fr 1fr; 
            gap: 15px;
        }
        .client-field { margin-bottom: 8px; }
        .client-label { 
            font-weight: bold; 
            color: #555; 
            font-size: 10px;
        }
        .client-value { 
            font-size: 11px; 
            margin-top: 2px;
        }
        .items-section { margin-bottom: 25px; }
        .section-title { 
            font-size: 14px; 
            font-weight: bold; 
            margin-bottom: 15px; 
            color: #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#111827', 1)); ?>;
            border-bottom: 1px solid #ddd;
            padding-bottom: 5px;
        }
        .items-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-bottom: 20px;
            font-size: 10px;
        }
        .items-table th, .items-table td { 
            border: 1px solid #ddd; 
            padding: 8px; 
            text-align: left; 
        }
        .items-table th { 
            background: #f5f5f5; 
            font-weight: bold; 
            color: #555;
        }
        .items-table .concept { width: 40%; }
        .items-table .units { width: 15%; text-align: center; }
        .items-table .unit-cost { width: 20%; text-align: right; }
        .items-table .total { width: 25%; text-align: right; font-weight: bold; }
        .totals-section { 
            margin-top: 25px; 
            text-align: right;
        }
        .total-row { 
            margin-bottom: 5px; 
            font-size: 11px;
        }
        .total-label { 
            display: inline-block; 
            width: 120px; 
            text-align: left;
        }
        .total-value { 
            display: inline-block; 
            width: 100px; 
            text-align: right; 
            font-weight: bold;
        }
        .grand-total { 
            font-size: 14px; 
            font-weight: bold; 
            color: #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#111827', 1)); ?>;
            border-top: 2px solid #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#111827', 1)); ?>;
            padding-top: 10px;
            margin-top: 10px;
        }
        .terms-section { 
            margin-top: 30px; 
            padding: 15px; 
            background: #f9f9f9; 
            border-radius: 5px;
        }
        .footer { 
            margin-top: 40px; 
            text-align: center; 
            font-size: 10px; 
            color: #666;
        }
        .page-break { page-break-before: always; }
    </style>
</head>
<body>
    <div class="container">
        <!-- Header -->
        <div class="header">
            <?php if (!empty($company_brand['logo_url'])): ?>
                <img src="<?php echo esc_attr($company_brand['logo_url']); ?>" alt="Logo" style="width: 150px; height: auto; margin-bottom: 15px;">
            <?php endif; ?>
            
            <div class="company-name"><?php echo esc_html($company_brand['name'] ?? get_bloginfo('name')); ?></div>
            <?php if (!empty($company_brand['address'])): ?>
                <div class="company-address"><?php echo esc_html($company_brand['address']); ?></div>
            <?php endif; ?>
            
            <div class="quote-title">COTIZACIÓN</div>
        </div>

        <!-- Client Information -->
        <div class="client-section">
            <div class="section-title">INFORMACIÓN DEL CLIENTE</div>
            <div class="client-grid">
                <div class="client-field">
                    <div class="client-label">Empresa:</div>
                    <div class="client-value"><?php echo esc_html($client_company); ?></div>
                </div>
                <div class="client-field">
                    <div class="client-label">Contacto:</div>
                    <div class="client-value"><?php echo esc_html($client_name); ?></div>
                </div>
                <div class="client-field">
                    <div class="client-label">Email:</div>
                    <div class="client-value"><?php echo esc_html($client_email); ?></div>
                </div>
                <div class="client-field">
                    <div class="client-label">Fecha:</div>
                    <div class="client-value"><?php echo esc_html($date); ?></div>
                </div>
                <div class="client-field" style="grid-column: 1 / -1;">
                    <div class="client-label">Concepto del Servicio:</div>
                    <div class="client-value"><?php echo esc_html($service_concept); ?></div>
                </div>
                <?php if (!empty($valid_until)): ?>
                <div class="client-field">
                    <div class="client-label">Vigencia:</div>
                    <div class="client-value"><?php echo esc_html($valid_until); ?></div>
                </div>
                <?php endif; ?>
            </div>
        </div>

        <!-- Items by Category -->
        <?php foreach ($items_grouped as $category => $items): ?>
            <?php if (!empty($items)): ?>
            <div class="items-section">
                <div class="section-title">
                    <?php 
                    $category_labels = [
                        'direct' => 'RECURSOS DIRECTOS',
                        'support' => 'RECURSOS DE APOYO',
                        'admin' => 'GASTOS ADMINISTRATIVOS',
                        'other' => 'OTROS'
                    ];
                    echo esc_html($category_labels[$category] ?? strtoupper($category));
                    ?>
                </div>
                
                <table class="items-table">
                    <thead>
                        <tr>
                            <th class="concept">Concepto</th>
                            <th class="units">Unidades</th>
                            <th class="unit-cost">Costo Unitario</th>
                            <th class="total">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($items as $item): ?>
                        <tr>
                            <td class="concept"><?php echo esc_html($item['concept']); ?></td>
                            <td class="units"><?php echo esc_html($item['units']); ?></td>
                            <td class="unit-cost"><?php echo esc_html($currency . ' ' . number_format($item['unit_cost'], 2)); ?></td>
                            <td class="total"><?php echo esc_html($currency . ' ' . number_format($item['units'] * $item['unit_cost'], 2)); ?></td>
                        </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
            <?php endif; ?>
        <?php endforeach; ?>

        <!-- Totals -->
        <div class="totals-section">
            <div class="total-row">
                <span class="total-label">Subtotal:</span>
                <span class="total-value"><?php echo esc_html($currency . ' ' . number_format($totals['subtotal'], 2)); ?></span>
            </div>
            
            <?php if ($totals['admin'] > 0): ?>
            <div class="total-row">
                <span class="total-label">Gastos Administrativos:</span>
                <span class="total-value"><?php echo esc_html($currency . ' ' . number_format($totals['admin'], 2)); ?></span>
            </div>
            <?php endif; ?>
            
            <?php if ($totals['util'] > 0): ?>
            <div class="total-row">
                <span class="total-label">Utilidad:</span>
                <span class="total-value"><?php echo esc_html($currency . ' ' . number_format($totals['util'], 2)); ?></span>
            </div>
            <?php endif; ?>
            
            <?php if ($totals['others'] > 0): ?>
            <div class="total-row">
                <span class="total-label">Otros Cargos:</span>
                <span class="total-value"><?php echo esc_html($currency . ' ' . number_format($totals['others'], 2)); ?></span>
            </div>
            <?php endif; ?>
            
            <div class="total-row">
                <span class="total-label">Base:</span>
                <span class="total-value"><?php echo esc_html($currency . ' ' . number_format($totals['base'], 2)); ?></span>
            </div>
            
            <?php if ($totals['tax'] > 0): ?>
            <div class="total-row">
                <span class="total-label">IVA:</span>
                <span class="total-value"><?php echo esc_html($currency . ' ' . number_format($totals['tax'], 2)); ?></span>
            </div>
            <?php endif; ?>
            
            <div class="total-row grand-total">
                <span class="total-label">TOTAL:</span>
                <span class="total-value"><?php echo esc_html($currency . ' ' . number_format($totals['total'], 2)); ?></span>
            </div>
        </div>

        <!-- Terms -->
        <?php if (!empty($terms_label)): ?>
        <div class="terms-section">
            <div class="section-title">CONDICIONES COMERCIALES</div>
            <p style="font-size: 11px; margin: 0;"><?php echo esc_html($terms_label); ?></p>
        </div>
        <?php endif; ?>

        <!-- Summary HTML (if provided) -->
        <?php if (!empty($summary_html)): ?>
        <div class="items-section">
            <div class="section-title">RESUMEN ADICIONAL</div>
            <div style="font-size: 11px;"><?php echo wp_kses_post($summary_html); ?></div>
        </div>
        <?php endif; ?>

        <!-- Footer -->
        <div class="footer">
            <p>Esta cotización es válida hasta <?php echo esc_html($valid_until ?: 'fecha por definir'); ?></p>
            <p>Para cualquier consulta, por favor contacte a <?php echo esc_html($company_brand['name'] ?? get_bloginfo('name')); ?></p>
        </div>
    </div>
</body>
</html>
