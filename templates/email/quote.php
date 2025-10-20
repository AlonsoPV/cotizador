<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cotización - <?php echo esc_html($company_brand['name'] ?? 'Empresa'); ?></title>
    <style>
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            font-size: 14px; 
            line-height: 1.6; 
            color: #2c3e50; 
            background: #f8f9fa;
            margin: 0;
            padding: 0;
        }
        .email-container { 
            max-width: 600px; 
            margin: 0 auto; 
            background: #ffffff;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .header { 
            background: linear-gradient(135deg, #3498db 0%, #2980b9 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .company-name { 
            font-size: 24px; 
            font-weight: 300; 
            margin-bottom: 10px;
            letter-spacing: 1px;
        }
        .quote-title { 
            font-size: 18px; 
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 1px;
            opacity: 0.9;
        }
        .content { 
            padding: 30px; 
        }
        .greeting { 
            font-size: 16px; 
            margin-bottom: 25px; 
            color: #34495e;
        }
        .client-name { 
            font-weight: 600; 
            color: #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>;
        }
        .service-concept { 
            background: #f8f9fa; 
            padding: 20px; 
            border-radius: 6px; 
            border-left: 4px solid #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>;
            margin: 20px 0;
        }
        .service-label { 
            font-weight: 600; 
            color: #7f8c8d; 
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 5px;
        }
        .service-value { 
            font-size: 16px; 
            color: #2c3e50;
            font-weight: 500;
        }
        .total-section { 
            background: #e8f5e8; 
            padding: 25px; 
            border-radius: 8px; 
            text-align: center;
            margin: 25px 0;
            border: 2px solid #27ae60;
        }
        .total-label { 
            font-size: 14px; 
            color: #27ae60; 
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 10px;
        }
        .total-amount { 
            font-size: 28px; 
            font-weight: 700; 
            color: #27ae60;
        }
        .terms-section { 
            background: #fff3cd; 
            padding: 20px; 
            border-radius: 6px; 
            border-left: 4px solid #ffc107;
            margin: 20px 0;
        }
        .terms-label { 
            font-weight: 600; 
            color: #856404; 
            margin-bottom: 10px;
        }
        .terms-value { 
            color: #856404;
        }
        .summary-section { 
            margin: 25px 0; 
        }
        .summary-title { 
            font-size: 16px; 
            font-weight: 600; 
            color: #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>;
            margin-bottom: 15px;
            border-bottom: 2px solid #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>;
            padding-bottom: 8px;
        }
        .summary-content { 
            background: #f8f9fa; 
            padding: 20px; 
            border-radius: 6px;
            font-size: 13px;
            line-height: 1.5;
        }
        .cta-section { 
            text-align: center; 
            margin: 30px 0; 
        }
        .cta-button { 
            display: inline-block;
            background: #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#3498db', 1)); ?>;
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: 600;
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .cta-button:hover { 
            background: #<?php echo esc_attr(substr($company_brand['brand_color'] ?? '#2980b9', 1)); ?>;
        }
        .footer { 
            background: #2c3e50; 
            color: #bdc3c7; 
            padding: 25px; 
            text-align: center;
            font-size: 12px;
        }
        .footer p { 
            margin: 5px 0; 
        }
        .footer a { 
            color: #3498db; 
            text-decoration: none;
        }
        .footer a:hover { 
            text-decoration: underline;
        }
        .validity { 
            background: #fff3cd; 
            padding: 15px; 
            border-radius: 6px; 
            border-left: 4px solid #ffc107;
            margin: 20px 0;
            text-align: center;
        }
        .validity-text { 
            color: #856404; 
            font-weight: 600;
        }
        @media only screen and (max-width: 600px) {
            .email-container { 
                margin: 10px; 
                border-radius: 0;
            }
            .header, .content, .footer { 
                padding: 20px; 
            }
            .company-name { 
                font-size: 20px; 
            }
            .total-amount { 
                font-size: 24px; 
            }
        }
    </style>
</head>
<body>
    <div class="email-container">
        <!-- Header -->
        <div class="header">
            <div class="company-name"><?php echo esc_html($company_brand['name'] ?? get_bloginfo('name')); ?></div>
            <div class="quote-title">Cotización</div>
        </div>

        <!-- Content -->
        <div class="content">
            <div class="greeting">
                Estimado/a <span class="client-name"><?php echo esc_html($client_name); ?></span>,
            </div>

            <p>Es un placer presentarle la cotización para los servicios solicitados. A continuación encontrará los detalles de nuestra propuesta:</p>

            <!-- Service Concept -->
            <div class="service-concept">
                <div class="service-label">Servicio</div>
                <div class="service-value"><?php echo esc_html($service_concept); ?></div>
            </div>

            <!-- Total Amount -->
            <div class="total-section">
                <div class="total-label">Total de la Cotización</div>
                <div class="total-amount"><?php echo esc_html($total_formatted); ?></div>
            </div>

            <!-- Terms -->
            <?php if (!empty($terms_label)): ?>
            <div class="terms-section">
                <div class="terms-label">Condiciones Comerciales:</div>
                <div class="terms-value"><?php echo esc_html($terms_label); ?></div>
            </div>
            <?php endif; ?>

            <!-- Summary -->
            <?php if (!empty($summary_html)): ?>
            <div class="summary-section">
                <div class="summary-title">Resumen de Servicios</div>
                <div class="summary-content">
                    <?php echo wp_kses_post($summary_html); ?>
                </div>
            </div>
            <?php endif; ?>

            <!-- Validity -->
            <?php if (!empty($valid_until)): ?>
            <div class="validity">
                <div class="validity-text">
                    ⏰ Esta cotización es válida hasta: <?php echo esc_html($valid_until); ?>
                </div>
            </div>
            <?php endif; ?>

            <!-- Call to Action -->
            <div class="cta-section">
                <p style="margin-bottom: 20px; color: #7f8c8d;">
                    Si tiene alguna pregunta o desea proceder con esta cotización, no dude en contactarnos.
                </p>
                <a href="mailto:<?php echo esc_attr($company_brand['email'] ?? get_bloginfo('admin_email')); ?>" class="cta-button">
                    Contactar
                </a>
            </div>

            <p style="margin-top: 30px; color: #7f8c8d; font-size: 13px;">
                Agradecemos su interés en nuestros servicios. Estamos a su disposición para cualquier consulta adicional.
            </p>
        </div>

        <!-- Footer -->
        <div class="footer">
            <p><strong><?php echo esc_html($company_brand['name'] ?? get_bloginfo('name')); ?></strong></p>
            <?php if (!empty($company_brand['address'])): ?>
            <p><?php echo esc_html($company_brand['address']); ?></p>
            <?php endif; ?>
            <p>
                <a href="mailto:<?php echo esc_attr($company_brand['email'] ?? get_bloginfo('admin_email')); ?>">
                    <?php echo esc_html($company_brand['email'] ?? get_bloginfo('admin_email')); ?>
                </a>
            </p>
            <p style="margin-top: 15px; color: #95a5a6;">
                Este correo fue enviado automáticamente por WS Cotizador Pro
            </p>
        </div>
    </div>
</body>
</html>
