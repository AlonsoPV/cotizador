<?php
// Test básico sin WordPress
echo '<h1>Test Básico</h1>';
echo '<p>PHP funcionando</p>';

// Intentar cargar WordPress
if (file_exists('../../../wp-load.php')) {
    require_once '../../../wp-load.php';
    echo '<p>✅ WordPress cargado</p>';
    echo '<p>Versión: ' . get_bloginfo('version') . '</p>';
} else {
    echo '<p>❌ WordPress no encontrado</p>';
}
?>
