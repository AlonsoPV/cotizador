/**
 * WS Cotizador Pro - Preview JavaScript
 * Funcionalidad para la previsualización PDF del cotizador
 */

(function(){
    'use strict';

    // Variables globales
    let currentPreviewData = null;
    let previewIframe = null;
    let currentZoom = 1;
    let isGeneratingPreview = false;

    /**
     * Inicializar la funcionalidad de previsualización PDF
     */
    function initPreview() {
        // Buscar todos los contenedores de previsualización PDF
        const previewContainers = document.querySelectorAll('.wscp-pdf-preview-container');
        
        previewContainers.forEach(container => {
            setupPreviewContainer(container);
        });
        
        // Auto-generar vista previa cuando se carga la pestaña
        const previewTab = document.querySelector('[data-tab="preview"]');
        if (previewTab) {
            previewTab.addEventListener('click', function() {
                setTimeout(() => {
                    if (!isGeneratingPreview) {
                        generatePreview();
                    }
                }, 100);
            });
        }
    }

    /**
     * Configurar un contenedor de previsualización PDF
     */
    function setupPreviewContainer(container) {
        // Agregar event listeners
        const refreshBtn = container.querySelector('.wscp-refresh-preview');
        const printBtn = container.querySelector('[data-action="print"]');
        const downloadBtn = container.querySelector('.wscp-download-pdf');
        const retryBtn = container.querySelector('.wscp-retry-btn');
        
        // Botones de zoom
        const zoomInBtn = container.querySelector('[data-action="zoom-in"]');
        const zoomOutBtn = container.querySelector('[data-action="zoom-out"]');
        const zoomFitBtn = container.querySelector('[data-action="zoom-fit"]');
        
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                generatePreview();
            });
        }
        
        if (printBtn) {
            printBtn.addEventListener('click', () => {
                printPreview();
            });
        }
        
        if (downloadBtn) {
            downloadBtn.addEventListener('click', () => {
                downloadPDF();
            });
        }
        
        if (retryBtn) {
            retryBtn.addEventListener('click', () => {
                hideError();
                generatePreview();
            });
        }
        
        // Zoom controls
        if (zoomInBtn) {
            zoomInBtn.addEventListener('click', () => {
                adjustZoom(0.1);
            });
        }
        
        if (zoomOutBtn) {
            zoomOutBtn.addEventListener('click', () => {
                adjustZoom(-0.1);
            });
        }
        
        if (zoomFitBtn) {
            zoomFitBtn.addEventListener('click', () => {
                resetZoom();
            });
        }
        
        // Obtener referencia al iframe
        previewIframe = container.querySelector('.wscp-pdf-iframe');
    }

    /**
     * Generar vista previa del PDF
     */
    function generatePreview() {
        if (isGeneratingPreview) return;
        
        isGeneratingPreview = true;
        showLoading();
        hideError();
        
        try {
            // Obtener datos actuales del formulario
            const formData = collectFormData();
            
            // Preparar datos para la API
            const apiData = {
                nonce: wscp_pro_ajax.nonce,
                quote_data: JSON.stringify(formData)
            };
            
            // Llamar a la REST API para generar la vista previa
            fetch('/wp-json/wscp/v1/preview-html', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams(apiData)
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    showPreview(data.data.html);
                    currentPreviewData = data.data;
                } else {
                    showError(data.message || 'Error al generar la vista previa');
                }
            })
            .catch(error => {
                console.error('Error generando vista previa:', error);
                showError('Error de conexión al generar la vista previa');
            })
            .finally(() => {
                isGeneratingPreview = false;
            });
            
        } catch (error) {
            console.error('Error:', error);
            showError('Error interno al generar la vista previa');
            isGeneratingPreview = false;
        }
    }

    /**
     * Recopilar datos del formulario
     */
    function collectFormData() {
        const form = document.querySelector('.wscp-shortcode-container');
        if (!form) return {};
        
        const data = {
            quote_name: form.querySelector('.js-quote-name')?.value || 'Cotización',
            quote_description: form.querySelector('.js-quote-description')?.value || '',
            variables: [],
            totals: {}
        };
        
        // Recopilar variables
        const variableRows = form.querySelectorAll('.wscp-variable-row');
        variableRows.forEach(row => {
            const concept = row.querySelector('.wscp-var-concept')?.value;
            const category = row.querySelector('.wscp-var-category')?.value;
            const units = parseFloat(row.querySelector('.wscp-var-units')?.value) || 0;
            const cost = parseFloat(row.querySelector('.wscp-var-cost')?.value) || 0;
            
            if (concept) {
                data.variables.push({
                    concept,
                    category,
                    units,
                    unit_cost: cost,
                    total: units * cost
                });
            }
        });
        
        // Recopilar totales
        const totalElements = form.querySelectorAll('[class*="total"]');
        totalElements.forEach(element => {
            const key = element.className.match(/total-(\w+)/)?.[1];
            if (key) {
                data.totals[key] = parseFloat(element.textContent.replace(/[^\d.-]/g, '')) || 0;
            }
        });
        
        return data;
    }

    /**
     * Mostrar estado de carga
     */
    function showLoading() {
        const loadingSpinner = document.querySelector('.wscp-preview-loading-spinner');
        const viewerContainer = document.querySelector('.wscp-pdf-viewer-container');
        const errorDiv = document.querySelector('.wscp-preview-error');
        
        if (loadingSpinner) loadingSpinner.style.display = 'flex';
        if (viewerContainer) viewerContainer.style.display = 'none';
        if (errorDiv) errorDiv.style.display = 'none';
    }

    /**
     * Mostrar vista previa
     */
    function showPreview(html) {
        const loadingSpinner = document.querySelector('.wscp-preview-loading-spinner');
        const viewerContainer = document.querySelector('.wscp-pdf-viewer-container');
        const errorDiv = document.querySelector('.wscp-preview-error');
        
        if (loadingSpinner) loadingSpinner.style.display = 'none';
        if (viewerContainer) viewerContainer.style.display = 'flex';
        if (errorDiv) errorDiv.style.display = 'none';
        
        // Cargar HTML en el iframe
        if (previewIframe) {
            const iframeDoc = previewIframe.contentDocument || previewIframe.contentWindow.document;
            iframeDoc.open();
            iframeDoc.write(html);
            iframeDoc.close();
        }
    }

    /**
     * Mostrar error
     */
    function showError(message) {
        const loadingSpinner = document.querySelector('.wscp-preview-loading-spinner');
        const viewerContainer = document.querySelector('.wscp-pdf-viewer-container');
        const errorDiv = document.querySelector('.wscp-preview-error');
        const errorMessage = document.querySelector('.wscp-error-message');
        
        if (loadingSpinner) loadingSpinner.style.display = 'none';
        if (viewerContainer) viewerContainer.style.display = 'none';
        if (errorDiv) errorDiv.style.display = 'flex';
        if (errorMessage) errorMessage.textContent = message;
    }

    /**
     * Ocultar error
     */
    function hideError() {
        const errorDiv = document.querySelector('.wscp-preview-error');
        if (errorDiv) errorDiv.style.display = 'none';
    }

    /**
     * Imprimir vista previa
     */
    function printPreview() {
        if (previewIframe) {
            previewIframe.contentWindow.print();
        }
    }

    /**
     * Descargar PDF
     */
    function downloadPDF() {
        if (!currentPreviewData) {
            showError('No hay datos de vista previa para descargar');
            return;
        }
        
        try {
            // Llamar a la API de descarga de PDF
            const formData = collectFormData();
            const apiData = {
                nonce: wscp_pro_ajax.nonce,
                quote_data: JSON.stringify(formData)
            };
            
            // Crear formulario temporal para descarga
            const form = document.createElement('form');
            form.method = 'POST';
            form.action = '/wp-json/wscp/v1/generate-pdf';
            form.target = '_blank';
            
            Object.keys(apiData).forEach(key => {
                const input = document.createElement('input');
                input.type = 'hidden';
                input.name = key;
                input.value = apiData[key];
                form.appendChild(input);
            });
            
            document.body.appendChild(form);
            form.submit();
            document.body.removeChild(form);
            
        } catch (error) {
            console.error('Error descargando PDF:', error);
            showError('Error al descargar el PDF');
        }
    }

    /**
     * Ajustar zoom
     */
    function adjustZoom(delta) {
        currentZoom += delta;
        currentZoom = Math.max(0.5, Math.min(2, currentZoom)); // Limitar entre 0.5x y 2x
        
        if (previewIframe) {
            previewIframe.style.transform = `scale(${currentZoom})`;
            previewIframe.style.transformOrigin = 'top left';
        }
    }

    /**
     * Resetear zoom
     */
    function resetZoom() {
        currentZoom = 1;
        if (previewIframe) {
            previewIframe.style.transform = 'scale(1)';
        }
    }

    /**
     * Inicializar cuando el DOM esté listo
     */
    function init() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initPreview);
        } else {
            initPreview();
        }
    }

    // Inicializar
    init();

    // Exponer funciones globalmente para uso externo
    window.WSCPPreview = {
        generatePreview,
        printPreview,
        downloadPDF,
        adjustZoom,
        resetZoom
    };

})();