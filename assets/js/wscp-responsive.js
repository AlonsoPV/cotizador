/**
 * WSCP Pro - JavaScript auxiliar para responsividad
 * 📁 Archivo: assets/js/wscp-responsive.js | Versión: 0.1.456
 * Agrega data-labels a las tablas para el modo "stack" en móviles
 */

console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #2563eb;');
console.log('%c📁 WSCP Responsive JS', 'color: #2563eb; font-weight: bold; font-size: 14px;');
console.log('%cArchivo: assets/js/wscp-responsive.js', 'color: #64748b; font-size: 12px;');
console.log('%cVersión: 0.1.456', 'color: #10b981; font-weight: bold; font-size: 12px;');
console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #2563eb;');

(function() {
  'use strict';
  
  /**
   * Agregar data-labels a las celdas de tabla para modo stack
   */
  function addDataLabelsToTables() {
    const tables = document.querySelectorAll('.wscp .wscp-table');
    
    tables.forEach(table => {
      const headers = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
      
      table.querySelectorAll('tbody tr').forEach(tr => {
        [...tr.children].forEach((td, i) => {
          if (!td.hasAttribute('data-label') && headers[i]) {
            td.setAttribute('data-label', headers[i]);
          }
        });
      });
    });
  }
  
  /**
   * Lock/unlock scroll del body cuando modal abre/cierra
   */
  function initModalScrollLock() {
    const modals = document.querySelectorAll('.wscp .wscp-modal');
    let scrollY = 0;
    
    modals.forEach(modal => {
      const observer = new MutationObserver(mutations => {
        mutations.forEach(mutation => {
          if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
            if (modal.classList.contains('is-open')) {
              // Modal abierto - lock scroll
              scrollY = window.scrollY;
              document.body.style.position = 'fixed';
              document.body.style.top = `-${scrollY}px`;
              document.body.style.width = '100%';
            } else {
              // Modal cerrado - unlock scroll
              document.body.style.position = '';
              document.body.style.top = '';
              document.body.style.width = '';
              window.scrollTo(0, scrollY);
            }
          }
        });
      });
      
      observer.observe(modal, { attributes: true, attributeFilter: ['class'] });
    });
  }
  
  /**
   * Inicializar funcionalidades responsivas
   */
  function init() {
    // Agregar data-labels a tablas existentes
    addDataLabelsToTables();
    
    // Observar nuevas tablas que se agreguen dinámicamente
    const observer = new MutationObserver(mutations => {
      mutations.forEach(mutation => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.classList && node.classList.contains('wscp-table')) {
                addDataLabelsToTables();
              } else if (node.querySelector && node.querySelector('.wscp-table')) {
                addDataLabelsToTables();
              }
            }
          });
        }
      });
    });
    
    // Observar cambios en el contenedor principal
    const wscpContainer = document.querySelector('.wscp');
    if (wscpContainer) {
      observer.observe(wscpContainer, { childList: true, subtree: true });
    }
    
    // Inicializar lock de scroll para modales
    initModalScrollLock();
  }
  
  // Inicializar cuando el DOM esté listo
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  
})();

/**
 * Forzar comportamiento móvil correcto (auto-wrap + data-labels)
 */
(function wscpEnsureResponsive(){
  'use strict';
  
  console.log('[WSCP] Ejecutando wscpEnsureResponsive...');
  
  // 1) Envolver cualquier tabla del plugin que no tenga wrapper
  const tables = document.querySelectorAll('.wscp table');
  console.log('[WSCP] Tablas encontradas:', tables.length);
  
  tables.forEach(tbl => {
    if (!tbl.closest('.wscp-table-wrap')) {
      const wrap = document.createElement('div');
      wrap.className = 'wscp-table-wrap';
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
    }
    
    // 2) Asegurar clase stack
    if (!tbl.classList.contains('wscp-table')) {
      tbl.classList.add('wscp-table');
    }
    if (!tbl.classList.contains('wscp-table--stack-sm')) {
      tbl.classList.add('wscp-table--stack-sm');
    }
  });

  // 3) Poner data-labels para el modo stack
  document.querySelectorAll('.wscp .wscp-table').forEach(table => {
    const heads = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
    table.querySelectorAll('tbody tr').forEach(tr => {
      [...tr.children].forEach((td, i) => {
        if (heads[i] && !td.hasAttribute('data-label')) {
          td.setAttribute('data-label', heads[i]);
        }
      });
    });
  });
  
  console.log('[WSCP] Responsive behavior enforced on all tables');
})();

// Ejecutar con jQuery cuando esté listo
if (typeof jQuery !== 'undefined') {
  jQuery(document).ready(function($) {
    console.log('[WSCP] jQuery ready - ejecutando wscpEnsureResponsive...');
    setTimeout(function() {
      wscpEnsureResponsive();
    }, 100);
  });
}

// Ejecutar nuevamente después de que el contenido dinámico se cargue
if (window.addEventListener) {
  window.addEventListener('load', function() {
    setTimeout(function() {
      console.log('[WSCP] Re-ejecutando wscpEnsureResponsive después de load...');
      const tables = document.querySelectorAll('.wscp table');
      console.log('[WSCP] Tablas encontradas en re-ejecución:', tables.length);
      
      tables.forEach(tbl => {
        if (!tbl.closest('.wscp-table-wrap')) {
          const wrap = document.createElement('div');
          wrap.className = 'wscp-table-wrap';
          tbl.parentNode.insertBefore(wrap, tbl);
          wrap.appendChild(tbl);
          console.log('[WSCP] Tabla envuelta:', tbl);
        }
        
        if (!tbl.classList.contains('wscp-table')) {
          tbl.classList.add('wscp-table');
        }
        if (!tbl.classList.contains('wscp-table--stack-sm')) {
          tbl.classList.add('wscp-table--stack-sm');
        }
      });
      
      document.querySelectorAll('.wscp .wscp-table').forEach(table => {
        const heads = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
        table.querySelectorAll('tbody tr').forEach(tr => {
          [...tr.children].forEach((td, i) => {
            if (heads[i] && !td.hasAttribute('data-label')) {
              td.setAttribute('data-label', heads[i]);
            }
          });
        });
      });
      
      console.log('[WSCP] Re-ejecución completada');
    }, 500);
  });
}

// ===== AUTO-STACK Y DATA-LABELS EN TABLAS =====
(function wscpTablesMobile(){
  console.log('[WSCP] Iniciando wscpTablesMobile...');
  
  // Asegura wrapper + clases + data-labels
  document.querySelectorAll('.wscp table').forEach(tbl => {
    // 1) Envolver en .wscp-table-wrap si falta
    if (!tbl.closest('.wscp-table-wrap')) {
      const wrap = document.createElement('div');
      wrap.className = 'wscp-table-wrap';
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
      console.log('[WSCP] Tabla envuelta con .wscp-table-wrap');
    }
    
    // 2) Agregar clases stack
    tbl.classList.add('wscp-table', 'wscp-table--stack-sm');
    
    // 3) Agregar data-labels para modo stack
    const heads = [...tbl.querySelectorAll('thead th')].map(th => th.textContent.trim());
    tbl.querySelectorAll('tbody tr').forEach(tr => {
      [...tr.children].forEach((td, i) => {
        if (heads[i] && !td.hasAttribute('data-label')) {
          td.setAttribute('data-label', heads[i]);
        }
      });
    });
  });
  
  console.log('[WSCP] wscpTablesMobile completado');
})();

// ===== DETECTOR DE OVERFLOW EN 480px (OPCIONAL - DEBUGGING) =====
(function wscpOverflowGuard(){
  const vw = () => Math.max(document.documentElement.clientWidth, window.innerWidth || 0);
  
  const check = () => {
    // Limpiar marcas anteriores
    document.querySelectorAll('.wscp [data-wscp-overflow]').forEach(n => {
      n.removeAttribute('data-wscp-overflow');
      n.style.outline = '';
    });
    
    // Solo chequear en móviles
    if (vw() <= 520) {
      console.log('[WSCP] Verificando overflows en viewport:', vw());
      
      document.querySelectorAll('.wscp *').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width > vw() + 1) {
          el.setAttribute('data-wscp-overflow', '1');
          el.style.outline = '2px solid red';
          console.warn('[WSCP] Overflow detectado en:', el.className, 'width:', r.width);
        }
      });
    }
  };
  
  window.addEventListener('resize', check, {passive: true});
  document.addEventListener('DOMContentLoaded', check);
  setTimeout(check, 300);
  
  console.log('[WSCP] Overflow guard activado');
})();

// ===== ASEGURAR WRAPPERS Y DATA-LABELS PARA TABLAS =====
(function(){
  console.log('[WSCP] Iniciando asegurar wrappers y data-labels...');
  
  // Asegura wrapper y data-labels para tablas existentes
  document.querySelectorAll('.wscp table').forEach(tbl=>{
    if(!tbl.closest('.wscp-table-wrap')){
      const wrap=document.createElement('div');
      wrap.className='wscp-table-wrap';
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
      console.log('[WSCP] Tabla envuelta con .wscp-table-wrap');
    }
    tbl.classList.add('wscp-table','wscp-table--stack-sm');
    const heads=[...tbl.querySelectorAll('thead th')].map(th=>th.textContent.trim());
    tbl.querySelectorAll('tbody tr').forEach(tr=>{
      [...tr.children].forEach((td,i)=>{
        if (heads[i] && !td.hasAttribute('data-label')) td.setAttribute('data-label', heads[i]);
      });
    });
  });
  
  console.log('[WSCP] Wrappers y data-labels asegurados');
})();

// ===== WSCP PRO – Modal helpers (full scroll) =====
function wscpOpenModal(modalEl) {
  if (!modalEl) return;
  document.documentElement.classList.add('wscp-modal-open');
  document.body.classList.add('wscp-modal-open');

  modalEl.classList.add('is-open');

  // Enfocar primer campo si existe
  const firstInput = modalEl.querySelector('.wscp-modal__body input, .wscp-modal__body select, .wscp-modal__body textarea, .wscp-modal__body button');
  if (firstInput) setTimeout(() => firstInput.focus(), 50);

  // Asegurar que el contenedor scrolleable realmente scrollea
  const scrollBody = modalEl.querySelector('.wscp-modal__body');
  if (scrollBody) {
    // Forzar a topo para que el usuario vea el comienzo
    scrollBody.scrollTop = 0;

    // Si el contenido se inyecta dinámicamente, observar y mantener scroll funcional
    const ro = new ResizeObserver(() => {
      // Nada especial que hacer aquí, con flex/min-height:0 ya funciona;
      // mantener por si se requiere lógica futura
    });
    ro.observe(scrollBody);
    modalEl._wscpRO = ro;
  }
  
  console.log('[WSCP] Modal abierto:', modalEl.id || modalEl.className);
}

function wscpCloseModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.remove('is-open');
  if (modalEl._wscpRO) { modalEl._wscpRO.disconnect(); delete modalEl._wscpRO; }
  document.documentElement.classList.remove('wscp-modal-open');
  document.body.classList.remove('wscp-modal-open');
  
  console.log('[WSCP] Modal cerrado:', modalEl.id || modalEl.className);
}

// Exportar globalmente
window.wscpOpenModal = wscpOpenModal;
window.wscpCloseModal = wscpCloseModal;

// Ejemplo de enganche si ya tienes botones con data-attributes
document.addEventListener('click', (e) => {
  const openBtn = e.target.closest('[data-wscp-open-modal]');
  if (openBtn) {
    const sel = openBtn.getAttribute('data-wscp-open-modal');
    const modal = document.querySelector(sel);
    wscpOpenModal(modal);
  }
  const closeBtn = e.target.closest('[data-wscp-close-modal]');
  if (closeBtn) {
    const sel = closeBtn.getAttribute('data-wscp-close-modal');
    const modal = sel ? document.querySelector(sel) : e.target.closest('.wscp-modal');
    wscpCloseModal(modal);
  }
});
