// WS Cotizador Pro - Shortcode Minimal
// Versión simplificada solo para shortcode

// Simular datos de WordPress si no están disponibles
if (typeof window.WSCP === 'undefined') {
  window.WSCP = {
    nonce: 'test-nonce',
    ajax_url: 'admin-ajax.php',
    rest_url: 'wp-json/wscp/v1/',
    is_public: false,
    defaults: {
      currency: 'MXN',
      admin_pct: 15,
      util_pct: 20,
      tax_rate: 16,
      yearly_factor: 12
    }
  };
}

// ===== SISTEMA DE NOTIFICACIONES =====
// Crear contenedor global de notificaciones una sola vez
(function ensureNotifyRoot(){
  if (document.querySelector('.wscp-notify-root')) return;
  const root = document.createElement('div');
  root.className = 'wscp-notify-root';
  root.setAttribute('aria-live','polite');
  root.setAttribute('aria-atomic','true');
  document.body.appendChild(root);
})();

// Utilidades de notificación
function notify(type='info', title='Aviso', msg=''){
  const root = document.querySelector('.wscp-notify-root');
  if(!root){ console[type==='error'?'error':'log'](title, msg); return; }
  const el = document.createElement('div');
  el.className = `wscp-toast wscp-toast--${type}`;
  el.innerHTML = `
    <div>
      <div class="wscp-toast__title">${title}</div>
      ${msg ? `<div class="wscp-toast__msg">${msg}</div>` : ''}
    </div>
    <button class="wscp-toast__close" aria-label="Cerrar notificación">×</button>
  `;
  const close = () => { el.style.opacity='0'; setTimeout(()=>el.remove(),180); };
  el.querySelector('.wscp-toast__close').addEventListener('click', close);
  root.appendChild(el);
  setTimeout(close, type==='error' ? 6000 : 3500);
}

// Funciones de conveniencia
const notifySuccess = (t,m='')=>notify('success',t,m);
const notifyError   = (t,m='')=>notify('error',t,m);
const notifyInfo    = (t,m='')=>notify('info',t,m);

// Hacer disponibles globalmente
window.notifySuccess = notifySuccess;
window.notifyError = notifyError;
window.notifyInfo = notifyInfo;

// ===== SISTEMA DE SCROLL LOCK PARA MODALES =====
let __wscpScrollLock = { y: 0, active: false };

function wscpOpenModal(modalEl) {
    if (!modalEl) return;
    
    // lock body scroll
    if (!__wscpScrollLock.active) {
        __wscpScrollLock.y = window.scrollY || document.documentElement.scrollTop || 0;
        document.body.style.position = 'fixed';
        document.body.style.top = `-${__wscpScrollLock.y}px`;
        document.body.style.left = '0';
        document.body.style.right = '0';
        document.body.style.width = '100%';
        document.body.style.overflow = 'hidden';
        __wscpScrollLock.active = true;
    }
    
    modalEl.classList.remove('is-hidden');
    
    // foco inicial
    const firstFocusable = modalEl.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (firstFocusable) firstFocusable.focus();
}

function wscpCloseModal(modalEl) {
    if (!modalEl) return;
    
    modalEl.classList.add('is-hidden');
    
    // unlock body scroll
    if (__wscpScrollLock.active) {
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.width = '';
        document.body.style.overflow = '';
        window.scrollTo(0, __wscpScrollLock.y || 0);
        __wscpScrollLock.active = false;
    }
}

function wscpBindModal(modalSelector) {
    const modal = document.querySelector(modalSelector);
    if (!modal) return;
    
    modal.addEventListener('click', (e) => {
        if (e.target.classList.contains('wscp-modal__backdrop') || e.target.classList.contains('wscp-pro-modal-overlay')) {
            wscpCloseModal(modal);
        }
    });
    
    const btnClose = modal.querySelector('.wscp-modal__close, .wscp-pro-modal-close');
    if (btnClose) {
        btnClose.addEventListener('click', () => wscpCloseModal(modal));
    }
    
    // Esc para cerrar
    modal.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') wscpCloseModal(modal);
    });
    
    return modal;
}

// Hacer disponibles globalmente
window.wscpOpenModal = wscpOpenModal;
window.wscpCloseModal = wscpCloseModal;
window.wscpBindModal = wscpBindModal;

// Funciones globales para shortcode
window.WSCPApps = window.WSCPApps || {};

// Función de inicialización global para WSCPApps
window.WSCPApps.init = function() {
    console.log('WSCPApps.init: Inicializando todas las instancias...');
    
    // Buscar todos los contenedores de shortcode
    const containers = document.querySelectorAll('.wscp-shortcode-container');
    
    containers.forEach(container => {
        const app = container.querySelector('.wscp-app');
        if (app && app.id && !window.WSCPApps[app.id]) {
            console.log('WSCPApps.init: Inicializando app:', app.id);
            
            // Obtener configuración del contenedor
            const theme = container.dataset.theme || 'modern';
            const currency = container.querySelector('[data-currency]')?.dataset.currency || 'MXN';
            const adminPct = parseFloat(container.querySelector('[data-admin-pct]')?.dataset.adminPct || '15');
            const utilPct = parseFloat(container.querySelector('[data-util-pct]')?.dataset.utilPct || '20');
            const taxRate = parseFloat(container.querySelector('[data-tax-rate]')?.dataset.taxRate || '16');
            const yearlyFactor = parseInt(container.querySelector('[data-yearly-factor]')?.dataset.yearlyFactor || '12');
            
            const config = {
                currency: currency,
                admin_pct: adminPct,
                util_pct: utilPct,
                tax_rate: taxRate,
                yearly_factor: yearlyFactor,
                theme: theme
            };
            
            // Inicializar usando initWSCP
            if (typeof window.initWSCP === 'function') {
                window.initWSCP(app.id, config);
            }
        }
    });
};

// Función global para formatear moneda
window.formatCurrency = function(amount, currency = 'MXN') {
  try {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2
    }).format(amount);
  } catch (e) {
    return (currency + ' ' + (Number(amount || 0).toFixed(2)));
  }
};

// Función global para asignar event listeners
window.assignEventListenersShortcode = function(appId) {
  const app = document.getElementById(appId);
  if (!app) return;
  
  // Limpiar event listeners anteriores para evitar duplicados
  const newApp = app.cloneNode(true);
  app.parentNode.replaceChild(newApp, app);
  const cleanApp = document.getElementById(appId);

  // Delegación de eventos robusta para clicks
  cleanApp.addEventListener('click', (e) => {
    const t = e.target.closest('[data-wscp-click]');
    if (!t) {
      // Debug: verificar si hay elementos con data-wscp-click
      const allClickElements = cleanApp.querySelectorAll('[data-wscp-click]');
      console.log('Elementos con data-wscp-click encontrados:', allClickElements.length);
      return;
    }
    
    const action = t.dataset.wscpClick;
    const inst = window.WSCPApps && window.WSCPApps[appId];
    if (!inst) {
      console.error('Instancia no encontrada para:', appId);
      return;
    }

    console.log('Acción ejecutada:', action, 'en elemento:', t);

    if (action === 'add') {
      console.log('Agregando item en categoría:', t.dataset.category);
      inst.addItem(t.dataset.category);
      // Re-renderizar después de agregar manteniendo la categoría activa
      setTimeout(() => {
        window.renderCalcShortcode(appId, true);
        assignEventListenersShortcode(appId);
        // Restaurar la categoría activa después del renderizado
        const categoryTabs = cleanApp.querySelectorAll('.wscp-category-tab');
        const categories = cleanApp.querySelectorAll('.wscp-category');
        categoryTabs.forEach(tab => tab.classList.remove('is-active'));
        categories.forEach(cat => cat.style.display = 'none');
        
        const activeTab = cleanApp.querySelector(`[data-category="${t.dataset.category}"]`);
        const activeCategory = cleanApp.querySelector(`.wscp-category[data-category="${t.dataset.category}"]`);
        if (activeTab) activeTab.classList.add('is-active');
        if (activeCategory) activeCategory.style.display = 'block';
      }, 100);
    }
    if (action === 'remove') {
      console.log('Eliminando item en categoría:', t.dataset.category, 'índice:', t.dataset.itemIndex);
      const currentCategory = t.dataset.category;
      inst.removeItem(currentCategory, parseInt(t.dataset.itemIndex, 10));
      // Re-renderizar después de eliminar manteniendo la categoría activa
      setTimeout(() => {
        window.renderCalcShortcode(appId, true);
        assignEventListenersShortcode(appId);
        // Restaurar la categoría activa después del renderizado
        const categoryTabs = cleanApp.querySelectorAll('.wscp-category-tab');
        const categories = cleanApp.querySelectorAll('.wscp-category');
        categoryTabs.forEach(tab => tab.classList.remove('is-active'));
        categories.forEach(cat => cat.style.display = 'none');
        
        const activeTab = cleanApp.querySelector(`[data-category="${currentCategory}"]`);
        const activeCategory = cleanApp.querySelector(`.wscp-category[data-category="${currentCategory}"]`);
        if (activeTab) activeTab.classList.add('is-active');
        if (activeCategory) activeCategory.style.display = 'block';
      }, 100);
    }
    if (action === 'save-var') {
      console.log('Guardando variable en categoría:', t.dataset.category, 'índice:', t.dataset.itemId);
      inst.saveAsVariable(t.dataset.category, parseInt(t.dataset.itemId, 10));
      // Re-renderizar después de guardar variable
      setTimeout(() => {
        window.renderCalcShortcode(appId, true);
        assignEventListenersShortcode(appId);
      }, 100);
    }
    if (action === 'use-variable') {
      console.log('Usando variable:', t.dataset.variableId);
      inst.useVariable(t.dataset.variableId);
    }
    if (action === 'delete-variable') inst.deleteVariable(t.dataset.variableId);
    if (action === 'edit-variable') inst.editVariable(t.dataset.variableId);
    if (action === 'save-current-version') inst.saveCurrentVersion();
    if (action === 'load-version') inst.loadVersion(t.dataset.versionId);
    if (action === 'duplicate-version') inst.duplicateVersion(t.dataset.versionId);
    if (action === 'delete-version') inst.deleteVersion(t.dataset.versionId);
    if (action === 'go-results') inst.goToTab('results');
    if (action === 'export-excel') inst.exportToExcel();
  });

  // Event listeners para pestañas
  cleanApp.addEventListener('click', (e) => {
    if (e.target.matches('.nav-tab[data-tab]')) {
      e.preventDefault();
      const tabName = e.target.dataset.tab;
      const inst = window.WSCPApps && window.WSCPApps[appId];
      if (inst) {
        console.log('Cambiando a pestaña:', tabName);
        inst.goToTab(tabName);
      }
    }
  });

  // Event listeners para tabs de categorías
  cleanApp.addEventListener('click', (e) => {
    if (e.target.matches('.wscp-category-tab[data-category]')) {
      e.preventDefault();
      const category = e.target.dataset.category;
      const inst = window.WSCPApps && window.WSCPApps[appId];
      if (inst) {
        // Actualizar tabs activos
        const allCategoryTabs = cleanApp.querySelectorAll('.wscp-category-tab');
        allCategoryTabs.forEach(tab => tab.classList.remove('is-active'));
        e.target.classList.add('is-active');
        
        // Mostrar solo la categoría seleccionada
        const allCategories = cleanApp.querySelectorAll('.wscp-category');
        allCategories.forEach(cat => {
          if (cat.dataset.category === category) {
            cat.style.display = 'block';
          } else {
            cat.style.display = 'none';
          }
        });
      }
    }
  });

  // Delegación de eventos para inputs
  cleanApp.addEventListener('input', (e) => {
    const inst = window.WSCPApps && window.WSCPApps[appId];
    if (!inst) return;

    if (e.target.matches('.js-concept, .js-units, .js-unit-cost')) {
      // Actualizar item específico sin re-renderizar
      const category = e.target.closest('[data-category]')?.dataset.category;
      const tr = e.target.closest('tr');
      const idx = parseInt(tr?.querySelector('[data-wscp-click="remove"]')?.dataset.itemIndex, 10);
      
      if (category !== undefined && !isNaN(idx)) {
        const field = e.target.classList.contains('js-concept') ? 'concept' : 
                     e.target.classList.contains('js-units') ? 'units' : 'unit_cost';
        const value = field === 'concept' ? e.target.value : parseFloat(e.target.value) || 0;
        
        // Actualizar solo el estado sin re-renderizar
        const state = inst.getState();
        if (state.items[category] && state.items[category][idx]) {
          state.items[category][idx][field] = value;
          
          // Actualizar solo el total de esta fila
          const totalCell = tr.querySelector('.js-total');
          if (totalCell && field !== 'concept') {
            const units = field === 'units' ? value : state.items[category][idx].units;
            const unitCost = field === 'unit_cost' ? value : state.items[category][idx].unit_cost;
            const total = (units || 0) * (unitCost || 0);
            totalCell.textContent = window.formatCurrency ? window.formatCurrency(total, state.params.currency) : `$${total.toLocaleString()}`;
          }
        }
      }
    }
  });

  // Delegación de eventos para cambios
  cleanApp.addEventListener('change', (e) => {
    const inst = window.WSCPApps && window.WSCPApps[appId];
    if (!inst) return;

    // Actualizar totales generales cuando termine de editar un item
    if (e.target.matches('.js-concept, .js-units, .js-unit-cost')) {
      inst.updateTotals();
    }

    if (e.target.matches('.js-currency')) {
      const state = inst.getState();
      state.params.currency = e.target.value;
      inst.updateTotals();
    }
    if (e.target.matches('.js-admin-pct')) {
      const state = inst.getState();
      state.params.admin_pct = parseFloat(e.target.value) || 0;
      inst.updateTotals();
    }
    if (e.target.matches('.js-util-pct')) {
      const state = inst.getState();
      state.params.util_pct = parseFloat(e.target.value) || 0;
      inst.updateTotals();
    }
    if (e.target.matches('.js-tax-rate')) {
      const state = inst.getState();
      state.params.tax_rate = parseFloat(e.target.value) || 0;
      inst.updateTotals();
    }
    if (e.target.matches('.js-yearly-factor')) {
      const state = inst.getState();
      state.params.yearly_factor = parseInt(e.target.value, 10) || 12;
      inst.updateTotals();
    }
    if (e.target.matches('.js-payment-term')) {
      inst.setPaymentTerm(e.target.value);
    }
  });
};

// Función simplificada para crear instancias
window.createWscpApp = function(element, config = {}) {
  const appId = element.id;
  
  // Estado encapsulado para esta instancia
  const instanceState = {
    categories: ['direct', 'support', 'admin', 'other'],
    items: {
      direct: [],
      support: [],
      admin: [],
      other: []
    },
    params: {
      admin_pct: config.admin_pct || 15,
      util_pct: config.util_pct || 20,
      tax_rate: config.tax_rate || 16,
      yearly_factor: config.yearly_factor || 12,
      currency: config.currency || 'MXN'
    },
    isPublic: config.is_public || false
  };

  // Agregar algunos items de ejemplo
  instanceState.items.direct.push({ concept: 'Analista', units: 3, unit_cost: 15000 });
  instanceState.items.other.push(
    { concept: 'Gestión de Proyecto', units: 1, unit_cost: 500 },
    { concept: 'Documentación Técnica', units: 1, unit_cost: 250 }
  );

  // Métodos encapsulados para esta instancia
  const instance = {
    getState: () => instanceState,
    
    compute: () => {
      const byCat = {};
      let subtotal = 0;

      for (const cat of instanceState.categories) {
        let st = 0;
        for (const it of instanceState.items[cat]) {
          const units = Number(it.units || 0);
          const unit_cost = Number(it.unit_cost || 0);
          st += (units * unit_cost);
        }
        byCat[cat] = st;
        subtotal += st;
      }

      const admin = subtotal * (Number(instanceState.params.admin_pct) / 100);
      const util = subtotal * (Number(instanceState.params.util_pct) / 100);
      let base = subtotal + admin + util;

      if (instanceState.params.periodicity === 'yearly') {
        base = base * Number(instanceState.params.yearly_factor || 12);
      }

      const tax = base * (Number(instanceState.params.tax_rate) / 100);
      const total = base + tax;

      return {
        byCat,
        subtotal,
        admin,
        util,
        base,
        tax,
        total,
        currency: instanceState.params.currency || 'MXN'
      };
    },

    addItem: (category) => {
      instanceState.items[category].push({ concept: '', units: 1, unit_cost: 0 });
      instance.updateTotals();
    },

    removeItem: (category, itemIndex) => {
      if (instanceState.items[category][itemIndex]) {
        instanceState.items[category].splice(itemIndex, 1);
        instance.updateTotals();
      }
    },

    setParam: (key, value) => {
      if (instanceState.params.hasOwnProperty(key)) {
        instanceState.params[key] = value;
        instance.updateTotals();
      }
    },

    setPaymentTerm: (termId) => {
      instanceState.selectedTermId = Number(termId);
      instance.updateTotals();
    },

    updateTotals: () => {
      const totals = instance.compute();
      // Solo actualizar los totales sin re-renderizar toda la tabla
      const totalsContainer = element.querySelector('.wscp-totals');
      if (totalsContainer) {
        const totalItems = totalsContainer.querySelectorAll('.wscp-total-item');
        if (totalItems.length > 0) {
          const state = instance.getState();
          const currency = state.params.currency;
          
          // Actualizar cada total
          totalItems.forEach(item => {
            const label = item.querySelector('span:first-child');
            const value = item.querySelector('span:last-child');
            
            if (label && value) {
              const labelText = label.textContent.toLowerCase();
              
              if (labelText.includes('subtotal')) {
                value.textContent = window.formatCurrency ? window.formatCurrency(totals.subtotal, currency) : `$${totals.subtotal.toLocaleString()}`;
              } else if (labelText.includes('administración')) {
                // Actualizar tanto el valor como el porcentaje en la etiqueta
                const newLabel = `Administración (${state.params.admin_pct}%):`;
                label.textContent = newLabel;
                value.textContent = window.formatCurrency ? window.formatCurrency(totals.admin, currency) : `$${totals.admin.toLocaleString()}`;
              } else if (labelText.includes('utilidad')) {
                // Actualizar tanto el valor como el porcentaje en la etiqueta
                const newLabel = `Utilidad (${state.params.util_pct}%):`;
                label.textContent = newLabel;
                value.textContent = window.formatCurrency ? window.formatCurrency(totals.util, currency) : `$${totals.util.toLocaleString()}`;
              } else if (labelText.includes('base')) {
                value.textContent = window.formatCurrency ? window.formatCurrency(totals.base, currency) : `$${totals.base.toLocaleString()}`;
              } else if (labelText.includes('iva')) {
                // Actualizar tanto el valor como el porcentaje en la etiqueta
                const newLabel = `IVA (${state.params.tax_rate}%):`;
                label.textContent = newLabel;
                value.textContent = window.formatCurrency ? window.formatCurrency(totals.tax, currency) : `$${totals.tax.toLocaleString()}`;
              } else if (labelText.includes('total')) {
                value.textContent = window.formatCurrency ? window.formatCurrency(totals.total, currency) : `$${totals.total.toLocaleString()}`;
              }
            }
          });
        }
      }
      
      // También actualizar totales en la pestaña de resultados si está visible
      const resultsContainer = element.querySelector('.wscp-results');
      if (resultsContainer) {
        const resultsItems = resultsContainer.querySelectorAll('.wscp-results-item');
        resultsItems.forEach(item => {
          const label = item.querySelector('.wscp-results-item-label');
          const value = item.querySelector('.wscp-results-item-value');
          
          if (label && value) {
            const labelText = label.textContent.toLowerCase();
            
            if (labelText.includes('administración')) {
              // Actualizar tanto el valor como el porcentaje en la etiqueta
              label.textContent = `Administración (${state.params.admin_pct}%)`;
              value.textContent = window.formatCurrency ? window.formatCurrency(totals.admin, currency) : `$${totals.admin.toLocaleString()}`;
            } else if (labelText.includes('utilidad')) {
              // Actualizar tanto el valor como el porcentaje en la etiqueta
              label.textContent = `Utilidad (${state.params.util_pct}%)`;
              value.textContent = window.formatCurrency ? window.formatCurrency(totals.util, currency) : `$${totals.util.toLocaleString()}`;
            } else if (labelText.includes('iva')) {
              // Actualizar tanto el valor como el porcentaje en la etiqueta
              label.textContent = `IVA (${state.params.tax_rate}%)`;
              value.textContent = window.formatCurrency ? window.formatCurrency(totals.tax, currency) : `$${totals.tax.toLocaleString()}`;
            } else if (labelText.includes('subtotal')) {
              value.textContent = window.formatCurrency ? window.formatCurrency(totals.subtotal, currency) : `$${totals.subtotal.toLocaleString()}`;
            } else if (labelText.includes('base')) {
              value.textContent = window.formatCurrency ? window.formatCurrency(totals.base, currency) : `$${totals.base.toLocaleString()}`;
            } else if (labelText.includes('total')) {
              value.textContent = window.formatCurrency ? window.formatCurrency(totals.total, currency) : `$${totals.total.toLocaleString()}`;
            }
          }
        });
      }
      
      console.log('Totales actualizados automáticamente:', totals);
    },

    updateItem: (category, index, field, value) => {
      if (instanceState.items[category] && instanceState.items[category][index]) {
        instanceState.items[category][index][field] = value;
        // No llamar updateTotals aquí para evitar re-renderizado
        // Los totales se actualizarán en el evento 'change'
      }
    },

    render: () => {
      // Solo re-renderizar cuando sea absolutamente necesario
      if (window.renderCalcShortcode) {
        window.renderCalcShortcode(appId, true);
        // Re-asignar event listeners después del renderizado
        setTimeout(() => {
          assignEventListenersShortcode(appId);
        }, 50);
      }
    },

    updatePaymentPreview: () => {
      instance.updateTotals();
    },

    goToTab: (tabName) => {
      instanceState.currentTab = tabName;
      
      // Actualizar pestañas activas
      const allTabs = element.querySelectorAll('.nav-tab');
      allTabs.forEach(tab => tab.classList.remove('is-active', 'nav-tab-active'));
      
      const activeTab = element.querySelector(`[data-tab="${tabName}"]`);
      if (activeTab) {
        activeTab.classList.add('is-active', 'nav-tab-active');
      }
      
      console.log('Navegando a pestaña:', tabName);
      
      // Renderizar contenido según la pestaña
      if (tabName === 'calc') {
        instance.render();
      } else if (tabName === 'results') {
        instance.renderResults();
      } else if (tabName === 'variables') {
        instance.renderVariables();
      } else if (tabName === 'history') {
        instance.renderHistory();
      }
    },

    renderResults: () => {
      const totals = instance.compute();
      const state = instance.getState();
      
      const contentArea = element.querySelector('.wscp-content');
      if (!contentArea) return;

      // Generar resumen detallado por categoría
      let categoryBreakdown = '';
      for (const category of state.categories) {
        const categoryTotal = totals.byCat[category] || 0;
        const items = state.items[category] || [];
        
        categoryBreakdown += `
          <div class="wscp-category-summary">
            <h4>${category.charAt(0).toUpperCase() + category.slice(1)}</h4>
            <div class="wscp-category-total">${formatCurrency(categoryTotal, totals.currency)}</div>
            <div class="wscp-category-items">
              ${items.map(item => `
                <div class="wscp-item-summary">
                  <span class="wscp-item-concept">${item.concept || 'Sin concepto'}</span>
                  <span class="wscp-item-details">
                    ${item.units || 0} × ${formatCurrency(item.unit_cost || 0, totals.currency)} = 
                    ${formatCurrency((item.units || 0) * (item.unit_cost || 0), totals.currency)}
                  </span>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }

      contentArea.innerHTML = `
        <div class="wscp-results">
          <h2 style="margin: 0 0 32px 0; color: var(--wscp-text-primary); font-size: 28px; font-weight: 700; display: flex; align-items: center; gap: 12px;">
            📋 Resumen de la Cotización
          </h2>
          
          <!-- Grid de tarjetas principales -->
          <div class="wscp-results-grid">
            <!-- Tarjeta 1: Desglose por Categoría -->
            <div class="wscp-results-card wscp-breakdown-card">
              <h3>💰 Desglose por Categoría</h3>
              <ul class="wscp-results-list">
                <li class="wscp-results-item">
                  <span class="wscp-results-item-label">Recursos directos</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.byCat.direct || 0, totals.currency)}</span>
                </li>
                <li class="wscp-results-item">
                  <span class="wscp-results-item-label">Recursos de apoyo</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.byCat.support || 0, totals.currency)}</span>
                </li>
                <li class="wscp-results-item">
                  <span class="wscp-results-item-label">Gastos administrativos</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.byCat.admin || 0, totals.currency)}</span>
                </li>
                <li class="wscp-results-item">
                  <span class="wscp-results-item-label">Otros cargos</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.byCat.other || 0, totals.currency)}</span>
                </li>
                <li class="wscp-results-item highlighted">
                  <span class="wscp-results-item-label">Subtotal</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.subtotal, totals.currency)}</span>
                </li>
              </ul>
          </div>
          
            <!-- Tarjeta 2: Totales Detallados -->
            <div class="wscp-results-card wscp-totals-card">
              <h3>📊 Totales Detallados</h3>
              <ul class="wscp-results-list">
                <li class="wscp-results-item">
                  <span class="wscp-results-item-label">Subtotal</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.subtotal, totals.currency)}</span>
                </li>
                <li class="wscp-results-item">
                  <span class="wscp-results-item-label">Gastos administrativos</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.admin, totals.currency)}</span>
                </li>
                <li class="wscp-results-item">
                  <span class="wscp-results-item-label">Utilidad</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.util, totals.currency)}</span>
                </li>
                <li class="wscp-results-item">
                  <span class="wscp-results-item-label">Otros cargos</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.byCat.other || 0, totals.currency)}</span>
                </li>
                <li class="wscp-results-item highlighted">
                  <span class="wscp-results-item-label">Base</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.base, totals.currency)}</span>
                </li>
                <li class="wscp-results-item">
                  <span class="wscp-results-item-label">IVA</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.tax, totals.currency)}</span>
                </li>
                <li class="wscp-results-item highlighted">
                  <span class="wscp-results-item-label">Total c/ IVA</span>
                  <span class="wscp-results-item-value">${formatCurrency(totals.total, totals.currency)}</span>
                </li>
              </ul>
              </div>
              </div>
          
          <!-- Sidebar con gestión de versiones y acciones -->
          <div class="wscp-results-sidebar">
            <!-- Gestión de Versiones -->
            <div class="wscp-version-section wscp-version-management">
              <h3>🔄 Gestión de Versiones</h3>
              <div class="wscp-version-buttons">
                <button type="button" class="wscp-btn wscp-version-btn">
                  <span class="tag">NEW</span>
                  Nueva Versión
                </button>
                <button type="button" class="wscp-btn wscp-version-btn">
                  📄 Duplicar
                </button>
                <button type="button" class="wscp-btn wscp-btn--primary wscp-version-btn">
                  💾 Guardar
                </button>
            </div>
          </div>
          
            <!-- Versiones Disponibles -->
            <div class="wscp-version-section wscp-available-versions">
              <h3>📋 Versiones Disponibles</h3>
              <div class="wscp-version-item active">
                <div class="wscp-version-badge">✓ Activa</div>
                <div class="wscp-version-name">Cotización Principal</div>
                <div class="wscp-version-description">Versión inicial de la cotización</div>
                <div class="wscp-version-date">${new Date().toLocaleDateString()}</div>
            </div>
          </div>
          
          <!-- Acciones -->
            <div class="wscp-version-section wscp-actions-section">
              <h3>🚀 Acciones</h3>
              <div class="wscp-action-buttons">
                <button type="button" class="wscp-btn wscp-action-btn" onclick="window.WSCPApps['${appId}'].goToTab('calc')">
                  ← Volver a Cálculos
                </button>
                <button type="button" class="wscp-btn wscp-btn--primary wscp-action-btn" data-wscp-click="export-excel">
                  📊 Exportar a Excel
                </button>
                <button type="button" class="wscp-btn wscp-btn--secondary wscp-action-btn" onclick="window.WSCPApps['${appId}'].goToTab('variables')">
                  💾 Gestionar Variables
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    },

    exportToExcel: () => {
      // Función de exportación a Excel
      const totals = instance.compute();
      const state = instance.getState();
      
      // Crear contenido HTML para Excel
      let excelContent = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8">
          <meta name="ExcelCreated" content="1">
          <style>
            table { border-collapse: collapse; width: 100%; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; }
            .total-row { background-color: #e6f3ff; font-weight: bold; }
          </style>
        </head>
        <body>
          <h1>Cotización - ${state.quote.name || 'Cotización'}</h1>
          <h2>Resumen de Cálculos</h2>
          <table>
            <tr><th>Concepto</th><th>Valor</th></tr>
            <tr><td>Subtotal</td><td>${formatCurrency(totals.subtotal, totals.currency)}</td></tr>
            <tr><td>Administración (${state.params.admin_pct}%)</td><td>${formatCurrency(totals.admin, totals.currency)}</td></tr>
            <tr><td>Utilidad (${state.params.util_pct}%)</td><td>${formatCurrency(totals.util, totals.currency)}</td></tr>
            <tr><td>Base</td><td>${formatCurrency(totals.base, totals.currency)}</td></tr>
            <tr><td>IVA (${state.params.tax_rate}%)</td><td>${formatCurrency(totals.tax, totals.currency)}</td></tr>
            <tr class="total-row"><td>TOTAL</td><td>${formatCurrency(totals.total, totals.currency)}</td></tr>
          </table>
        </body>
        </html>
      `;
      
      // Crear y descargar archivo
      const blob = new Blob([excelContent], { type: 'application/vnd.ms-excel;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `cotizacion-${new Date().toISOString().split('T')[0]}.xls`;
      link.click();
      
      console.log('Excel exportado exitosamente');
    },

    saveAsVariable: (category, itemIndex) => {
      const state = instance.getState();
      const item = state.items[category][itemIndex];
      
      if (!item || !item.concept) {
        notifyError('Concepto requerido', 'Por favor, ingresa un concepto antes de guardar como variable');
        return;
      }
      
      // Verificar si ya existe una variable con el mismo concepto
      let savedVariables = JSON.parse(localStorage.getItem('wscp-saved-variables') || '[]');
      const existingVariable = savedVariables.find(v => v.concept === item.concept && v.category === category);
      
      if (existingVariable) {
        if (confirm('Ya existe una variable con este concepto. ¿Deseas actualizarla?')) {
          // Actualizar variable existente
          existingVariable.units = item.units;
          existingVariable.unit_cost = item.unit_cost;
          existingVariable.updated_at = new Date().toISOString();
        } else {
          return; // Cancelar si no quiere actualizar
        }
      } else {
        // Crear nueva variable
        const variableName = prompt('Nombre de la variable:', item.concept);
        if (!variableName) return;
        
        const newVariable = {
          id: Date.now(),
          name: variableName,
          category: category,
          concept: item.concept,
          units: item.units,
          unit_cost: item.unit_cost,
          created_at: new Date().toISOString(),
          usage_count: 0
        };
        
        savedVariables.push(newVariable);
      }
      
      // Guardar en localStorage
      localStorage.setItem('wscp-saved-variables', JSON.stringify(savedVariables));
      
      notifySuccess('Variable guardada exitosamente');
      console.log('Variable guardada:', existingVariable || newVariable);
    },

    useVariable: (variableId) => {
      const savedVariables = JSON.parse(localStorage.getItem('wscp-saved-variables') || '[]');
      const variable = savedVariables.find(v => v.id == variableId);
      
      if (!variable) {
        notifyError('Variable no encontrada');
        return;
      }
      
      // Agregar variable a la categoría correspondiente
      const state = instance.getState();
      state.items[variable.category].push({
        concept: variable.concept,
        units: variable.units,
        unit_cost: variable.unit_cost
      });
      
      // Incrementar contador de uso
      variable.usage_count = (variable.usage_count || 0) + 1;
      localStorage.setItem('wscp-saved-variables', JSON.stringify(savedVariables));
      
      // Re-renderizar para mostrar el nuevo item
      window.renderCalcShortcode(appId, true);
      setTimeout(() => {
        assignEventListenersShortcode(appId);
        // Mostrar la categoría donde se agregó la variable
        const categoryTabs = element.querySelectorAll('.wscp-category-tab');
        const categories = element.querySelectorAll('.wscp-category');
        categoryTabs.forEach(tab => tab.classList.remove('is-active'));
        categories.forEach(cat => cat.style.display = 'none');
        
        const activeTab = element.querySelector(`[data-category="${variable.category}"]`);
        const activeCategory = element.querySelector(`.wscp-category[data-category="${variable.category}"]`);
        if (activeTab) activeTab.classList.add('is-active');
        if (activeCategory) activeCategory.style.display = 'block';
      }, 100);
      
      notifySuccess(`Variable "${variable.name}" agregada exitosamente`);
      console.log('Variable usada:', variable);
    },

    render: () => {
      window.renderCalcShortcode(appId, true);
    },

    renderVariables: () => {
      const state = instance.getState();
      const savedVariables = JSON.parse(localStorage.getItem('wscp-saved-variables') || '[]');
      
      const contentArea = element.querySelector('.wscp-content');
      if (!contentArea) return;

      contentArea.innerHTML = `
        <div class="wscp-variables">
          <h3>Gestión de Variables</h3>
          
          <!-- Formulario para crear nueva variable -->
          <div class="wscp-create-variable">
            <h4>Crear Nueva Variable</h4>
            <form class="wscp-variable-form" onsubmit="window.WSCPApps['${appId}'].createVariable(event)">
              <div class="wscp-form wscp-form--2">
                <div class="wscp-field">
                  <label>Nombre de la Variable:</label>
                  <input type="text" id="var-name" placeholder="Ej: Servicio de Consultoría" required>
                </div>
                <div class="wscp-field">
                  <label>Categoría:</label>
                  <select id="var-category" required>
                    <option value="direct">Recursos Directos</option>
                    <option value="support">Recursos de Apoyo</option>
                    <option value="admin">Gastos Administrativos</option>
                    <option value="other">Otros Cargos</option>
                  </select>
                </div>
              </div>
              <div class="wscp-form wscp-form--2">
                <div class="wscp-field">
                  <label>Concepto:</label>
                  <input type="text" id="var-concept" placeholder="Descripción del concepto" required>
                </div>
                <div class="wscp-field">
                  <label>Unidades:</label>
                  <input type="number" id="var-units" placeholder="1" min="0" step="0.01" required>
                </div>
                <div class="wscp-field">
                  <label>Costo Unitario:</label>
                  <input type="number" id="var-unit-cost" placeholder="0.00" min="0" step="0.01" required>
                </div>
              </div>
              <div class="wscp-form-actions">
                <button type="submit" class="wscp-btn wscp-btn-primary">Crear Variable</button>
                <button type="button" class="wscp-btn wscp-btn-secondary" onclick="window.WSCPApps['${appId}'].clearVariableForm()">Limpiar</button>
              </div>
            </form>
          </div>
          
          <!-- Lista de variables guardadas -->
          <div class="wscp-saved-variables">
            <h4>Variables Guardadas (${savedVariables.length})</h4>
            <div class="wscp-variables-list">
              ${savedVariables.length === 0 ? 
                '<div class="wscp-no-variables"><p>No hay variables guardadas. Crea tu primera variable usando el formulario de arriba.</p></div>' :
                savedVariables.map(variable => `
                  <div class="wscp-variable-item">
                    <div class="wscp-variable-info">
                      <h5>${variable.name}</h5>
                      <div class="wscp-variable-details">
                        <p><strong>Categoría:</strong> ${variable.category}</p>
                        <p><strong>Concepto:</strong> ${variable.concept}</p>
                        <p><strong>Unidades:</strong> ${variable.units}</p>
                        <p><strong>Costo Unitario:</strong> ${formatCurrency(variable.unit_cost, state.params.currency)}</p>
                        <p><strong>Total:</strong> ${formatCurrency(variable.units * variable.unit_cost, state.params.currency)}</p>
                        <p><strong>Usos:</strong> ${variable.usage_count || 0}</p>
                        <p><strong>Creada:</strong> ${new Date(variable.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div class="wscp-variable-actions">
                      <button class="wscp-btn wscp-btn-primary" data-wscp-click="use-variable" data-variable-id="${variable.id}">Usar</button>
                      <button class="wscp-btn wscp-btn-secondary" data-wscp-click="edit-variable" data-variable-id="${variable.id}">Editar</button>
                      <button class="wscp-btn wscp-btn-danger" data-wscp-click="delete-variable" data-variable-id="${variable.id}">Eliminar</button>
                    </div>
                  </div>
                `).join('')
              }
            </div>
          </div>
        </div>
      `;
    },

    renderHistory: () => {
      const state = instance.getState();
      const savedVersions = JSON.parse(localStorage.getItem('wscp-versions') || '[]');
      
      const contentArea = element.querySelector('.wscp-content');
      if (!contentArea) return;

      // Generar lista de versiones guardadas
      let versionsList = '';
      if (savedVersions.length > 0) {
        versionsList = savedVersions.map(version => `
          <div class="wscp-history-item">
            <div class="wscp-version-header">
              <h4>${version.name}</h4>
              <span class="wscp-version-date">${new Date(version.created_at).toLocaleString()}</span>
            </div>
            <div class="wscp-version-info">
              <p><strong>ID:</strong> ${version.id}</p>
              <p><strong>Items:</strong> ${Object.values(version.data.items).flat().length}</p>
              <p><strong>Moneda:</strong> ${version.data.params.currency}</p>
              <p><strong>Total:</strong> ${formatCurrency(version.data.params.currency === 'USD' ? 0 : 0, version.data.params.currency)}</p>
            </div>
            <div class="wscp-version-actions">
              <button class="wscp-btn wscp-btn-primary" data-wscp-click="load-version" data-version-id="${version.id}">Cargar</button>
              <button class="wscp-btn wscp-btn-secondary" data-wscp-click="duplicate-version" data-version-id="${version.id}">Duplicar</button>
              <button class="wscp-btn wscp-btn-danger" data-wscp-click="delete-version" data-version-id="${version.id}">Eliminar</button>
            </div>
          </div>
        `).join('');
      }

      contentArea.innerHTML = `
        <div class="wscp-history">
          <h3>Gestión de Versiones</h3>
          
          <!-- Formulario para crear nueva versión -->
          <div class="wscp-create-version">
            <h4>Crear Nueva Versión</h4>
            <form class="wscp-version-form" onsubmit="window.WSCPApps['${appId}'].createVersion(event)">
              <div class="wscp-form wscp-form--2">
                <div class="wscp-field">
                  <label>Nombre de la Versión:</label>
                  <input type="text" id="version-name" placeholder="Ej: Versión 1.0 - Proyecto Inicial" required>
                </div>
                <div class="wscp-field">
                  <label>Descripción:</label>
                  <input type="text" id="version-description" placeholder="Descripción opcional de la versión">
                </div>
              </div>
              <div class="wscp-form-actions">
                <button type="submit" class="wscp-btn wscp-btn-primary">Crear Versión</button>
                <button type="button" class="wscp-btn wscp-btn-secondary" onclick="window.WSCPApps['${appId}'].clearVersionForm()">Limpiar</button>
              </div>
            </form>
          </div>
          
          <!-- Versión actual -->
          <div class="wscp-current-version">
            <h4>Versión Actual</h4>
            <div class="wscp-current-version-info">
              <p><strong>Fecha:</strong> ${new Date().toLocaleString()}</p>
              <p><strong>Estado:</strong> Activa</p>
              <p><strong>Items:</strong> ${Object.values(state.items).flat().length}</p>
              <p><strong>Moneda:</strong> ${state.params.currency}</p>
            </div>
            <div class="wscp-current-version-actions">
              <button class="wscp-btn wscp-btn-primary" data-wscp-click="save-current-version">Guardar Versión Actual</button>
              <button class="wscp-btn wscp-btn-secondary" onclick="window.WSCPApps['${appId}'].exportToExcel()">Exportar Excel</button>
            </div>
          </div>
          
          <!-- Lista de versiones guardadas -->
          <div class="wscp-saved-versions">
            <h4>Versiones Guardadas (${savedVersions.length})</h4>
            <div class="wscp-history-list">
              ${savedVersions.length === 0 ? 
                '<div class="wscp-no-versions"><p>No hay versiones guardadas. Crea tu primera versión usando el formulario de arriba.</p></div>' :
                versionsList
              }
            </div>
          </div>
        </div>
      `;
    },

    deleteVariable: (variableId) => {
      if (!confirm('¿Estás seguro de que quieres eliminar esta variable?')) return;
      
      let savedVariables = JSON.parse(localStorage.getItem('wscp-saved-variables') || '[]');
      savedVariables = savedVariables.filter(v => v.id != variableId);
      localStorage.setItem('wscp-saved-variables', JSON.stringify(savedVariables));
      
      notifySuccess('Variable eliminada exitosamente');
      instance.renderVariables();
    },

    saveVersion: () => {
      const state = instance.getState();
      const versionName = prompt('Nombre de la versión:', `Versión ${new Date().toLocaleDateString()}`);
      if (!versionName) return;
      
      const version = {
        id: Date.now(),
        name: versionName,
        data: JSON.parse(JSON.stringify(state)),
        created_at: new Date().toISOString()
      };
      
      let versions = JSON.parse(localStorage.getItem('wscp-versions') || '[]');
      versions.push(version);
      localStorage.setItem('wscp-versions', JSON.stringify(versions));
      
      notifySuccess('Versión guardada exitosamente');
      instance.renderHistory();
    },

    createVariable: (event) => {
      event.preventDefault();
      
      const name = document.getElementById('var-name').value;
      const category = document.getElementById('var-category').value;
      const concept = document.getElementById('var-concept').value;
      const units = parseFloat(document.getElementById('var-units').value) || 0;
      const unit_cost = parseFloat(document.getElementById('var-unit-cost').value) || 0;
      
      if (!name || !concept) {
        notifyError('Campos requeridos', 'Por favor, completa todos los campos requeridos');
        return;
      }
      
      const newVariable = {
        id: Date.now(),
        name: name,
        category: category,
        concept: concept,
        units: units,
        unit_cost: unit_cost,
        created_at: new Date().toISOString(),
        usage_count: 0
      };
      
      // Guardar en localStorage
      let savedVariables = JSON.parse(localStorage.getItem('wscp-saved-variables') || '[]');
      savedVariables.push(newVariable);
      localStorage.setItem('wscp-saved-variables', JSON.stringify(savedVariables));
      
      // Limpiar formulario
      instance.clearVariableForm();
      
      // Actualizar UI
      instance.renderVariables();
      
      notifySuccess('Variable creada exitosamente');
      console.log('Variable creada:', newVariable);
    },

    clearVariableForm: () => {
      document.getElementById('var-name').value = '';
      document.getElementById('var-category').value = 'direct';
      document.getElementById('var-concept').value = '';
      document.getElementById('var-units').value = '';
      document.getElementById('var-unit-cost').value = '';
    },

    editVariable: (variableId) => {
      const savedVariables = JSON.parse(localStorage.getItem('wscp-saved-variables') || '[]');
      const variable = savedVariables.find(v => v.id == variableId);
      
      if (!variable) {
        notifyError('Variable no encontrada');
        return;
      }
      
      // Llenar formulario con datos existentes
      document.getElementById('var-name').value = variable.name;
      document.getElementById('var-category').value = variable.category;
      document.getElementById('var-concept').value = variable.concept;
      document.getElementById('var-units').value = variable.units;
      document.getElementById('var-unit-cost').value = variable.unit_cost;
      
      // Cambiar el botón de crear por actualizar
      const submitBtn = document.querySelector('.wscp-variable-form button[type="submit"]');
      submitBtn.textContent = 'Actualizar Variable';
      submitBtn.onclick = (e) => {
        e.preventDefault();
        instance.updateVariable(variableId);
      };
      
      // Agregar botón de cancelar
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'wscp-btn wscp-btn-secondary';
      cancelBtn.textContent = 'Cancelar';
      cancelBtn.onclick = () => {
        instance.clearVariableForm();
        submitBtn.textContent = 'Crear Variable';
        submitBtn.onclick = null;
        cancelBtn.remove();
      };
      
      document.querySelector('.wscp-form-actions').appendChild(cancelBtn);
    },

    updateVariable: (variableId) => {
      const name = document.getElementById('var-name').value;
      const category = document.getElementById('var-category').value;
      const concept = document.getElementById('var-concept').value;
      const units = parseFloat(document.getElementById('var-units').value) || 0;
      const unit_cost = parseFloat(document.getElementById('var-unit-cost').value) || 0;
      
      if (!name || !concept) {
        notifyError('Campos requeridos', 'Por favor, completa todos los campos requeridos');
        return;
      }
      
      let savedVariables = JSON.parse(localStorage.getItem('wscp-saved-variables') || '[]');
      const variableIndex = savedVariables.findIndex(v => v.id == variableId);
      
      if (variableIndex === -1) {
        notifyError('Variable no encontrada');
        return;
      }
      
      // Actualizar variable
      savedVariables[variableIndex] = {
        ...savedVariables[variableIndex],
        name: name,
        category: category,
        concept: concept,
        units: units,
        unit_cost: unit_cost,
        updated_at: new Date().toISOString()
      };
      
      localStorage.setItem('wscp-saved-variables', JSON.stringify(savedVariables));
      
      // Limpiar formulario y restaurar botón
      instance.clearVariableForm();
      const submitBtn = document.querySelector('.wscp-variable-form button[type="submit"]');
      submitBtn.textContent = 'Crear Variable';
      submitBtn.onclick = null;
      
      // Remover botón de cancelar si existe
      const cancelBtn = document.querySelector('.wscp-form-actions button:last-child');
      if (cancelBtn && cancelBtn.textContent === 'Cancelar') {
        cancelBtn.remove();
      }
      
      // Actualizar UI
      instance.renderVariables();
      
      notifySuccess('Variable actualizada exitosamente');
    },

    createVersion: (event) => {
      event.preventDefault();
      
      const name = document.getElementById('version-name').value;
      const description = document.getElementById('version-description').value;
      
      if (!name) {
        notifyError('Nombre requerido', 'Por favor, ingresa un nombre para la versión');
        return;
      }
      
      const state = instance.getState();
      const version = {
        id: Date.now(),
        name: name,
        description: description || '',
        data: JSON.parse(JSON.stringify(state)),
        created_at: new Date().toISOString(),
        usage_count: 0
      };
      
      // Guardar en localStorage
      let savedVersions = JSON.parse(localStorage.getItem('wscp-versions') || '[]');
      savedVersions.push(version);
      localStorage.setItem('wscp-versions', JSON.stringify(savedVersions));
      
      // Limpiar formulario
      instance.clearVersionForm();
      
      // Actualizar UI
      instance.renderHistory();
      
      notifySuccess('Versión creada exitosamente');
      console.log('Versión creada:', version);
    },

    clearVersionForm: () => {
      document.getElementById('version-name').value = '';
      document.getElementById('version-description').value = '';
    },

    saveCurrentVersion: () => {
      const versionName = prompt('Nombre de la versión:', `Versión ${new Date().toLocaleDateString()}`);
      if (!versionName) return;
      
      const state = instance.getState();
      const version = {
        id: Date.now(),
        name: versionName,
        description: 'Versión guardada desde la versión actual',
        data: JSON.parse(JSON.stringify(state)),
        created_at: new Date().toISOString(),
        usage_count: 0
      };
      
      let savedVersions = JSON.parse(localStorage.getItem('wscp-versions') || '[]');
      savedVersions.push(version);
      localStorage.setItem('wscp-versions', JSON.stringify(savedVersions));
      
      // Actualizar UI
      instance.renderHistory();
      
      notifySuccess('Versión actual guardada exitosamente');
    },

    loadVersion: (versionId) => {
      const savedVersions = JSON.parse(localStorage.getItem('wscp-versions') || '[]');
      const version = savedVersions.find(v => v.id == versionId);
      
      if (!version) {
        notifyError('Versión no encontrada');
        return;
      }
      
      if (!confirm(`¿Estás seguro de que quieres cargar la versión "${version.name}"? Esto reemplazará los datos actuales.`)) {
        return;
      }
      
      // Cargar datos de la versión
      const state = instance.getState();
      state.items = JSON.parse(JSON.stringify(version.data.items));
      state.params = JSON.parse(JSON.stringify(version.data.params));
      state.quote = JSON.parse(JSON.stringify(version.data.quote || {}));
      
      // Incrementar contador de uso
      version.usage_count = (version.usage_count || 0) + 1;
      localStorage.setItem('wscp-versions', JSON.stringify(savedVersions));
      
      // Actualizar UI
      instance.updateTotals();
      instance.goToTab('calc');
      
      notifySuccess(`Versión "${version.name}" cargada exitosamente`);
      console.log('Versión cargada:', version);
    },

    duplicateVersion: (versionId) => {
      const savedVersions = JSON.parse(localStorage.getItem('wscp-versions') || '[]');
      const version = savedVersions.find(v => v.id == versionId);
      
      if (!version) {
        notifyError('Versión no encontrada');
        return;
      }
      
      const newName = prompt('Nombre para la versión duplicada:', `${version.name} - Copia`);
      if (!newName) return;
      
      const duplicatedVersion = {
        id: Date.now(),
        name: newName,
        description: `Copia de: ${version.name}`,
        data: JSON.parse(JSON.stringify(version.data)),
        created_at: new Date().toISOString(),
        usage_count: 0
      };
      
      savedVersions.push(duplicatedVersion);
      localStorage.setItem('wscp-versions', JSON.stringify(savedVersions));
      
      // Actualizar UI
      instance.renderHistory();
      
      notifySuccess('Versión duplicada exitosamente');
      console.log('Versión duplicada:', duplicatedVersion);
    },

    deleteVersion: (versionId) => {
      if (!confirm('¿Estás seguro de que quieres eliminar esta versión?')) return;
      
      let savedVersions = JSON.parse(localStorage.getItem('wscp-versions') || '[]');
      savedVersions = savedVersions.filter(v => v.id != versionId);
      localStorage.setItem('wscp-versions', JSON.stringify(savedVersions));
      
      // Actualizar UI
      instance.renderHistory();
      
      notifySuccess('Versión eliminada exitosamente');
    }
  };

  return instance;
};

// Función global para renderizar cálculos
window.renderCalcShortcode = function(appId, force = false) {
  const instance = window.WSCPApps && window.WSCPApps[appId];
  if (!instance) {
    console.error('Instancia no encontrada para appId:', appId);
    return;
  }
  
  const totals = instance.compute();
  const host = document.getElementById(appId);
  if (!host) return;

  // Solo renderizar el contenido de la pestaña de cálculos, no las pestañas
  const contentArea = host.querySelector('.wscp-content');
  if (!contentArea) return;
  
  console.log('Renderizando pestaña de cálculos para:', appId);

  contentArea.innerHTML = `
    <div class="wscp-calc">
      <!-- 1. CATEGORÍAS CON TABS Y ELEMENTOS -->
      <div class="wscp-calc-main">
        <div class="wscp-category-tabs">
          <button class="wscp-category-tab is-active" data-category="direct">Recursos directos</button>
          <button class="wscp-category-tab" data-category="support">Recursos de apoyo</button>
          <button class="wscp-category-tab" data-category="admin">Gastos administrativos</button>
          <button class="wscp-category-tab" data-category="other">Otros cargos</button>
      </div>
      
        <div class="wscp-categories">
        <div class="wscp-category" data-category="direct" style="display: block;">
          <h3>Recursos directos</h3>
          <div class="wscp-table-wrap">
            <table class="wscp-table wscp-table--stack-sm wscp-items-table">
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Unidades</th>
                <th>Costo Unitario</th>
                <th>Total</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${instance.getState().items.direct.map((item, idx) => `
                <tr>
                  <td><input type="text" class="js-concept" value="${item.concept || ''}" placeholder="Concepto"></td>
                  <td><input type="number" class="js-units" value="${item.units || 1}" min="0"></td>
                  <td><input type="number" class="js-unit-cost" value="${item.unit_cost || 0}" min="0" step="0.01"></td>
                  <td class="js-total">${formatCurrency((item.units || 1) * (item.unit_cost || 0), totals.currency)}</td>
                  <td>
                    <button class="wscp-btn wscp-btn-danger" data-wscp-click="remove" data-category="direct" data-item-index="${idx}">Eliminar</button>
                    <button class="wscp-btn wscp-btn-secondary" data-wscp-click="save-var" data-category="direct" data-item-id="${idx}">Guardar Variable</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
            </table>
          </div>
          <button class="wscp-btn wscp-btn-primary" data-wscp-click="add" data-category="direct">+ Agregar Item</button>
        </div>
        
        <div class="wscp-category" data-category="support" style="display: none;">
          <h3>Recursos de apoyo</h3>
          <div class="wscp-table-wrap">
            <table class="wscp-table wscp-table--stack-sm wscp-items-table">
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Unidades</th>
                <th>Costo Unitario</th>
                <th>Total</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${instance.getState().items.support.map((item, idx) => `
                <tr>
                  <td><input type="text" class="js-concept" value="${item.concept || ''}" placeholder="Concepto"></td>
                  <td><input type="number" class="js-units" value="${item.units || 1}" min="0"></td>
                  <td><input type="number" class="js-unit-cost" value="${item.unit_cost || 0}" min="0" step="0.01"></td>
                  <td class="js-total">${formatCurrency((item.units || 1) * (item.unit_cost || 0), totals.currency)}</td>
                  <td>
                    <button class="wscp-btn wscp-btn-danger" data-wscp-click="remove" data-category="support" data-item-index="${idx}">Eliminar</button>
                    <button class="wscp-btn wscp-btn-secondary" data-wscp-click="save-var" data-category="support" data-item-id="${idx}">Guardar Variable</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
            </table>
          </div>
          <button class="wscp-btn wscp-btn-primary" data-wscp-click="add" data-category="support">+ Agregar Item</button>
        </div>
        
        <div class="wscp-category" data-category="admin" style="display: none;">
          <h3>Gastos administrativos</h3>
          <div class="wscp-table-wrap">
            <table class="wscp-table wscp-table--stack-sm wscp-items-table">
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Unidades</th>
                <th>Costo Unitario</th>
                <th>Total</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${instance.getState().items.admin.map((item, idx) => `
                <tr>
                  <td><input type="text" class="js-concept" value="${item.concept || ''}" placeholder="Concepto"></td>
                  <td><input type="number" class="js-units" value="${item.units || 1}" min="0"></td>
                  <td><input type="number" class="js-unit-cost" value="${item.unit_cost || 0}" min="0" step="0.01"></td>
                  <td class="js-total">${formatCurrency((item.units || 1) * (item.unit_cost || 0), totals.currency)}</td>
                  <td>
                    <button class="wscp-btn wscp-btn-danger" data-wscp-click="remove" data-category="admin" data-item-index="${idx}">Eliminar</button>
                    <button class="wscp-btn wscp-btn-secondary" data-wscp-click="save-var" data-category="admin" data-item-id="${idx}">Guardar Variable</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
            </table>
          </div>
          <button class="wscp-btn wscp-btn-primary" data-wscp-click="add" data-category="admin">+ Agregar Item</button>
        </div>
        
        <div class="wscp-category" data-category="other" style="display: none;">
          <h3>Otros cargos</h3>
          <div class="wscp-table-wrap">
            <table class="wscp-table wscp-table--stack-sm wscp-items-table">
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Unidades</th>
                <th>Costo Unitario</th>
                <th>Total</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${instance.getState().items.other.map((item, idx) => `
                <tr>
                  <td><input type="text" class="js-concept" value="${item.concept || ''}" placeholder="Concepto"></td>
                  <td><input type="number" class="js-units" value="${item.units || 1}" min="0"></td>
                  <td><input type="number" class="js-unit-cost" value="${item.unit_cost || 0}" min="0" step="0.01"></td>
                  <td class="js-total">${formatCurrency((item.units || 1) * (item.unit_cost || 0), totals.currency)}</td>
                  <td>
                    <button class="wscp-btn wscp-btn-danger" data-wscp-click="remove" data-category="other" data-item-index="${idx}">Eliminar</button>
                    <button class="wscp-btn wscp-btn-secondary" data-wscp-click="save-var" data-category="other" data-item-id="${idx}">Guardar Variable</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
            </table>
          </div>
          <button class="wscp-btn wscp-btn-primary" data-wscp-click="add" data-category="other">+ Agregar Item</button>
        </div>
        </div>
        
        <!-- 2. VARIABLES GUARDADAS -->
        <div class="wscp-saved-variables">
          <h3>💾 Variables Guardadas para Utilizar</h3>
          <div class="wscp-variable-tags">
            ${(() => {
              const savedVariables = JSON.parse(localStorage.getItem('wscp-saved-variables') || '[]');
              return savedVariables.length === 0 ? 
                '<p class="wscp-variable-description">No hay variables guardadas. Guarda items desde las categorías para reutilizarlos.</p>' :
                savedVariables.map(variable => `
                  <div class="wscp-variable-tag" data-variable-id="${variable.id}">
                    <span class="wscp-variable-name">${variable.name}</span>
                    <span class="wscp-variable-details">${variable.concept} - ${formatCurrency(variable.units * variable.unit_cost, totals.currency)}</span>
                  </div>
                `).join('');
            })()}
          </div>
        </div>
      </div>
      
      <!-- 3. PARÁMETROS Y RESUMEN DE TOTALES -->
      <div class="wscp-calc-sidebar">
        <div class="wscp-params">
          <h3>⚙️ Parámetros</h3>
          <div class="wscp-param-group">
            <label>Moneda:</label>
            <select class="js-currency">
              <option value="MXN" ${totals.currency === 'MXN' ? 'selected' : ''}>MXN</option>
              <option value="USD" ${totals.currency === 'USD' ? 'selected' : ''}>USD</option>
            </select>
          </div>
          <div class="wscp-param-group">
            <label>% Admin:</label>
            <input type="number" class="js-admin-pct" value="${instance.getState().params.admin_pct}" step="0.1">
          </div>
          <div class="wscp-param-group">
            <label>% Utilidad:</label>
            <input type="number" class="js-util-pct" value="${instance.getState().params.util_pct}" step="0.1">
          </div>
          <div class="wscp-param-group">
            <label>% IVA:</label>
            <input type="number" class="js-tax-rate" value="${instance.getState().params.tax_rate}" step="0.1">
        </div>
      </div>
      
      <div class="wscp-totals">
        <h3>Resumen de Cálculos</h3>
        <div class="wscp-totals-grid">
          <div class="wscp-total-item">
            <span>Subtotal:</span>
            <span>${formatCurrency(totals.subtotal, totals.currency)}</span>
          </div>
          <div class="wscp-total-item">
            <span>Administración (${instance.getState().params.admin_pct}%):</span>
            <span>${formatCurrency(totals.admin, totals.currency)}</span>
          </div>
          <div class="wscp-total-item">
            <span>Utilidad (${instance.getState().params.util_pct}%):</span>
            <span>${formatCurrency(totals.util, totals.currency)}</span>
          </div>
          <div class="wscp-total-item">
            <span>Base:</span>
            <span>${formatCurrency(totals.base, totals.currency)}</span>
          </div>
          <div class="wscp-total-item">
            <span>IVA (${instance.getState().params.tax_rate}%):</span>
            <span>${formatCurrency(totals.tax, totals.currency)}</span>
          </div>
          <div class="wscp-total-item wscp-total-final">
            <span>Total:</span>
            <span>${formatCurrency(totals.total, totals.currency)}</span>
          </div>
          </div>
        </div>
      </div>
    </div>
  `;
};

// Función global para renderizar resultados
window.renderResultsShortcode = function(appId) {
  const instance = window.WSCPApps && window.WSCPApps[appId];
  if (!instance) {
    console.error('Instancia no encontrada para appId:', appId);
    return;
  }
  
  console.log('Renderizando pestaña de resultados para:', appId);
  instance.renderResults();
};

// Función global para renderizar variables
window.renderVariablesShortcode = function(appId) {
  const instance = window.WSCPApps && window.WSCPApps[appId];
  if (!instance) {
    console.error('Instancia no encontrada para appId:', appId);
    return;
  }
  
  console.log('Renderizando pestaña de variables para:', appId);
  instance.renderVariables();
};

// Función global para renderizar historial
window.renderHistoryShortcode = function(appId) {
  const instance = window.WSCPApps && window.WSCPApps[appId];
  if (!instance) {
    console.error('Instancia no encontrada para appId:', appId);
    return;
  }
  
  console.log('Renderizando pestaña de historial para:', appId);
  instance.renderHistory();
};

// Función global para inicializar desde shortcode
window.initWSCP = function (appId, config = {}) {
  console.log('Inicializando WS Cotizador Pro desde shortcode:', appId, config);

  const el = document.getElementById(appId);
  if (!el) {
    console.error('Elemento no encontrado:', appId);
    return;
  }

  // Crear instancia encapsulada
  const instance = createWscpApp(el, config);
  window.WSCPApps[appId] = instance;

  // Asegurar que el contenedor principal esté visible
  const container = el.querySelector('.wscp-container');
  if (container) {
    container.style.display = 'block';
  }

  // Renderizar el cotizador completo con el contexto del shortcode
  renderCalcShortcode(appId, true);

  // Ocultar el loading
  const loadingEl = el.querySelector('.wscp-loading');
  if (loadingEl) {
    loadingEl.style.display = 'none';
  }

  // Asegurar que las pestañas funcionen correctamente
  const tabsContainer = el.querySelector('.nav-tab-wrapper.wscp-tabs');
  if (tabsContainer) {
    // Re-asignar event listeners
    assignEventListenersShortcode(appId);
  }
  
  // Asignar event listeners adicionales para funcionalidad completa
  setTimeout(() => {
    assignEventListenersShortcode(appId);
    
    // Asegurar que las pestañas principales estén configuradas correctamente
    const tabsContainer = el.querySelector('.nav-tab-wrapper.wscp-tabs');
    if (tabsContainer) {
      const tabs = tabsContainer.querySelectorAll('.nav-tab');
      tabs.forEach(tab => {
        // Remover listeners existentes
        const newTab = tab.cloneNode(true);
        tab.parentNode.replaceChild(newTab, tab);
        
        // Agregar nuevo listener
        newTab.addEventListener('click', (e) => {
          e.preventDefault();
          const tabName = newTab.dataset.tab;
          console.log('Click en pestaña:', tabName);
          
          if (instance) {
            instance.goToTab(tabName);
          }
        });
      });
    }
  }, 100);

  console.log('WS Cotizador Pro inicializado correctamente');
};

console.log('WS Cotizador Pro - Shortcode Minimal cargado');
