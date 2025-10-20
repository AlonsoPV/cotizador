<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cotización - <?php echo esc_html($company_brand['name'] ?? 'Empresa'); ?></title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            font-size: 11px; 
            line-height: 1.5; 
            color: #2c3e50; 
            background: #ffffff;
        }
        .container { max-width: 800px; margin: 0 auto; padding: 30px; }
        
        /* Header Styles */
        .header { 
            position: relative;
            margin-bottom: 40px; 
            padding: 25px 0;
            background: linear-gradient(135deg, #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?> 0%, #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#2980b9', 1)); ?> 100%);
            color: white;
            border-radius: 10px;
            overflow: hidden;
        }
        .header::before {
            content: '';
            position: absolute;
            top: 0;
            right: 0;
            width: 200px;
            height: 200px;
            background: rgba(255,255,255,0.1);
            border-radius: 50%;
            transform: translate(50%, -50%);
        }
        .company-info { text-align: center; position: relative; z-index: 2; }
        .company-logo { 
            margin-bottom: 15px;
            display: inline-block;
        }
        .company-logo img { 
            width: 150px;
            height: auto;
            filter: brightness(0) invert(1);
        }
        .company-name { 
            font-size: 28px; 
            font-weight: 300; 
            margin-bottom: 8px;
            letter-spacing: 1px;
        }
        .company-address { 
            font-size: 12px; 
            opacity: 0.9;
            margin-bottom: 15px;
        }
        .quote-title { 
            font-size: 20px; 
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 2px;
            border-top: 1px solid rgba(255,255,255,0.3);
            padding-top: 15px;
        }
        
        /* Client Section */
        .client-section { 
            margin-bottom: 35px; 
            padding: 25px; 
            background: #f8f9fa; 
            border-radius: 12px;
            border-left: 4px solid #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>;
        }
        .section-title { 
            font-size: 16px; 
            font-weight: 600; 
            margin-bottom: 20px; 
            color: #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>;
            display: flex;
            align-items: center;
        }
        .section-title::before {
            content: '📋';
            margin-right: 10px;
            font-size: 18px;
        }
        .client-grid { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); 
            gap: 20px;
        }
        .client-field { 
            background: white;
            padding: 15px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.05);
        }
        .client-label { 
            font-weight: 600; 
            color: #7f8c8d; 
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 5px;
        }
        .client-value { 
            font-size: 12px; 
            color: #2c3e50;
            font-weight: 500;
        }
        
        /* Items Section */
        .items-section { margin-bottom: 30px; }
        .items-section .section-title::before { content: '📊'; }
        .items-table { 
            width: 100%; 
            border-collapse: separate; 
            border-spacing: 0;
            margin-bottom: 25px;
            font-size: 10px;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .items-table th, .items-table td { 
            padding: 12px 15px; 
            text-align: left; 
            border-bottom: 1px solid #ecf0f1;
        }
        .items-table th { 
            background: #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>; 
            color: white;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            font-size: 9px;
        }
        .items-table tr:nth-child(even) { background: #f8f9fa; }
        .items-table tr:hover { background: #e8f4fd; }
        .items-table .concept { width: 45%; }
        .items-table .units { width: 15%; text-align: center; }
        .items-table .unit-cost { width: 20%; text-align: right; }
        .items-table .total { width: 20%; text-align: right; font-weight: 600; color: #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>; }
        
        /* Totals Section */
        .totals-section { 
            margin-top: 30px; 
            text-align: right;
            background: #f8f9fa;
            padding: 25px;
            border-radius: 12px;
            border-left: 4px solid #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>;
        }
        .total-row { 
            margin-bottom: 8px; 
            font-size: 11px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 5px 0;
        }
        .total-label { 
            font-weight: 500;
            color: #7f8c8d;
        }
        .total-value { 
            font-weight: 600;
            color: #2c3e50;
            min-width: 120px;
            text-align: right;
        }
        .grand-total { 
            font-size: 16px; 
            font-weight: 700; 
            color: #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>;
            border-top: 2px solid #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>;
            padding-top: 15px;
            margin-top: 15px;
        }
        .grand-total .total-value { font-size: 18px; }
        
        /* Terms Section */
        .terms-section { 
            margin-top: 35px; 
            padding: 25px; 
            background: #e8f5e8; 
            border-radius: 12px;
            border-left: 4px solid #27ae60;
        }
        .terms-section .section-title::before { content: '💼'; }
        .terms-section .section-title { color: #27ae60; }
        
        /* Footer */
        .footer { 
            margin-top: 50px; 
            text-align: center; 
            font-size: 10px; 
            color: #95a5a6;
            padding: 20px;
            border-top: 1px solid #ecf0f1;
        }
        .footer p { margin-bottom: 5px; }
        
        /* Responsive adjustments */
        @media print {
            .header { break-inside: avoid; }
            .items-section { break-inside: avoid; }
            .totals-section { break-inside: avoid; }
        }
    </style>
</head>
<body>
    <div class="container">
        <!-- Header -->
        <div class="header">
            <div class="company-info">
                <?php if (!empty($company_brand['logo_url'])): ?>
                    <div class="company-logo">
                        <img src="<?php echo esc_attr($company_brand['logo_url']); ?>" alt="Logo">
                    </div>
                <?php endif; ?>
                
                <div class="company-name"><?php echo esc_html($company_brand['name'] ?? get_bloginfo('name')); ?></div>
                <?php if (!empty($company_brand['address'])): ?>
                    <div class="company-address"><?php echo esc_html($company_brand['address']); ?></div>
                <?php endif; ?>
                
                <div class="quote-title">Cotización</div>
            </div>
        </div>

        <!-- Client Information -->
        <div class="client-section">
            <div class="section-title">Información del Cliente</div>
            <div class="client-grid">
                <div class="client-field">
                    <div class="client-label">Empresa</div>
                    <div class="client-value"><?php echo esc_html($client_company); ?></div>
                </div>
                <div class="client-field">
                    <div class="client-label">Contacto</div>
                    <div class="client-value"><?php echo esc_html($client_name); ?></div>
                </div>
                <div class="client-field">
                    <div class="client-label">Email</div>
                    <div class="client-value"><?php echo esc_html($client_email); ?></div>
                </div>
                <div class="client-field">
                    <div class="client-label">Fecha</div>
                    <div class="client-value"><?php echo esc_html($date); ?></div>
                </div>
                <div class="client-field" style="grid-column: 1 / -1;">
                    <div class="client-label">Concepto del Servicio</div>
                    <div class="client-value"><?php echo esc_html($service_concept); ?></div>
                </div>
                <?php if (!empty($valid_until)): ?>
                <div class="client-field">
                    <div class="client-label">Vigencia</div>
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
                        'direct' => 'Recursos Directos',
                        'support' => 'Recursos de Apoyo',
                        'admin' => 'Gastos Administrativos',
                        'other' => 'Otros'
                    ];
                    echo esc_html($category_labels[$category] ?? ucfirst($category));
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
            <div class="section-title">Condiciones Comerciales</div>
            <p style="font-size: 12px; margin: 0; color: #2c3e50;"><?php echo esc_html($terms_label); ?></p>
        </div>
        <?php endif; ?>

        <!-- Summary HTML (if provided) -->
        <?php if (!empty($summary_html)): ?>
        <div class="items-section">
            <div class="section-title">Resumen Adicional</div>
            <div style="font-size: 11px; background: #f8f9fa; padding: 20px; border-radius: 8px;"><?php echo wp_kses_post($summary_html); ?></div>
        </div>
        <?php endif; ?>

        <!-- Footer -->
        <div class="footer">
            <p><strong>Esta cotización es válida hasta <?php echo esc_html($valid_until ?: 'fecha por definir'); ?></strong></p>
            <p>Para cualquier consulta, por favor contacte a <?php echo esc_html($company_brand['name'] ?? get_bloginfo('name')); ?></p>
            <p style="margin-top: 15px; font-size: 9px; color: #bdc3c7;">Documento generado automáticamente por WS Cotizador Pro</p>
        </div>
    </div>
</body>
</html>
