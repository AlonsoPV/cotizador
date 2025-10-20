<?php
/**
 * Test simple de Dompdf
 * Acceder: https://emotionsites.com/wp-content/plugins/ws-cotizador-pro/test-dompdf-simple.php
 */

// Cargar WordPress
require_once dirname(dirname(dirname(__FILE__))) . '/wp-load.php';

echo '<h1>Test Simple de Dompdf</h1>';

// Verificar si la clase existe
if (class_exists('Dompdf\\Dompdf')) {
    echo '<p style="color: green;">✅ Clase Dompdf disponible</p>';
    
    try {
        // HTML simple
        $html = '<html><body><h1>Test PDF</h1><p>Fecha: ' . date('Y-m-d H:i:s') . '</p></body></html>';
        
        // Crear PDF
        $dompdf = new \Dompdf\Dompdf();
        $dompdf->loadHtml($html);
        $dompdf->setPaper('A4', 'portrait');
        $dompdf->render();
        $pdf = $dompdf->output();
        
        if ($pdf) {
            echo '<p style="color: green;">✅ PDF generado - Tamaño: ' . strlen($pdf) . ' bytes</p>';
            
            // Descargar PDF
            header('Content-Type: application/pdf');
            header('Content-Disposition: attachment; filename="test-simple.pdf"');
            echo $pdf;
            exit;
        }
        
    } catch (Exception $e) {
        echo '<p style="color: red;">❌ Error: ' . $e->getMessage() . '</p>';
    }
} else {
    echo '<p style="color: red;">❌ Clase Dompdf no disponible</p>';
}
