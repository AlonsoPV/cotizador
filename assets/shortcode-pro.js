/**
 * WS Cotizador Pro - JavaScript para Shortcode Público
 * 
 * @package WS_Cotizador_Pro
 * @version 0.2.4
 * 
 * Este archivo contiene la lógica JavaScript completamente aislada para el shortcode público [wscp_pro]
 * - Namespace aislado (WSCPPro)
 * - Sin conflictos con otros scripts
 * - Funcionalidades completas del backend
 * - Manejo de estados y validaciones
 */

(function ($) {
    'use strict';

    // Verificar que jQuery esté disponible
    if (typeof $ === 'undefined' || typeof jQuery === 'undefined') {
        console.error('[WSCP Pro] Error: jQuery no está disponible');
        return;
    }

    // Namespace global aislado
    window.WSCPPro = window.WSCPPro || {
        init: null,
        getApp: null
    };

    // Configuración global
    const CONFIG = {
        version: '0.2.4',
        debug: false
    };

    // Variables globales del plugin
    let wscpProConfig = window.wscpProConfig || {};

    // ===== SISTEMA DE NOTIFICACIONES =====
    // Crear contenedor global de notificaciones una sola vez
    (function ensureNotifyRoot() {
        if (document.querySelector('.wscp-notify-root')) return;
        const root = document.createElement('div');
        root.className = 'wscp-notify-root';
        root.setAttribute('aria-live', 'polite');
        root.setAttribute('aria-atomic', 'true');
        document.body.appendChild(root);
    })();

    // Utilidades de notificación
    function notify(type = 'info', title = 'Aviso', msg = '') {
        const root = document.querySelector('.wscp-notify-root');
        if (!root) { console[type === 'error' ? 'error' : 'log'](title, msg); return; }
        const el = document.createElement('div');
        el.className = `wscp-toast wscp-toast--${type}`;
        el.innerHTML = `
        <div>
          <div class="wscp-toast__title">${title}</div>
          ${msg ? `<div class="wscp-toast__msg">${msg}</div>` : ''}
        </div>
        <button class="wscp-toast__close" aria-label="Cerrar notificación">×</button>
      `;
        const close = () => { el.style.opacity = '0'; setTimeout(() => el.remove(), 180); };
        el.querySelector('.wscp-toast__close').addEventListener('click', close);
        root.appendChild(el);
        setTimeout(close, type === 'error' ? 6000 : 3500);
    }

    // Funciones de conveniencia
    const notifySuccess = (t, m = '') => notify('success', t, m);
    const notifyError = (t, m = '') => notify('error', t, m);
    const notifyInfo = (t, m = '') => notify('info', t, m);

    // Hacer disponibles globalmente
    window.notifySuccess = notifySuccess;
    window.notifyError = notifyError;
    window.notifyInfo = notifyInfo;

    // ===== BODY SCROLL LOCK SEGURO =====
    const WSCP_SCROLL = {
        lock() {
            const sb = window.innerWidth - document.documentElement.clientWidth;
            document.documentElement.style.setProperty('--wscp-sbw', sb + 'px');
            document.body.style.overflow = 'hidden';
            document.body.style.paddingRight = sb ? `var(--wscp-sbw)` : '';
        },
        unlock() {
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            document.documentElement.style.removeProperty('--wscp-sbw');
        }
    };

    // ===== DVH/iOS VISUALVIEWPORT FIX =====
    function wscpSetModalViewportVar() {
        const h = (window.visualViewport ? window.visualViewport.height : window.innerHeight);
        document.documentElement.style.setProperty('--wscp-vvh', h + 'px');
    }
    window.addEventListener('resize', wscpSetModalViewportVar, { passive: true });
    window.addEventListener('orientationchange', wscpSetModalViewportVar, { passive: true });
    wscpSetModalViewportVar();

    // Hacer disponibles globalmente
    window.WSCP_SCROLL = WSCP_SCROLL;
    window.wscpSetModalViewportVar = wscpSetModalViewportVar;

    // ===== SISTEMA DE SCROLL LOCK PARA MODALES =====
    function wscpOpenModal(modalEl) {
        if (!modalEl) return;

        // Lock del body con compensación de scrollbar
        WSCP_SCROLL.lock();

        // Actualizar viewport height para iOS
        wscpSetModalViewportVar();

        // Abrir modal
        modalEl.classList.add('is-open');
        modalEl.classList.remove('is-hidden');

        // Enfocar primer campo si existe
        const firstInput = modalEl.querySelector('.wscp-modal__body input, .wscp-modal__body select, .wscp-modal__body textarea, .wscp-pro-modal-content input, .wscp-pro-modal-content select, .wscp-pro-modal-content textarea');
        if (firstInput) {
            setTimeout(() => firstInput.focus(), 50);
        }

        // Asegurar que el contenedor scrolleable esté en el tope
        const scrollBody = modalEl.querySelector('.wscp-modal__body, .wscp-pro-modal-content');
        if (scrollBody) {
            scrollBody.scrollTop = 0;
        }

        console.log('[WSCP] Modal abierto:', modalEl.id || modalEl.className);
    }

    function wscpCloseModal(modalEl) {
        if (!modalEl) return;

        // Cerrar modal
        modalEl.classList.remove('is-open');
        modalEl.classList.add('is-hidden');

        // Unlock del body
        WSCP_SCROLL.unlock();

        console.log('[WSCP] Modal cerrado:', modalEl.id || modalEl.className);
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

    /**
     * Función para escapar HTML y prevenir XSS
     */
    function escapeHtml(text) {
        if (text == null) return '';
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return String(text).replace(/[&<>"']/g, m => map[m]);
    }

    /**
     * Función de formato de moneda
     */
    function formatCurrency(amount, currency = 'MXN', exchangeRate = 1) {
        try {
            // Si no es MXN, convertir usando el tipo de cambio
            let finalAmount = amount;
            if (currency !== 'MXN' && exchangeRate && exchangeRate > 0) {
                finalAmount = amount * exchangeRate;
            }

            return new Intl.NumberFormat('es-MX', {
                style: 'currency',
                currency: 'MXN',
                minimumFractionDigits: 2
            }).format(finalAmount);
        } catch (e) {
            let finalAmount = amount;
            if (currency !== 'MXN' && exchangeRate && exchangeRate > 0) {
                finalAmount = amount * exchangeRate;
            }
            return `$${parseFloat(finalAmount).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`;
        }
    }

    /**
     * === WSCP · Helpers de categoría ===
     */
    const WSCP_CATEGORY_ICON = {
        direct: '🎯',
        support: '🛠️',
        admin: '📊',
        other: '📦'
    };

    const WSCP_CATEGORY_NAME = {
        direct: 'Directo',
        support: 'Apoyo',
        admin: 'Administrativo',
        other: 'Otros'
    };

    /**
     * Intenta determinar la categoría de una variable.
     * - Usa var.category si existe
     * - Si no, infiere por el contenedor/origen (opcional)
     */
    function getVariableCategory(variable, fallback = 'other') {
        if (variable?.category) return variable.category;
        // Inferir por parentKey si está disponible
        if (variable?.parentKey) {
            const key = String(variable.parentKey).toLowerCase();
            if (['direct', 'support', 'admin', 'other'].includes(key)) {
                return key;
            }
        }
        return fallback;
    }

    /**
     * Devuelve el HTML del chip de categoría
     */
    function renderCategoryChip(categoryRaw) {
        const category = (categoryRaw || 'other').toLowerCase();
        const safe = ['direct', 'support', 'admin', 'other'].includes(category) ? category : 'other';
        const icon = WSCP_CATEGORY_ICON[safe];
        const name = WSCP_CATEGORY_NAME[safe];
        return `<span class="wscp-pro-chip wscp-pro-chip--${safe}" title="Categoría: ${name}">
            <span aria-hidden="true">${icon}</span>
            <span>${name}</span>
        </span>`;
    }

    /**
     * === WSCP · Variables Parámetros ===
     * type: 'percent' | 'fixed'
     * base: sobre qué base se aplica ('subtotal' | 'direct' | 'support' | 'admin' | 'other' | 'preTaxTotal')
     * sign: +1 (suma) | -1 (resta)
     * active: boolean
     * sort: número para ordenar la aplicación
     */
    function newParamVar(partial = {}) {
        return {
            id: Date.now(),
            name: '',
            type: 'percent',
            value: 0,           // % (ej. 15) o monto fijo (ej. 1000)
            base: 'subtotal',
            sign: 1,
            active: true,
            sort: 100,
            ...partial
        };
    }

    function getParamVars() {
        try {
            const stored = localStorage.getItem('wscp_pro_param_vars');
            if (!stored) return [];
            const parsed = JSON.parse(stored);
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            console.error('[WSCP Pro] Error al cargar variables parámetros:', e);
            return [];
        }
    }

    function saveParamVars(arr) {
        try {
            localStorage.setItem('wscp_pro_param_vars', JSON.stringify(arr || []));
        } catch (e) {
            console.error('[WSCP Pro] Error al guardar variables parámetros:', e);
        }
    }

    function addParamVar(pv) {
        const arr = getParamVars();
        arr.push(pv);
        saveParamVars(arr);
        console.log('[WSCP Pro] ➕ Variable parámetro agregada:', pv.name);
    }

    function updateParamVar(id, patch) {
        const arr = getParamVars().map(v => v.id === id ? { ...v, ...patch } : v);
        saveParamVars(arr);
        console.log('[WSCP Pro] ✏️ Variable parámetro actualizada:', id);
    }

    function deleteParamVar(id) {
        const arr = getParamVars().filter(v => v.id !== id);
        saveParamVars(arr);
        console.log('[WSCP Pro] 🗑️ Variable parámetro eliminada:', id);
    }

    /**
     * Renderizar lista de variables parámetros
     */
    function renderParamVars($root) {
        const params = getParamVars().sort((a, b) => (a.sort || 0) - (b.sort || 0));
        
        if (!params.length) {
            $root.html(`
                <div class="wscp-pro-empty-state">
                    <div class="wscp-pro-empty-icon">📊</div>
                    <div class="wscp-pro-empty-title">No hay parámetros</div>
                    <div class="wscp-pro-empty-text">Crea el primero con "Nuevo parámetro".</div>
                </div>
            `);
            return;
        }

        const baseText = {
            subtotal: 'Subtotal',
            direct: 'Directo',
            support: 'Apoyo',
            admin: 'Administrativo',
            other: 'Otros',
            preTaxTotal: 'Total antes de impuesto'
        };

        const html = params.map(p => {
            const tipo = p.type === 'percent' 
                ? `${p.value}%` 
                : formatCurrency(p.value, window.wscp_pro_app?.state?.params?.currency || 'MXN', window.wscp_pro_app?.state?.params?.exchange_rate || 1);
            const signo = p.sign === -1 ? '−' : '+';
            const active = p.active ? 'Activo' : 'Inactivo';
            const activeClass = p.active ? 'wscp-pro-param-active' : 'wscp-pro-param-inactive';

            return `
                <div class="wscp-pro-param-item ${activeClass}" data-id="${p.id}">
                    <div class="wscp-pro-param-info">
                        <strong class="wscp-pro-param-name">${p.name || 'Sin nombre'}</strong>
                        <div class="wscp-pro-param-meta">
                            <span class="wscp-pro-param-badge">${signo} ${tipo}</span>
                            <span>· Base: ${baseText[p.base] || 'Subtotal'}</span>
                            <span>· Orden: ${p.sort}</span>
                            <span>· ${active}</span>
                        </div>
                    </div>
                    <div class="wscp-pro-param-actions">
                        <label style="display:inline-flex;gap:6px;align-items:center;font-size:12px;margin:0;cursor:pointer;">
                            <input type="checkbox" class="wscp-pro-param-toggle" ${p.active ? 'checked' : ''}> Activo
                        </label>
                        <button type="button" class="wscp-pro-btn wscp-pro-btn-info wscp-pro-btn-sm" data-action="edit-param" title="Editar parámetro">✏️</button>
                        <button type="button" class="wscp-pro-btn wscp-pro-btn-danger wscp-pro-btn-sm" data-action="delete-param" title="Eliminar parámetro">🗑️</button>
                    </div>
                </div>
            `;
        }).join('');

        $root.html(html);
        console.log('[WSCP Pro] 📊 Renderizados', params.length, 'parámetros');
    }

    /**
     * Abrir modal de crear/editar parámetro
     */
    function openParamVarModal(editing = null) {
        console.log('[WSCP Pro] 📝 Abriendo modal de parámetro:', editing ? 'Editar' : 'Crear');
        
        const pv = editing ? { ...editing } : newParamVar();

        // Cerrar modal previo si existe
        $('#wscp-pro-param-modal').remove();

        const modalHTML = `
            <div class="wscp-pro-modal-overlay" id="wscp-pro-param-modal" role="dialog" aria-modal="true">
                <div class="wscp-pro-modal" style="max-width:560px;">
                    <div class="wscp-pro-modal-header">
                        <h3 class="wscp-pro-modal-title">${editing ? 'Editar Parámetro' : 'Nuevo Parámetro'}</h3>
                        <button type="button" class="wscp-pro-modal-close" data-action="close" aria-label="Cerrar">&times;</button>
                    </div>
                    <div class="wscp-pro-modal-content">
                        <div class="wscp-pro-form-section">
                            <div class="wscp-pro-form-group">
                                <label for="pv-name" class="wscp-pro-label">Nombre del Parámetro</label>
                                <input id="pv-name" type="text" class="wscp-pro-input" value="${pv.name}" placeholder="Ej: Utilidad del proyecto" required>
                            </div>
                            <div class="wscp-pro-form-row">
                                <div class="wscp-pro-form-group">
                                    <label for="pv-type" class="wscp-pro-label">Tipo</label>
                                    <select id="pv-type" class="wscp-pro-select">
                                        <option value="percent" ${pv.type === 'percent' ? 'selected' : ''}>Porcentaje (%)</option>
                                        <option value="fixed" ${pv.type === 'fixed' ? 'selected' : ''}>Monto fijo</option>
                                    </select>
                                </div>
                                <div class="wscp-pro-form-group">
                                    <label for="pv-value" class="wscp-pro-label">Valor</label>
                                    <input id="pv-value" type="number" step="0.01" class="wscp-pro-input" value="${pv.value}" placeholder="Ej: 15">
                                </div>
                            </div>
                            <div class="wscp-pro-form-row">
                                <div class="wscp-pro-form-group">
                                    <label for="pv-base" class="wscp-pro-label">Aplicar sobre</label>
                                    <select id="pv-base" class="wscp-pro-select">
                                        <option value="subtotal" ${pv.base === 'subtotal' ? 'selected' : ''}>Subtotal</option>
                                        <option value="direct" ${pv.base === 'direct' ? 'selected' : ''}>Directo</option>
                                        <option value="support" ${pv.base === 'support' ? 'selected' : ''}>Apoyo</option>
                                        <option value="admin" ${pv.base === 'admin' ? 'selected' : ''}>Administrativo</option>
                                        <option value="other" ${pv.base === 'other' ? 'selected' : ''}>Otros</option>
                                        <option value="preTaxTotal" ${pv.base === 'preTaxTotal' ? 'selected' : ''}>Total antes de impuesto</option>
                                    </select>
                                </div>
                                <div class="wscp-pro-form-group">
                                    <label for="pv-sign" class="wscp-pro-label">Operación</label>
                                    <select id="pv-sign" class="wscp-pro-select">
                                        <option value="1" ${pv.sign === 1 ? 'selected' : ''}>Sumar (+)</option>
                                        <option value="-1" ${pv.sign === -1 ? 'selected' : ''}>Restar (−)</option>
                                    </select>
                                </div>
                            </div>
                            <div class="wscp-pro-form-row">
                                <div class="wscp-pro-form-group">
                                    <label for="pv-sort" class="wscp-pro-label">Orden de aplicación</label>
                                    <input id="pv-sort" type="number" class="wscp-pro-input" value="${pv.sort}" placeholder="100">
                                    <div class="wscp-pro-input-help">Se aplican de menor a mayor (10, 20, 30...)</div>
                                </div>
                                <div class="wscp-pro-form-group" style="display:flex;align-items:flex-end;padding-bottom:8px;">
                                    <label style="display:flex;gap:8px;align-items:center;margin:0;cursor:pointer;">
                                        <input id="pv-active" type="checkbox" ${pv.active ? 'checked' : ''}> 
                                        <span>Activo</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="wscp-pro-modal-footer">
                        <button type="button" class="wscp-pro-btn wscp-pro-btn-secondary" data-action="close">Cancelar</button>
                        <button type="button" class="wscp-pro-btn wscp-pro-btn-primary" data-action="save">
                            <span class="wscp-pro-btn-icon">💾</span> Guardar
                        </button>
                    </div>
                </div>
            </div>
        `;

        $('body').append(modalHTML);
        const modal = document.getElementById('wscp-pro-param-modal');
        const $modal = $(modal);

        // Abrir modal
        if (typeof wscpOpenModal === 'function') {
            wscpOpenModal(modal);
        } else {
            $modal.addClass('is-open');
        }

        // Autofocus
        setTimeout(() => document.getElementById('pv-name')?.focus(), 100);

        // Event listener: Cerrar
        $modal.on('click', '[data-action="close"], .wscp-pro-modal-close', () => {
            if (typeof wscpCloseModal === 'function') {
                wscpCloseModal(modal);
            } else {
                $modal.removeClass('is-open');
            }
            $modal.remove();
        });

        // Event listener: Guardar
        $modal.on('click', '[data-action="save"]', () => {
            const patch = {
                name: $('#pv-name').val().trim(),
                type: $('#pv-type').val(),
                value: Number($('#pv-value').val() || 0),
                base: $('#pv-base').val(),
                sign: Number($('#pv-sign').val()),
                sort: Number($('#pv-sort').val() || 100),
                active: $('#pv-active').is(':checked')
            };

            // Validación
            if (!patch.name) {
                if (typeof showToast === 'function') {
                    showToast('El nombre es requerido', 'warning');
                } else {
                    alert('Ponle un nombre al parámetro');
                }
                return;
            }

            // Guardar
            if (editing) {
                updateParamVar(editing.id, patch);
                if (typeof showToast === 'function') {
                    showToast('Parámetro actualizado correctamente', 'success');
                }
            } else {
                addParamVar(newParamVar(patch));
                if (typeof showToast === 'function') {
                    showToast('Parámetro creado correctamente', 'success');
                }
            }

            // Re-renderizar lista en pestaña Variables
            renderParamVars($('.wscp-pro-saved-params-container'));

            // Re-renderizar picker en pestaña Cálculos (sección Parámetros)
            if (window.wscp_pro_app) {
                console.log('[WSCP Pro] 🔄 Re-renderizando picker de parámetros en Cálculos...');
                renderParamVarsPicker(window.wscp_pro_app);
            }

            // Recalcular totales si la función está disponible
            if (window.wscp_pro_app && typeof window.wscp_pro_app.refreshTotalsEverywhere === 'function') {
                window.wscp_pro_app.refreshTotalsEverywhere();
            }

            // Cerrar modal
            if (typeof wscpCloseModal === 'function') {
                wscpCloseModal(modal);
            } else {
                $modal.removeClass('is-open');
            }
            $modal.remove();
        });

        // Cerrar al hacer clic en el overlay
        $modal.on('click', (e) => {
            if (e.target === modal) {
                if (typeof wscpCloseModal === 'function') {
                    wscpCloseModal(modal);
                } else {
                    $modal.removeClass('is-open');
                }
                $modal.remove();
            }
        });

        console.log('[WSCP Pro] ✅ Modal de parámetro abierto');
    }

    /**
     * Renderizar picker de Variables Parámetro en sección de Parámetros (tab Cálculos)
     */
    function renderParamVarsPicker(app) {
        const $wrap = $('#wscp-pro-saved-paramvars, .wscp-pro-saved-paramvars-container');
        if (!$wrap.length) {
            console.log('[WSCP Pro] ⚠️ Contenedor de paramvars no encontrado');
            return;
        }
        console.log('[WSCP Pro] ✅ Contenedor encontrado, renderizando picker...');

        const all = getParamVars();

        if (!all.length) {
            $wrap.html(`
                <div class="wscp-pro-empty-state">
                    <div class="wscp-pro-empty-icon">📊</div>
                    <div class="wscp-pro-empty-title">No hay parámetros guardados</div>
                    <div class="wscp-pro-empty-text">Ve a la pestaña "Variables" para crear Variables Parámetro.</div>
                </div>
            `);
            return;
        }

        // IDs activos
        const activeIds = app?.state?.activeParamVarIds || [];
        const isActive = id => activeIds.includes(id);

        // Tags
        const tagType = p => p.type === 'percent'
            ? `<span class="wscp-tag wscp-tag--percent">%</span>`
            : `<span class="wscp-tag wscp-tag--fixed">$</span>`;
        
        const tagBase = p => `<span class="wscp-tag wscp-tag--base">${p.base || 'subtotal'}</span>`;
        
        const tagSign = p => p.sign === -1
            ? `<span class="wscp-tag wscp-tag--sign--neg">−</span>`
            : `<span class="wscp-tag wscp-tag--sign--pos">+</span>`;

        // Pretty value
        const pretty = p => {
            const val = Number(p.value || 0);
            if (p.type === 'percent') {
                return `${p.sign === -1 ? '−' : '+'}${val}%`;
            } else {
                const currency = app?.state?.params?.currency || 'MXN';
                const xr = app?.state?.params?.exchange_rate || 1;
                return `${p.sign === -1 ? '−' : '+'}${formatCurrency(val, currency, xr)}`;
            }
        };

        // Renderizar tarjetas (ordenadas por sort)
        const sorted = all.sort((a, b) => (a.sort || 0) - (b.sort || 0));
        const html = sorted.map(p => {
            const active = isActive(p.id);
            const activeClass = active ? 'wscp-pro-paramvar-active' : '';

            return `
                <article class="wscp-pro-paramvar-card ${activeClass}" 
                         data-paramvar-id="${p.id}" 
                         data-action="toggle-paramvar" 
                         data-active="${active}"
                         style="cursor: pointer;">
                    <div class="wscp-pro-paramvar-header">
                        <div class="wscp-pro-paramvar-title">${escapeHtml(p.name || 'Sin nombre')}</div>
                        <div class="wscp-pro-paramvar-tags">
                            ${tagType(p)}${tagBase(p)}${tagSign(p)}
                        </div>
                    </div>
                    ${p.description ? `<div class="wscp-pro-paramvar-desc">${escapeHtml(p.description)}</div>` : ''}
                    <div class="wscp-pro-paramvar-footer">
                        <div><small>${p.type === 'percent' ? 'Porcentaje' : 'Monto fijo'} · ${pretty(p)}</small></div>
                    </div>
                </article>
            `;
        }).join('');

        $wrap.html(html);
        console.log('[WSCP Pro] 📊 Picker de parámetros renderizado:', sorted.length, 'items');
        console.log('[WSCP Pro] 📝 HTML del primer parámetro:', html.substring(0, 200));
        console.log('[WSCP Pro] 🔍 Cards clickeables con data-action="toggle-paramvar":', $wrap.find('[data-action="toggle-paramvar"]').length);
    }

    /**
     * Función para mostrar toasts
     */
    function showToast(message, type = 'info', duration = 5000) {
        const toast = $(`
            <div class="wscp-pro-toast wscp-pro-toast-${type}">
                <div class="wscp-pro-toast-content">
                    <strong>${type.charAt(0).toUpperCase() + type.slice(1)}:</strong> ${message}
                </div>
                <button class="wscp-pro-toast-close" type="button">×</button>
            </div>
        `);

        $('body').append(toast);

        // Mostrar toast
        setTimeout(() => {
            toast.addClass('wscp-pro-toast-show');
        }, 100);

        // Auto-ocultar
        setTimeout(() => {
            hideToast(toast);
        }, duration);

        // Botón de cerrar
        toast.find('.wscp-pro-toast-close').on('click', () => {
            hideToast(toast);
        });
    }

    /**
     * Ocultar toast
     */
    function hideToast(toast) {
        toast.removeClass('wscp-pro-toast-show');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }

    /**
     * Clase principal del Cotizador Pro
     */
    class WSCPProApp {
        constructor(containerId, config) {
            this.containerId = containerId;
            this.config = { ...wscpProConfig, ...config };
            this.$container = $(`#${containerId}`);
            this.state = {
                currentTab: 'calc',
                items: {
                    direct: [],
                    support: [],
                    admin: [],
                    other: []
                },
                parameters: {
                    // Nombre de la cotización (para exportaciones)
                    quote_name: '',
                    // Datos del cliente y proyecto
                    client: '',
                    email: '',
                    project: '',
                    address: '',
                    notes: '',
                    company_name: 'eMotion Sites',
                    company_email: 'contacto@emotionsites.com',
                    company_phone: '',
                    company_address: 'Calle calle Ciudad de México CDMX 14370',
                    // Datos bancarios
                    bank_name: '',
                    bank_account: '',
                    clabe: '',
                    beneficiary: '',
                    // Datos de firma
                    signature_name: '',
                    signature_role: ''
                },
                params: {
                    currency: this.config.currency || 'MXN',
                    exchange_rate: 1,
                    admin_pct: parseFloat(this.config.admin_pct) || 15,
                    util_pct: parseFloat(this.config.util_pct) || 20,
                    tax_rate: parseFloat(this.config.tax_rate) || 16,
                    yearly_factor: parseFloat(this.config.yearly_factor) || 12,
                    // Indicadores de rentabilidad
                    initial_investment: 0,      // Inversión inicial
                    project_days: 30,           // Días del proyecto
                    total_hours: 40,            // Horas totales del proyecto
                    period_days: 30,            // Días por período para payback
                    // Configuración de imagen/logo para PDF
                    pdf: {
                        image: {
                            dataUrl: '',        // data:image/png;base64,...
                            name: '',           // nombre del archivo
                            mime: ''            // image/png | image/jpeg | image/svg+xml
                        },
                        imagePlacement: {
                            x: 36,              // posición X en mm
                            y: 28,              // posición Y en mm
                            w: 150,             // ancho en px (150px)
                            h: 0                // alto (0 = auto proporcional)
                        }
                    }
                },
                quote: {
                    name: '',
                    description: ''
                },
                paymentConditions: {
                    type: 'lista', // 'lista', 'pronto_pago', 'credito_30', 'credito_60', 'mixto', 'personalizado'
                    discountPercentage: 0, // Para pronto pago
                    chargePercentage: 0, // Para pagos diferidos (30/60 días)
                    creditDays: 30,
                    advancePercentage: 50,
                    remainingDays: 30,
                    customConditions: ''
                },
                versions: {
                    current: null, // ID de la versión actual
                    parentQuote: '', // Nombre de la cotización padre
                    category: '', // Categoría de la cotización
                    list: [] // Lista de todas las versiones
                },
                // Variables Parámetro
                paramVars: [],              // Catálogo de todos los parámetros guardados
                activeParamVarIds: [],      // IDs de los parámetros seleccionados para esta cotización
                defaults: {
                    parentQuote: ''          // Último parentQuote usado
                }
            };

            this.init();
        }

        /**
         * Escapar HTML para prevenir XSS
         */
        escapeHtml(text) {
            return escapeHtml(text);
        }

        /**
         * Inicializar la aplicación
         */
        init() {
            this.log('Inicializando WS Cotizador Pro...');
            this.render();
            this.bindEvents();
            this.initPreviewTab(); // Inicializar eventos de vista previa desde el inicio
            this.hideLoading();

            // Responsive handling - re-render when window is resized
            let resizeTimeout;
            let lastWidth = window.innerWidth;
            window.addEventListener('resize', () => {
                clearTimeout(resizeTimeout);
                resizeTimeout = setTimeout(() => {
                    const currentWidth = window.innerWidth;
                    const wasMobile = lastWidth <= 768;
                    const isMobile = currentWidth <= 768;

                    // Solo re-renderizar si cambiamos entre móvil y desktop
                    if (wasMobile !== isMobile) {
                        const currentTab = this.state.currentTab;
                        this.render();
                        // Restaurar la pestaña activa
                        this.switchTab(currentTab);
                    }

                    lastWidth = currentWidth;
                }, 250);
            });

            this.log('WS Cotizador Pro inicializado correctamente');
        }

        /**
         * Renderizar la interfaz
         */
        render() {
            this.$container.find('.wscp-pro-content').html(this.getMainHTML());
            this.refreshTotalsEverywhere();
            
            // Renderizar picker de variables parámetro si está en la pestaña de cálculos
            if (this.state.currentTab === 'calc' || !this.state.currentTab) {
                setTimeout(() => renderParamVarsPicker(this), 100);
            }
        }

        /**
         * Obtener HTML principal
         */
        getMainHTML() {
            const isMobile = window.innerWidth <= 768;

            if (isMobile) {
                return `
                    <div class="wscp-pro-tabs">
                        <button class="wscp-pro-mobile-menu-toggle" id="wscp-pro-mobile-menu-toggle">
                            <span class="wscp-pro-menu-icon">☰</span>
                            <span class="wscp-pro-menu-text">Menú</span>
                        </button>
                        <div class="wscp-pro-tabs wscp-pro-mobile-hidden" id="wscp-pro-mobile-tabs">
                            <button class="wscp-pro-tab wscp-pro-tab-active" data-tab="calc">
                                🧮 Cálculos
                            </button>
                            <button class="wscp-pro-tab" data-tab="results">
                                📊 Resultados
                            </button>
                            <button class="wscp-pro-tab" data-tab="variables">
                                💾 Variables
                            </button>
                            <button class="wscp-pro-tab" data-tab="params">
                                ⚙️ Parámetros
                            </button>
                            <button class="wscp-pro-tab" data-tab="preview">
                                📄 Vista Previa PDF
                            </button>
                            <button class="wscp-pro-tab" data-tab="history">
                                📚 Historial
                            </button>
                        </div>
                    </div>
                    
                    <div class="wscp-pro-tab-content" id="wscp-pro-tab-calc">
                        ${this.getCalcHTML()}
                    </div>
                    
                    <div class="wscp-pro-tab-content wscp-pro-hidden" id="wscp-pro-tab-results">
                        ${this.getResultsHTML()}
                    </div>
                    
                    <div class="wscp-pro-tab-content wscp-pro-hidden" id="wscp-pro-tab-variables">
                        ${this.getVariablesHTML()}
                    </div>
                    
                    <div class="wscp-pro-tab-content wscp-pro-hidden" id="wscp-pro-tab-params">
                        ${this.getParamsHTML()}
                    </div>
                    
                    <div class="wscp-pro-tab-content wscp-pro-hidden" id="wscp-pro-tab-preview">
                        ${this.getPreviewHTML()}
                    </div>
                    
                    <div class="wscp-pro-tab-content wscp-pro-hidden" id="wscp-pro-tab-history">
                        ${this.getHistoryHTML()}
                    </div>
                `;
            } else {
                return `
                    <div class="wscp-pro-tabs">
                        <button class="wscp-pro-tab wscp-pro-tab-active" data-tab="calc">
                            🧮 Cálculos
                    </button>
                    <button class="wscp-pro-tab" data-tab="results">
                        📊 Resultados
                    </button>
                    <button class="wscp-pro-tab" data-tab="variables">
                        💾 Variables
                    </button>
                        <button class="wscp-pro-tab" data-tab="params">
                            ⚙️ Parámetros
                    </button>
                    <button class="wscp-pro-tab" data-tab="preview">
                        📄 Vista Previa PDF
                    </button>
                        <button class="wscp-pro-tab" data-tab="history">
                            📚 Historial
                        </button>
                </div>
                
                <div class="wscp-pro-tab-content" id="wscp-pro-tab-calc">
                    ${this.getCalcHTML()}
                </div>
                    
                    <div class="wscp-pro-tab-content wscp-pro-hidden" id="wscp-pro-tab-results">
                        ${this.getResultsHTML()}
                    </div>
                    
                    <div class="wscp-pro-tab-content wscp-pro-hidden" id="wscp-pro-tab-variables">
                        ${this.getVariablesHTML()}
                    </div>
                
                <div class="wscp-pro-tab-content wscp-pro-hidden" id="wscp-pro-tab-params">
                    ${this.getParamsHTML()}
                    </div>
                    
                    <div class="wscp-pro-tab-content wscp-pro-hidden" id="wscp-pro-tab-preview">
                        ${this.getPreviewHTML()}
                    </div>
                    
                    <div class="wscp-pro-tab-content wscp-pro-hidden" id="wscp-pro-tab-history">
                        ${this.getHistoryHTML()}
                    </div>
                `;
            }
        }

        /**
         * Obtener HTML de parámetros de cálculo (porcentajes)
         */
        getCalcParamsHTML() {
            const params = this.state.params || {};
            const needsExchangeRate = params.currency && params.currency !== 'MXN';
            const exchangeRate = params.exchange_rate || 1;

            return `
                <div class="wscp-pro-param-group">
                    <label class="wscp-pro-label">
                        <span class="wscp-pro-label-icon">💰</span>
                        Moneda
                    </label>
                    <select class="wscp-pro-select" id="wscp-pro-currency">
                        <option value="MXN" ${params.currency === 'MXN' || !params.currency ? 'selected' : ''}>MXN - Peso Mexicano</option>
                        <option value="USD" ${params.currency === 'USD' ? 'selected' : ''}>USD - Dólar Americano</option>
                        <option value="EUR" ${params.currency === 'EUR' ? 'selected' : ''}>EUR - Euro</option>
                        <option value="GBP" ${params.currency === 'GBP' ? 'selected' : ''}>GBP - Libra Esterlina</option>
                        <option value="JPY" ${params.currency === 'JPY' ? 'selected' : ''}>JPY - Yen Japonés</option>
                        <option value="CAD" ${params.currency === 'CAD' ? 'selected' : ''}>CAD - Dólar Canadiense</option>
                    </select>
                </div>
                
                ${needsExchangeRate ? `
                    <div class="wscp-pro-param-group wscp-pro-exchange-rate-group">
                        <label class="wscp-pro-label">
                            <span class="wscp-pro-label-icon">💱</span>
                            Tipo de Cambio
                        </label>
                        <div class="wscp-pro-exchange-rate-input">
                            <span class="wscp-pro-exchange-rate-label">1 ${params.currency} =</span>
                            <input type="number" class="wscp-pro-input" id="wscp-pro-exchange-rate" 
                                   value="${exchangeRate}" min="0.01" step="0.01" placeholder="20.00">
                            <span class="wscp-pro-exchange-rate-currency">MXN</span>
                        </div>
                        <div class="wscp-pro-exchange-rate-help">
                            Ingresa el tipo de cambio actual para conversión automática
                        </div>
                    </div>
                ` : ''}
                
                <!-- Impuesto Base (IVA) -->
                <div class="wscp-pro-param-group">
                    <label class="wscp-pro-label">
                        <span class="wscp-pro-label-icon">📊</span>
                        Impuesto Base (%)
                        <span class="wscp-pro-label-help">IVA u otro impuesto principal</span>
                    </label>
                    <input type="number" class="wscp-pro-input" id="wscp-pro-tax-rate" 
                           value="${params.tax_rate || 16}" min="0" max="100" step="0.01" placeholder="16">
                </div>
                
                <!-- Impuesto Adicional (con toggle) -->
                <div class="wscp-pro-param-group wscp-pro-additional-tax-group">
                    <div class="wscp-pro-param-with-toggle">
                        <label class="wscp-pro-label">
                            <span class="wscp-pro-label-icon">💼</span>
                            Impuesto Adicional (%)
                            <span class="wscp-pro-label-help">Se aplica sobre el total con impuesto base</span>
                        </label>
                        <label class="wscp-pro-toggle">
                            <input type="checkbox" id="wscp-pro-additional-tax-enabled" 
                                   ${params.additional_tax_enabled ? 'checked' : ''}>
                            <span class="wscp-pro-toggle-slider"></span>
                        </label>
                    </div>
                    <input type="number" class="wscp-pro-input" id="wscp-pro-additional-tax-rate" 
                           value="${params.additional_tax_rate || 0}" min="0" max="100" step="0.01" 
                           placeholder="0" ${!params.additional_tax_enabled ? 'disabled' : ''}>
                    <div class="wscp-pro-input-help">
                        ${params.additional_tax_enabled ? '✅ Impuesto adicional activo' : '⚪ Impuesto adicional desactivado'}
                    </div>
                </div>
                
                <!-- Los demás parámetros (Admin, Utilidad, etc.) ahora se agregan desde "Parámetros Guardados" -->
                <div id="wscp-pro-active-params-container" class="wscp-pro-active-params">
                    ${this.getActiveParamsHTML()}
                </div>
            `;
        }

        /**
         * Renderizar resumen de cálculos (pestaña Cálculos → Resumen)
         */
        renderCalcSummary(totals) {
            const fmt = (n) => formatCurrency(n, this.state.params?.currency || 'MXN', this.state.params?.exchange_rate || 1);

            const baseRows = `
                <tr><td>Directo</td>   <td class="wscp-num">${fmt(totals.direct || 0)}</td></tr>
                <tr><td>Apoyo</td>     <td class="wscp-num">${fmt(totals.support || 0)}</td></tr>
                <tr><td>Admin</td>     <td class="wscp-num">${fmt(totals.admin || 0)}</td></tr>
                <tr><td>Otros</td>     <td class="wscp-num">${fmt(totals.other || 0)}</td></tr>
                <tr class="wscp-row-subtotal">
                    <td><strong>Subtotal</strong></td>
                    <td class="wscp-num"><strong>${fmt(totals.subtotal || 0)}</strong></td>
                </tr>
            `;

            // Separar parámetros de condiciones de pago
            const params = (totals.adjustments || []).filter(a => a.group !== 'payment');
            const payments = (totals.adjustments || []).filter(a => a.group === 'payment');
            
            // Calcular subtotal con parámetros (sin condiciones de pago)
            const subtotalWithParams = (totals.subtotal || 0) + params.reduce((sum, a) => sum + (a.amount || 0), 0);

            // Filas de parámetros aplicados (sin condiciones de pago)
            const paramRows = params.map(a => {
                const badgeType = a.type === 'percent' ? '%' : '$';
                const badgeSign = a.sign === -1 ? '−' : '+';
                const baseTag = a.baseKey || 'subtotal';
                const prettyVal = a.type === 'percent' 
                    ? `${badgeSign}${a.value}%` 
                    : `${badgeSign}${fmt(Math.abs(a.value))}`;
                const prettyAmt = fmt(a.amount || 0);

                return `
                    <tr class="wscp-row-param">
                        <td>
                            <div class="wscp-param-cell">
                                <span class="wscp-param-name">${this.escapeHtml(a.name || 'Parámetro')}</span>
                                <span class="wscp-tag wscp-tag--base">${baseTag}</span>
                                <span class="wscp-tag ${a.type === 'percent' ? 'wscp-tag--percent' : 'wscp-tag--fixed'}">${badgeType}</span>
                                ${a.sign === -1 ? '<span class="wscp-tag wscp-tag--sign--neg">−</span>' : ''}
                                <span class="wscp-param-val">${prettyVal}</span>
                            </div>
                            <small class="wscp-text-muted">Base: ${baseTag} = ${fmt(a.baseAmount || 0)}</small>
                        </td>
                        <td class="wscp-num">${prettyAmt}</td>
                    </tr>
                `;
            }).join('');

            // Subtotal con parámetros (si hay parámetros)
            const subtotalWithParamsRow = params.length > 0 ? `
                <tr class="wscp-row-subtotal-intermediate">
                    <td><strong>Subtotal con Parámetros</strong></td>
                    <td class="wscp-num"><strong>${fmt(subtotalWithParams)}</strong></td>
                </tr>
            ` : '';

            // Filas de condiciones de pago
            const paymentRows = payments.map(a => {
                const badgeType = a.type === 'percent' ? '%' : '$';
                const badgeSign = a.sign === -1 ? '−' : '+';
                const prettyVal = a.type === 'percent' 
                    ? `${badgeSign}${a.value}%` 
                    : `${badgeSign}${fmt(Math.abs(a.value))}`;
                const prettyAmt = fmt(a.amount || 0);

                return `
                    <tr class="wscp-row-payment">
                        <td>
                            <div class="wscp-param-cell">
                                <span class="wscp-param-name">💳 ${this.escapeHtml(a.name || 'Condición de pago')}</span>
                                <span class="wscp-tag ${a.type === 'percent' ? 'wscp-tag--percent' : 'wscp-tag--fixed'}">${badgeType}</span>
                                ${a.sign === -1 ? '<span class="wscp-tag wscp-tag--sign--neg">−</span>' : '<span class="wscp-tag wscp-tag--sign--pos">+</span>'}
                                <span class="wscp-param-val">${prettyVal}</span>
                            </div>
                            <small class="wscp-text-muted">Aplicado sobre: ${fmt(a.baseAmount || 0)}</small>
                        </td>
                        <td class="wscp-num">${prettyAmt}</td>
                    </tr>
                `;
            }).join('');

            const tailRows = `
                <tr class="wscp-row-pretax">
                    <td><strong>Total antes de impuestos</strong></td>
                    <td class="wscp-num"><strong>${fmt(totals.preTaxTotal || totals.subtotal || 0)}</strong></td>
                </tr>
                <tr><td>Impuesto Base (${this.state.params?.tax_rate || 16}%)</td><td class="wscp-num">${fmt(totals.tax || 0)}</td></tr>
                ${totals.additionalTax > 0 ? `
                    <tr class="wscp-row-additional-tax">
                        <td>
                            <div class="wscp-param-cell">
                                <span class="wscp-param-name">💼 Impuesto Adicional</span>
                                <span class="wscp-tag wscp-tag--percent">${this.state.params?.additional_tax_rate || 0}%</span>
                            </div>
                            <small class="wscp-text-muted">Sobre total con impuesto base = ${fmt((totals.preTaxTotal || 0) + (totals.tax || 0))}</small>
                        </td>
                        <td class="wscp-num">${fmt(totals.additionalTax)}</td>
                    </tr>
                ` : ''}
                <tr class="wscp-row-total">
                    <td><strong>Total Final</strong></td>
                    <td class="wscp-num"><strong>${fmt(totals.total || 0)}</strong></td>
                </tr>
            `;

            const $summaryBody = this.$container.find('#wscp-pro-summary-body');
            if ($summaryBody.length) {
                $summaryBody.html(baseRows + paramRows + subtotalWithParamsRow + paymentRows + tailRows);
                console.log('[WSCP Pro] 📊 Resumen de cálculos actualizado con', params.length, 'parámetros y', payments.length, 'condiciones de pago');
            }
        }

        /**
         * Renderizar totales en Resultados (pestaña Resultados → Totales Detallados)
         */
        renderResultsTotals(totals) {
            const fmt = (n) => formatCurrency(n, this.state.params?.currency || 'MXN', this.state.params?.exchange_rate || 1);

            const baseRows = `
                <tr><td>Directo</td>   <td class="wscp-num">${fmt(totals.direct || 0)}</td></tr>
                <tr><td>Apoyo</td>     <td class="wscp-num">${fmt(totals.support || 0)}</td></tr>
                <tr><td>Admin</td>     <td class="wscp-num">${fmt(totals.admin || 0)}</td></tr>
                <tr><td>Otros</td>     <td class="wscp-num">${fmt(totals.other || 0)}</td></tr>
                <tr class="wscp-row-subtotal">
                    <td><strong>Subtotal</strong></td>
                    <td class="wscp-num"><strong>${fmt(totals.subtotal || 0)}</strong></td>
                </tr>
            `;

            // Separar parámetros de condiciones de pago
            const params = (totals.adjustments || []).filter(a => a.group !== 'payment');
            const payments = (totals.adjustments || []).filter(a => a.group === 'payment');
            
            // Calcular subtotal con parámetros (sin condiciones de pago)
            const subtotalWithParams = (totals.subtotal || 0) + params.reduce((sum, a) => sum + (a.amount || 0), 0);

            // Filas de parámetros aplicados (sin condiciones de pago)
            const paramRows = params.map(a => {
                const badgeType = a.type === 'percent' ? '%' : '$';
                const badgeSign = a.sign === -1 ? '−' : '+';
                const baseTag = a.baseKey || 'subtotal';
                const prettyVal = a.type === 'percent' 
                    ? `${badgeSign}${a.value}%` 
                    : `${badgeSign}${fmt(Math.abs(a.value))}`;
                const prettyAmt = fmt(a.amount || 0);

                return `
                    <tr class="wscp-row-param">
                        <td>
                            <div class="wscp-param-cell">
                                <span class="wscp-param-name">${this.escapeHtml(a.name || 'Parámetro')}</span>
                                <span class="wscp-tag wscp-tag--base">${baseTag}</span>
                                <span class="wscp-tag ${a.type === 'percent' ? 'wscp-tag--percent' : 'wscp-tag--fixed'}">${badgeType}</span>
                                ${a.sign === -1 ? '<span class="wscp-tag wscp-tag--sign--neg">−</span>' : ''}
                                <span class="wscp-param-val">${prettyVal}</span>
                            </div>
                            <small class="wscp-text-muted">Base: ${baseTag} = ${fmt(a.baseAmount || 0)}</small>
                        </td>
                        <td class="wscp-num">${prettyAmt}</td>
                    </tr>
                `;
            }).join('');

            // Subtotal con parámetros (si hay parámetros)
            const subtotalWithParamsRow = params.length > 0 ? `
                <tr class="wscp-row-subtotal-intermediate">
                    <td><strong>Subtotal con Parámetros</strong></td>
                    <td class="wscp-num"><strong>${fmt(subtotalWithParams)}</strong></td>
                </tr>
            ` : '';

            // Filas de condiciones de pago
            const paymentRows = payments.map(a => {
                const badgeType = a.type === 'percent' ? '%' : '$';
                const badgeSign = a.sign === -1 ? '−' : '+';
                const prettyVal = a.type === 'percent' 
                    ? `${badgeSign}${a.value}%` 
                    : `${badgeSign}${fmt(Math.abs(a.value))}`;
                const prettyAmt = fmt(a.amount || 0);

                return `
                    <tr class="wscp-row-payment">
                        <td>
                            <div class="wscp-param-cell">
                                <span class="wscp-param-name">💳 ${this.escapeHtml(a.name || 'Condición de pago')}</span>
                                <span class="wscp-tag ${a.type === 'percent' ? 'wscp-tag--percent' : 'wscp-tag--fixed'}">${badgeType}</span>
                                ${a.sign === -1 ? '<span class="wscp-tag wscp-tag--sign--neg">−</span>' : '<span class="wscp-tag wscp-tag--sign--pos">+</span>'}
                                <span class="wscp-param-val">${prettyVal}</span>
                            </div>
                            <small class="wscp-text-muted">Aplicado sobre: ${fmt(a.baseAmount || 0)}</small>
                        </td>
                        <td class="wscp-num">${prettyAmt}</td>
                    </tr>
                `;
            }).join('');

            const tailRows = `
                <tr class="wscp-row-pretax">
                    <td><strong>Total antes de impuestos</strong></td>
                    <td class="wscp-num"><strong>${fmt(totals.preTaxTotal || totals.subtotal || 0)}</strong></td>
                </tr>
                <tr><td>Impuesto Base (${this.state.params?.tax_rate || 16}%)</td><td class="wscp-num">${fmt(totals.tax || 0)}</td></tr>
                ${totals.additionalTax > 0 ? `
                    <tr class="wscp-row-additional-tax">
                        <td>
                            <div class="wscp-param-cell">
                                <span class="wscp-param-name">💼 Impuesto Adicional</span>
                                <span class="wscp-tag wscp-tag--percent">${this.state.params?.additional_tax_rate || 0}%</span>
                            </div>
                            <small class="wscp-text-muted">Sobre total con impuesto base = ${fmt((totals.preTaxTotal || 0) + (totals.tax || 0))}</small>
                        </td>
                        <td class="wscp-num">${fmt(totals.additionalTax)}</td>
                    </tr>
                ` : ''}
                <tr class="wscp-row-total">
                    <td><strong>Total Final</strong></td>
                    <td class="wscp-num"><strong>${fmt(totals.total || 0)}</strong></td>
                </tr>
            `;

            const $resultsBody = this.$container.find('#wscp-pro-results-totals-body');
            if ($resultsBody.length) {
                $resultsBody.html(baseRows + paramRows + subtotalWithParamsRow + paymentRows + tailRows);
                console.log('[WSCP Pro] 📊 Totales de resultados actualizado con', params.length, 'parámetros y', payments.length, 'condiciones de pago');
            }
        }

        /**
         * Refrescar totales en todas las ubicaciones
         */
        refreshTotalsEverywhere() {
            console.log('[WSCP Pro] 🔄 Refrescando totales en todas las ubicaciones...');
            const totals = this.computeTotals();
            
            // Cálculos → Resumen
            this.renderCalcSummary(totals);
            
            // Resultados → Totales Detallados
            this.renderResultsTotals(totals);
            
            console.log('[WSCP Pro] ✅ Totales actualizados en Resumen y Resultados');
        }

        /**
         * Obtener HTML de parámetros activos (Admin, Utilidad, IVA, etc.)
         */
        getActiveParamsHTML() {
            const activeIds = this.state.activeParamVarIds || [];
            if (!activeIds.length) {
                return `
                    <div class="wscp-pro-empty-state" style="margin-top: 16px; padding: 12px;">
                        <div class="wscp-pro-empty-icon" style="font-size: 24px;">📊</div>
                        <div class="wscp-pro-empty-text" style="font-size: 13px; color: #6b7280;">
                            Agrega parámetros desde "Parámetros Guardados" más abajo
                        </div>
                    </div>
                `;
            }

            const params = getParamVars().filter(p => activeIds.includes(p.id));
            
            return params.map(p => {
                const value = this.state.params[`param_${p.id}`] ?? p.value;
                const inputId = `wscp-pro-param-${p.id}`;
                
                return `
                    <div class="wscp-pro-param-group wscp-pro-dynamic-param" data-param-id="${p.id}">
                        <label class="wscp-pro-label">
                            <span class="wscp-pro-label-icon">${p.sign === -1 ? '−' : '+'}</span>
                            ${this.escapeHtml(p.name)}
                            ${p.type === 'percent' ? '(%)' : '($)'}
                        </label>
                        <div class="wscp-pro-input-with-actions">
                            <input type="number" 
                                   class="wscp-pro-input wscp-pro-dynamic-param-input" 
                                   id="${inputId}"
                                   data-param-id="${p.id}"
                                   value="${value}" 
                                   min="0" 
                                   step="${p.type === 'percent' ? '0.1' : '1'}"
                                   placeholder="${p.value}">
                            <button type="button" 
                                    class="wscp-pro-btn wscp-pro-btn-sm wscp-pro-btn-danger" 
                                    data-action="remove-active-param" 
                                    data-param-id="${p.id}"
                                    title="Quitar parámetro">
                                🗑️
                            </button>
                        </div>
                        ${p.description ? `<div class="wscp-pro-input-help">${this.escapeHtml(p.description)}</div>` : ''}
                    </div>
                `;
            }).join('');
        }

        /**
         * Obtener HTML de parámetros de cliente y empresa
         */
        getParamsHTML() {
            const params = this.state.parameters || {};
            return `
                <div class="wscp-pro-params-container">
                    <div class="wscp-pro-section-header">
                        <h3>📋 Parámetros del Proyecto</h3>
                        <p>Configura los datos del cliente y del proyecto</p>
                    </div>
                    
                    <div class="wscp-pro-form-grid">
                        <div class="wscp-pro-form-group wscp-pro-form-group-full">
                            <label for="wscp-pro-quote-name">📄 Nombre de la Cotización</label>
                            <input type="text" id="wscp-pro-quote-name" class="wscp-pro-input" 
                                   placeholder="Ej: Cotización Desarrollo Web - Cliente ABC" value="${params.quote_name || ''}">
                            <div class="wscp-pro-input-help">Este nombre se usará en los archivos exportados (PDF y Excel)</div>
                        </div>
                        
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-client">👤 Cliente</label>
                            <input type="text" id="wscp-pro-client" class="wscp-pro-input" 
                                   placeholder="Nombre del cliente" value="${params.client || ''}">
                        </div>
                        
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-email">📧 Email</label>
                            <input type="email" id="wscp-pro-email" class="wscp-pro-input" 
                                   placeholder="email@cliente.com" value="${params.email || ''}">
                        </div>
                        
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-project">🎯 Proyecto</label>
                            <input type="text" id="wscp-pro-project" class="wscp-pro-input" 
                                   placeholder="Nombre del proyecto" value="${params.project || ''}">
                        </div>
                        
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-address">📍 Dirección</label>
                            <input type="text" id="wscp-pro-address" class="wscp-pro-input" 
                                   placeholder="Dirección del cliente" value="${params.address || ''}">
                        </div>
                        
                        <div class="wscp-pro-form-group wscp-pro-form-group-full">
                            <label for="wscp-pro-notes">📝 Notas</label>
                            <textarea id="wscp-pro-notes" class="wscp-pro-textarea" 
                                      placeholder="Notas adicionales del proyecto" rows="4">${params.notes || ''}</textarea>
                        </div>
                    </div>
                    
                    <div class="wscp-pro-section-header">
                        <h3>🏢 Información de la Empresa</h3>
                        <p>Datos que aparecerán en la cotización</p>
                    </div>
                    
                    <div class="wscp-pro-form-grid">
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-company-name">🏢 Nombre de la Empresa</label>
                            <input type="text" id="wscp-pro-company-name" class="wscp-pro-input" 
                                   placeholder="Mi Empresa" value="${params.company_name || 'eMotion Sites'}">
                        </div>
                        
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-company-email">📧 Email de la Empresa</label>
                            <input type="email" id="wscp-pro-company-email" class="wscp-pro-input" 
                                   placeholder="contacto@empresa.com" value="${params.company_email || 'contacto@emotionsites.com'}">
                        </div>
                        
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-company-phone">📞 Teléfono</label>
                            <input type="text" id="wscp-pro-company-phone" class="wscp-pro-input" 
                                   placeholder="+52 55 1234 5678" value="${params.company_phone || ''}">
                        </div>
                        
                        <div class="wscp-pro-form-group wscp-pro-form-group-full">
                            <label for="wscp-pro-company-address">📍 Dirección de la Empresa</label>
                            <textarea id="wscp-pro-company-address" class="wscp-pro-textarea" 
                                      placeholder="Dirección completa de la empresa" rows="2">${params.company_address || 'Calle calle Ciudad de México CDMX 14370'}</textarea>
                        </div>
                    </div>
                    
                    <div class="wscp-pro-section-header">
                        <h3>🏦 Información Bancaria</h3>
                        <p>Datos bancarios que aparecerán en la cotización</p>
                    </div>
                    
                    <div class="wscp-pro-form-grid">
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-bank-name">🏦 Nombre del Banco</label>
                            <input type="text" id="wscp-pro-bank-name" class="wscp-pro-input" 
                                   placeholder="BBVA Bancomer" value="${params.bank_name || ''}">
                        </div>
                        
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-bank-account">💳 Número de Cuenta</label>
                            <input type="text" id="wscp-pro-bank-account" class="wscp-pro-input" 
                                   placeholder="0123456789" value="${params.bank_account || ''}">
                        </div>
                        
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-clabe">🔢 CLABE Interbancaria</label>
                            <input type="text" id="wscp-pro-clabe" class="wscp-pro-input" 
                                   placeholder="012345678901234567" value="${params.clabe || ''}">
                        </div>
                        
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-beneficiary">👤 Beneficiario</label>
                            <input type="text" id="wscp-pro-beneficiary" class="wscp-pro-input" 
                                   placeholder="Nombre del beneficiario" value="${params.beneficiary || ''}">
                        </div>
                    </div>
                    
                    <div class="wscp-pro-section-header">
                        <h3>✍️ Información de Firma</h3>
                        <p>Datos de la persona que firma la cotización</p>
                    </div>
                    
                    <div class="wscp-pro-form-grid">
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-signature-name">👤 Nombre del Responsable</label>
                            <input type="text" id="wscp-pro-signature-name" class="wscp-pro-input" 
                                   placeholder="Juan Pérez" value="${params.signature_name || ''}">
                        </div>
                        
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-signature-role">💼 Cargo/Puesto</label>
                            <input type="text" id="wscp-pro-signature-role" class="wscp-pro-input" 
                                   placeholder="Director General" value="${params.signature_role || ''}">
                        </div>
                    </div>
                    
                    <div class="wscp-pro-section-header">
                        <h3>🖼️ Logotipo/Imagen para PDF</h3>
                        <p>Personaliza tu cotización con tu logo o imagen corporativa</p>
                    </div>
                    
                    <div class="wscp-pro-form-grid">
                        <div class="wscp-pro-form-group">
                            <label for="wscp-pro-pdf-image-input">📤 Subir imagen (PNG/JPG/SVG)</label>
                            <input type="file" 
                                   id="wscp-pro-pdf-image-input" 
                                   class="wscp-pro-input" 
                                   accept="image/png,image/jpeg,image/svg+xml" />
                            <div class="wscp-pro-input-help">
                                Recomendado: PNG con fondo transparente, máx. 1.5MB
                            </div>
                        </div>
                        
                        <div class="wscp-pro-form-group">
                            <label class="wscp-pro-label">👁️ Vista previa</label>
                            <div class="wscp-pro-pdf-image-preview" id="wscp-pro-pdf-image-preview">
                                <!-- Se inyecta dinámicamente -->
                            </div>
                            <div class="wscp-pro-actions-row" style="margin-top:8px;display:flex;gap:8px;">
                                <button type="button" 
                                        class="wscp-pro-btn wscp-pro-btn-secondary wscp-pro-btn-sm"
                                        id="wscp-pro-pdf-image-remove" 
                                        disabled>
                                    🗑️ Quitar
                                </button>
                                <button type="button" 
                                        class="wscp-pro-btn wscp-pro-btn-info wscp-pro-btn-sm"
                                        id="wscp-pro-pdf-image-clear" 
                                        disabled>
                                    🔄 Limpiar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Obtener HTML de cálculos
         */
        getCalcHTML() {
            return `
                <div class="wscp">
                    <div class="wscp-container">
                        <div class="wscp-pro-calc-container">
                            <!-- Contenedor de Items por Categorías -->
                            <div class="wscp-pro-calc-section wscp-pro-items-section">
                                <div class="wscp-pro-section-header">
                                    <h3 class="wscp-pro-section-title">📋 Items por Categorías</h3>
                                    <p class="wscp-pro-section-subtitle">Agrega y gestiona los elementos de tu cotización</p>
                                </div>
                                
                                <div class="wscp-pro-category-tabs">
                                    <button class="wscp-pro-category-tab wscp-pro-category-tab-active" data-category="direct">
                                        Recursos Directos
                                    </button>
                                    <button class="wscp-pro-category-tab" data-category="support">
                                        Recursos de Apoyo
                                    </button>
                                    <button class="wscp-pro-category-tab" data-category="admin">
                                        Gastos Administrativos
                                    </button>
                                    <button class="wscp-pro-category-tab" data-category="other">
                                        Otros Cargos
                                    </button>
                                </div>
                                
                                <div class="wscp-pro-categories">
                                    ${this.getCategoryHTML('direct')}
                                    ${this.getCategoryHTML('support')}
                                    ${this.getCategoryHTML('admin')}
                                    ${this.getCategoryHTML('other')}
                                </div>
                            </div>
                            
                            <!-- Contenedor de Variables Guardadas -->
                            <div class="wscp-pro-calc-section wscp-pro-variables-section">
                                <div class="wscp-pro-section-header">
                                    <h3 class="wscp-pro-section-title">💾 Variables Guardadas</h3>
                                    <p class="wscp-pro-section-subtitle">Reutiliza conceptos guardados anteriormente</p>
                                </div>
                                <div class="wscp-pro-variables-content">
                                    ${this.getSavedVariablesHTML()}
                                </div>
                            </div>
                            
                            <!-- Contenedor de Parámetros -->
                            <div class="wscp-pro-calc-section wscp-pro-params-section">
                                <div class="wscp-pro-section-header">
                                    <h3 class="wscp-pro-section-title">⚙️ Parámetros</h3>
                                    <p class="wscp-pro-section-subtitle">Configura los porcentajes y condiciones de cálculo</p>
                                </div>
                                <div class="wscp-pro-params-content">
                                    ${this.getCalcParamsHTML()}
                                </div>
                                
                                <!-- ⬇️ NUEVO: Picker de Variables Parámetro -->
                                <section class="wscp-pro-paramvars-picker" style="margin-top: 16px;">
                                    <div class="wscp-pro-saved-variables-header">
                                        <span class="wscp-pro-saved-variables-icon">💾</span>
                                        <h4 class="wscp-pro-saved-variables-title">Parámetros Guardados</h4>
                                    </div>
                                    <!-- Grilla de parámetros guardados -->
                                    <div class="wscp-pro-saved-paramvars-grid" id="wscp-pro-saved-paramvars">
                                        <!-- Se llena por JS renderParamVarsPicker() -->
                                    </div>
                                </section>
                            </div>
                            
                            <!-- Contenedor de Resumen -->
                            <div class="wscp-pro-calc-section wscp-pro-summary-section">
                                <div class="wscp-pro-section-header">
                                    <h3 class="wscp-pro-section-title">📊 Resumen de Cálculos</h3>
                                    <p class="wscp-pro-section-subtitle">Visualiza el total de tu cotización</p>
                                </div>
                                <div class="wscp-pro-summary-content">
                                    ${this.getTotalsHTML()}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Obtener HTML de categoría
         */
        getCategoryHTML(category) {
            const items = this.state.items[category];
            const categoryNames = {
                direct: 'Recursos Directos',
                support: 'Recursos de Apoyo',
                admin: 'Gastos Administrativos',
                other: 'Otros Cargos'
            };

            return `
                <div class="wscp-pro-category ${category === 'direct' ? '' : 'wscp-pro-hidden'}" data-category="${category}">
                    <div class="wscp-pro-category-header">
                        <h4>${categoryNames[category]}</h4>
                        <button class="wscp-pro-btn wscp-pro-btn-primary" data-action="add-item" data-category="${category}">
                            + Agregar Item
                        </button>
                    </div>
                    
                    <div class="wscp-table-wrap">
                        <table class="wscp-table wscp-table--stack-sm wscp-pro-table">
                        <thead>
                            <tr>
                                <th class="wscp-pro-th">Concepto</th>
                                <th class="wscp-pro-th">Unidades</th>
                                <th class="wscp-pro-th">Costo Unitario</th>
                                <th class="wscp-pro-th">Total</th>
                                <th class="wscp-pro-th">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${items.map((item, index) => this.getItemHTML(category, index, item)).join('')}
                        </tbody>
                        </table>
                    </div>
                </div>
            `;
        }

        /**
         * Obtener HTML de item
         */
        getItemHTML(category, index, item) {
            const total = (item.units || 0) * (item.unit_cost || 0);

            return `
                <tr class="wscp-pro-tr">
                    <td class="wscp-pro-td">
                        <input type="text" class="wscp-pro-input wscp-pro-item-concept" 
                               value="${item.concept || ''}" 
                               data-category="${category}" 
                               data-index="${index}" 
                               data-field="concept">
                    </td>
                    <td class="wscp-pro-td">
                        <input type="number" class="wscp-pro-input wscp-pro-item-units" 
                               value="${item.units || ''}" 
                               data-category="${category}" 
                               data-index="${index}" 
                               data-field="units" 
                               min="0" step="0.01">
                    </td>
                    <td class="wscp-pro-td">
                        <input type="number" class="wscp-pro-input wscp-pro-item-cost" 
                               value="${item.unit_cost || ''}" 
                               data-category="${category}" 
                               data-index="${index}" 
                               data-field="unit_cost" 
                               min="0" step="0.01">
                    </td>
                    <td class="wscp-pro-td wscp-pro-item-total">
                        ${formatCurrency(total, this.state.params.currency, this.state.params.exchange_rate)}
                    </td>
                    <td class="wscp-pro-td">
                        <div class="wscp-pro-actions">
                            <button class="wscp-pro-btn wscp-pro-btn-secondary wscp-pro-btn-sm wscp-pro-calc-action-btn" 
                                    data-action="save-variable" 
                                    data-category="${category}" 
                                    data-index="${index}">
                                💾
                            </button>
                            <button class="wscp-pro-btn wscp-pro-btn-error wscp-pro-btn-sm wscp-pro-calc-action-btn" 
                                    data-action="remove-item" 
                                    data-category="${category}" 
                                    data-index="${index}">
                                🗑️
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }


        /**
         * Obtener HTML de totales
         */
        getTotalsHTML() {
            const totals = this.computeTotals();
            const paymentConditions = this.computePaymentConditions();

            return `
                <div class="wscp-pro-payment-conditions" style="margin-bottom: 16px;">
                    <h4 class="wscp-pro-section-title">
                        <span class="wscp-pro-section-icon">💳</span>
                        Condiciones de Pago
                    </h4>
                    ${this.getPaymentConditionsHTML()}
                </div>
                
                <div class="wscp-pro-card">
                    <div class="wscp-pro-card-content">
                        <table class="wscp-pro-summary-table">
                            <tbody id="wscp-pro-summary-body">
                                <!-- Se llena dinámicamente por renderCalcSummary() -->
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }

        /**
         * Obtener HTML de las filas de ajustes (parámetros variables)
         */
        getAdjustmentsRowsHTML(totals, params) {
            if (!totals.adjustments || totals.adjustments.length === 0) {
                return '';
            }

            // Separar parámetros de condiciones de pago
            const regularParams = totals.adjustments.filter(a => a.group !== 'payment');
            const paymentParams = totals.adjustments.filter(a => a.group === 'payment');

            let html = '';
            let stepNumber = 2;

            // Primero renderizar parámetros regulares
            regularParams.forEach((adj, index) => {
                const sign = adj.sign > 0 ? '+' : '-';
                const signClass = adj.sign > 0 ? 'wscp-pro-addition' : 'wscp-pro-subtraction';
                const displayValue = adj.type === 'percent' 
                    ? `${adj.value}%` 
                    : '';
                
                const label = displayValue 
                    ? `${sign} ${adj.name} (${displayValue})`
                    : `${sign} ${adj.name}`;

                html += `
                    <div class="wscp-pro-detailed-row ${signClass}">
                        <span class="wscp-pro-detailed-label">
                            <span class="wscp-pro-step-number">${stepNumber}</span>
                            ${label}:
                        </span>
                        <span class="wscp-pro-detailed-value">${formatCurrency(Math.abs(adj.amount), params.currency, params.exchange_rate)}</span>
                    </div>
                `;
                stepNumber++;
            });

            // Subtotal con parámetros (si hay parámetros)
            if (regularParams.length > 0) {
                const subtotalWithParams = (totals.subtotal || 0) + regularParams.reduce((sum, a) => sum + (a.amount || 0), 0);
                html += `
                    <div class="wscp-pro-detailed-row wscp-pro-detailed-subtotal-intermediate">
                        <span class="wscp-pro-detailed-label">
                            <span class="wscp-pro-step-number">${stepNumber}</span>
                            <strong>Subtotal con Parámetros</strong>:
                        </span>
                        <span class="wscp-pro-detailed-value"><strong>${formatCurrency(subtotalWithParams, params.currency, params.exchange_rate)}</strong></span>
                    </div>
                `;
                stepNumber++;
            }

            // Luego renderizar condiciones de pago
            paymentParams.forEach((adj, index) => {
                const sign = adj.sign > 0 ? '+' : '-';
                const signClass = adj.sign > 0 ? 'wscp-pro-addition' : 'wscp-pro-subtraction';
                const displayValue = adj.type === 'percent' 
                    ? `${adj.value}%` 
                    : '';
                
                const label = displayValue 
                    ? `${sign} 💳 ${adj.name} (${displayValue})`
                    : `${sign} 💳 ${adj.name}`;

                html += `
                    <div class="wscp-pro-detailed-row wscp-pro-detailed-payment ${signClass}">
                        <span class="wscp-pro-detailed-label">
                            <span class="wscp-pro-step-number">${stepNumber}</span>
                            ${label}:
                        </span>
                        <span class="wscp-pro-detailed-value">${formatCurrency(Math.abs(adj.amount), params.currency, params.exchange_rate)}</span>
                    </div>
                `;
                stepNumber++;
            });

            return html;
        }

        /**
         * Obtener HTML de parámetros activos utilizados en los cálculos
         */
        getActiveCalculationParametersHTML(totals, params) {
            const activeParameters = [];

            // 1. Parámetros variables activos (adjustments)
            if (totals.adjustments && totals.adjustments.length > 0) {
                totals.adjustments.forEach(adj => {
                    const icon = adj.sign > 0 ? '➕' : '➖';
                    const displayValue = adj.type === 'percent' 
                        ? `${adj.value}%` 
                        : formatCurrency(adj.value, params.currency, params.exchange_rate);
                    
                    activeParameters.push({
                        icon: icon,
                        label: adj.name,
                        value: displayValue,
                        category: 'variable'
                    });
                });
            }

            // 2. IVA (siempre se usa)
            if (params.tax_rate && params.tax_rate > 0) {
                activeParameters.push({
                    icon: '📋',
                    label: 'IVA',
                    value: `${params.tax_rate}%`,
                    category: 'tax'
                });
            }

            // 3. Impuesto adicional (si está habilitado)
            if (params.additional_tax_enabled && params.additional_tax_rate > 0) {
                activeParameters.push({
                    icon: '💼',
                    label: params.additional_tax_name || 'Impuesto Adicional',
                    value: `${params.additional_tax_rate}%`,
                    category: 'tax'
                });
            }

            // 4. Moneda y tipo de cambio (si no es por defecto)
            if (params.currency && params.currency !== 'MXN') {
                activeParameters.push({
                    icon: '💱',
                    label: 'Moneda',
                    value: params.currency,
                    category: 'currency'
                });
            }

            if (params.exchange_rate && params.exchange_rate !== 1) {
                activeParameters.push({
                    icon: '📊',
                    label: 'Tipo de Cambio',
                    value: params.exchange_rate.toFixed(2),
                    category: 'currency'
                });
            }

            // Si no hay parámetros activos, mostrar mensaje
            if (activeParameters.length === 0) {
                return `
                    <div class="wscp-pro-params-display">
                        <div class="wscp-pro-no-params-message">
                            <span class="wscp-pro-info-icon">ℹ️</span>
                            <p>No hay parámetros adicionales configurados. El cálculo se basa únicamente en el subtotal de categorías.</p>
                        </div>
                    </div>
                `;
            }

            // Generar HTML con los parámetros activos
            return `
                <div class="wscp-pro-params-display">
                    <div class="wscp-pro-params-header">
                        <span class="wscp-pro-params-title">⚙️ Parámetros Utilizados en Cálculos</span>
                        <span class="wscp-pro-params-count">${activeParameters.length} parámetro${activeParameters.length !== 1 ? 's' : ''}</span>
                    </div>
                    <div class="wscp-pro-params-grid">
                        ${activeParameters.map(param => `
                            <div class="wscp-pro-param-item wscp-pro-param-${param.category}">
                                <span class="wscp-pro-param-icon">${param.icon}</span>
                                <span class="wscp-pro-param-label">${param.label}:</span>
                                <span class="wscp-pro-param-value">${param.value}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        /**
         * TABLA 2: Obtener HTML de totales detallados con parámetros aplicados
         */
        getDetailedTotalsHTML() {
            const totals = this.computeTotals();
            const paymentConditions = this.computePaymentConditions();
            const params = this.state.params;

            return `
                <div class="wscp-pro-detailed-totals">
                    <!-- Parámetros Configurados (solo los utilizados en cálculos) -->
                    ${this.getActiveCalculationParametersHTML(totals, params)}

                    
                    <div class="wscp-pro-breakdown-description" style="margin-top: 16px;">
                        <p>Esta tabla muestra cómo se aplican los parámetros configurados sobre el subtotal base para calcular el total final.</p>
                    </div>
                    
                    <!-- Tabla de Cálculo -->
                    <div class="wscp-pro-detailed-table" style="margin-top: 16px;">
                        <div class="wscp-pro-detailed-row">
                            <span class="wscp-pro-detailed-label">
                                <span class="wscp-pro-step-number">1</span>
                                Subtotal Base (desde categorías):
                            </span>
                            <span class="wscp-pro-detailed-value">${formatCurrency(totals.subtotal, params.currency, params.exchange_rate)}</span>
                        </div>
                        
                        ${this.getAdjustmentsRowsHTML(totals, params)}
                        
                        ${totals.adjustments && totals.adjustments.length > 0 ? `
                        <div class="wscp-pro-detailed-row wscp-pro-detailed-subtotal">
                            <span class="wscp-pro-detailed-label">
                                <strong>= Subtotal con Parámetros:</strong>
                            </span>
                            <span class="wscp-pro-detailed-value">
                                <strong>${formatCurrency(totals.preTaxTotal, params.currency, params.exchange_rate)}</strong>
                            </span>
                        </div>
                        ` : ''}
                        
                        ${totals.paymentInfo && totals.paymentInfo.type !== 'lista' ? `
                        <div class="wscp-pro-detailed-divider"></div>
                        <div class="wscp-pro-detailed-row wscp-pro-payment-condition-row">
                            <span class="wscp-pro-detailed-label">
                                <span class="wscp-pro-payment-icon">💳</span>
                                Condición de Pago:
                            </span>
                            <span class="wscp-pro-detailed-value">${this.getPaymentTypeText(totals.paymentInfo.type)}</span>
                        </div>
                        ${totals.paymentAdjustment !== 0 ? `
                        <div class="wscp-pro-detailed-row ${totals.paymentAdjustment < 0 ? 'wscp-pro-discount-row' : 'wscp-pro-charge-row'}">
                            <span class="wscp-pro-detailed-label">
                                <span class="wscp-pro-step-number">${this.getPaymentStepNumber(totals)}</span>
                                ${totals.paymentAdjustment < 0 ? '-' : '+'} ${totals.paymentInfo.label} (${totals.paymentInfo.percentage}%):
                            </span>
                            <span class="wscp-pro-detailed-value ${totals.paymentAdjustment < 0 ? 'wscp-pro-discount' : 'wscp-pro-charge'}">
                                ${formatCurrency(Math.abs(totals.paymentAdjustment), params.currency, params.exchange_rate)}
                            </span>
                        </div>
                        ` : ''}
                        ${totals.paymentInfo.type === 'mixto' ? `
                        <div class="wscp-pro-detailed-row">
                            <span class="wscp-pro-detailed-label">
                                <span class="wscp-pro-payment-icon">📅</span>
                                Forma de Pago Mixta:
                            </span>
                            <span class="wscp-pro-detailed-value">${totals.paymentInfo.advancePercentage}% anticipo, resto en ${totals.paymentInfo.remainingDays} días</span>
                        </div>
                        ` : ''}
                        ${totals.paymentAdjustment !== 0 || totals.paymentInfo.type === 'mixto' ? `
                        <div class="wscp-pro-detailed-row wscp-pro-detailed-subtotal">
                            <span class="wscp-pro-detailed-label">
                                <strong>= Base con Condiciones:</strong>
                            </span>
                            <span class="wscp-pro-detailed-value">
                                <strong>${formatCurrency(totals.baseWithPayment, params.currency, params.exchange_rate)}</strong>
                            </span>
                        </div>
                        ` : ''}
                        ` : ''}
                        
                        <div class="wscp-pro-detailed-divider"></div>
                        
                        ${params.tax_rate > 0 ? `
                        <div class="wscp-pro-detailed-row">
                            <span class="wscp-pro-detailed-label">
                                <span class="wscp-pro-step-number">${this.getNextStepNumber(totals, paymentConditions)}</span>
                                + IVA (${params.tax_rate}%):
                            </span>
                            <span class="wscp-pro-detailed-value">${formatCurrency(totals.tax, params.currency, params.exchange_rate)}</span>
                        </div>
                        ` : ''}
                        
                        ${params.additional_tax_enabled && params.additional_tax_rate > 0 && totals.additionalTax > 0 ? `
                        <div class="wscp-pro-detailed-row">
                            <span class="wscp-pro-detailed-label">
                                <span class="wscp-pro-step-number">${this.getNextStepNumber(totals, paymentConditions) + 1}</span>
                                + ${params.additional_tax_name || 'Impuesto Adicional'} (${params.additional_tax_rate}%):
                            </span>
                            <span class="wscp-pro-detailed-value">${formatCurrency(totals.additionalTax, params.currency, params.exchange_rate)}</span>
                        </div>
                        ` : ''}
                        
                        <div class="wscp-pro-detailed-row wscp-pro-detailed-total">
                            <span class="wscp-pro-detailed-label">
                                <span class="wscp-pro-final-icon">🎯</span>
                                <strong>TOTAL FINAL:</strong>
                            </span>
                            <span class="wscp-pro-detailed-value">
                                <strong>${formatCurrency(totals.total, params.currency, params.exchange_rate)}</strong>
                            </span>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Obtener el número de paso para la condición de pago
         */
        getPaymentStepNumber(totals) {
            let step = 2; // Empieza en 2 después del subtotal base
            
            // Contar parámetros variables (adjustments)
            if (totals.adjustments && totals.adjustments.length > 0) {
                step += totals.adjustments.length;
            }
            
            return step;
        }

        /**
         * Obtener el siguiente número de paso para la tabla de cálculo (IVA)
         */
        getNextStepNumber(totals, paymentConditions) {
            let step = 2; // Empieza en 2 después del subtotal base
            
            // Contar parámetros variables (adjustments)
            if (totals.adjustments && totals.adjustments.length > 0) {
                step += totals.adjustments.length;
            }
            
            // Contar condiciones de pago (si hay ajuste)
            if (totals.paymentAdjustment && totals.paymentAdjustment !== 0) {
                step++; // Una condición de pago activa
            }
            
            return step;
        }

        /**
         * Obtener HTML de parámetros activos utilizados en el cálculo
         */
        getActiveParametersHTML() {
            const params = this.state.params;
            
            // Estructura de parámetros con metadata
            const parametersConfig = [
                {
                    category: 'Configuración Financiera',
                    icon: '💰',
                    color: '#ffd700',
                    params: [
                        { key: 'currency', label: 'Moneda', value: params.currency, type: 'text', icon: '💱' },
                        { key: 'exchange_rate', label: 'Tipo de Cambio', value: params.exchange_rate, type: 'number', icon: '📊', decimals: 2 },
                        { key: 'admin_pct', label: 'Administración', value: params.admin_pct, type: 'percentage', icon: '🏢' },
                        { key: 'util_pct', label: 'Utilidad', value: params.util_pct, type: 'percentage', icon: '💵' },
                        { key: 'tax_rate', label: 'IVA', value: params.tax_rate, type: 'percentage', icon: '📋' }
                    ]
                },
                {
                    category: 'Análisis de Rentabilidad',
                    icon: '📈',
                    color: '#4ecdc4',
                    params: [
                        { key: 'initial_investment', label: 'Inversión Inicial', value: params.initial_investment, type: 'currency', icon: '💎' },
                        { key: 'project_days', label: 'Duración del Proyecto', value: params.project_days, type: 'days', icon: '📅' },
                        { key: 'total_hours', label: 'Horas Totales', value: params.total_hours, type: 'hours', icon: '⏰' },
                        { key: 'period_days', label: 'Días por Período', value: params.period_days, type: 'days', icon: '🔄' }
                    ]
                },
                {
                    category: 'Configuración Adicional',
                    icon: '⚡',
                    color: '#ff6b6b',
                    params: [
                        { key: 'yearly_factor', label: 'Factor Anual', value: params.yearly_factor, type: 'number', icon: '📆', decimals: 0 }
                    ]
                }
            ];

            let html = '<div style="display: grid; gap: 12px;">';

            parametersConfig.forEach(category => {
                // Filtrar solo parámetros con valores significativos
                const activeParams = category.params.filter(param => {
                    if (param.type === 'currency' || param.type === 'number' || param.type === 'hours' || param.type === 'days') {
                        return param.value > 0;
                    }
                    return true;
                });

                if (activeParams.length > 0) {
                    html += `
                        <div style="background: rgba(255, 255, 255, 0.15); border-radius: 6px; padding: 10px; backdrop-filter: blur(10px);">
                            <div style="color: ${category.color}; font-weight: 600; font-size: 12px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
                                <span>${category.icon}</span>
                                <span>${category.category}</span>
                            </div>
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px;">
                    `;

                    activeParams.forEach(param => {
                        let displayValue = '';
                        
                        switch (param.type) {
                            case 'percentage':
                                displayValue = `${param.value}%`;
                                break;
                            case 'currency':
                                displayValue = formatCurrency(param.value, params.currency, params.exchange_rate);
                                break;
                            case 'days':
                                displayValue = `${param.value} día${param.value !== 1 ? 's' : ''}`;
                                break;
                            case 'hours':
                                displayValue = `${param.value} hora${param.value !== 1 ? 's' : ''}`;
                                break;
                            case 'number':
                                displayValue = param.decimals !== undefined 
                                    ? param.value.toFixed(param.decimals) 
                                    : param.value;
                                break;
                            default:
                                displayValue = param.value;
                        }

                        html += `
                            <div style="background: rgba(255, 255, 255, 0.1); border-radius: 4px; padding: 8px; display: flex; justify-content: space-between; align-items: center; border-left: 3px solid ${category.color};">
                                <div style="display: flex; align-items: center; gap: 6px;">
                                    <span style="font-size: 14px;">${param.icon}</span>
                                    <span style="color: rgba(255, 255, 255, 0.9); font-size: 11px; font-weight: 500;">${param.label}</span>
                                </div>
                                <span style="color: white; font-weight: 700; font-size: 12px; text-align: right;">${displayValue}</span>
                            </div>
                        `;
                    });

                    html += `
                            </div>
                        </div>
                    `;
                }
            });

            html += '</div>';

            return html;
        }

        /**
         * Obtener HTML de indicadores de rentabilidad
         */
        getProfitabilityIndicatorsHTML() {
            const indicators = this.computeProfitabilityIndicators();
            const params = this.state.params;

            // Formatear valores
            const formatCurrencyValue = (amount) => formatCurrency(amount, params.currency, params.exchange_rate);
            const formatPercentage = (value) => `${value.toFixed(2)}%`;
            const formatDays = (days) => `${days.toFixed(1)} días`;
            const formatPeriods = (periods) => `${periods.toFixed(1)} períodos`;

            return `
                <div class="wscp-pro-indicators-grid">
                    <div class="wscp-pro-indicator-card">
                        <div class="wscp-pro-indicator-header">
                            <span class="wscp-pro-indicator-icon">💰</span>
                            <span class="wscp-pro-indicator-title">Utilidad Neta</span>
                        </div>
                        <div class="wscp-pro-indicator-value">${formatCurrencyValue(indicators.netProfit)}</div>
                        <div class="wscp-pro-indicator-description">Total - Subtotal</div>
                    </div>
                    
                    <div class="wscp-pro-indicator-card">
                        <div class="wscp-pro-indicator-header">
                            <span class="wscp-pro-indicator-icon">📊</span>
                            <span class="wscp-pro-indicator-title">ROI del Proyecto</span>
                        </div>
                        <div class="wscp-pro-indicator-value">${formatPercentage(indicators.roi)}</div>
                        <div class="wscp-pro-indicator-description">Utilidad neta / Inversión inicial</div>
                    </div>
                    
                    <div class="wscp-pro-indicator-card">
                        <div class="wscp-pro-indicator-header">
                            <span class="wscp-pro-indicator-icon">📈</span>
                            <span class="wscp-pro-indicator-title">ROI Anualizado</span>
                        </div>
                        <div class="wscp-pro-indicator-value">${formatPercentage(indicators.annualizedRoi)}</div>
                        <div class="wscp-pro-indicator-description">(1 + ROI)^(365/días) - 1</div>
                    </div>
                    
                    <div class="wscp-pro-indicator-card">
                        <div class="wscp-pro-indicator-header">
                            <span class="wscp-pro-indicator-icon">⏱️</span>
                            <span class="wscp-pro-indicator-title">Período de Recuperación</span>
                        </div>
                        <div class="wscp-pro-indicator-value">${formatDays(indicators.paybackDays)}</div>
                        <div class="wscp-pro-indicator-description">Inversión inicial / Flujo neto promedio</div>
                    </div>
                    
                    <div class="wscp-pro-indicator-card">
                        <div class="wscp-pro-indicator-header">
                            <span class="wscp-pro-indicator-icon">⏰</span>
                            <span class="wscp-pro-indicator-title">Tarifa Efectiva por Hora</span>
                        </div>
                        <div class="wscp-pro-indicator-value">${formatCurrencyValue(indicators.effectiveHourlyRate)}</div>
                        <div class="wscp-pro-indicator-description">Utilidad neta / Horas totales</div>
                    </div>
                    
                    <div class="wscp-pro-indicator-card wscp-pro-indicator-summary">
                        <div class="wscp-pro-indicator-header">
                            <span class="wscp-pro-indicator-icon">📋</span>
                            <span class="wscp-pro-indicator-title">Resumen del Proyecto</span>
                        </div>
                        <div class="wscp-pro-indicator-details">
                            <div class="wscp-pro-indicator-detail">
                                <span>Inversión Inicial:</span>
                                <span>${formatCurrencyValue(params.initial_investment)}</span>
                            </div>
                            <div class="wscp-pro-indicator-detail">
                                <span>Duración:</span>
                                <span>${params.project_days} días</span>
                            </div>
                            <div class="wscp-pro-indicator-detail">
                                <span>Horas Totales:</span>
                                <span>${params.total_hours} hrs</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Obtener HTML de condiciones de pago
         */
        getPaymentConditionsHTML() {
            const conditions = this.state.paymentConditions;
            const totals = this.computeTotals();

            return `
                <div class="wscp-pro-payment-type-selector">
                    <label class="wscp-pro-label">Tipo de Pago:</label>
                    <select class="wscp-pro-select" id="wscp-pro-payment-type">
                        <option value="lista" ${conditions.type === 'lista' ? 'selected' : ''}>💰 Pago de Lista (Sin descuento)</option>
                        <option value="pronto_pago" ${conditions.type === 'pronto_pago' ? 'selected' : ''}>⚡ Pronto Pago (Con descuento)</option>
                        <option value="credito_30" ${conditions.type === 'credito_30' ? 'selected' : ''}>📅 Crédito 30 días (Con cargo)</option>
                        <option value="credito_60" ${conditions.type === 'credito_60' ? 'selected' : ''}>📅 Crédito 60 días (Con cargo)</option>
                        <option value="mixto" ${conditions.type === 'mixto' ? 'selected' : ''}>💳 Pago Mixto</option>
                        <option value="personalizado" ${conditions.type === 'personalizado' ? 'selected' : ''}>⚙️ Condiciones Personalizadas</option>
                    </select>
                </div>
                
                ${this.getPaymentTypeContent(conditions.type, totals.subtotal)}
            `;
        }

        /**
         * Obtener contenido según tipo de pago
         */
        getPaymentTypeContent(type, total) {
            const conditions = this.state.paymentConditions;

            switch (type) {
                case 'lista':
                    return `
                        <div class="wscp-pro-payment-content">
                            <div class="wscp-pro-payment-summary">
                                <div class="wscp-pro-payment-item">
                                    <span class="wscp-pro-payment-label">💵 Pago de Lista:</span>
                                    <span class="wscp-pro-payment-value">${formatCurrency(total, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-note">
                                    <span class="wscp-pro-note-icon">ℹ️</span>
                                    <span>Pago al precio de lista sin descuentos</span>
                                </div>
                            </div>
                        </div>
                    `;

                case 'pronto_pago':
                    const discount = conditions.discountPercentage || 0;
                    const discountedTotal = total - (total * discount / 100);
                    return `
                        <div class="wscp-pro-payment-content">
                            <div class="wscp-pro-payment-field">
                                <label class="wscp-pro-label">⚡ % Descuento por pronto pago:</label>
                                <div class="wscp-pro-input-with-currency">
                                    <input type="number" class="wscp-pro-input" id="wscp-pro-discount-percentage" 
                                           value="${discount}" min="0" max="50" step="0.1">
                                    <span class="wscp-pro-currency-symbol">%</span>
                                </div>
                            </div>
                            <div class="wscp-pro-payment-summary">
                                <div class="wscp-pro-payment-item">
                                    <span class="wscp-pro-payment-label">💰 Subtotal:</span>
                                    <span class="wscp-pro-payment-value">${formatCurrency(total, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-item">
                                    <span class="wscp-pro-payment-label">⚡ Descuento (${discount}%):</span>
                                    <span class="wscp-pro-payment-value">-${formatCurrency(total * discount / 100, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-item wscp-pro-payment-total">
                                    <span class="wscp-pro-payment-label">💵 Total con descuento:</span>
                                    <span class="wscp-pro-payment-value">${formatCurrency(discountedTotal, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-note">
                                    <span class="wscp-pro-note-icon">⚡</span>
                                    <span>Descuento por pago inmediato</span>
                                </div>
                            </div>
                        </div>
                    `;

                case 'credito_30':
                    const charge30 = conditions.chargePercentage || 0;
                    const totalWithCharge30 = total + (total * charge30 / 100);
                    return `
                        <div class="wscp-pro-payment-content">
                            <div class="wscp-pro-payment-field">
                                <label class="wscp-pro-label">📈 % Cargo por financiamiento (30 días):</label>
                                <div class="wscp-pro-input-with-currency">
                                    <input type="number" class="wscp-pro-input" id="wscp-pro-charge-percentage" 
                                           value="${charge30}" min="0" max="20" step="0.1">
                                    <span class="wscp-pro-currency-symbol">%</span>
                                </div>
                            </div>
                            <div class="wscp-pro-payment-summary">
                                <div class="wscp-pro-payment-item">
                                    <span class="wscp-pro-payment-label">💰 Subtotal:</span>
                                    <span class="wscp-pro-payment-value">${formatCurrency(total, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-item">
                                    <span class="wscp-pro-payment-label">📈 Cargo (${charge30}%):</span>
                                    <span class="wscp-pro-payment-value">+${formatCurrency(total * charge30 / 100, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-item wscp-pro-payment-total">
                                    <span class="wscp-pro-payment-label">💵 Total a 30 días:</span>
                                    <span class="wscp-pro-payment-value">${formatCurrency(totalWithCharge30, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-note">
                                    <span class="wscp-pro-note-icon">📅</span>
                                    <span>Pago a 30 días con cargo por financiamiento</span>
                                </div>
                            </div>
                        </div>
                    `;

                case 'credito_60':
                    const charge60 = conditions.chargePercentage || 0;
                    const totalWithCharge60 = total + (total * charge60 / 100);
                    return `
                        <div class="wscp-pro-payment-content">
                            <div class="wscp-pro-payment-field">
                                <label class="wscp-pro-label">📈 % Cargo por financiamiento (60 días):</label>
                                <div class="wscp-pro-input-with-currency">
                                    <input type="number" class="wscp-pro-input" id="wscp-pro-charge-percentage" 
                                           value="${charge60}" min="0" max="20" step="0.1">
                                    <span class="wscp-pro-currency-symbol">%</span>
                                </div>
                            </div>
                            <div class="wscp-pro-payment-summary">
                                <div class="wscp-pro-payment-item">
                                    <span class="wscp-pro-payment-label">💰 Subtotal:</span>
                                    <span class="wscp-pro-payment-value">${formatCurrency(total, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-item">
                                    <span class="wscp-pro-payment-label">📈 Cargo (${charge60}%):</span>
                                    <span class="wscp-pro-payment-value">+${formatCurrency(total * charge60 / 100, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-item wscp-pro-payment-total">
                                    <span class="wscp-pro-payment-label">💵 Total a 60 días:</span>
                                    <span class="wscp-pro-payment-value">${formatCurrency(totalWithCharge60, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-note">
                                    <span class="wscp-pro-note-icon">📅</span>
                                    <span>Pago a 60 días con cargo por financiamiento</span>
                                </div>
                            </div>
                        </div>
                    `;

                case 'mixto':
                    const advance = conditions.advance_payment || 50;
                    const advanceAmount = (total * advance) / 100;
                    const remainingAmount = total - advanceAmount;
                    return `
                        <div class="wscp-pro-payment-content">
                            <div class="wscp-pro-payment-field">
                                <label class="wscp-pro-label">💳 % Anticipo:</label>
                                <input type="number" class="wscp-pro-input" id="wscp-pro-advance-percentage" 
                                       value="${advance}" min="0" max="100" step="1">
                            </div>
                            <div class="wscp-pro-payment-field">
                                <label class="wscp-pro-label">📅 Días Restante:</label>
                                <input type="number" class="wscp-pro-input" id="wscp-pro-remaining-days" 
                                       value="${conditions.conditions || 30}" min="1" max="365">
                            </div>
                            <div class="wscp-pro-payment-summary">
                                <div class="wscp-pro-payment-item">
                                    <span class="wscp-pro-payment-label">💰 Anticipo:</span>
                                    <span class="wscp-pro-payment-value">${formatCurrency(advanceAmount, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-item">
                                    <span class="wscp-pro-payment-label">💵 Saldo:</span>
                                    <span class="wscp-pro-payment-value">${formatCurrency(remainingAmount, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-note">
                                    <span class="wscp-pro-note-icon">💳</span>
                                    <span>Anticipo ${advance}%, saldo a ${conditions.conditions || 30} días</span>
                                </div>
                            </div>
                        </div>
                    `;

                case 'personalizado':
                    return `
                        <div class="wscp-pro-payment-content">
                            <div class="wscp-pro-payment-field">
                                <label class="wscp-pro-label">📝 Condiciones Personalizadas:</label>
                                <textarea class="wscp-pro-textarea" id="wscp-pro-custom-conditions" 
                                          rows="4" placeholder="Ej: 50% anticipo, 30% contra entrega, 20% a 30 días">${conditions.custom_conditions}</textarea>
                            </div>
                        </div>
                    `;

                default:
                    return '';
            }
        }

        /**
         * Helper para aplicar descuentos o cargos (% o fijo)
         * @param {Object} params - { base, type, value, sign }
         * @returns {Object} { delta, newBase }
         */
        applyDelta({ base, type, value, sign }) {
            const delta = type === 'percent'
                ? (base * (value / 100)) * sign
                : (value * sign);
            return { delta, newBase: base + delta };
        }

        /**
         * Calcular totales con parámetros aplicados y condiciones de pago
         */
        computeTotals() {
            // Validar que state.items existe
            const items = this.state.items || {};

            // Calcular totales por categoría
            let direct = 0, support = 0, admin = 0, other = 0;

            if (items.direct && Array.isArray(items.direct)) {
                items.direct.forEach(item => {
                    direct += (item.units || 0) * (item.unit_cost || 0);
                });
            }
            if (items.support && Array.isArray(items.support)) {
                items.support.forEach(item => {
                    support += (item.units || 0) * (item.unit_cost || 0);
                });
            }
            if (items.admin && Array.isArray(items.admin)) {
                items.admin.forEach(item => {
                    admin += (item.units || 0) * (item.unit_cost || 0);
                });
            }
            if (items.other && Array.isArray(items.other)) {
                items.other.forEach(item => {
                    other += (item.units || 0) * (item.unit_cost || 0);
                });
            }

            const subtotalBase = direct + support + admin + other;

            // Array para almacenar ajustes (parámetros aplicados)
            const adjustments = [];

            // Obtener parámetros activos
            const activeIds = this.state.activeParamVarIds || [];
            const allParamVars = getParamVars();
            
            // Filtrar solo los parámetros activos y ordenar por 'order'
            const activeParams = allParamVars
                .filter(pv => activeIds.includes(pv.id) && pv.active)
                .sort((a, b) => (a.order || 0) - (b.order || 0));

            console.log('[WSCP Pro] 🧮 Parámetros activos para cálculo:', activeParams.length);

            // Base acumulativa para aplicar parámetros
            let runningBase = subtotalBase;

            // Aplicar cada parámetro en orden
            activeParams.forEach(pv => {
                let baseAmount = 0;

                // Determinar la base según el parámetro
                switch (pv.applyTo) {
                    case 'subtotal':
                        baseAmount = subtotalBase;
                        break;
                    case 'direct':
                        baseAmount = direct;
                        break;
                    case 'support':
                        baseAmount = support;
                        break;
                    case 'admin':
                        baseAmount = admin;
                        break;
                    case 'other':
                        baseAmount = other;
                        break;
                    case 'preTaxTotal':
                        baseAmount = runningBase;
                        break;
                    default:
                        baseAmount = subtotalBase;
                }

                // Calcular el monto del ajuste
                let amount = 0;
                if (pv.type === 'percent') {
                    amount = baseAmount * (pv.value / 100);
                } else {
                    amount = pv.value;
                }

                // Aplicar signo (sumar o restar)
                const sign = pv.operation === 'subtract' ? -1 : 1;
                amount = amount * sign;

                // Actualizar el total acumulativo
                runningBase += amount;

                // Agregar al array de ajustes
                adjustments.push({
                    id: pv.id,
                    name: pv.name || 'Parámetro',
                    type: pv.type,
                    value: pv.value,
                    sign: sign,
                    baseKey: pv.applyTo || 'subtotal',
                    baseAmount: baseAmount,
                    amount: amount
                });

                console.log('[WSCP Pro] ✅ Parámetro aplicado:', pv.name, '→', amount);
            });

            // ============================================
            // CONDICIONES DE PAGO (ANTES DE IMPUESTOS)
            // ============================================
            const pc = this.state.paymentConditions || {};
            let paymentInfo = { type: pc.type || 'lista' };

            // a) Descuento porcentual
            if (pc.discountPercentage && pc.discountPercentage > 0) {
                const { delta, newBase } = this.applyDelta({
                    base: runningBase,
                    type: 'percent',
                    value: pc.discountPercentage,
                    sign: -1
                });
                adjustments.push({
                    id: 'paycond:discount:percent',
                    name: pc.discountLabel ? `Descuento ${pc.discountLabel}` : `Descuento ${pc.discountPercentage}%`,
                    type: 'percent',
                    value: pc.discountPercentage,
                    sign: -1,
                    baseKey: 'subtotal',
                    baseAmount: runningBase,
                    amount: delta,
                    group: 'payment'
                });
                runningBase = newBase;
                paymentInfo.percentage = pc.discountPercentage;
                paymentInfo.label = pc.discountLabel || 'Descuento';
                console.log('[WSCP Pro] 💳 Descuento % aplicado:', delta);
            }

            // b) Descuento fijo
            if (pc.discountFixed && pc.discountFixed > 0) {
                const { delta, newBase } = this.applyDelta({
                    base: runningBase,
                    type: 'fixed',
                    value: pc.discountFixed,
                    sign: -1
                });
                adjustments.push({
                    id: 'paycond:discount:fixed',
                    name: pc.discountLabel ? `Descuento ${pc.discountLabel}` : 'Descuento fijo',
                    type: 'fixed',
                    value: pc.discountFixed,
                    sign: -1,
                    baseKey: 'subtotal',
                    baseAmount: runningBase,
                    amount: delta,
                    group: 'payment'
                });
                runningBase = newBase;
                paymentInfo.label = pc.discountLabel || 'Descuento fijo';
                console.log('[WSCP Pro] 💳 Descuento fijo aplicado:', delta);
            }

            // c) Cargo porcentual
            if (pc.chargePercentage && pc.chargePercentage > 0) {
                const { delta, newBase } = this.applyDelta({
                    base: runningBase,
                    type: 'percent',
                    value: pc.chargePercentage,
                    sign: +1
                });
                adjustments.push({
                    id: 'paycond:charge:percent',
                    name: pc.chargeLabel ? `Cargo ${pc.chargeLabel}` : `Cargo ${pc.chargePercentage}%`,
                    type: 'percent',
                    value: pc.chargePercentage,
                    sign: +1,
                    baseKey: 'subtotal',
                    baseAmount: runningBase,
                    amount: delta,
                    group: 'payment'
                });
                runningBase = newBase;
                paymentInfo.percentage = pc.chargePercentage;
                paymentInfo.label = pc.chargeLabel || 'Cargo';
                console.log('[WSCP Pro] 💳 Cargo % aplicado:', delta);
            }

            // d) Cargo fijo
            if (pc.chargeFixed && pc.chargeFixed > 0) {
                const { delta, newBase } = this.applyDelta({
                    base: runningBase,
                    type: 'fixed',
                    value: pc.chargeFixed,
                    sign: +1
                });
                adjustments.push({
                    id: 'paycond:charge:fixed',
                    name: pc.chargeLabel ? `Cargo ${pc.chargeLabel}` : 'Cargo fijo',
                    type: 'fixed',
                    value: pc.chargeFixed,
                    sign: +1,
                    baseKey: 'subtotal',
                    baseAmount: runningBase,
                    amount: delta,
                    group: 'payment'
                });
                runningBase = newBase;
                paymentInfo.label = pc.chargeLabel || 'Cargo fijo';
                console.log('[WSCP Pro] 💳 Cargo fijo aplicado:', delta);
            }

            // e) Condiciones tipo legacy (pronto_pago, credito_30, credito_60, mixto)
            if (pc.type && pc.type !== 'lista') {
                switch (pc.type) {
                    case 'pronto_pago':
                        if (pc.discountPercentage > 0 && !adjustments.find(a => a.id === 'paycond:discount:percent')) {
                            const { delta, newBase } = this.applyDelta({
                                base: runningBase,
                                type: 'percent',
                                value: pc.discountPercentage,
                                sign: -1
                            });
                            adjustments.push({
                                id: 'paycond:discount:percent',
                                name: 'Descuento por Pronto Pago',
                                type: 'percent',
                                value: pc.discountPercentage,
                                sign: -1,
                                baseKey: 'subtotal',
                                baseAmount: runningBase,
                                amount: delta,
                                group: 'payment'
                            });
                            runningBase = newBase;
                            paymentInfo.percentage = pc.discountPercentage;
                            paymentInfo.label = 'Descuento por Pronto Pago';
                            console.log('[WSCP Pro] 💳 Pronto pago aplicado:', delta);
                        }
                        break;
                    
                    case 'credito_30':
                    case 'credito_60':
                        if (pc.chargePercentage > 0 && !adjustments.find(a => a.id === 'paycond:charge:percent')) {
                            const { delta, newBase } = this.applyDelta({
                                base: runningBase,
                                type: 'percent',
                                value: pc.chargePercentage,
                                sign: +1
                            });
                            adjustments.push({
                                id: 'paycond:charge:percent',
                                name: 'Cargo por Crédito',
                                type: 'percent',
                                value: pc.chargePercentage,
                                sign: +1,
                                baseKey: 'subtotal',
                                baseAmount: runningBase,
                                amount: delta,
                                group: 'payment'
                            });
                            runningBase = newBase;
                            paymentInfo.percentage = pc.chargePercentage;
                            paymentInfo.label = 'Cargo por Crédito';
                            console.log('[WSCP Pro] 💳 Crédito aplicado:', delta);
                        }
                        break;
                    
                    case 'mixto':
                        // El mixto no modifica el total, solo la forma de pago
                        paymentInfo.advancePercentage = pc.advancePercentage || 50;
                        paymentInfo.remainingDays = pc.remainingDays || 30;
                        break;
                }
            }

            // ============================================
            // TOTAL ANTES DE IMPUESTOS
            // ============================================
            const preTaxTotal = Math.max(0, runningBase); // Clamping para evitar negativos

            // Validar que state.params existe
            const params = this.state.params || {};
            const tax_rate = params.tax_rate || 0;

            // ============================================
            // IMPUESTOS (DESPUÉS DE CONDICIONES DE PAGO)
            // ============================================
            const tax = preTaxTotal * (tax_rate / 100);
            let total = preTaxTotal + tax;

            // Aplicar impuesto adicional si está habilitado
            let additionalTax = 0;
            if (params.additional_tax_enabled && params.additional_tax_rate > 0) {
                additionalTax = total * (params.additional_tax_rate / 100);
                total += additionalTax;
                console.log('[WSCP Pro] 💼 Impuesto adicional aplicado:', {
                    rate: params.additional_tax_rate + '%',
                    baseAmount: preTaxTotal + tax,
                    additionalTax
                });
            }

            console.log('[WSCP Pro] 📊 Totales calculados:', {
                direct,
                support,
                admin,
                other,
                subtotal: subtotalBase,
                adjustments: adjustments.length,
                preTaxTotal,
                tax,
                additionalTax,
                total
            });

            // Calcular ajuste total de pago para compatibilidad
            const paymentAdjustments = adjustments.filter(a => a.group === 'payment');
            const paymentAdjustment = paymentAdjustments.reduce((sum, a) => sum + a.amount, 0);

            return {
                direct,
                support,
                admin,
                other,
                subtotal: subtotalBase,
                adjustments,      // ✅ Array de parámetros + condiciones de pago
                preTaxTotal,      // ✅ Total antes de impuestos (incluye condiciones de pago)
                tax,              // ✅ IVA sobre preTaxTotal
                additionalTax,    // ✅ Impuesto adicional
                total,            // ✅ Total final
                // Campos de compatibilidad (legacy)
                paymentAdjustment, // Suma de ajustes de pago
                paymentInfo,      // Info de la condición de pago
                baseWithPayment: preTaxTotal,  // Alias de preTaxTotal para compatibilidad
                util: 0,
                base: subtotalBase,
                paymentDiscount: paymentAdjustment < 0 ? Math.abs(paymentAdjustment) : 0
            };
        }

        /**
         * Calcular condiciones de pago
         */
        computePaymentConditions() {
            const conditions = this.state.paymentConditions || {};

            // Calcular base sin IVA para aplicar condiciones de pago
            let subtotal = 0;
            const items = this.state.items || {};
            const params = this.state.params || {};

            Object.values(items).forEach(categoryItems => {
                if (Array.isArray(categoryItems)) {
                    categoryItems.forEach(item => {
                        subtotal += (item.units || 0) * (item.unit_cost || 0);
                    });
                }
            });

            const admin = subtotal * ((params.admin_pct || 0) / 100);
            const util = subtotal * ((params.util_pct || 0) / 100);
            const base = subtotal + admin + util;

            let result = {
                type: conditions.type || 'lista',
                discountPercentage: conditions.discountPercentage || 0,
                chargePercentage: conditions.chargePercentage || 0,
                advancePercentage: conditions.advancePercentage || 50,
                remainingDays: conditions.remainingDays || 30,
                creditDays: conditions.creditDays || 30,
                customConditions: conditions.customConditions || '',
                discountAmount: 0,
                chargeAmount: 0,
                advanceAmount: 0,
                remainingAmount: 0,
                finalAmount: base
            };

            // Calcular montos según el tipo de pago (sobre la base sin IVA)
            switch (conditions.type) {
                case 'pronto_pago':
                    result.discountAmount = base * (result.discountPercentage / 100);
                    result.finalAmount = base - result.discountAmount;
                    break;

                case 'credito_30':
                case 'credito_60':
                    result.chargeAmount = base * (result.chargePercentage / 100);
                    result.finalAmount = base + result.chargeAmount;
                    break;

                case 'mixto':
                    result.advanceAmount = base * (result.advancePercentage / 100);
                    result.remainingAmount = base - result.advanceAmount;
                    result.finalAmount = base;
                    break;

                case 'lista':
                default:
                    result.finalAmount = base;
                    break;
            }

            return result;
        }

        /**
         * Calcular indicadores de rentabilidad
         */
        computeProfitabilityIndicators() {
            const totals = this.computeTotals();
            const params = this.state.params;

            // Utilidad neta = Total - Subtotal (incluye admin, utilidad e IVA)
            const netProfit = totals.total - totals.subtotal;

            // ROI del proyecto = Utilidad neta / Inversión inicial
            const roi = params.initial_investment > 0 ? (netProfit / params.initial_investment) * 100 : 0;

            // ROI anualizado = (1 + ROI)^(365/días del proyecto) – 1
            const roiDecimal = roi / 100;
            const annualizedRoi = params.project_days > 0 ?
                (Math.pow(1 + roiDecimal, 365 / params.project_days) - 1) * 100 : 0;

            // Payback = Inversión inicial / Flujo neto promedio por período
            const avgNetFlowPerPeriod = params.period_days > 0 ?
                (netProfit * params.period_days) / params.project_days : 0;
            const paybackPeriods = avgNetFlowPerPeriod > 0 ?
                params.initial_investment / avgNetFlowPerPeriod : 0;
            const paybackDays = paybackPeriods * params.period_days;

            // Tarifa efectiva por hora = Utilidad neta / Horas totales
            const effectiveHourlyRate = params.total_hours > 0 ?
                netProfit / params.total_hours : 0;

            return {
                netProfit,
                roi,
                annualizedRoi,
                paybackPeriods,
                paybackDays,
                effectiveHourlyRate
            };
        }

        /**
         * Actualizar totales
         */
        updateTotals() {
            this.$container.find('.wscp-pro-totals').html(`
                <h3>📊 Resumen</h3>
                ${this.getTotalsHTML()}
            `);
        }

        /**
         * Obtener HTML de resultados
         */
        getResultsHTML() {
            const totals = this.computeTotals();
            const categoryTotals = this.computeCategoryTotals();

            return `
                <div class="wscp-pro-results-container">
                    <div class="wscp-pro-results-header">
                        <div class="wscp-pro-pdf-logo-container">
                            <img id="wscp-pro-pdf-logo" 
                                 alt="Logo" 
                                 src="" 
                                 style="width:150px; height:auto; object-fit:contain; display:none;" />
                        </div>
                        <div class="wscp-pro-results-title-section">
                            <h2 class="wscp-pro-results-title">📊 Resultados de la Cotización</h2>
                            <p class="wscp-pro-results-subtitle">Análisis detallado de costos y cálculos</p>
                        </div>
                        <div class="wscp-pro-results-actions">
                            <button class="wscp-pro-btn wscp-pro-btn-success" data-action="export-excel">
                                <span class="wscp-pro-btn-icon">📊</span>
                                Exportar a Excel
                            </button>
                        </div>
                    </div>
                    
                    <div class="wscp-pro-results-grid">
                        <!-- TABLA 1: Desglose por Categoría de Items -->
                        <div class="wscp-pro-card wscp-pro-card-highlight">
                            <div class="wscp-pro-card-header">
                                <h3 class="wscp-pro-card-title">
                                    <span class="wscp-pro-card-icon">💰</span>
                                    Desglose por Categoría de Items
                                </h3>
                                <p class="wscp-pro-card-subtitle">Suma de items por cada categoría</p>
                            </div>
                            <div class="wscp-pro-card-content">
                                ${this.getCategoryBreakdownTableHTML(categoryTotals, totals)}
                            </div>
                        </div>
                        
                        <!-- TABLA 2: Totales Detallados con Parámetros -->
                        <div class="wscp-pro-card wscp-pro-card-highlight">
                            <div class="wscp-pro-card-header">
                                <h3 class="wscp-pro-card-title">
                                    <span class="wscp-pro-card-icon">📊</span>
                                    Totales Detallados
                                </h3>
                                <p class="wscp-pro-card-subtitle">Aplicación de parámetros y cálculo final</p>
                            </div>
                            <div class="wscp-pro-card-content">
                                ${this.getDetailedTotalsHTML()}
                            </div>
                        </div>
                        
                        <!-- Indicadores de Rentabilidad -->
                        <div class="wscp-pro-card wscp-pro-profitability-card">
                            <div class="wscp-pro-card-header">
                                <h3 class="wscp-pro-card-title">
                                    <span class="wscp-pro-card-icon">📈</span>
                                    Indicadores de Rentabilidad
                                </h3>
                                <p class="wscp-pro-card-subtitle">Análisis financiero del proyecto</p>
                            </div>
                            <div class="wscp-pro-card-content">
                                <div class="wscp-pro-profitability-params">
                                    <div class="wscp-pro-param-row">
                                        <div class="wscp-pro-param-group">
                                            <label class="wscp-pro-label">💰 Inversión Inicial:</label>
                                            <input type="number" class="wscp-pro-input" id="wscp-pro-initial-investment" 
                                                   value="${this.state.params.initial_investment}" min="0" step="0.01">
                                        </div>
                                        <div class="wscp-pro-param-group">
                                            <label class="wscp-pro-label">📅 Días del Proyecto:</label>
                                            <input type="number" class="wscp-pro-input" id="wscp-pro-project-days" 
                                                   value="${this.state.params.project_days}" min="1" step="1">
                                        </div>
                                    </div>
                                    <div class="wscp-pro-param-row">
                                        <div class="wscp-pro-param-group">
                                            <label class="wscp-pro-label">⏰ Horas Totales:</label>
                                            <input type="number" class="wscp-pro-input" id="wscp-pro-total-hours" 
                                                   value="${this.state.params.total_hours}" min="0" step="0.5">
                                        </div>
                                        <div class="wscp-pro-param-group">
                                            <label class="wscp-pro-label">🔄 Días por Período:</label>
                                            <input type="number" class="wscp-pro-input" id="wscp-pro-period-days" 
                                                   value="${this.state.params.period_days}" min="1" step="1">
                                        </div>
                                    </div>
                                </div>
                                ${this.getProfitabilityIndicatorsHTML()}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * TABLA 1: Obtener HTML de desglose por categoría de items
         */
        getCategoryBreakdownTableHTML(categoryTotals, totals) {
            return `
                <div class="wscp-pro-category-breakdown">
                    <div class="wscp-pro-breakdown-description">
                        <p>Esta tabla muestra la suma de todos los items agrupados por categoría antes de aplicar márgenes.</p>
                    </div>
                    
                    <div class="wscp-table-wrap">
                        <table class="wscp-table wscp-table--stack-sm wscp-pro-table wscp-pro-category-table">
                            <thead>
                                <tr class="wscp-pro-tr">
                                    <th class="wscp-pro-th wscp-pro-category-name">Categoría</th>
                                    <th class="wscp-pro-th wscp-pro-category-value">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr class="wscp-pro-tr">
                                    <td class="wscp-pro-td wscp-pro-category-name">
                                        <span class="wscp-pro-category-icon">👥</span>
                                        Recursos Directos
                                    </td>
                                    <td class="wscp-pro-td wscp-pro-category-value">
                                        ${formatCurrency(categoryTotals.direct, this.state.params.currency, this.state.params.exchange_rate)}
                                    </td>
                                </tr>
                                <tr class="wscp-pro-tr">
                                    <td class="wscp-pro-td wscp-pro-category-name">
                                        <span class="wscp-pro-category-icon">🛠️</span>
                                        Recursos de Apoyo
                                    </td>
                                    <td class="wscp-pro-td wscp-pro-category-value">
                                        ${formatCurrency(categoryTotals.support, this.state.params.currency, this.state.params.exchange_rate)}
                                    </td>
                                </tr>
                                <tr class="wscp-pro-tr">
                                    <td class="wscp-pro-td wscp-pro-category-name">
                                        <span class="wscp-pro-category-icon">🏢</span>
                                        Gastos Administrativos
                                    </td>
                                    <td class="wscp-pro-td wscp-pro-category-value">
                                        ${formatCurrency(categoryTotals.admin, this.state.params.currency, this.state.params.exchange_rate)}
                                    </td>
                                </tr>
                                <tr class="wscp-pro-tr">
                                    <td class="wscp-pro-td wscp-pro-category-name">
                                        <span class="wscp-pro-category-icon">📦</span>
                                        Otros Cargos
                                    </td>
                                    <td class="wscp-pro-td wscp-pro-category-value">
                                        ${formatCurrency(categoryTotals.other, this.state.params.currency, this.state.params.exchange_rate)}
                                    </td>
                                </tr>
                                <tr class="wscp-pro-tr wscp-pro-total-row">
                                    <td class="wscp-pro-td wscp-pro-category-name wscp-pro-total-label">
                                        <strong>Subtotal Base</strong>
                                    </td>
                                    <td class="wscp-pro-td wscp-pro-category-value wscp-pro-total-value">
                                        <strong>${formatCurrency(totals.subtotal, this.state.params.currency, this.state.params.exchange_rate)}</strong>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    
                    <div class="wscp-pro-breakdown-summary">
                        <div class="wscp-pro-summary-item">
                            <span class="wscp-pro-summary-label">Total de Items:</span>
                            <span class="wscp-pro-summary-value">${this.getTotalItemsCount()}</span>
                        </div>
                        <div class="wscp-pro-summary-item">
                            <span class="wscp-pro-summary-label">Moneda:</span>
                            <span class="wscp-pro-summary-value">${this.state.params.currency}</span>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Obtener resumen de condiciones de pago
         */
        getPaymentConditionsSummary() {
            const conditions = this.state.paymentConditions;
            const totals = this.computeTotals();

            switch (conditions.type) {
                case 'lista':
                    return `
                        <div class="wscp-pro-payment-summary-display">
                            <div class="wscp-pro-payment-summary-item">
                                <span class="wscp-pro-payment-summary-icon">💰</span>
                                <span class="wscp-pro-payment-summary-label">Pago de Lista</span>
                            </div>
                            <div class="wscp-pro-payment-summary-amount">
                                ${formatCurrency(totals.total_with_iva, this.state.params.currency, this.state.params.exchange_rate)}
                            </div>
                            <div class="wscp-pro-payment-summary-note">
                                Pago al precio de lista sin descuentos
                            </div>
                        </div>
                    `;

                case 'pronto_pago':
                    const discount = conditions.discountPercentage || 0;
                    const discountedTotal = totals.total_with_iva - (totals.total_with_iva * discount / 100);
                    return `
                        <div class="wscp-pro-payment-summary-display">
                            <div class="wscp-pro-payment-summary-item">
                                <span class="wscp-pro-payment-summary-icon">⚡</span>
                                <span class="wscp-pro-payment-summary-label">Pronto Pago</span>
                            </div>
                            <div class="wscp-pro-payment-breakdown">
                                <div class="wscp-pro-payment-breakdown-item">
                                    <span class="wscp-pro-payment-breakdown-label">💰 Subtotal</span>
                                    <span class="wscp-pro-payment-breakdown-amount">${formatCurrency(totals.total_with_iva, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-breakdown-item">
                                    <span class="wscp-pro-payment-breakdown-label">⚡ Descuento (${discount}%)</span>
                                    <span class="wscp-pro-payment-breakdown-amount">-${formatCurrency(totals.total_with_iva * discount / 100, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-breakdown-item wscp-pro-payment-total">
                                    <span class="wscp-pro-payment-breakdown-label">💵 Total con descuento</span>
                                    <span class="wscp-pro-payment-breakdown-amount">${formatCurrency(discountedTotal, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                            </div>
                            <div class="wscp-pro-payment-summary-note">
                                Descuento por pago inmediato
                            </div>
                        </div>
                    `;

                case 'credito_30':
                    const charge30 = conditions.chargePercentage || 0;
                    const totalWithCharge30 = totals.total_with_iva + (totals.total_with_iva * charge30 / 100);
                    return `
                        <div class="wscp-pro-payment-summary-display">
                            <div class="wscp-pro-payment-summary-item">
                                <span class="wscp-pro-payment-summary-icon">📅</span>
                                <span class="wscp-pro-payment-summary-label">Crédito 30 días</span>
                            </div>
                            <div class="wscp-pro-payment-breakdown">
                                <div class="wscp-pro-payment-breakdown-item">
                                    <span class="wscp-pro-payment-breakdown-label">💰 Subtotal</span>
                                    <span class="wscp-pro-payment-breakdown-amount">${formatCurrency(totals.total_with_iva, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-breakdown-item">
                                    <span class="wscp-pro-payment-breakdown-label">📈 Cargo (${charge30}%)</span>
                                    <span class="wscp-pro-payment-breakdown-amount">+${formatCurrency(totals.total_with_iva * charge30 / 100, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-breakdown-item wscp-pro-payment-total">
                                    <span class="wscp-pro-payment-breakdown-label">💵 Total a 30 días</span>
                                    <span class="wscp-pro-payment-breakdown-amount">${formatCurrency(totalWithCharge30, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                            </div>
                            <div class="wscp-pro-payment-summary-note">
                                Pago a 30 días con cargo por financiamiento
                            </div>
                        </div>
                    `;

                case 'credito_60':
                    const charge60 = conditions.chargePercentage || 0;
                    const totalWithCharge60 = totals.total_with_iva + (totals.total_with_iva * charge60 / 100);
                    return `
                        <div class="wscp-pro-payment-summary-display">
                            <div class="wscp-pro-payment-summary-item">
                                <span class="wscp-pro-payment-summary-icon">📅</span>
                                <span class="wscp-pro-payment-summary-label">Crédito 60 días</span>
                            </div>
                            <div class="wscp-pro-payment-breakdown">
                                <div class="wscp-pro-payment-breakdown-item">
                                    <span class="wscp-pro-payment-breakdown-label">💰 Subtotal</span>
                                    <span class="wscp-pro-payment-breakdown-amount">${formatCurrency(totals.total_with_iva, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-breakdown-item">
                                    <span class="wscp-pro-payment-breakdown-label">📈 Cargo (${charge60}%)</span>
                                    <span class="wscp-pro-payment-breakdown-amount">+${formatCurrency(totals.total_with_iva * charge60 / 100, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-breakdown-item wscp-pro-payment-total">
                                    <span class="wscp-pro-payment-breakdown-label">💵 Total a 60 días</span>
                                    <span class="wscp-pro-payment-breakdown-amount">${formatCurrency(totalWithCharge60, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                            </div>
                            <div class="wscp-pro-payment-summary-note">
                                Pago a 60 días con cargo por financiamiento
                            </div>
                        </div>
                    `;

                case 'mixto':
                    const advance = conditions.advance_payment || 50;
                    const advanceAmount = (totals.total * advance) / 100;
                    const remainingAmount = totals.total - advanceAmount;
                    return `
                        <div class="wscp-pro-payment-summary-display">
                            <div class="wscp-pro-payment-summary-item">
                                <span class="wscp-pro-payment-summary-icon">💳</span>
                                <span class="wscp-pro-payment-summary-label">Pago Mixto</span>
                            </div>
                            <div class="wscp-pro-payment-breakdown">
                                <div class="wscp-pro-payment-breakdown-item">
                                    <span class="wscp-pro-payment-breakdown-label">💰 Anticipo (${advance}%)</span>
                                    <span class="wscp-pro-payment-breakdown-amount">${formatCurrency(advanceAmount, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                                <div class="wscp-pro-payment-breakdown-item">
                                    <span class="wscp-pro-payment-breakdown-label">💵 Saldo</span>
                                    <span class="wscp-pro-payment-breakdown-amount">${formatCurrency(remainingAmount, this.state.params.currency, this.state.params.exchange_rate)}</span>
                                </div>
                            </div>
                            <div class="wscp-pro-payment-summary-note">
                                Anticipo ${advance}%, saldo a ${conditions.conditions || 30} días
                            </div>
                        </div>
                    `;

                case 'personalizado':
                    return `
                        <div class="wscp-pro-payment-summary-display">
                            <div class="wscp-pro-payment-summary-item">
                                <span class="wscp-pro-payment-summary-icon">⚙️</span>
                                <span class="wscp-pro-payment-summary-label">Condiciones Personalizadas</span>
                            </div>
                            <div class="wscp-pro-payment-summary-note">
                                ${conditions.custom_conditions || 'Sin condiciones definidas'}
                            </div>
                        </div>
                    `;

                default:
                    return `
                        <div class="wscp-pro-payment-summary-display">
                            <div class="wscp-pro-payment-summary-note">
                                No hay condiciones de pago definidas
                            </div>
                        </div>
                    `;
            }
        }

        /**
         * Calcular totales por categoría
         */
        computeCategoryTotals() {
            const totals = {
                direct: 0,
                support: 0,
                admin: 0,
                other: 0
            };

            Object.keys(totals).forEach(category => {
                this.state.items[category].forEach(item => {
                    totals[category] += (item.units || 0) * (item.unit_cost || 0);
                });
            });

            return totals;
        }

        /**
         * Obtener total de items en todas las categorías
         */
        getTotalItemsCount() {
            let total = 0;
            Object.keys(this.state.items).forEach(category => {
                total += this.state.items[category].length;
            });
            return total;
        }

        /**
         * Obtener HTML de variables guardadas (formato específico para cálculos - solo Usar)
         */
        getSavedVariablesHTML() {
            const variables = this.getSavedVariables();

            if (variables.length === 0) {
                return `
                    <div class="wscp-pro-saved-variables-container">
                        <div class="wscp-pro-saved-variables-header">
                            <span class="wscp-pro-saved-variables-icon">💾</span>
                            <h4 class="wscp-pro-saved-variables-title">Variables Guardadas</h4>
                        </div>
                        <div class="wscp-pro-empty-state">
                            <div class="wscp-pro-empty-icon">📝</div>
                            <div class="wscp-pro-empty-title">No hay variables guardadas</div>
                            <div class="wscp-pro-empty-text">
                                Guarda variables desde los items de cálculo para reutilizarlas
                            </div>
                        </div>
                    </div>
                `;
            }

            return `
                <div class="wscp-pro-saved-variables-container">
                    <div class="wscp-pro-saved-variables-header">
                        <span class="wscp-pro-saved-variables-icon">💾</span>
                        <h4 class="wscp-pro-saved-variables-title">Variables Guardadas</h4>
                    </div>
                    <div class="wscp-pro-saved-variables-grid">
                        ${variables.map(variable => this.getSavedVariableCardHTML(variable, false)).join('')}
                    </div>
                    <div class="wscp-pro-saved-variables-instruction">
                        Haz clic en cualquier variable para agregarla automáticamente
                    </div>
                </div>
            `;
        }

        /**
         * Obtener HTML de tarjeta de variable guardada (formato específico para cálculos)
         */
        getSavedVariableCardHTML(variable, showActions = true) {
            const total = (variable.units || 0) * (variable.unit_cost || 0);
            
            // Obtener categoría y chip
            const category = getVariableCategory(variable, variable.parentKey || 'other');
            const chip = renderCategoryChip(category);

            if (!showActions) {
                // Solo mostrar como tarjeta clickeable para usar (módulo de cálculos)
                return `
                    <div class="wscp-pro-saved-variable-card" 
                         data-action="use-variable" 
                         data-variable-id="${variable.id}"
                         data-category="${category}"
                         title="Haz clic para usar esta variable">
                        <div class="wscp-pro-saved-variable-header">
                            <span class="wscp-pro-saved-variable-name">${this.escapeHtml(variable.concept || 'Sin nombre')}</span>
                            ${chip}
                        </div>
                        <div class="wscp-pro-saved-variable-content">
                            <span class="wscp-pro-saved-variable-details">(${variable.units || 0} × ${formatCurrency(variable.unit_cost || 0, this.state.params.currency, this.state.params.exchange_rate)})</span>
                        </div>
                    </div>
                `;
            } else {
                // Mostrar con botones de acción (pestaña de variables)
                return this.getVariableCardHTML(variable, true, true);
            }
        }

        /**
         * Obtener HTML de una variable individual
         */
        getVariableCardHTML(variable, showUseButton = true, showEditDeleteButtons = true) {
            const total = (variable.units || 0) * (variable.unit_cost || 0);
            
            // Obtener categoría y chip
            const category = getVariableCategory(variable, variable.category || variable.parentKey || 'other');
            const chip = renderCategoryChip(category);
            
            const categoryNames = {
                direct: 'Recursos directos',
                support: 'Recursos de apoyo',
                admin: 'Gastos administrativos',
                other: 'Otros cargos'
            };

            // Generar botones de acción según el contexto
            let actionButtons = '';

            // Botón Usar
            if (showUseButton) {
                actionButtons += `
                    <button class="wscp-pro-btn wscp-pro-btn-success wscp-pro-btn-sm" 
                            data-action="use-variable" 
                            data-variable-id="${variable.id}"
                            title="Usar esta variable">
                        <span class="wscp-pro-btn-icon">+</span>
                        Usar
                    </button>
                `;
            }

            // Botones Editar y Eliminar
            if (showEditDeleteButtons) {
                actionButtons += `
                    <button class="wscp-pro-btn wscp-pro-btn-info wscp-pro-btn-sm" 
                            data-action="edit-variable" 
                            data-variable-id="${variable.id}"
                            title="Editar esta variable">
                        <span class="wscp-pro-btn-icon">✏️</span>
                        Editar
                    </button>
                    <button class="wscp-pro-btn wscp-pro-btn-error wscp-pro-btn-sm" 
                            data-action="delete-variable" 
                            data-variable-id="${variable.id}"
                            title="Eliminar esta variable">
                        <span class="wscp-pro-btn-icon">🗑️</span>
                        Eliminar
                    </button>
                `;
            }

            return `
                <div class="wscp-pro-variable-card" data-variable-id="${variable.id}" data-category="${category}">
                    <div class="wscp-pro-variable-header">
                        <div class="wscp-pro-variable-title">
                            <h4 class="wscp-pro-variable-name">${this.escapeHtml(variable.name || variable.concept || 'Sin nombre')}</h4>
                            ${chip}
                        </div>
                    </div>
                    
                    <div class="wscp-pro-variable-details">
                        <div class="wscp-pro-variable-detail">
                            <span class="wscp-pro-variable-icon">📦</span>
                            <span class="wscp-pro-variable-text">${variable.units || 0} unidades</span>
                        </div>
                        <div class="wscp-pro-variable-detail">
                            <span class="wscp-pro-variable-icon">💰</span>
                            <span class="wscp-pro-variable-text">${formatCurrency(variable.unit_cost || 0, this.state.params.currency, this.state.params.exchange_rate)} por unidad</span>
                        </div>
                        <div class="wscp-pro-variable-detail wscp-pro-variable-total">
                            <span class="wscp-pro-variable-icon">💵</span>
                            <span class="wscp-pro-variable-text">Total: ${formatCurrency(total, this.state.params.currency, this.state.params.exchange_rate)}</span>
                        </div>
                    </div>
                    
                    <div class="wscp-pro-variable-metadata">
                        <div class="wscp-pro-variable-meta">
                            <span class="wscp-pro-variable-icon">🔄</span>
                            <span class="wscp-pro-variable-text">Usado ${variable.usage_count || 0} veces</span>
                        </div>
                        <div class="wscp-pro-variable-meta">
                            <span class="wscp-pro-variable-icon">📅</span>
                            <span class="wscp-pro-variable-text">Creado ${this.formatDate(variable.created_at)}</span>
                        </div>
                    </div>
                    
                    <div class="wscp-pro-variable-actions">
                        ${actionButtons}
                    </div>
                </div>
            `;
        }

        /**
         * Obtener HTML de variables
         */
        getVariablesHTML() {
            return `
                <div class="wscp-pro-variables-container">
                    <div class="wscp-pro-variables-header">
                        <h2 class="wscp-pro-variables-title">💾 Variables Guardadas</h2>
                        <p class="wscp-pro-variables-subtitle">Gestiona tus variables reutilizables y parámetros de cálculo</p>
                    </div>
                    
                    <!-- División: Variables Ítems | Variables Parámetros -->
                    <div class="wscp-pro-variables-split">
                        
                        <!-- Columna 1: Variables Ítems -->
                        <section class="wscp-pro-variables-panel">
                            <header class="wscp-pro-variables-panel__head">
                                <h3>📦 Variables Ítems</h3>
                                <button type="button" class="wscp-pro-btn wscp-pro-btn-primary wscp-pro-btn-sm" data-action="create-variable">
                                    ➕ Nueva Variable
                                </button>
                            </header>
                            
                            <div class="wscp-pro-variables-controls">
                                <div class="wscp-pro-variables-filters">
                                    <label class="wscp-pro-label">Filtrar por categoría:</label>
                                    <select class="wscp-pro-select" id="wscp-pro-variable-filter">
                                        <option value="all">Todas las categorías</option>
                                        <option value="direct">Recursos directos</option>
                                        <option value="support">Recursos de apoyo</option>
                                        <option value="admin">Gastos administrativos</option>
                                        <option value="other">Otros cargos</option>
                                    </select>
                                </div>
                            </div>
                            
                            <div class="wscp-pro-variables-grid" id="wscp-pro-variables-grid">
                                ${this.getVariablesGridHTML()}
                            </div>
                        </section>
                        
                        <!-- Columna 2: Variables Parámetros -->
                        <section class="wscp-pro-variables-panel">
                            <header class="wscp-pro-variables-panel__head">
                                <h3>📊 Variables Parámetros</h3>
                                <button type="button" class="wscp-pro-btn wscp-pro-btn-primary wscp-pro-btn-sm" data-action="create-param-var">
                                    ➕ Nuevo Parámetro
                                </button>
                            </header>
                            
                            <div class="wscp-pro-saved-params-container">
                                <!-- Renderizado dinámicamente vía renderParamVars() -->
                            </div>
                        </section>
                        
                    </div>
                </div>
            `;
        }

        /**
         * Obtener HTML de historial
         */
        getHistoryHTML() {
            return `
                <div class="wscp-pro-versions-container">
                    <div class="wscp-pro-versions-header">
                        <h3 class="wscp-pro-versions-title">
                            <span class="wscp-pro-versions-icon">📋</span>
                            Gestión de Versiones
                        </h3>
                        <button class="wscp-pro-btn wscp-pro-btn-primary" data-action="create-version">
                            <span class="wscp-pro-btn-icon">➕</span>
                            Nueva Versión
                        </button>
                    </div>
                    
                    <div class="wscp-pro-versions-filters">
                        <div class="wscp-pro-filter-group">
                            <label class="wscp-pro-label">Cotización Padre:</label>
                            <select class="wscp-pro-select" id="wscp-pro-parent-quote-filter">
                                <option value="">Todas las cotizaciones</option>
                                ${this.getParentQuoteOptions()}
                            </select>
                        </div>
                        <div class="wscp-pro-filter-group">
                            <label class="wscp-pro-label">Categoría:</label>
                            <select class="wscp-pro-select" id="wscp-pro-category-filter">
                                <option value="">Todas las categorías</option>
                                ${this.getCategoryOptions()}
                            </select>
                        </div>
                        <div class="wscp-pro-filter-group">
                            <label class="wscp-pro-label">Estado:</label>
                            <select class="wscp-pro-select" id="wscp-pro-status-filter">
                                <option value="">Todos los estados</option>
                                <option value="draft">Borrador</option>
                                <option value="active">Activa</option>
                                <option value="archived">Archivada</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="wscp-pro-versions-grid">
                        ${this.getVersionsHTML()}
                    </div>
                </div>
            `;
        }

        /**
         * Obtener HTML de vista previa PDF
         */
        getPreviewHTML() {
            return `
                <div class="wscp-preview-container">
                    <div class="wscp-preview-header">
                        <h3 class="wscp-preview-title">
                            <span class="wscp-preview-icon">📄</span>
                            Vista Previa del PDF
                        </h3>
                        <div class="wscp-preview-actions">
                            <button class="wscp-preview-btn wscp-preview-refresh" data-action="refresh-preview">
                                <span class="wscp-preview-btn-icon">🔄</span>
                                Actualizar
                            </button>
                        </div>
                    </div>
                    
                    <div class="wscp-preview-content">
                        <div class="wscp-pdf-viewer-container wscp-hidden">
                            <div class="wscp-pdf-toolbar">
                                <button class="wscp-pdf-btn wscp-pdf-download" data-action="download-pdf">
                                    <span class="wscp-pdf-btn-icon">💾</span>
                                    Descargar PDF
                                </button>
                            </div>
                            <div class="wscp-pdf-content">
                                <iframe class="wscp-pdf-iframe" src="about:blank"></iframe>
                            </div>
                        </div>
                        
                        <div class="wscp-preview-loading-spinner">
                            <div class="wscp-spinner"></div>
                            <p class="wscp-loading-text">Generando vista previa...</p>
                        </div>
                        
                        <div class="wscp-preview-error wscp-hidden">
                            <div class="wscp-error-icon">⚠️</div>
                            <div class="wscp-error-message">Error al generar la vista previa</div>
                            <button class="wscp-retry-btn" data-action="retry-preview">Reintentar</button>
                        </div>
                        
                        <div class="wscp-preview-notice wscp-hidden">
                            <div class="wscp-preview-notice-icon">💡</div>
                            <div class="wscp-preview-notice-text">
                                Haz clic en "Actualizar" para generar la vista previa del PDF
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Obtener opciones de cotizaciones padre
         */
        getParentQuoteOptions() {
            const versions = this.getVersions();
            const parentQuotes = [...new Set(versions.map(v => v.parentQuote).filter(Boolean))];

            return parentQuotes.map(quote =>
                `<option value="${quote}">${quote}</option>`
            ).join('');
        }

        /**
         * Obtener opciones de categorías dinámicas
         */
        getCategoryOptions() {
            const versions = this.getVersions();
            const categories = [...new Set(versions.map(v => v.category).filter(Boolean))];

            return categories.map(category =>
                `<option value="${category}">${category}</option>`
            ).join('');
        }

        /**
         * Obtener HTML de versiones
         */
        getVersionsHTML(list) {
            const versions = Array.isArray(list) ? list : this.getVersions();

            if (versions.length === 0) {
                return `
                    <div class="wscp-pro-empty-state">
                        <div class="wscp-pro-empty-icon">📋</div>
                        <div class="wscp-pro-empty-title">No hay versiones guardadas</div>
                        <div class="wscp-pro-empty-text">
                            Crea tu primera versión para comenzar a gestionar diferentes propuestas y mantener un historial organizado de tus cotizaciones.
                        </div>
                    </div>
                `;
            }

            return versions.map(version => this.getVersionCardHTML(version)).join('');
        }

        /**
         * Obtener HTML de tarjeta de versión
         */
        getVersionCardHTML(version) {
            const totals = this.computeTotalsFromVersion(version);
            const statusClass = this.getStatusClass(version.status);
            const categoryIcon = this.getCategoryIcon(version.category);

            return `
               <article class="wscp-pro-version-card wscp-card ${statusClass}" data-version-id="${version.id}">
  <!-- Header -->
  <header class="wscp-pro-version-header wscp-card__header" role="heading" aria-level="3">
    <div class="wscp-pro-version-title">
      <span class="wscp-pro-version-icon">${categoryIcon}</span>
      <span class="wscp-pro-version-name">${version.name}</span>
    </div>
    <div class="wscp-pro-version-status">
      <span class="wscp-pro-status-badge wscp-pro-status-${version.status}">
        ${this.getStatusText(version.status)}
      </span>
    </div>
  </header>

  <!-- Body -->
  <section class="wscp-pro-version-details wscp-card__body">
    <div class="wscp-pro-version-info">
      <div class="wscp-pro-version-info-item">
        <span class="wscp-pro-info-label">📄 Cotización:</span>
        <span class="wscp-pro-info-value">${version.parentQuote || 'Sin padre'}</span>
      </div>
      <div class="wscp-pro-version-info-item">
        <span class="wscp-pro-info-label">🏷️ Categoría:</span>
        <span class="wscp-pro-info-value">${this.getCategoryName(version.category)}</span>
      </div>
      <div class="wscp-pro-version-info-item">
        <span class="wscp-pro-info-label">💰 Total:</span>
        <span class="wscp-pro-info-value">
          ${formatCurrency(totals.total, version.params?.currency || 'MXN', version.params?.exchange_rate || 1)}
        </span>
      </div>
      <div class="wscp-pro-version-info-item">
        <span class="wscp-pro-info-label">📅 Creada:</span>
        <span class="wscp-pro-info-value">${this.formatDate(version.created_at)}</span>
      </div>
    </div>

    ${version.description ? `
      <div class="wscp-pro-version-description">
        ${version.description}
      </div>` : ``}
  </section>

  <!-- Footer -->
  <footer class="wscp-pro-version-actions wscp-card__footer">
    <button type="button" class="wscp-pro-btn wscp-pro-btn-success wscp-pro-btn-sm"
            data-action="load-version" data-version-id="${version.id}">
      <span class="wscp-pro-btn-icon">📂</span> Cargar
    </button>
    <button type="button" class="wscp-pro-btn wscp-pro-btn-info wscp-pro-btn-sm"
            data-action="edit-version" data-version-id="${version.id}">
      <span class="wscp-pro-btn-icon">✏️</span> Editar
    </button>
    <button type="button" class="wscp-pro-btn wscp-pro-btn-warning wscp-pro-btn-sm"
            data-action="duplicate-version" data-version-id="${version.id}">
      <span class="wscp-pro-btn-icon">📋</span> Duplicar
    </button>
    <button type="button" class="wscp-pro-btn wscp-pro-btn-danger wscp-pro-btn-sm"
            data-action="delete-version" data-version-id="${version.id}">
      <span class="wscp-pro-btn-icon">🗑️</span> Eliminar
    </button>
  </footer>
</article>

            `;
        }

        /**
         * Obtener versiones del localStorage
         */
        getVersions() {
            console.log('[WSCP Pro] 📋 Obteniendo versiones del localStorage...');
            try {
                const versions = JSON.parse(localStorage.getItem('wscp-pro-versions') || '[]');
                console.log('[WSCP Pro] ✅ Versiones cargadas:', versions.length);
                return versions;
            } catch (e) {
                console.error('[WSCP Pro] ❌ Error cargando versiones:', e);
                return [];
            }
        }

        /**
         * Guardar versiones en localStorage
         */
        saveVersions(versions) {
            console.log('[WSCP Pro] 💾 Guardando versiones en localStorage...');
            console.log('[WSCP Pro] 📊 Cantidad de versiones a guardar:', versions.length);
            try {
                localStorage.setItem('wscp-pro-versions', JSON.stringify(versions));
                console.log('[WSCP Pro] ✅ Versiones guardadas exitosamente');
            } catch (e) {
                console.error('[WSCP Pro] ❌ Error guardando versiones:', e);
                showToast('Error al guardar versiones', 'error');
            }
        }

        /**
         * Obtener HTML del grid de variables para la pestaña de Variables (con CRUD completo)
         */
        getVariablesGridHTML() {
            const variables = this.getSavedVariables();

            if (variables.length === 0) {
                return `
                    <div class="wscp-pro-empty-state">
                        <div class="wscp-pro-empty-icon">💾</div>
                        <div class="wscp-pro-empty-title">No hay variables guardadas</div>
                        <div class="wscp-pro-empty-text">
                            Crea tu primera variable para comenzar a reutilizar conceptos en tus cotizaciones
                        </div>
                    </div>
                `;
            }

            return variables.map(variable => this.getVariableCardHTML(variable, true, true)).join('');
        }

        /**
         * Obtener variables guardadas del localStorage
         */
        getSavedVariables() {
            try {
                return JSON.parse(localStorage.getItem('wscp-pro-variables') || '[]');
            } catch (e) {
                return [];
            }
        }

        /**
         * Guardar variables en localStorage
         */
        saveVariables(variables) {
            try {
                localStorage.setItem('wscp-pro-variables', JSON.stringify(variables));
            } catch (e) {
                this.log('Error al guardar variables:', e);
            }
        }

        /**
         * Vincular eventos
         */
        bindEvents() {
            const self = this;

            // Pestañas principales
            this.$container.on('click', '.wscp-pro-tab', function (e) {
                e.preventDefault();
                const tab = $(this).data('tab');
                self.switchTab(tab);

                // Close mobile menu after tab selection
                if (window.innerWidth <= 768) {
                    const mobileTabs = document.getElementById('wscp-pro-mobile-tabs');
                    if (mobileTabs) {
                        mobileTabs.classList.add('wscp-pro-mobile-hidden');
                        mobileTabs.classList.remove('wscp-pro-mobile-visible');
                    }
                }
            });

            // Mobile menu toggle
            this.$container.on('click', '.wscp-pro-mobile-menu-toggle', function (e) {
                e.preventDefault();
                const mobileTabs = document.getElementById('wscp-pro-mobile-tabs');
                if (mobileTabs) {
                    mobileTabs.classList.toggle('wscp-pro-mobile-hidden');
                    mobileTabs.classList.toggle('wscp-pro-mobile-visible');
                }
            });

            // Pestañas de categorías
            this.$container.on('click', '.wscp-pro-category-tab', function (e) {
                e.preventDefault();
                const category = $(this).data('category');
                self.switchCategory(category);
            });

            // Inputs de items
            this.$container.on('input', '.wscp-pro-item-concept, .wscp-pro-item-units, .wscp-pro-item-cost', function () {
                const $this = $(this);
                const category = $this.data('category');
                const index = $this.data('index');
                const field = $this.data('field');
                const value = $this.val();

                self.updateItem(category, index, field, value);
            });

            // Parámetros
            this.$container.on('change', '#wscp-pro-currency, #wscp-pro-exchange-rate, #wscp-pro-admin-pct, #wscp-pro-util-pct, #wscp-pro-tax-rate, #wscp-pro-yearly-factor, #wscp-pro-initial-investment, #wscp-pro-project-days, #wscp-pro-total-hours, #wscp-pro-period-days', function () {
                const $this = $(this);
                const param = $this.attr('id').replace('wscp-pro-', '').replace(/-/g, '_');
                let value = $this.val();

                if (param === 'admin_pct' || param === 'util_pct' || param === 'tax_rate' || param === 'yearly_factor' || param === 'exchange_rate' ||
                    param === 'initial_investment' || param === 'project_days' || param === 'total_hours' || param === 'period_days') {
                    value = parseFloat(value);
                }

                self.updateParam(param, value);
                self.render(); // Re-renderizar para actualizar cálculos automáticamente
            });

            // Condiciones de pago
            this.$container.on('change', '#wscp-pro-payment-type', function () {
                const paymentType = $(this).val();
                self.updatePaymentConditions('type', paymentType);
                self.render(); // Re-renderizar para mostrar nuevo contenido
            });

            this.$container.on('change', '#wscp-pro-discount-percentage', function () {
                const percentage = parseFloat($(this).val());
                self.updatePaymentConditions('discountPercentage', percentage);
                self.render(); // Re-renderizar para actualizar cálculos
            });

            this.$container.on('change', '#wscp-pro-charge-percentage', function () {
                const percentage = parseFloat($(this).val());
                self.updatePaymentConditions('chargePercentage', percentage);
                self.render(); // Re-renderizar para actualizar cálculos
            });

            // Event listeners para parámetros de cálculo (porcentajes)
            this.$container.on('change', '#wscp-pro-currency', function () {
                const currency = $(this).val();
                self.updateParam('currency', currency);
                self.render(); // Re-renderizar para mostrar/ocultar tipo de cambio
            });

            this.$container.on('input', '#wscp-pro-exchange-rate', function () {
                const rate = parseFloat($(this).val()) || 1;
                self.updateParam('exchange_rate', rate);
                self.refreshTotalsEverywhere();
            });

            this.$container.on('input', '#wscp-pro-admin-pct', function () {
                const pct = parseFloat($(this).val()) || 0;
                self.updateParam('admin_pct', pct);
                self.refreshTotalsEverywhere();
            });

            this.$container.on('input', '#wscp-pro-util-pct', function () {
                const pct = parseFloat($(this).val()) || 0;
                self.updateParam('util_pct', pct);
                self.refreshTotalsEverywhere();
            });

            this.$container.on('input', '#wscp-pro-tax-rate', function () {
                const pct = parseFloat($(this).val()) || 0;
                self.updateParam('tax_rate', pct);
                self.refreshTotalsEverywhere();
            });

            // Event listener para el toggle del impuesto adicional
            this.$container.on('change', '#wscp-pro-additional-tax-enabled', function () {
                const enabled = $(this).is(':checked');
                self.updateParam('additional_tax_enabled', enabled);
                
                // Habilitar/deshabilitar el input de tasa
                const $input = self.$container.find('#wscp-pro-additional-tax-rate');
                $input.prop('disabled', !enabled);
                
                // Actualizar el mensaje de ayuda
                const $help = self.$container.find('.wscp-pro-additional-tax-group .wscp-pro-input-help');
                $help.html(enabled ? '✅ Impuesto adicional activo' : '⚪ Impuesto adicional desactivado');
                
                console.log('[WSCP Pro] 💼 Impuesto adicional', enabled ? 'activado' : 'desactivado');
                self.refreshTotalsEverywhere();
            });

            // Event listener para el valor del impuesto adicional
            this.$container.on('input', '#wscp-pro-additional-tax-rate', function () {
                const rate = parseFloat($(this).val()) || 0;
                self.updateParam('additional_tax_rate', rate);
                console.log('[WSCP Pro] 💼 Tasa de impuesto adicional:', rate + '%');
                self.refreshTotalsEverywhere();
            });

            this.$container.on('input', '#wscp-pro-yearly-factor', function () {
                const factor = parseFloat($(this).val()) || 12;
                self.updateParam('yearly_factor', factor);
                self.refreshTotalsEverywhere();
            });

            // Event listeners para parámetros de cliente y empresa
            this.$container.on('input', '#wscp-pro-quote-name, #wscp-pro-client, #wscp-pro-email, #wscp-pro-project, #wscp-pro-address, #wscp-pro-notes, #wscp-pro-company-name, #wscp-pro-company-email, #wscp-pro-company-phone, #wscp-pro-company-address, #wscp-pro-bank-name, #wscp-pro-bank-account, #wscp-pro-clabe, #wscp-pro-beneficiary, #wscp-pro-signature-name, #wscp-pro-signature-role', function () {
                const $this = $(this);
                const field = $this.attr('id').replace('wscp-pro-', '');
                const value = $this.val();

                // Mapear nombres de campos del HTML a nombres del estado JavaScript
                const fieldMapping = {
                    'quote-name': 'quote_name',
                    'company-name': 'company_name',
                    'company-email': 'company_email',
                    'company-phone': 'company_phone',
                    'company-address': 'company_address',
                    'bank-name': 'bank_name',
                    'bank-account': 'bank_account',
                    'signature-name': 'signature_name',
                    'signature-role': 'signature_role'
                };

                const mappedField = fieldMapping[field] || field;

                console.log('[WSCP Pro] Event listener activado - Campo:', field, 'Mapeado a:', mappedField, 'Valor:', value);
                self.updateClientParam(mappedField, value);
            });

            this.$container.on('change', '#wscp-pro-credit-days', function () {
                const days = parseInt($(this).val());
                self.updatePaymentConditions('creditDays', days);
                self.render(); // Re-renderizar para actualizar cálculos
            });

            this.$container.on('change', '#wscp-pro-advance-percentage', function () {
                const percentage = parseFloat($(this).val());
                self.updatePaymentConditions('advancePercentage', percentage);
                self.render(); // Re-renderizar para actualizar cálculos
            });

            this.$container.on('change', '#wscp-pro-remaining-days', function () {
                const days = parseInt($(this).val());
                self.updatePaymentConditions('remainingDays', days);
                self.render(); // Re-renderizar para actualizar cálculos
            });

            this.$container.on('input', '#wscp-pro-custom-conditions', function () {
                const conditions = $(this).val();
                self.updatePaymentConditions('customConditions', conditions);
            });

            // Botones de acción
            this.$container.on('click', '[data-action]', function (e) {
                e.preventDefault();
                const action = $(this).data('action');
                const category = $(this).data('category');
                const index = $(this).data('index');
                const variableId = $(this).data('variable-id');
                const versionId = $(this).data('version-id');

                switch (action) {
                    case 'add-item':
                        self.addItem(category);
                        break;
                    case 'remove-item':
                        self.removeItem(category, index);
                        break;
                    case 'save-variable':
                        self.saveVariable(category, index);
                        break;
                    case 'use-variable':
                        self.useVariable(variableId);
                        break;
                    case 'create-variable':
                        self.createVariable();
                        break;
                    case 'edit-variable':
                        self.editVariable(variableId);
                        break;
                    case 'delete-variable':
                        self.deleteVariable(variableId);
                        break;
                    case 'create-version':
                        self.createVersion();
                        break;
                    case 'create-param-var':
                        openParamVarModal(null);
                        break;
                    case 'edit-param':
                        const paramId = parseInt($(this).closest('.wscp-pro-param-item').data('id'));
                        const param = getParamVars().find(p => p.id === paramId);
                        if (param) {
                            openParamVarModal(param);
                        }
                        break;
                    case 'delete-param':
                        const deleteParamId = parseInt($(this).closest('.wscp-pro-param-item').data('id'));
                        const deleteParam = getParamVars().find(p => p.id === deleteParamId);
                        if (deleteParam && confirm(`¿Eliminar parámetro "${deleteParam.name}"?`)) {
                            deleteParamVar(deleteParamId);
                            renderParamVars(self.$container.find('.wscp-pro-saved-params-container'));
                            self.refreshTotalsEverywhere();
                            showToast('Parámetro eliminado', 'success');
                        }
                        break;
                    case 'load-version':
                        console.log('[WSCP Pro] 🔄 Event listener: Cargar versión', versionId);
                        self.loadVersion(versionId, { stay: true });
                        notifySuccess('Versión cargada', 'Se aplicaron los datos a la cotización');
                        break;
                    case 'edit-version':
                        console.log('[WSCP Pro] ✏️ Event listener: Editar versión', versionId);
                        const versions = self.getVersions();
                        const version = versions.find(v => v.id == versionId);
                        console.log('[WSCP Pro] 🎯 Versión encontrada para editar:', version);
                        if (version) {
                            self.showVersionModal(version);
                            notifyInfo('Editando versión', 'Guarda para aplicar cambios');
                        } else {
                            console.error('[WSCP Pro] ❌ No se encontró la versión para editar');
                            notifyError('Versión no encontrada');
                        }
                        break;
                    case 'duplicate-version':
                        // ⚠️ REMOVIDO: Este caso se maneja en el handler específico de .wscpHistory (línea ~2493)
                        // para evitar doble disparo
                        console.log('[WSCP Pro] ⚠️ duplicate-version manejado por .wscpHistory, ignorando aquí');
                        break;
                    case 'delete-version':
                        console.log('[WSCP Pro] 🗑️ Event listener: Eliminar versión', versionId);
                        self.confirm({
                            title: 'Eliminar versión',
                            message: 'Esta acción no se puede deshacer.',
                            confirmText: 'Eliminar',
                            variant: 'danger',
                            onConfirm: () => {
                                self.deleteVersion(versionId);
                                notifySuccess('Versión eliminada');
                                self.renderHistory();
                            }
                        });
                        break;
                    case 'save-version':
                        console.log('[WSCP Pro] 💾 Event listener: Guardar versión', versionId);
                        const allVersions = self.getVersions();
                        const targetVersion = allVersions.find(v => v.id == versionId);
                        console.log('[WSCP Pro] 🎯 Versión objetivo para guardar:', targetVersion);
                        self.saveVersionFromModal(targetVersion);
                        break;
                    case 'export-excel':
                        self.exportToExcel();
                        break;
                    case 'export-pdf':
                        self.exportToPDF();
                        break;
                }
            });

            // Filtro de variables por categoría
            this.$container.on('change', '#wscp-pro-variable-filter', function () {
                const filter = $(this).val();
                self.filterVariablesByCategory(filter);
            });

            // Toggle activo/inactivo de variables parámetros
            this.$container.on('change', '.wscp-pro-saved-params-container .wscp-pro-param-toggle', function (e) {
                const $checkbox = $(this);
                const $item = $checkbox.closest('.wscp-pro-param-item');
                const id = parseInt($item.data('id'));
                const isActive = $checkbox.is(':checked');

                console.log('[WSCP Pro] 🔄 Toggle parámetro:', id, isActive ? 'Activado' : 'Desactivado');

                updateParamVar(id, { active: isActive });

                // Actualizar clase visual
                $item.toggleClass('wscp-pro-param-inactive', !isActive);
                $item.toggleClass('wscp-pro-param-active', isActive);

                // Recalcular totales
                self.refreshTotalsEverywhere();

                showToast(
                    isActive ? 'Parámetro activado' : 'Parámetro desactivado',
                    'info'
                );
            });

            // ===== PICKER DE VARIABLES PARÁMETRO (en sección Parámetros) =====
            
            // Debug: log cuando se hace clic en cualquier checkbox
            this.$container.on('click', 'input[type="checkbox"]', function (e) {
                console.log('[WSCP Pro] 🖱️ Click en checkbox:', $(this).attr('data-action'), 'Checked:', this.checked);
            });
            
            // Toggle usar/no usar parámetro en el picker (click en toda la card)
            this.$container.on('click', '[data-action="toggle-paramvar"]', function (e) {
                e.preventDefault();
                console.log('[WSCP Pro] 🎯 Click en card de parámetro');
                
                const $card = $(this);
                const id = parseInt($card.data('paramvar-id'));
                const isActive = $card.data('active') === 'true' || $card.data('active') === true;

                console.log('[WSCP Pro] 🔄 Toggle parámetro:', id, 'Estado actual:', isActive);
                console.log('[WSCP Pro] 🆔 ID del parámetro:', id);

                // Actualizar estado
                self.state.activeParamVarIds = self.state.activeParamVarIds || [];
                const idx = self.state.activeParamVarIds.indexOf(id);
                const willActivate = !isActive;

                if (willActivate && idx === -1) {
                    // Activar parámetro
                    self.state.activeParamVarIds.push(id);
                    $card.addClass('wscp-pro-paramvar-active')
                         .attr('data-active', 'true')
                         .data('active', true);
                    console.log('[WSCP Pro] ✅ Parámetro activado, IDs activos:', self.state.activeParamVarIds);
                } else if (!willActivate && idx !== -1) {
                    // Desactivar parámetro
                    self.state.activeParamVarIds.splice(idx, 1);
                    $card.removeClass('wscp-pro-paramvar-active')
                         .attr('data-active', 'false')
                         .data('active', false);
                    console.log('[WSCP Pro] ➖ Parámetro desactivado, IDs activos:', self.state.activeParamVarIds);
                }

                // Actualizar contenedor de parámetros activos
                console.log('[WSCP Pro] 🔄 Actualizando contenedor de parámetros activos...');
                const $activeContainer = self.$container.find('#wscp-pro-active-params-container');
                console.log('[WSCP Pro] 📦 Contenedor activos encontrado:', $activeContainer.length);
                
                const newHTML = self.getActiveParamsHTML();
                console.log('[WSCP Pro] 📝 HTML generado:', newHTML.substring(0, 100));
                
                $activeContainer.html(newHTML);

                // Recalcular totales (debe incluir estos parámetros)
                self.refreshTotalsEverywhere();

                showToast(
                    willActivate ? 'Parámetro agregado' : 'Parámetro removido',
                    'success'
                );
            });

            // Quitar parámetro activo (botón 🗑️ en el input)
            this.$container.on('click', '[data-action="remove-active-param"]', function (e) {
                e.preventDefault();
                const $btn = $(this);
                const id = parseInt($btn.data('param-id'));

                console.log('[WSCP Pro] 🗑️ Quitando parámetro activo:', id);

                // Remover del estado
                self.state.activeParamVarIds = self.state.activeParamVarIds || [];
                const idx = self.state.activeParamVarIds.indexOf(id);
                if (idx !== -1) {
                    self.state.activeParamVarIds.splice(idx, 1);
                }

                // Actualizar contenedor de parámetros activos
                self.$container.find('#wscp-pro-active-params-container').html(self.getActiveParamsHTML());

                // Actualizar estado de la card en el picker
                self.$container.find(`.wscp-pro-paramvar-card[data-paramvar-id="${id}"]`)
                    .removeClass('wscp-pro-paramvar-active')
                    .attr('data-active', 'false')
                    .data('active', false);

                // Recalcular totales
                self.refreshTotalsEverywhere();

                showToast('Parámetro removido', 'info');
            });

            // Cambio de valor en parámetro dinámico
            this.$container.on('change', '.wscp-pro-dynamic-param-input', function (e) {
                const $input = $(this);
                const id = parseInt($input.data('param-id'));
                const value = parseFloat($input.val()) || 0;

                console.log('[WSCP Pro] 📝 Valor de parámetro actualizado:', id, value);

                // Guardar en estado
                self.state.params[`param_${id}`] = value;

                // Recalcular
                self.refreshTotalsEverywhere();
            });

            // Filtros de versiones - con render parcial
            this.$container.off('change.wscpFilters').on('change.wscpFilters',
                '#wscp-pro-parent-quote-filter, #wscp-pro-category-filter, #wscp-pro-status-filter',
                (e) => {
                    e.preventDefault();
                    const parent = $('#wscp-pro-parent-quote-filter').val() || '';
                    const cat = $('#wscp-pro-category-filter').val() || '';
                    const status = $('#wscp-pro-status-filter').val() || '';

                    let list = self.getVersions();
                    if (parent) list = list.filter(v => (v.parentQuote || '') === parent);
                    if (cat) list = list.filter(v => (v.category || '') === cat);
                    if (status) list = list.filter(v => (v.status || '') === status);

                    const html = list.length ? list.map(v => self.getVersionCardHTML(v)).join('') :
                        `<div class="wscp-pro-empty-state">
                            <div class="wscp-pro-empty-icon">📋</div>
                            <div class="wscp-pro-empty-title">No hay versiones</div>
                            <div class="wscp-pro-empty-text">Ajusta filtros o crea una nueva versión.</div>
                        </div>`;
                    self.$container.find('.wscp-pro-versions-grid').html(html);
                }
            );

            // Acciones de tarjetas (cargar/editar/duplicar/eliminar) - delegación al contenedor
            this.$container.off('click.wscpHistory').on('click.wscpHistory', '.wscp-pro-versions-grid [data-action]', function (e) {
                e.preventDefault();
                e.stopPropagation();
                const $btn = $(this);
                const action = $btn.data('action');
                const id = String($btn.data('version-id') || '');

                // ===== PREVENCIÓN DE DOBLE CLICK =====
                // Verificar si el botón ya está ocupado
                if ($btn.data('busy') === 1) {
                    console.log('[WSCP Pro] ⚠️ Botón ocupado, ignorando click');
                    return;
                }

                try {
                    switch (action) {
                        case 'load-version':
                            // Cargar datos pero permanecer en Historial
                            self.loadVersion(id, { stay: true });
                            notifySuccess('Versión cargada', 'Se aplicaron los datos a la cotización');
                            break;

                        case 'edit-version':
                            self.editVersion(id);  // abre modal de edición
                            break;

                        case 'duplicate-version':
                            // ===== LOCK POR BOTÓN =====
                            $btn.data('busy', 1);
                            $btn.prop('disabled', true);
                            const originalHtml = $btn.html();
                            $btn.html('<span class="wscp-pro-btn-icon">⏳</span> Duplicando...');

                            // ===== LOCK GLOBAL (opcional) =====
                            if (self._duplicateBusy) {
                                console.log('[WSCP Pro] ⚠️ Duplicación global en proceso, ignorando');
                                $btn.data('busy', 0);
                                $btn.prop('disabled', false);
                                $btn.html(originalHtml);
                                return;
                            }
                            self._duplicateBusy = true;

                            Promise.resolve()
                                .then(() => {
                                    console.log('[WSCP Pro] 📋 Duplicando versión:', id);
                                    return self.duplicateVersion(id);
                                })
                                .then(() => {
                                    // Refresca grid en la MISMA pestaña
                                    if (self.currentTab === 'history' && self.renderHistory) {
                                        self.renderHistory();
                                    }
                                    notifySuccess('Versión duplicada', 'Se creó una copia en Borrador');
                                })
                                .catch((err) => {
                                    console.error('[WSCP Pro] ❌ Error al duplicar:', err);
                                    notifyError('No se pudo duplicar la versión');
                                })
                                .finally(() => {
                                    // Libera locks
                                    self._duplicateBusy = false;
                                    
                                    // Si el botón aún existe (no se re-renderizó), re-habilítalo
                                    if ($btn.closest('body').length) {
                                        $btn.data('busy', 0);
                                        $btn.prop('disabled', false);
                                        $btn.html(originalHtml);
                                    }
                                });
                            break;

                        case 'delete-version':
                            // ===== LOCK POR BOTÓN =====
                            if ($btn.data('busy') === 1) return;
                            $btn.data('busy', 1);

                            self.confirm({
                                title: 'Eliminar versión',
                                message: 'Esta acción no puede deshacerse.',
                                confirmText: 'Eliminar',
                                variant: 'danger',
                                onConfirm: () => {
                                    try {
                                        self.deleteVersion(id);
                                        self.renderHistory();
                                        notifySuccess('Versión eliminada');
                                    } catch (err) {
                                        console.error('[WSCP Pro] ❌ Error al eliminar:', err);
                                        notifyError('No se pudo eliminar la versión');
                                    } finally {
                                        // Liberar lock (si el botón aún existe)
                                        if ($btn.closest('body').length) {
                                            $btn.data('busy', 0);
                                        }
                                    }
                                },
                                onCancel: () => {
                                    // Liberar lock si cancela
                                    $btn.data('busy', 0);
                                }
                            });
                            break;

                        case 'create-version':
                            self.createVersion();  // abre modal de nueva versión
                            break;
                    }
                } catch (err) {
                    console.error(err);
                    notifyError('Acción no completada', String(err?.message || err));
                }
            });

            // Prevenir submits accidentales en formularios
            this.$container.on('submit', 'form', function (e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('[WSCP Pro] ⚠️ Submit de formulario prevenido - usar AJAX');
                notifyInfo('Formulario', 'Usa los botones de acción para guardar');
            });

            // Asegurar que todos los botones dentro de formularios tengan type="button"
            this.$container.on('click', 'form button:not([type])', function (e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('[WSCP Pro] ⚠️ Botón sin type prevenido');
                notifyInfo('Botón', 'Este botón necesita type="button" para funcionar correctamente');
            });
        }

        /**
         * Cambiar pestaña
         */
        switchTab(tab) {
            this.state.currentTab = tab;

            // Actualizar pestañas activas
            this.$container.find('.wscp-pro-tab').removeClass('wscp-pro-tab-active');
            this.$container.find(`[data-tab="${tab}"]`).addClass('wscp-pro-tab-active');

            // Mostrar contenido correspondiente
            this.$container.find('.wscp-pro-tab-content').addClass('wscp-pro-hidden');
            this.$container.find(`#wscp-pro-tab-${tab}`).removeClass('wscp-pro-hidden');

            // Renderizar contenido específico
            if (tab === 'params') {
                // Forzar renderizado de la pestaña de parámetros
                const paramsHTML = this.getParamsHTML();
                this.$container.find('#wscp-pro-tab-params').html(paramsHTML);
                console.log('[WSCP Pro] Pestaña parámetros renderizada:', paramsHTML.substring(0, 200));
                
                // Vincular eventos de imagen PDF
                this.bindPdfImageEvents();
            } else if (tab === 'results') {
                this.$container.find('#wscp-pro-tab-results').html(this.getResultsHTML());
                // Actualizar logo en resultados
                this.refreshPdfBindings();
            } else if (tab === 'variables') {
                this.$container.find('#wscp-pro-tab-variables').html(this.getVariablesHTML());
                // Renderizar variables parámetros
                renderParamVars(this.$container.find('.wscp-pro-saved-params-container'));
            } else if (tab === 'history') {
                this.$container.find('#wscp-pro-tab-history').html(this.getHistoryHTML());
                // Asegurar diseño de tarjetas
                this.ensureCardsInHistory();
            } else if (tab === 'preview') {
                this.$container.find('#wscp-pro-tab-preview').html(this.getPreviewHTML());
                this.initPreviewTab();
            }
        }

        /**
         * Inicializar pestaña de vista previa
         */
        initPreviewTab() {
            const self = this;

            console.log('[WSCP Pro] Inicializando pestaña de vista previa');
            console.log('[WSCP Pro] Container:', this.$container);
            console.log('[WSCP Pro] Botón encontrado:', this.$container.find('.wscp-preview-refresh').length);

            // Eventos de la vista previa
            this.$container.off('click.preview').on('click.preview', '[data-action="refresh-preview"]', function () {
                console.log('[WSCP Pro] Botón Actualizar clickeado');
                console.log('[WSCP Pro] Elemento clickeado:', this);
                console.log('[WSCP Pro] Event listener funcionando correctamente');
                self.generatePreview();
            });

            // Event listener adicional más específico para el botón de actualizar
            this.$container.off('click.refresh').on('click.refresh', '.wscp-preview-refresh', function (e) {
                e.preventDefault();
                console.log('[WSCP Pro] Botón Actualizar clickeado (event listener específico)');
                console.log('[WSCP Pro] Elemento clickeado:', this);
                self.generatePreview();
            });

            // Event listener global como último recurso
            this.$container.off('click.global').on('click.global', 'button', function (e) {
                const $btn = $(this);
                if ($btn.hasClass('wscp-preview-refresh') || $btn.attr('data-action') === 'refresh-preview') {
                    e.preventDefault();
                    console.log('[WSCP Pro] Botón Actualizar clickeado (event listener global)');
                    console.log('[WSCP Pro] Elemento clickeado:', this);
                    self.generatePreview();
                }
            });

            this.$container.off('click.preview').on('click.preview', '[data-action="retry-preview"]', function () {
                self.generatePreview();
            });

            this.$container.off('click.preview').on('click.preview', '[data-action="download-pdf"]', function () {
                self.downloadPdf();
            });

            // Mostrar mensaje inicial
            this.showPreviewNotice();

            // Hacer el botón accesible globalmente para debugging
            window.testPreviewButton = () => {
                console.log('[WSCP Pro] Función de prueba ejecutada desde consola');
                self.generatePreview();
            };
        }

        /**
         * Generar vista previa
         */
        generatePreview() {
            const self = this;

            // Mostrar loading
            this.showPreviewLoading();

            // Obtener datos actuales
            const quoteData = this.getQuoteData();

            console.log('[WSCP Pro] Generando vista previa con datos:', quoteData);
            console.log('[WSCP Pro] Nonce:', wscpProConfig.nonce);

            // Hacer petición al endpoint
            $.ajax({
                url: '/wp-json/wscp/v1/preview-html',
                method: 'POST',
                data: {
                    quote_data: JSON.stringify(quoteData),
                    nonce: wscpProConfig.nonce || ''
                },
                success: function (response) {
                    console.log('[WSCP Pro] Respuesta del servidor:', response);
                    console.log('[WSCP Pro] HTML recibido:', response.data ? response.data.html : 'No hay HTML');
                    console.log('[WSCP Pro] Longitud del HTML:', response.data ? response.data.html.length : 'No hay HTML');

                    if (response.success && response.data) {
                        self.displayPreview(response.data.html || response.data);
                    } else {
                        const errorMsg = response.data || response.message || 'Error al generar la vista previa';
                        console.error('[WSCP Pro] Error en respuesta:', errorMsg);
                        self.showPreviewError(errorMsg);
                    }
                },
                error: function (xhr, status, error) {
                    console.error('[WSCP Pro] Error AJAX:', xhr, status, error);
                    console.error('[WSCP Pro] Response text:', xhr.responseText);
                    let errorMsg = 'Error de conexión: ' + error;
                    if (xhr.responseText) {
                        try {
                            const errorResponse = JSON.parse(xhr.responseText);
                            errorMsg = errorResponse.message || errorResponse.data || errorMsg;
                        } catch (e) {
                            errorMsg = xhr.responseText || errorMsg;
                        }
                    }
                    self.showPreviewError(errorMsg);
                }
            });
        }

        /**
         * Mostrar vista previa
         */
        displayPreview(htmlContent) {
            console.log('[WSCP Pro] displayPreview llamado con HTML:', htmlContent ? htmlContent.substring(0, 200) + '...' : 'HTML vacío');
            console.log('[WSCP Pro] Longitud del HTML:', htmlContent ? htmlContent.length : 0);

            const $iframe = this.$container.find('.wscp-pdf-iframe');
            const $viewer = this.$container.find('.wscp-pdf-viewer-container');
            const $loading = this.$container.find('.wscp-preview-loading-spinner');
            const $error = this.$container.find('.wscp-preview-error');
            const $notice = this.$container.find('.wscp-preview-notice');

            console.log('[WSCP Pro] Elementos encontrados:');
            console.log('- Iframe:', $iframe.length);
            console.log('- Viewer:', $viewer.length);
            console.log('- Loading:', $loading.length);
            console.log('- Error:', $error.length);
            console.log('- Notice:', $notice.length);

            // Ocultar estados
            $loading.addClass('wscp-hidden');
            $error.addClass('wscp-hidden');
            $notice.addClass('wscp-hidden');

            // Mostrar viewer
            $viewer.removeClass('wscp-hidden');

            console.log('[WSCP Pro] Estados de elementos:');
            console.log('- Loading hidden:', $loading.hasClass('wscp-hidden'));
            console.log('- Error hidden:', $error.hasClass('wscp-hidden'));
            console.log('- Notice hidden:', $notice.hasClass('wscp-hidden'));
            console.log('- Viewer visible:', !$viewer.hasClass('wscp-hidden'));

            // Cargar contenido en iframe
            if ($iframe.length > 0 && htmlContent) {
                const iframeDoc = $iframe[0].contentDocument || $iframe[0].contentWindow.document;
                iframeDoc.open();
                iframeDoc.write(htmlContent);
                iframeDoc.close();
                console.log('[WSCP Pro] HTML cargado en iframe');

                // Verificar que el contenido se cargó
                setTimeout(() => {
                    const iframeBody = iframeDoc.body;
                    if (iframeBody && iframeBody.innerHTML.length > 0) {
                        console.log('[WSCP Pro] Iframe tiene contenido:', iframeBody.innerHTML.length + ' caracteres');
                        console.log('[WSCP Pro] Primeros 200 caracteres:', iframeBody.innerHTML.substring(0, 200));
                    } else {
                        console.error('[WSCP Pro] Iframe no tiene contenido');
                    }
                }, 100);
            } else {
                console.error('[WSCP Pro] Error: No hay iframe o HTML vacío');
            }

            // Reset zoom
            this.resetZoom();
        }

        /**
         * Mostrar loading
         */
        showPreviewLoading() {
            this.$container.find('.wscp-preview-loading-spinner').removeClass('wscp-hidden');
            this.$container.find('.wscp-pdf-viewer-container').addClass('wscp-hidden');
            this.$container.find('.wscp-preview-error').addClass('wscp-hidden');
            this.$container.find('.wscp-preview-notice').addClass('wscp-hidden');
        }

        /**
         * Mostrar error
         */
        showPreviewError(message) {
            const $error = this.$container.find('.wscp-preview-error');
            const $errorMsg = $error.find('.wscp-error-message');

            $errorMsg.text(message);
            $error.removeClass('wscp-hidden');

            this.$container.find('.wscp-preview-loading-spinner').addClass('wscp-hidden');
            this.$container.find('.wscp-pdf-viewer-container').addClass('wscp-hidden');
            this.$container.find('.wscp-preview-notice').addClass('wscp-hidden');
        }

        /**
         * Mostrar aviso
         */
        showPreviewNotice() {
            this.$container.find('.wscp-preview-notice').removeClass('wscp-hidden');
            this.$container.find('.wscp-preview-loading-spinner').addClass('wscp-hidden');
            this.$container.find('.wscp-pdf-viewer-container').addClass('wscp-hidden');
            this.$container.find('.wscp-preview-error').addClass('wscp-hidden');
        }

        /**
         * Obtener texto de condiciones de pago
         */
        getPaymentTermsText() {
            const conditions = this.state.paymentConditions || {};

            switch (conditions.type) {
                case 'lista':
                    return 'Pago al contado';
                case 'pronto_pago':
                    return `Pago al contado con ${conditions.discountPercentage || 0}% de descuento`;
                case 'credito_30':
                    return `Crédito a 30 días con ${conditions.chargePercentage || 0}% de cargo`;
                case 'credito_60':
                    return `Crédito a 60 días con ${conditions.chargePercentage || 0}% de cargo`;
                case 'mixto':
                    return `${conditions.advancePercentage || 50}% anticipo, resto a ${conditions.remainingDays || 30} días`;
                case 'personalizado':
                    return conditions.customConditions || 'Condiciones personalizadas';
                default:
                    return '50% anticipo, 50% contra entrega';
            }
        }

        /**
         * Obtener datos de cotización
         */
        getQuoteData() {
            const totals = this.computeTotals();
            const items = [];
            const itemsByCategory = {};
            const parameters = this.state.parameters || {};

            // Procesar items por categoría
            const stateItems = this.state.items || {};
            Object.keys(stateItems).forEach(category => {
                const categoryItems = stateItems[category];
                if (Array.isArray(categoryItems)) {
                    itemsByCategory[category] = [];
                    categoryItems.forEach(item => {
                        // Verificar que el item tenga datos válidos
                        if (item.concept && item.concept.trim() !== '') {
                            const processedItem = {
                                concept: item.concept || '',
                                units: parseFloat(item.units) || 0,
                                unit_cost: parseFloat(item.unit_cost) || 0,
                                unit: item.unit || 'pza'
                            };

                            // Para el array plano (compatibilidad)
                            items.push({
                                category: category,
                                description: item.concept || '',
                                qty: parseFloat(item.units) || 0,
                                unit_price: parseFloat(item.unit_cost) || 0,
                                unit: item.unit || 'pza',
                                line_total: (parseFloat(item.units) || 0) * (parseFloat(item.unit_cost) || 0)
                            });

                            // Para el backend (organizados por categoría)
                            itemsByCategory[category].push(processedItem);
                        }
                    });
                }
            });

            // Calcular condiciones de pago
            const paymentConditions = this.computePaymentConditions();

            const data = {
                items: itemsByCategory,  // Enviar items organizados por categoría para el backend
                items_flat: items,      // Mantener array plano para compatibilidad
                parameters: parameters,
                totals: totals,
                subtotal: totals.subtotal || 0,
                tax: totals.tax || 0,
                total: totals.total || 0,
                currency: this.state.params.currency || 'MXN',
                quote_name: parameters.quote_name || 'Cotización',  // Nombre para exportaciones
                client_company: parameters.client || '',
                client_name: parameters.client || '',
                client_email: parameters.email || '',
                client_address: parameters.address || '',
                project_name: parameters.project || '',
                notes: parameters.notes || '',
                quote_date: new Date().toISOString().split('T')[0],
                payment_terms: this.getPaymentTermsText(),
                validity: '15 días',
                paymentConditions: paymentConditions,
                // Información de la empresa
                company_name: parameters.company_name || 'eMotion Sites',
                company_address_1: parameters.company_address || 'Calle calle Ciudad de México CDMX 14370',
                company_city: 'Ciudad de México',
                company_state: 'CDMX',
                company_zip: '14370',
                company_phone: parameters.company_phone || '',
                company_email: parameters.company_email || 'contacto@emotionsites.com',
                // Logo/Imagen del PDF
                company_logo_url: this.state.params?.pdf?.image?.dataUrl || 'https://emotionsites.com/wp-content/uploads/2025/08/eMotionSitesLogo.webp',
                pdf_image: this.state.params?.pdf?.image || null,
                pdf_image_placement: this.state.params?.pdf?.imagePlacement || { x: 36, y: 28, w: 150, h: 0 },
                // Información de firma
                signature_name: parameters.signature_name || 'Nombre del responsable',
                signature_role: parameters.signature_role || 'Cargo',
                // Información bancaria
                bank_account: parameters.bank_account || 'Número de cuenta',
                clabe: parameters.clabe || 'CLABE interbancaria',
                bank_name: parameters.bank_name || 'Nombre del banco',
                beneficiary: parameters.beneficiary || 'Nombre del beneficiario'
            };

            console.log('[WSCP Pro] Datos procesados para vista previa:', data);
            console.log('[WSCP Pro] Items por categoría:', itemsByCategory);
            console.log('[WSCP Pro] Items plano:', items);
            console.log('[WSCP Pro] Total de items:', items.length);
            console.log('[WSCP Pro] Totales calculados:', totals);
            console.log('[WSCP Pro] Subtotal enviado:', data.subtotal);
            console.log('[WSCP Pro] Tax enviado:', data.tax);
            console.log('[WSCP Pro] Total enviado:', data.total);
            console.log('[WSCP Pro] Datos completos enviados al backend:', JSON.stringify(data, null, 2));
            console.log('[WSCP Pro] Parámetros del frontend:', parameters);
            console.log('[WSCP Pro] Datos de empresa enviados:', {
                company_name: parameters.company_name || 'eMotion Sites',
                company_email: parameters.company_email || 'contacto@emotionsites.com',
                company_phone: parameters.company_phone || 'Teléfono',
                company_address: parameters.company_address || 'Calle calle Ciudad de México CDMX 14370'
            });
            return data;
        }

        /**
         * Zoom in
         */
        zoomIn() {
            const $iframe = this.$container.find('.wscp-pdf-iframe');
            const match = $iframe.css('transform').match(/scale\(([^)]+)\)/);
            const currentZoom = match ? parseFloat(match[1]) : 1;
            const newZoom = Math.min(currentZoom * 1.2, 3);
            this.setZoom(newZoom);
        }

        /**
         * Zoom out
         */
        zoomOut() {
            const $iframe = this.$container.find('.wscp-pdf-iframe');
            const match = $iframe.css('transform').match(/scale\(([^)]+)\)/);
            const currentZoom = match ? parseFloat(match[1]) : 1;
            const newZoom = Math.max(currentZoom / 1.2, 0.3);
            this.setZoom(newZoom);
        }

        /**
         * Zoom fit
         */
        zoomFit() {
            this.setZoom(1);
        }

        /**
         * Establecer zoom
         */
        setZoom(zoom) {
            const $iframe = this.$container.find('.wscp-pdf-iframe');
            const $zoomText = this.$container.find('.wscp-pdf-zoom-text');

            $iframe.css('transform', `scale(${zoom})`);
            $zoomText.text(Math.round(zoom * 100) + '%');
        }

        /**
         * Reset zoom
         */
        resetZoom() {
            this.setZoom(1);
        }

        /**
         * Imprimir vista previa
         */
        printPreview() {
            const $iframe = this.$container.find('.wscp-pdf-iframe')[0];
            if ($iframe && $iframe.contentWindow) {
                $iframe.contentWindow.print();
            }
        }


        /**
         * Cambiar categoría
         */
        switchCategory(category) {
            this.$container.find('.wscp-pro-category-tab').removeClass('wscp-pro-category-tab-active');
            this.$container.find(`[data-category="${category}"]`).addClass('wscp-pro-category-tab-active');

            this.$container.find('.wscp-pro-category').addClass('wscp-pro-hidden');
            this.$container.find(`.wscp-pro-category[data-category="${category}"]`).removeClass('wscp-pro-hidden');
        }

        /**
         * Actualizar item
         */
        updateItem(category, index, field, value) {
            if (this.state.items[category] && this.state.items[category][index]) {
                this.state.items[category][index][field] = value;
                this.updateItemTotal(category, index);
                this.refreshTotalsEverywhere();

                // Actualizar vista previa automáticamente si está visible
                if (this.state.currentTab === 'preview') {
                    console.log('[WSCP Pro] Actualizando vista previa automáticamente por cambio de item');
                    this.generatePreview();
                }
            }
        }

        /**
         * Actualizar total de item
         */
        updateItemTotal(category, index) {
            const item = this.state.items[category][index];
            const total = (item.units || 0) * (item.unit_cost || 0);

            this.$container.find(`[data-category="${category}"][data-index="${index}"]`)
                .closest('tr')
                .find('.wscp-pro-item-total')
                .text(formatCurrency(total, this.state.params.currency, this.state.params.exchange_rate));
        }

        /**
         * Actualizar parámetro
         */
        updateParam(param, value) {
            if (this.state.params.hasOwnProperty(param)) {
                this.state.params[param] = value;

                // Si se cambió la moneda, actualizar el sidebar
                if (param === 'currency') {
                    this.render();
                }

                this.refreshTotalsEverywhere();
            }
        }

        /**
         * Actualizar parámetros de cliente y empresa
         */
        updateClientParam(field, value) {
            if (this.state.parameters.hasOwnProperty(field)) {
                this.state.parameters[field] = value;
                console.log('[WSCP Pro] Parámetro actualizado:', field, '=', value);
                console.log('[WSCP Pro] Estado parameters completo:', this.state.parameters);

                // Actualizar vista previa automáticamente si está visible
                if (this.state.currentTab === 'preview') {
                    console.log('[WSCP Pro] Actualizando vista previa automáticamente por cambio de parámetro');
                    this.generatePreview();
                }
            } else {
                console.log('[WSCP Pro] ERROR: Campo no encontrado en parameters:', field);
                console.log('[WSCP Pro] Campos disponibles:', Object.keys(this.state.parameters));
            }
        }

        /**
         * Actualizar condiciones de pago
         */
        updatePaymentConditions(field, value) {
            if (this.state.paymentConditions.hasOwnProperty(field)) {
                this.state.paymentConditions[field] = value;

                // Si se cambió el tipo, limpiar campos específicos
                if (field === 'type') {
                    this.state.paymentConditions.discountPercentage = 0;
                    this.state.paymentConditions.chargePercentage = 0;
                    this.state.paymentConditions.creditDays = 30;
                    this.state.paymentConditions.advancePercentage = 50;
                    this.state.paymentConditions.remainingDays = 30;
                    this.state.paymentConditions.customConditions = '';
                }

                // Recalcular totales cuando cambian campos que afectan los cálculos
                const calculationFields = ['discountPercentage', 'discountFixed', 'chargePercentage', 'chargeFixed', 'type'];
                if (calculationFields.includes(field)) {
                    this.refreshTotalsEverywhere();
                }
            }
        }

        /**
         * Agregar item
         */
        addItem(category) {
            this.state.items[category].push({
                concept: '',
                units: 1,
                unit_cost: 0
            });

            this.render();
            this.switchCategory(category);
            showToast('Item agregado correctamente', 'success');

            // Actualizar vista previa automáticamente si está visible
            if (this.state.currentTab === 'preview') {
                console.log('[WSCP Pro] Actualizando vista previa automáticamente por nuevo item');
                this.generatePreview();
            }
        }

        /**
         * Eliminar item
         */
        removeItem(category, index) {
            if (confirm('¿Estás seguro de que quieres eliminar este item?')) {
                this.state.items[category].splice(index, 1);
                this.render();
                this.switchCategory(category);
                showToast('Item eliminado correctamente', 'success');

                // Actualizar vista previa automáticamente si está visible
                if (this.state.currentTab === 'preview') {
                    console.log('[WSCP Pro] Actualizando vista previa automáticamente por item eliminado');
                    this.generatePreview();
                }
            }
        }

        /**
         * Vincular eventos de imagen del PDF
         */
        bindPdfImageEvents() {
            const $input  = this.$container.find('#wscp-pro-pdf-image-input');
            const $prev   = this.$container.find('#wscp-pro-pdf-image-preview');
            const $remove = this.$container.find('#wscp-pro-pdf-image-remove');
            const $clear  = this.$container.find('#wscp-pro-pdf-image-clear');

            // Render inicial
            const renderPreview = () => {
                $prev.empty();
                const img = this.state.params?.pdf?.image?.dataUrl;
                if (img) {
                    $prev.append(`<img alt="PDF Logo" src="${img}" style="width:150px; height:auto; object-fit:contain;" />`);
                    $remove.prop('disabled', false);
                    $clear.prop('disabled', false);
                } else {
                    $prev.append('<span style="color: var(--wscp-pro-text-secondary, #6b7280); font-size: 13px;">Sin imagen cargada</span>');
                    $remove.prop('disabled', true);
                    $clear.prop('disabled', true);
                }
            };

            renderPreview();

            // Cargar archivo
            $input.off('.pdfImg').on('change.pdfImg', (e) => {
                const file = e.target.files?.[0];
                if (!file) return;

                const valid = ['image/png', 'image/jpeg', 'image/svg+xml'];
                if (!valid.includes(file.type)) {
                    showToast('Formato no soportado. Use PNG, JPG o SVG.', 'warning');
                    $input.val('');
                    return;
                }
                if (file.size > 1.5 * 1024 * 1024) {
                    showToast('La imagen supera 1.5MB. Se recomienda optimizarla.', 'warning');
                }

                const reader = new FileReader();
                reader.onload = () => {
                    this.state.params.pdf.image = {
                        dataUrl: String(reader.result),
                        name: file.name,
                        mime: file.type
                    };
                    this.persistState();
                    renderPreview();
                    this.refreshPdfBindings();
                    showToast('Imagen cargada para PDF', 'success');
                };
                reader.onerror = () => {
                    showToast('Error al leer el archivo', 'error');
                };
                reader.readAsDataURL(file);
            });

            // Quitar imagen
            $remove.off('.pdfImg').on('click.pdfImg', () => {
                this.state.params.pdf.image = { dataUrl:'', name:'', mime:'' };
                this.persistState();
                renderPreview();
                this.refreshPdfBindings();
                showToast('Imagen removida', 'info');
            });

            // Limpiar caché/valor input
            $clear.off('.pdfImg').on('click.pdfImg', () => {
                $input.val('');
                showToast('Campo de archivo reiniciado', 'info');
            });

            console.log('[WSCP Pro] 🖼️ Eventos de imagen PDF vinculados');
        }

        /**
         * Refrescar vinculaciones de PDF (actualizar plantilla)
         */
        refreshPdfBindings() {
            // Logo en la plantilla HTML (preview/impresión)
            const el = document.getElementById('wscp-pro-pdf-logo');
            if (el) {
                const img = this.state.params?.pdf?.image?.dataUrl;
                if (img) {
                    el.src = img;
                    el.style.display = 'block';
                } else {
                    el.removeAttribute('src');
                    el.style.display = 'none';
                }
            }
            console.log('[WSCP Pro] 🖼️ Vinculaciones PDF actualizadas');
        }

        /**
         * Obtener dimensiones naturales de una imagen desde dataURL
         */
        getImageNaturalSize(dataUrl) {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
                img.onerror = reject;
                img.src = dataUrl;
            });
        }

        /**
         * Persistir estado (actualmente solo registra, puedes extender para localStorage)
         */
        persistState() {
            console.log('[WSCP Pro] 💾 Estado actualizado (imagen PDF)');
            // Si deseas persistir en localStorage:
            // try {
            //     localStorage.setItem('wscp-pro-state', JSON.stringify(this.state));
            // } catch (e) {
            //     console.warn('[WSCP Pro] No se pudo guardar estado en localStorage:', e);
            // }
        }

        /**
         * Guardar variable
         */
        saveVariable(category, index) {
            const item = this.state.items[category][index];
            if (!item.concept) {
                showToast('El concepto es requerido para guardar la variable', 'warning');
                return;
            }

            const variables = this.getSavedVariables();

            // Verificar si ya existe una variable con el mismo concepto
            const existingVariable = variables.find(v => v.concept.toLowerCase() === item.concept.toLowerCase());

            if (existingVariable) {
                if (confirm(`Ya existe una variable con el concepto "${item.concept}". ¿Deseas actualizarla?`)) {
                    // Actualizar variable existente
                    existingVariable.units = item.units || 0;
                    existingVariable.unit_cost = item.unit_cost || 0;
                    existingVariable.updated_at = new Date().toISOString();

                    this.saveVariables(variables);
                    showToast('Variable actualizada correctamente', 'success');
                }
            } else {
                // Crear nueva variable
                const newVariable = {
                    id: Date.now(),
                    name: item.concept,
                    concept: item.concept,
                    units: item.units || 0,
                    unit_cost: item.unit_cost || 0,
                    category: category,
                    usage_count: 0,
                    created_at: new Date().toISOString()
                };

                variables.push(newVariable);
                this.saveVariables(variables);
                showToast('Variable guardada correctamente', 'success');
            }
        }

        /**
         * Usar variable
         */
        useVariable(variableId) {
            const variables = this.getSavedVariables();
            const variable = variables.find(v => v.id == variableId);

            if (variable) {
                // Verificar si ya existe un item con el mismo concepto en la categoría
                const existingItem = this.state.items[variable.category].find(item =>
                    item.concept.toLowerCase() === variable.concept.toLowerCase()
                );

                if (existingItem) {
                    showToast(`Ya existe un item con el concepto "${variable.concept}" en ${this.getCategoryName(variable.category)}`, 'warning');
                    return;
                }

                // Agregar la variable como nuevo item
                this.state.items[variable.category].push({
                    concept: variable.concept,
                    units: variable.units,
                    unit_cost: variable.unit_cost
                });

                // Incrementar contador de uso
                variable.usage_count = (variable.usage_count || 0) + 1;
                this.saveVariables(variables);

                this.render();
                this.switchCategory(variable.category);
                showToast(`Variable "${variable.concept}" aplicada correctamente`, 'success');
            }
        }

        /**
         * Calcular totales desde una versión
         */
        computeTotalsFromVersion(version) {
            let subtotal = 0;

            // Sumar todos los items de la versión
            Object.values(version.items || {}).forEach(categoryItems => {
                categoryItems.forEach(item => {
                    subtotal += (item.units || 0) * (item.unit_cost || 0);
                });
            });

            const admin = subtotal * (version.params?.admin_pct || 0) / 100;
            const util = subtotal * (version.params?.util_pct || 0) / 100;
            const base = subtotal + admin + util;
            const tax = base * (version.params?.tax_rate || 0) / 100;
            const total = base + tax;

            return { subtotal, admin, util, base, tax, total };
        }

        /**
         * Obtener clase de estado
         */
        getStatusClass(status) {
            const statusClasses = {
                'draft': 'wscp-pro-version-draft',
                'active': 'wscp-pro-version-active',
                'archived': 'wscp-pro-version-archived'
            };
            return statusClasses[status] || 'wscp-pro-version-draft';
        }

        /**
         * Obtener texto de estado
         */
        getStatusText(status) {
            const statusTexts = {
                'draft': 'Borrador',
                'active': 'Activa',
                'archived': 'Archivada'
            };
            return statusTexts[status] || 'Borrador';
        }

        /**
         * Obtener icono de categoría
         */
        getCategoryIcon(category) {
            const categoryIcons = {
                'direct': '🎯',
                'support': '🛠️',
                'admin': '📊',
                'other': '📦',
                'mixed': '🔀'
            };
            return categoryIcons[category] || '📋';
        }

        /**
         * Obtener nombre de categoría
         */
        getCategoryName(category) {
            const categoryNames = {
                direct: 'Recursos directos',
                support: 'Recursos de apoyo',
                admin: 'Gastos administrativos',
                other: 'Otros cargos'
            };
            return categoryNames[category] || 'categoría desconocida';
        }

        /**
         * Crear nueva variable
         */
        createVariable() {
            const modal = this.showVariableModal();
            if (modal) {
                // El modal manejará la creación
            }
        }

        /**
         * Editar variable
         */
        editVariable(variableId) {
            const variables = this.getSavedVariables();
            const variable = variables.find(v => v.id == variableId);

            if (variable) {
                const modal = this.showVariableModal(variable);
                if (modal) {
                    // El modal manejará la edición
                }
            }
        }

        /**
         * Eliminar variable
         */
        deleteVariable(variableId) {
            if (confirm('¿Estás seguro de que quieres eliminar esta variable? Esta acción no se puede deshacer.')) {
                const variables = this.getSavedVariables();
                const filteredVariables = variables.filter(v => v.id != variableId);
                this.saveVariables(filteredVariables);

                this.render();
                showToast('Variable eliminada correctamente', 'success');
            }
        }

        /**
         * Mostrar modal de variable
         */
        showVariableModal(variable = null) {
            const isEdit = variable !== null;
            const title = isEdit ? 'Editar Variable' : 'Crear Nueva Variable';
            const icon = isEdit ? '✏️' : '➕';

            const modal = $(`
                <div class="wscp-pro-modal-overlay">
                    <div class="wscp-pro-modal wscp-pro-variable-modal">
                        <div class="wscp-pro-modal-header">
                            <div class="wscp-pro-modal-title-section">
                                <span class="wscp-pro-modal-icon">${icon}</span>
                                <h3 class="wscp-pro-modal-title">${title}</h3>
                            </div>
                            <button class="wscp-pro-modal-close" type="button" title="Cerrar">×</button>
                        </div>
                        
                        <div class="wscp-pro-modal-content">
                            <div class="wscp-pro-form-section">
                                <div class="wscp-pro-form-group">
                                    <label class="wscp-pro-label" for="wscp-pro-var-concept">
                                        <span class="wscp-pro-label-icon">📝</span>
                                        Nombre/Concepto
                                    </label>
                                    <input type="text" class="wscp-pro-input wscp-pro-input-large" id="wscp-pro-var-concept" 
                                           value="${variable ? variable.concept : ''}" 
                                           placeholder="Ej: Desarrollador Senior, Analista de Sistemas, etc."
                                           autocomplete="off">
                                    <div class="wscp-pro-input-help">Nombre descriptivo para identificar la variable</div>
                                </div>
                                
                                <div class="wscp-pro-form-group">
                                    <label class="wscp-pro-label" for="wscp-pro-var-category">
                                        <span class="wscp-pro-label-icon">🏷️</span>
                                        Categoría
                                    </label>
                                    <select class="wscp-pro-select wscp-pro-select-large" id="wscp-pro-var-category">
                                        <option value="direct" ${variable && variable.category === 'direct' ? 'selected' : ''}>
                                            📊 Recursos directos
                                        </option>
                                        <option value="support" ${variable && variable.category === 'support' ? 'selected' : ''}>
                                            🔧 Recursos de apoyo
                                        </option>
                                        <option value="admin" ${variable && variable.category === 'admin' ? 'selected' : ''}>
                                            ⚙️ Gastos administrativos
                                        </option>
                                        <option value="other" ${variable && variable.category === 'other' ? 'selected' : ''}>
                                            📋 Otros cargos
                                        </option>
                                    </select>
                                    <div class="wscp-pro-input-help">Categoría donde se aplicará esta variable</div>
                                </div>
                            </div>
                            
                            <div class="wscp-pro-form-section">
                                <h4 class="wscp-pro-section-title">
                                    <span class="wscp-pro-section-icon">💰</span>
                                    Información de Costos
                                </h4>
                                
                                <div class="wscp-pro-form-row">
                                    <div class="wscp-pro-form-group wscp-pro-form-group-half">
                                        <label class="wscp-pro-label" for="wscp-pro-var-units">
                                            <span class="wscp-pro-label-icon">📦</span>
                                            Unidades
                                        </label>
                                        <input type="number" class="wscp-pro-input" id="wscp-pro-var-units" 
                                               value="${variable ? variable.units : '1'}" 
                                               min="0" step="0.01" placeholder="1.00"
                                               autocomplete="off">
                                        <div class="wscp-pro-input-help">Cantidad de unidades</div>
                                    </div>
                                    
                                    <div class="wscp-pro-form-group wscp-pro-form-group-half">
                                        <label class="wscp-pro-label" for="wscp-pro-var-cost">
                                            <span class="wscp-pro-label-icon">💵</span>
                                            Costo Unitario
                                        </label>
                                        <div class="wscp-pro-input-with-currency">
                                            <span class="wscp-pro-currency-symbol">$</span>
                                            <input type="number" class="wscp-pro-input" id="wscp-pro-var-cost" 
                                                   value="${variable ? variable.unit_cost : '0'}" 
                                                   min="0" step="0.01" placeholder="0.00"
                                                   autocomplete="off">
                                        </div>
                                        <div class="wscp-pro-input-help">Costo por unidad en ${this.state.params.currency}</div>
                                    </div>
                                </div>
                                
                                <div class="wscp-pro-total-preview">
                                    <div class="wscp-pro-total-preview-label">Total Calculado:</div>
                                    <div class="wscp-pro-total-preview-value" id="wscp-pro-total-preview">
                                        ${formatCurrency(0, this.state.params.currency)}
                                    </div>
                                </div>
                            </div>
                            
                            ${isEdit ? `
                                <div class="wscp-pro-form-section wscp-pro-form-section-info">
                                    <h4 class="wscp-pro-section-title">
                                        <span class="wscp-pro-section-icon">ℹ️</span>
                                        Información de la Variable
                                    </h4>
                                    <div class="wscp-pro-variable-info">
                                        <div class="wscp-pro-info-item">
                                            <span class="wscp-pro-info-label">Creada:</span>
                                            <span class="wscp-pro-info-value">${this.formatDate(variable.created_at)}</span>
                                        </div>
                                        <div class="wscp-pro-info-item">
                                            <span class="wscp-pro-info-label">Usada:</span>
                                            <span class="wscp-pro-info-value">${variable.usage_count || 0} veces</span>
                                        </div>
                                        ${variable.updated_at ? `
                                            <div class="wscp-pro-info-item">
                                                <span class="wscp-pro-info-label">Última actualización:</span>
                                                <span class="wscp-pro-info-value">${this.formatDate(variable.updated_at)}</span>
                                            </div>
                                        ` : ''}
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                        
                        <div class="wscp-pro-modal-footer">
                            <button type="button" class="wscp-pro-btn wscp-pro-btn-secondary" data-action="close-modal">
                                <span class="wscp-pro-btn-icon">✖️</span>
                                Cancelar
                            </button>
                            <button type="button" class="wscp-pro-btn wscp-pro-btn-primary" data-action="save-variable-modal">
                                <span class="wscp-pro-btn-icon">${isEdit ? '💾' : '➕'}</span>
                                ${isEdit ? 'Actualizar Variable' : 'Crear Variable'}
                            </button>
                        </div>
                    </div>
                </div>
            `);

            $('body').append(modal);

            // Event listeners del modal
            const modalEl = modal[0];

            // Aplicar scroll lock y abrir modal
            wscpOpenModal(modalEl);

            modal.find('[data-action="close-modal"], .wscp-pro-modal-close').on('click', () => {
                wscpCloseModal(modalEl);
                modal.remove();
            });

            modal.find('[data-action="save-variable-modal"]').on('click', () => {
                this.saveVariableFromModal(variable);
                wscpCloseModal(modalEl);
                modal.remove();
            });

            // Actualizar preview del total en tiempo real
            modal.find('#wscp-pro-var-units, #wscp-pro-var-cost').on('input', () => {
                this.updateTotalPreview();
            });

            // Cerrar al hacer clic en el overlay
            modal.on('click.variableModal', (e) => {
                if (e.target === modalEl) {
                    wscpCloseModal(modalEl);
                    modal.remove();
                }
            });

            // Actualizar preview inicial
            this.updateTotalPreview();

            return modal;
        }

        /**
         * Actualizar preview del total
         */
        updateTotalPreview() {
            const units = parseFloat($('#wscp-pro-var-units').val()) || 0;
            const cost = parseFloat($('#wscp-pro-var-cost').val()) || 0;
            const total = units * cost;

            $('#wscp-pro-total-preview').text(formatCurrency(total, this.state.params.currency));
        }

        /**
         * Guardar variable desde el modal
         */
        saveVariableFromModal(originalVariable = null) {
            const concept = $('#wscp-pro-var-concept').val().trim();
            const category = $('#wscp-pro-var-category').val();
            const units = parseFloat($('#wscp-pro-var-units').val()) || 0;
            const unit_cost = parseFloat($('#wscp-pro-var-cost').val()) || 0;

            if (!concept) {
                showToast('El concepto es requerido', 'warning');
                return;
            }

            const variables = this.getSavedVariables();

            if (originalVariable) {
                // Editar variable existente
                const variableIndex = variables.findIndex(v => v.id === originalVariable.id);
                if (variableIndex !== -1) {
                    variables[variableIndex] = {
                        ...originalVariable,
                        concept,
                        category,
                        units,
                        unit_cost,
                        updated_at: new Date().toISOString()
                    };
                    this.saveVariables(variables);
                    this.render();
                    showToast(`Variable "${concept}" actualizada correctamente`, 'success');
                }
            } else {
                // Verificar si ya existe una variable con el mismo concepto
                const existingVariable = variables.find(v =>
                    v.concept.toLowerCase() === concept.toLowerCase() && v.id !== (originalVariable?.id)
                );

                if (existingVariable) {
                    showToast(`Ya existe una variable con el concepto "${concept}". Por favor, usa un nombre diferente.`, 'warning');
                    return;
                }

                // Crear nueva variable
                const newVariable = {
                    id: Date.now(),
                    name: concept,
                    concept,
                    category,
                    units,
                    unit_cost,
                    usage_count: 0,
                    created_at: new Date().toISOString()
                };
                variables.push(newVariable);
                this.saveVariables(variables);
                this.render();
                showToast(`Variable "${concept}" creada correctamente`, 'success');
            }
        }

        /**
         * Crear nueva versión
         */
        createVersion() {
            this.showVersionModal();
        }

        /**
         * Editar versión existente
         */
        editVersion(versionId) {
            console.log('[WSCP Pro] ✏️ Editando versión:', versionId);
            const versions = this.getVersions();
            const version = versions.find(v => String(v.id) === String(versionId));

            if (version) {
                console.log('[WSCP Pro] 🎯 Versión encontrada:', version);
                this.showVersionModal(version);
            } else {
                console.error('[WSCP Pro] ❌ Versión no encontrada:', versionId);
                notifyError('Versión no encontrada');
            }
        }

        /**
         * Mostrar modal de versión
         */
        showVersionModal(version = null) {
            console.log('[WSCP Pro] ✏️ Iniciando modal de versión');
            console.log('[WSCP Pro] 🎯 Versión recibida:', version);

            const isEditing = !!version;
            console.log('[WSCP Pro] 📝 Modo:', isEditing ? 'Edición' : 'Creación');

            // ===== HELPERS SEGUROS =====
            const esc = (v) => this.escapeHtml ? this.escapeHtml(String(v ?? '')) : String(v ?? '');
            const getOr = (v, fb = '') => v == null ? fb : v;

            // ===== PARÁMETROS SEGUROS =====
            const lastParentQuote = this.state?.defaults?.parentQuote || '';
            const st = this.state?.params || {};
            const currency = st.currency || 'MXN';
            const xr = st.exchange_rate || 1;

            const currentTotals = this.computeTotals ? this.computeTotals() : { subtotal: 0, total: 0 };
            console.log('[WSCP Pro] 📊 Totales actuales:', currentTotals);

            // ===== CERRAR MODAL PREVIO (evita IDs duplicados) =====
            $('#wscp-pro-version-modal').remove();

            const modalHTML = `
                <div class="wscp-pro-modal-overlay" id="wscp-pro-version-modal" role="dialog" aria-modal="true" aria-labelledby="wscp-pro-version-title">
                    <div class="wscp-pro-modal wscp-pro-version-modal">
                        <div class="wscp-pro-modal-header">
                            <div class="wscp-pro-modal-title-section">
                                <span class="wscp-pro-modal-icon">${isEditing ? '✏️' : '➕'}</span>
                                <h3 class="wscp-pro-modal-title" id="wscp-pro-version-title">${isEditing ? 'Editar Versión' : 'Nueva Versión'}</h3>
                            </div>
                            <button class="wscp-pro-modal-close" data-action="close-modal" aria-label="Cerrar">&times;</button>
                        </div>
                        
                        <div class="wscp-pro-modal-content">
                            <div class="wscp-pro-form-section">
                                <div class="wscp-pro-section-title">
                                    <span class="wscp-pro-section-icon">📋</span>
                                    Información Básica
                                </div>
                                
                                <div class="wscp-pro-form-row">
                                    <div class="wscp-pro-form-group">
                                        <label class="wscp-pro-label">
                                            <span class="wscp-pro-label-icon">📝</span>
                                            Nombre de la Versión
                                        </label>
                                        <input type="text" class="wscp-pro-input wscp-pro-input-large" 
                                               id="wscp-pro-version-name" 
                                               value="${esc(version?.name)}"
                                               placeholder="Ej: Versión 1.0, Propuesta Inicial, etc."
                                               required>
                                        <div class="wscp-pro-input-help">Nombre único para identificar esta versión</div>
                                    </div>
                                    
                                    <div class="wscp-pro-form-group">
                                        <label class="wscp-pro-label">
                                            <span class="wscp-pro-label-icon">📄</span>
                                            Cotización Padre <span class="wscp-pro-optional">(Opcional)</span>
                                        </label>
                                        <input type="text" class="wscp-pro-input wscp-pro-input-large" 
                                               id="wscp-pro-version-parent" 
                                               value="${esc(getOr(version?.parentQuote, lastParentQuote))}"
                                               placeholder="Dejar vacío si no aplica - Ej: Proyecto ABC, Cliente XYZ">
                                        <div class="wscp-pro-input-help">Nombre del proyecto o cliente padre. Puede dejarse vacío.</div>
                                    </div>
                                </div>
                                
                                <div class="wscp-pro-form-row">
                                    <div class="wscp-pro-form-group">
                                        <label class="wscp-pro-label">
                                            <span class="wscp-pro-label-icon">🏷️</span>
                                            Categoría Principal
                                        </label>
                                        <input type="text" class="wscp-pro-input wscp-pro-input-large" 
                                               id="wscp-pro-version-category" 
                                               value="${esc(version?.category)}"
                                               placeholder="Ej: Desarrollo Web, Marketing, Consultoría">
                                        <div class="wscp-pro-input-help">Categoría personalizada para organizar las versiones</div>
                                    </div>
                                    
                                    <div class="wscp-pro-form-group">
                                        <label class="wscp-pro-label">
                                            <span class="wscp-pro-label-icon">📊</span>
                                            Estado
                                        </label>
                                        <select class="wscp-pro-select wscp-pro-select-large" id="wscp-pro-version-status">
                                            <option value="draft" ${isEditing ? (version?.status === 'draft' ? 'selected' : '') : 'selected'}>📝 Borrador</option>
                                            <option value="active" ${version?.status === 'active' ? 'selected' : ''}>✅ Activa</option>
                                            <option value="archived" ${version?.status === 'archived' ? 'selected' : ''}>📁 Archivada</option>
                                        </select>
                                    </div>
                                </div>
                                
                                <div class="wscp-pro-form-group">
                                    <label class="wscp-pro-label">
                                        <span class="wscp-pro-label-icon">📝</span>
                                        Descripción
                                    </label>
                                    <textarea class="wscp-pro-textarea" id="wscp-pro-version-description" 
                                              rows="3" placeholder="Describe los detalles de esta versión...">${esc(version?.description)}</textarea>
                                </div>
                            </div>
                            
                            <div class="wscp-pro-form-section">
                                <div class="wscp-pro-section-title">
                                    <span class="wscp-pro-section-icon">💰</span>
                                    Resumen Actual
                                </div>
                                
                                <div class="wscp-pro-version-preview">
                                    <div class="wscp-pro-preview-item">
                                        <span class="wscp-pro-preview-label">Subtotal:</span>
                                        <span class="wscp-pro-preview-value" id="wscp-pro-preview-subtotal">${formatCurrency(currentTotals.subtotal || 0, currency, xr)}</span>
                                    </div>
                                    <div class="wscp-pro-preview-item">
                                        <span class="wscp-pro-preview-label">Total:</span>
                                        <span class="wscp-pro-preview-value wscp-pro-preview-total" id="wscp-pro-preview-total">${formatCurrency(currentTotals.total || 0, currency, xr)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="wscp-pro-modal-footer">
                            <button type="button" class="wscp-pro-btn wscp-pro-btn-secondary" data-action="close-modal">Cancelar</button>
                            <button type="button" class="wscp-pro-btn wscp-pro-btn-primary" data-action="save-version" data-version-id="${esc(version?.id)}">
                                <span class="wscp-pro-btn-icon">💾</span>
                                ${isEditing ? 'Actualizar Versión' : 'Guardar Versión'}
                            </button>
                        </div>
                    </div>
                </div>
            `;

            console.log('[WSCP Pro] 🔄 Agregando modal al DOM...');
            $('body').append(modalHTML);

            const modal = document.getElementById('wscp-pro-version-modal');
            const $modal = $(modal);
            console.log('[WSCP Pro] ✅ Modal agregado al DOM');

            // Aplicar scroll lock y abrir modal
            wscpOpenModal(modal);

            // ===== AUTOFOCUS =====
            setTimeout(() => {
                const nameInput = document.getElementById('wscp-pro-version-name');
                if (nameInput) {
                    nameInput.focus();
                    console.log('[WSCP Pro] 🎯 Focus en campo nombre');
                }
            }, 100);

            // ===== FLAGS DE CONTROL =====
            let isClosing = false;
            let isSaving = false;

            // ===== FUNCIÓN DE CIERRE SEGURA =====
            const closeAndCleanup = async () => {
                if (isClosing) {
                    console.log('[WSCP Pro] ⚠️ Modal ya está cerrándose, ignorando');
                    return;
                }
                isClosing = true;
                console.log('[WSCP Pro] 🔒 Cerrando modal...');

                try {
                    // Esperar a que termine la animación de cierre
                    await Promise.resolve(wscpCloseModal(modal));
                } catch (err) {
                    console.error('[WSCP Pro] Error al cerrar modal:', err);
                } finally {
                    // Limpiar event listeners
                    $modal.off('.versionModal');
                    $(document).off('.versionModal');
                    // Remover del DOM
                    $modal.remove();
                    console.log('[WSCP Pro] ✅ Modal removido y limpio');
                }
            };

            // ===== BOTÓN CERRAR =====
            $modal.on('click.versionModal', '[data-action="close-modal"], .wscp-pro-modal-close', (e) => {
                console.log('[WSCP Pro] ❌ Click en botón cerrar detectado');
                e.preventDefault();
                e.stopPropagation();
                closeAndCleanup();
            });

            // ===== BOTÓN GUARDAR (con prevención de doble click) =====
            $modal.on('click.versionModal', '[data-action="save-version"]', async (e) => {
                console.log('[WSCP Pro] 💾 Click en botón guardar detectado');
                e.preventDefault();
                e.stopPropagation();

                // Prevenir doble click
                if (isSaving) {
                    console.log('[WSCP Pro] ⚠️ Ya se está guardando, ignorando');
                    return;
                }
                isSaving = true;

                // Deshabilitar botón
                const $btn = $(e.currentTarget);
                const originalText = $btn.html();
                $btn.prop('disabled', true).html('<span class="wscp-pro-btn-icon">⏳</span> Guardando...');

                try {
                    // Intentar guardar
                    await Promise.resolve(this.saveVersionFromModal(version));
                    
                    // Si todo salió bien, cerrar modal
                    await closeAndCleanup();
                } catch (err) {
                    console.error('[WSCP Pro] ❌ Error al guardar versión:', err);
                    
                    // Re-habilitar botón en caso de error
                    isSaving = false;
                    $btn.prop('disabled', false).html(originalText);
                    
                    // Mostrar error
                    if (typeof showToast === 'function') {
                        showToast('No se pudo guardar la versión', 'error');
                    } else {
                        alert('Error al guardar la versión');
                    }
                }
            });

            // ===== CLICK EN OVERLAY =====
            $modal.on('click.versionModal', (e) => {
                if (e.target === modal) {
                    console.log('[WSCP Pro] ❌ Click en overlay detectado');
                    closeAndCleanup();
                }
            });

            // ===== TECLA ESC =====
            $(document).on('keydown.versionModal', (e) => {
                if (e.key === 'Escape' || e.keyCode === 27) {
                    console.log('[WSCP Pro] ⌨️ Tecla ESC detectada');
                    closeAndCleanup();
                }
            });

            console.log('[WSCP Pro] ✅ Event listeners configurados (delegación + ESC + autofocus + prevención doble click)');
        }

        /**
         * Guardar versión desde modal
         */
        saveVersionFromModal(originalVersion = null) {
            console.log('[WSCP Pro] 💾 Iniciando guardado de versión desde modal');
            console.log('[WSCP Pro] 🎯 Versión original:', originalVersion);

            const name = $('#wscp-pro-version-name').val().trim();
            const parentQuote = $('#wscp-pro-version-parent').val().trim();
            const category = $('#wscp-pro-version-category').val().trim();
            const status = $('#wscp-pro-version-status').val();
            const description = $('#wscp-pro-version-description').val().trim();

            console.log('[WSCP Pro] 📝 Datos del formulario:');
            console.log('  - Nombre:', name);
            console.log('  - Cotización padre:', parentQuote);
            console.log('  - Categoría:', category);
            console.log('  - Status:', status);
            console.log('  - Descripción:', description);

            // Validar nombre requerido
            if (!name) {
                console.warn('[WSCP Pro] ⚠️ Nombre de versión requerido');
                if (typeof showToast === 'function') {
                    showToast('El nombre de la versión es requerido', 'warning');
                } else if (typeof notifyError === 'function') {
                    notifyError('El nombre de la versión es requerido');
                } else {
                    alert('El nombre de la versión es requerido');
                }
                return;
            }

            // Calcular totales actuales
            const totals = this.computeTotals();
            console.log('[WSCP Pro] 💰 Total calculado:', totals.total);

            const versions = this.getVersions();
            console.log('[WSCP Pro] 📋 Versiones existentes:', versions.length);

            // Verificar si ya existe una versión con el mismo nombre
            const existingVersion = versions.find(v => v.name.toLowerCase() === name.toLowerCase() && v.id !== originalVersion?.id);
            console.log('[WSCP Pro] 🔍 Verificando nombre duplicado:', existingVersion);

            if (existingVersion) {
                console.warn('[WSCP Pro] ⚠️ Ya existe una versión con ese nombre');
                showToast('Ya existe una versión con ese nombre', 'warning');
                return;
            }

            console.log('[WSCP Pro] 🔄 Creando datos de versión...');
            const versionData = {
                id: originalVersion?.id || Date.now(),
                name: name,
                parentQuote: parentQuote || '',
                category: category || 'general',
                status: status,
                description: description || '',
                items: { ...this.state.items },
                params: { ...this.state.params },
                paymentConditions: { ...this.state.paymentConditions },
                quote: { ...this.state.quote },
                total: totals.total,
                created_at: originalVersion?.created_at || new Date().toISOString(),
                updated_at: new Date().toISOString()
            };

            console.log('[WSCP Pro] 📊 Datos de versión creados:', versionData);

            if (originalVersion) {
                console.log('[WSCP Pro] ✏️ Actualizando versión existente...');
                // Actualizar versión existente
                const index = versions.findIndex(v => v.id === originalVersion.id);
                console.log('[WSCP Pro] 🎯 Índice de versión a actualizar:', index);
                if (index !== -1) {
                    versions[index] = versionData;
                    console.log('[WSCP Pro] ✅ Versión actualizada en el array');
                    if (typeof showToast === 'function') {
                        showToast('Versión actualizada correctamente', 'success');
                    } else if (typeof notifySuccess === 'function') {
                        notifySuccess('Versión actualizada correctamente');
                    }
                } else {
                    console.error('[WSCP Pro] ❌ No se encontró la versión a actualizar');
                    if (typeof showToast === 'function') {
                        showToast('Error: Versión no encontrada', 'error');
                    }
                }
            } else {
                console.log('[WSCP Pro] ➕ Creando nueva versión...');
                // Crear nueva versión
                versions.push(versionData);
                console.log('[WSCP Pro] ✅ Nueva versión agregada al array');
                if (typeof showToast === 'function') {
                    showToast('Versión guardada correctamente', 'success');
                } else if (typeof notifySuccess === 'function') {
                    notifySuccess('Versión guardada correctamente');
                }
            }

            console.log('[WSCP Pro] 💾 Guardando versiones en localStorage...');
            this.saveVersions(versions);

            console.log('[WSCP Pro] 🔄 Re-renderizando para mostrar cambios...');
            this.render(); // Re-renderizar para mostrar la nueva versión

            console.log('[WSCP Pro] ✅ Proceso de guardado completado');
        }

        /**
         * Cargar versión
         */
        loadVersion(versionId, opts = { stay: false }) {
            console.log('[WSCP Pro] 🔄 Iniciando carga de versión:', versionId);

            const versions = this.getVersions();
            const version = versions.find(v => String(v.id) === String(versionId));

            if (!version) {
                console.error('[WSCP Pro] ❌ Versión no encontrada con ID:', versionId);
                notifyError('Versión no encontrada');
                return;
            }

            console.log('[WSCP Pro] 🎯 Versión encontrada:', version.name);

            // Cargar datos de la versión
            this.state.items = { ...version.items };
            this.state.params = { ...version.params };
            this.state.paymentConditions = { ...version.paymentConditions };
            this.state.quote = { ...version.quote };
            this.state.versions.current = versionId;
            this.state.versions.parentQuote = version.parentQuote;
            this.state.versions.category = version.category;

            // Mantenerse en Historial si se especifica stay:true
            if (opts.stay && this.state.currentTab === 'history') {
                this.renderHistory();
            } else if (!opts.stay) {
                // Cambiar a pestaña de cálculos y renderizar completo
                this.render();
                this.switchTab('calc');
            } else {
                // Re-renderizar toda la aplicación
                this.render();
            }

            notifySuccess('Versión cargada', version.name);
        }

        /**
         * Duplicar versión
         */
        duplicateVersion(versionId) {
            console.log('[WSCP Pro] 📋 Iniciando duplicación de versión:', versionId);

            const versions = this.getVersions();
            const original = versions.find(v => String(v.id) === String(versionId));

            if (!original) {
                console.error('[WSCP Pro] ❌ Versión original no encontrada');
                notifyError('Versión no encontrada');
                return;
            }

            const duplicated = {
                ...original,
                id: Date.now(),
                name: `${original.name} (Copia)`,
                status: 'draft',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };

            versions.push(duplicated);
            this.saveVersions(versions);

            // Re-render SOLO el grid si estamos en la pestaña de historial
            const $grid = this.$container.find('.wscp-pro-versions-grid');
            if ($grid.length && this.state.currentTab === 'history') {
                $grid.html(this.getVersionsHTML());
            } else {
                this.render();
            }

            notifySuccess('Versión duplicada', duplicated.name);
        }

        /**
         * Eliminar versión
         */
        deleteVersion(versionId) {
            console.log('[WSCP Pro] 🗑️ Iniciando eliminación de versión:', versionId);

            const versions = this.getVersions();
            const victim = versions.find(v => String(v.id) === String(versionId));

            if (!victim) {
                console.error('[WSCP Pro] ❌ Versión no encontrada');
                notifyError('Versión no encontrada');
                return;
            }

            const filtered = versions.filter(v => String(v.id) !== String(versionId));
            this.saveVersions(filtered);

            // Si era la versión actual, limpiar
            if (String(this.state.versions.current) === String(versionId)) {
                this.state.versions.current = null;
            }

            // Re-render SOLO el grid si estamos en la pestaña de historial
            const $grid = this.$container.find('.wscp-pro-versions-grid');
            if ($grid.length && this.state.currentTab === 'history') {
                $grid.html(this.getVersionsHTML());
            } else {
                this.render();
            }

            notifySuccess('Versión eliminada', victim.name);
        }

        /**
         * Cargar versión vía AJAX (mantiene pestaña activa)
         */
        async loadVersionAjax(versionId) {
            console.log('[WSCP Pro] 🔄 Iniciando carga AJAX de versión:', versionId);

            try {
                const versions = this.getVersions();
                const version = versions.find(v => v.id == versionId);

                if (!version) {
                    throw new Error('Versión no encontrada');
                }

                // Cargar datos de la versión en el builder
                this.loadQuoteIntoBuilder(version.payload);

                // Mantener pestaña de versiones activa
                this.activateVersionsTab();

                notifySuccess('Versión cargada', version.name || 'Versión cargada exitosamente');

                console.log('[WSCP Pro] ✅ Versión cargada exitosamente vía AJAX');

            } catch (error) {
                console.error('[WSCP Pro] ❌ Error al cargar versión:', error);
                notifyError('Error al cargar versión', error.message || 'Error desconocido');
            }
        }

        /**
         * Duplicar versión vía AJAX (mantiene pestaña activa)
         */
        async duplicateVersionAjax(versionId) {
            console.log('[WSCP Pro] 📋 Iniciando duplicación AJAX de versión:', versionId);

            try {
                const versions = this.getVersions();
                const originalVersion = versions.find(v => v.id == versionId);

                if (!originalVersion) {
                    throw new Error('Versión original no encontrada');
                }

                // Crear versión duplicada
                const duplicatedVersion = {
                    ...originalVersion,
                    id: Date.now(),
                    name: `${originalVersion.name} - Copia`,
                    created_at: new Date().toISOString(),
                    is_active: false
                };

                // Agregar a la lista
                versions.push(duplicatedVersion);
                this.saveVersions(versions);

                // Refrescar UI de versiones sin cambiar pestaña
                await this.refreshVersionsUI();

                // Mantener pestaña de versiones activa
                this.activateVersionsTab();

                notifySuccess('Versión duplicada', `"${duplicatedVersion.name}" creada exitosamente`);

                console.log('[WSCP Pro] ✅ Versión duplicada exitosamente vía AJAX');

            } catch (error) {
                console.error('[WSCP Pro] ❌ Error al duplicar versión:', error);
                notifyError('Error al duplicar versión', error.message || 'Error desconocido');
            }
        }

        /**
         * Eliminar versión vía AJAX (mantiene pestaña activa)
         */
        async deleteVersionAjax(versionId) {
            console.log('[WSCP Pro] 🗑️ Iniciando eliminación AJAX de versión:', versionId);

            try {
                const versions = this.getVersions();
                const version = versions.find(v => v.id == versionId);

                if (!version) {
                    throw new Error('Versión no encontrada');
                }

                // Confirmar eliminación
                if (!confirm(`¿Estás seguro de que quieres eliminar la versión "${version.name}"?`)) {
                    console.log('[WSCP Pro] ❌ Usuario canceló la eliminación');
                    return;
                }

                // Filtrar versión eliminada
                const filteredVersions = versions.filter(v => v.id != versionId);
                this.saveVersions(filteredVersions);

                // Si era la versión actual, limpiar
                if (this.state.versions.current == versionId) {
                    this.state.versions.current = null;
                }

                // Refrescar UI de versiones sin cambiar pestaña
                await this.refreshVersionsUI();

                // Mantener pestaña de versiones activa
                this.activateVersionsTab();

                notifySuccess('Versión eliminada', `"${version.name}" eliminada exitosamente`);

                console.log('[WSCP Pro] ✅ Versión eliminada exitosamente vía AJAX');

            } catch (error) {
                console.error('[WSCP Pro] ❌ Error al eliminar versión:', error);
                notifyError('Error al eliminar versión', error.message || 'Error desconocido');
            }
        }

        /**
         * Refrescar UI de versiones sin cambiar pestaña
         */
        async refreshVersionsUI() {
            console.log('[WSCP Pro] 🔄 Refrescando UI de versiones...');

            // Solo refrescar si estamos en la pestaña de versiones
            if (this.state.currentTab === 'versions') {
                this.renderVersions();
            }

            console.log('[WSCP Pro] ✅ UI de versiones refrescada');
        }

        /**
         * Mantener pestaña de versiones activa
         */
        activateVersionsTab() {
            console.log('[WSCP Pro] 📚 Activando pestaña de versiones...');

            // Asegurar que la pestaña de versiones esté activa
            this.state.currentTab = 'versions';

            // Actualizar UI de pestañas
            this.$container.find('.wscp-pro-tab').removeClass('wscp-pro-tab-active');
            this.$container.find('[data-tab="versions"]').addClass('wscp-pro-tab-active');

            // Mostrar contenido de versiones
            this.$container.find('.wscp-pro-tab-content').addClass('wscp-pro-hidden');
            this.$container.find('#wscp-pro-tab-versions').removeClass('wscp-pro-hidden');

            console.log('[WSCP Pro] ✅ Pestaña de versiones activada');
        }

        /**
         * Filtrar versiones
         */
        filterVersions() {
            const parentQuote = $('#wscp-pro-parent-quote-filter').val();
            const category = $('#wscp-pro-category-filter').val();
            const status = $('#wscp-pro-status-filter').val();

            // Aquí implementarías la lógica de filtrado
            // Por ahora solo re-renderizamos
            this.render();
        }

        /**
         * Re-renderizar solo la pestaña de historial (sin cambiar de tab)
         */
        renderHistory() {
            const $grid = this.$container.find('.wscp-pro-versions-grid');
            if ($grid.length) {
                $grid.html(this.getVersionsHTML());
            } else {
                // Fallback: re-render completo de la pestaña
                const html = this.getHistoryHTML();
                this.$container.find('#wscp-pro-tab-history').html(html);
            }
            // Asegurar tarjetas
            this.ensureCardsInHistory();
        }

        /**
         * Asegurar diseño de tarjetas en historial
         */
        ensureCardsInHistory() {
            const $tab = this.$container.find('#wscp-pro-tab-history');
            const $grid = $tab.find('.wscp-pro-versions-grid');

            // Si hay tablas, listas o no existe el grid, re-renderiza como tarjetas
            const hasLegacyMarkup = $tab.find('table, tr, td, ul, li').length > 0;

            if (hasLegacyMarkup || !$grid.length) {
                console.log('[WSCP Pro] 🔄 Detectado markup legacy, convirtiendo a tarjetas...');
                const html = this.getVersionsHTML();

                if ($grid.length) {
                    $grid.html(html);
                } else {
                    $tab.html(`<div class="wscp-pro-versions-grid">${html}</div>`);
                }
            }

            // Asegurar clases clave en cada item
            $tab.find('.wscp-pro-version-card').each((_, el) => {
                el.classList.add('wscp-pro-version-card');
            });

            // Validar CSS aplicado
            this.validateVersionsCSS();

            console.log('[WSCP Pro] ✅ Diseño de tarjetas verificado en historial');
        }

        /**
         * Validar CSS aplicado a las tarjetas de versiones
         */
        validateVersionsCSS() {
            console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #2563eb;');
            console.log('%c🎨 Validación de CSS - Tarjetas de Versiones', 'color: #2563eb; font-weight: bold; font-size: 14px;');
            console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #2563eb;');

            // Validar grid
            const $grid = this.$container.find('.wscp-pro-versions-grid');
            if ($grid.length) {
                const gridStyles = window.getComputedStyle($grid[0]);
                const display = gridStyles.display;
                const gridTemplateColumns = gridStyles.gridTemplateColumns;
                const gap = gridStyles.gap;

                console.log('%c📐 Grid Container:', 'color: #f59e0b; font-weight: bold;');
                console.log(`   Display: ${display}`);
                console.log(`   Grid Template Columns: ${gridTemplateColumns}`);
                console.log(`   Gap: ${gap}`);

                if (display === 'grid') {
                    console.log('%c   ✅ Grid aplicado correctamente', 'color: #10b981; font-weight: bold;');
                } else {
                    console.warn(`%c   ⚠️ Grid NO aplicado (display: ${display})`, 'color: #ef4444; font-weight: bold;');
                }
            } else {
                console.warn('%c   ⚠️ Grid container no encontrado', 'color: #ef4444; font-weight: bold;');
            }

            // Validar primera tarjeta
            const $firstCard = this.$container.find('.wscp-pro-version-card').first();
            if ($firstCard.length) {
                const cardStyles = window.getComputedStyle($firstCard[0]);
                const borderLeft = cardStyles.borderLeftWidth;
                const borderLeftColor = cardStyles.borderLeftColor;
                const borderRadius = cardStyles.borderRadius;
                const background = cardStyles.background;
                const padding = cardStyles.padding;
                const boxShadow = cardStyles.boxShadow;

                console.log('%c🎴 Primera Tarjeta:', 'color: #f59e0b; font-weight: bold;');
                console.log(`   Border-left: ${borderLeft} ${borderLeftColor}`);
                console.log(`   Border-radius: ${borderRadius}`);
                console.log(`   Background: ${background}`);
                console.log(`   Padding: ${padding}`);
                console.log(`   Box-shadow: ${boxShadow}`);

                // Validar border-left de 4px
                if (borderLeft === '4px') {
                    console.log('%c   ✅ Border-left de 4px aplicado', 'color: #10b981; font-weight: bold;');
                } else {
                    console.warn(`%c   ⚠️ Border-left incorrecto (esperado: 4px, actual: ${borderLeft})`, 'color: #ef4444; font-weight: bold;');
                }

                // Detectar estado por color de border-left
                const rgb = borderLeftColor;
                let estado = 'Desconocido';
                if (rgb.includes('16, 185, 129') || rgb.includes('10b981')) {
                    estado = 'Activa (Verde)';
                } else if (rgb.includes('148, 163, 184') || rgb.includes('94a3b8')) {
                    estado = 'Borrador (Gris)';
                } else if (rgb.includes('100, 116, 139') || rgb.includes('64748b')) {
                    estado = 'Archivada (Gris oscuro)';
                }
                console.log(`   Estado detectado: ${estado}`);
            } else {
                console.warn('%c   ⚠️ No hay tarjetas para validar', 'color: #ef4444; font-weight: bold;');
            }

            // Validar info grid
            const $infoGrid = this.$container.find('.wscp-pro-version-info').first();
            if ($infoGrid.length) {
                const infoStyles = window.getComputedStyle($infoGrid[0]);
                const infoDisplay = infoStyles.display;
                const infoColumns = infoStyles.gridTemplateColumns;

                console.log('%c📊 Info Grid:', 'color: #f59e0b; font-weight: bold;');
                console.log(`   Display: ${infoDisplay}`);
                console.log(`   Grid Template Columns: ${infoColumns}`);

                if (infoDisplay === 'grid') {
                    console.log('%c   ✅ Info grid aplicado correctamente', 'color: #10b981; font-weight: bold;');
                } else {
                    console.warn(`%c   ⚠️ Info grid NO aplicado`, 'color: #ef4444; font-weight: bold;');
                }
            }

            // Validar botones
            const $actions = this.$container.find('.wscp-pro-version-actions').first();
            if ($actions.length) {
                const actionsStyles = window.getComputedStyle($actions[0]);
                const actionsDisplay = actionsStyles.display;
                const actionsGap = actionsStyles.gap;

                console.log('%c🔘 Botones de Acción:', 'color: #f59e0b; font-weight: bold;');
                console.log(`   Display: ${actionsDisplay}`);
                console.log(`   Gap: ${actionsGap}`);

                if (actionsDisplay === 'flex') {
                    console.log('%c   ✅ Botones con flexbox aplicado', 'color: #10b981; font-weight: bold;');
                } else {
                    console.warn(`%c   ⚠️ Botones sin flexbox`, 'color: #ef4444; font-weight: bold;');
                }
            }

            // Resumen
            const totalCards = this.$container.find('.wscp-pro-version-card').length;
            const activeCards = this.$container.find('.wscp-pro-version-active').length;
            const draftCards = this.$container.find('.wscp-pro-version-draft').length;
            const archivedCards = this.$container.find('.wscp-pro-version-archived').length;

            console.log('%c📋 Resumen:', 'color: #f59e0b; font-weight: bold;');
            console.log(`   Total de tarjetas: ${totalCards}`);
            console.log(`   Activas: ${activeCards}`);
            console.log(`   Borradores: ${draftCards}`);
            console.log(`   Archivadas: ${archivedCards}`);

            console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #2563eb;');
        }

        /**
         * Confirmación genérica
         */
        confirm({ title, message, confirmText = 'Aceptar', variant = 'primary', onConfirm }) {
            // Simplificado con window.confirm
            if (window.confirm(`${title}\n\n${message}`)) {
                onConfirm && onConfirm();
            }
        }

        /**
         * Abrir modal
         */
        openModal(id) {
            $(id).addClass('is-open');
            $('body').css('overflow', 'hidden');
        }

        /**
         * Cerrar modal
         */
        closeModal(id) {
            $(id).removeClass('is-open');
            $('body').css('overflow', '');
        }

        /**
         * Exportar resultados a Excel
         */
        exportToExcel() {
            try {
                const totals = this.computeTotals();
                const categoryTotals = this.computeCategoryTotals();
                const currentDate = new Date();

                // Crear nombre de archivo usando el nombre de cotización o fallback
                const quoteName = this.state.parameters.quote_name || this.state.versions.parentQuote || 'Cotizacion';
                const sanitizedName = quoteName.replace(/[^a-zA-Z0-9_\-\s]/g, '').replace(/\s+/g, '_');
                const dateStr = currentDate.toISOString().split('T')[0];
                const fileName = `${sanitizedName}_${dateStr}.xlsx`;

                // Preparar datos para Excel
                const excelData = this.prepareExcelData(totals, categoryTotals);

                // Crear archivo Excel usando SheetJS
                this.createExcelFile(excelData, fileName);

                showToast('Archivo Excel generado exitosamente', 'success');
            } catch (error) {
                console.error('Error exporting to Excel:', error);
                showToast('Error al generar archivo Excel', 'error');
            }
        }

        /**
         * Preparar datos para Excel
         */
        prepareExcelData(totals, categoryTotals) {
            const currentDate = new Date().toLocaleDateString('es-MX');
            const currency = this.state.params.currency;
            const exchangeRate = this.state.params.exchange_rate;
            const paymentConditions = this.computePaymentConditions();

            // Función helper para sanitizar texto para Excel
            const sanitizeText = (text) => {
                if (text === null || text === undefined) return '';
                return String(text).trim();
            };

            // Usar el método de la clase para formatear moneda

            // Obtener nombre de cotización
            const quoteName = this.state.parameters.quote_name || this.state.versions.parentQuote || 'COTIZACIÓN PROFESIONAL';

            // Hoja 1: Resumen General con diseño profesional
            const summarySheet = [
                // Encabezado principal
                [sanitizeText(quoteName)],
                [''],
                ['INFORMACIÓN GENERAL'],
                ['', ''],
                ['Nombre de la Cotización:', sanitizeText(quoteName)],
                ['Fecha de Cotización:', sanitizeText(currentDate)],
                ['Moneda Base:', sanitizeText(currency)],
                ['Proyecto:', sanitizeText(this.state.parameters.project || 'Sin especificar')],
                ['Cliente:', sanitizeText(this.state.parameters.client || 'Sin especificar')],
                ['Tipo de Cambio:', sanitizeText(exchangeRate !== 1 ? exchangeRate : 'N/A')],
                [''],
                ['RESUMEN FINANCIERO'],
                ['', ''],
                ['Subtotal Base:', this.formatCurrencyWithSymbol(totals.subtotal, currency, exchangeRate)],
                ['Subtotal con Margen:', this.formatCurrencyWithSymbol(totals.base, currency, exchangeRate)],
                [''],
                // Condiciones de pago si aplican
                ...(paymentConditions.type !== 'lista' ? [
                    ['CONDICIONES DE PAGO'],
                    ['', ''],
                    ['Tipo de Pago:', sanitizeText(this.getPaymentTypeText(paymentConditions.type))],
                    ...(paymentConditions.type === 'pronto_pago' ? [
                        ['Descuento Aplicado:', this.formatCurrencyWithSymbol(paymentConditions.discountAmount, currency, exchangeRate)],
                        ['Porcentaje de Descuento:', `${paymentConditions.discountPercentage}%`]
                    ] : []),
                    ...(paymentConditions.type === 'credito_30' || paymentConditions.type === 'credito_60' ? [
                        ['Cargo por Crédito:', this.formatCurrencyWithSymbol(paymentConditions.chargeAmount, currency, exchangeRate)],
                        ['Porcentaje de Cargo:', `${paymentConditions.chargePercentage}%`]
                    ] : []),
                    ...(paymentConditions.type === 'mixto' ? [
                        ['Anticipo:', this.formatCurrencyWithSymbol(paymentConditions.advanceAmount, currency, exchangeRate)],
                        ['Porcentaje de Anticipo:', `${paymentConditions.advancePercentage}%`],
                        ['Saldo Restante:', this.formatCurrencyWithSymbol(paymentConditions.remainingAmount, currency, exchangeRate)],
                        ['Días para Saldo:', `${paymentConditions.remainingDays} días`]
                    ] : []),
                    ['Base con Condiciones:', this.formatCurrencyWithSymbol(totals.baseWithPayment || totals.base, currency, exchangeRate)],
                    ['']
                ] : []),
                ['IMPUESTOS'],
                ['', ''],
                [`IVA (${this.state.params.tax_rate}%):`, this.formatCurrencyWithSymbol(totals.tax, currency, exchangeRate)],
                [''],
                ['TOTAL FINAL:', this.formatCurrencyWithSymbol(totals.total, currency, exchangeRate)],
                [''],
                ['DESGLOSE POR CATEGORÍAS'],
                ['', ''],
                ['Recursos Directos:', this.formatCurrencyWithSymbol(categoryTotals.direct, currency, exchangeRate)],
                ['Recursos de Apoyo:', this.formatCurrencyWithSymbol(categoryTotals.support, currency, exchangeRate)],
                ['Gastos Administrativos:', this.formatCurrencyWithSymbol(categoryTotals.admin, currency, exchangeRate)],
                ['Otros Cargos:', this.formatCurrencyWithSymbol(categoryTotals.other, currency, exchangeRate)]
            ];

            // Hoja 2: Detalle de Items con diseño profesional
            const itemsSheet = [
                ['DETALLE DE ITEMS Y COSTOS'],
                [''],
                ['CATEGORÍA: RECURSOS DIRECTOS'],
                ['Concepto', 'Unidades', 'Costo Unitario', 'Total', 'Observaciones'],
                ['', '', '', '', '']
            ];

            // Agregar items de recursos directos
            this.state.items.direct.forEach(item => {
                if (item.concept) {
                    itemsSheet.push([
                        sanitizeText(item.concept),
                        item.units || 0,
                        this.formatCurrencyWithSymbol(item.unit_cost || 0, currency, exchangeRate),
                        this.formatCurrencyWithSymbol((item.units || 0) * (item.unit_cost || 0), currency, exchangeRate),
                        sanitizeText(item.description || '')
                    ]);
                }
            });

            // Subtotal de recursos directos
            itemsSheet.push(['', '', '', '', '']);
            itemsSheet.push(['Subtotal Recursos Directos:', '', '', this.formatCurrencyWithSymbol(categoryTotals.direct, currency, exchangeRate), '']);
            itemsSheet.push(['', '', '', '', '']);
            itemsSheet.push(['CATEGORÍA: RECURSOS DE APOYO']);
            itemsSheet.push(['Concepto', 'Unidades', 'Costo Unitario', 'Total', 'Observaciones']);
            itemsSheet.push(['', '', '', '', '']);

            // Agregar items de recursos de apoyo
            this.state.items.support.forEach(item => {
                if (item.concept) {
                    itemsSheet.push([
                        sanitizeText(item.concept),
                        item.units || 0,
                        this.formatCurrencyWithSymbol(item.unit_cost || 0, currency, exchangeRate),
                        this.formatCurrencyWithSymbol((item.units || 0) * (item.unit_cost || 0), currency, exchangeRate),
                        sanitizeText(item.description || '')
                    ]);
                }
            });

            // Subtotal de recursos de apoyo
            itemsSheet.push(['', '', '', '', '']);
            itemsSheet.push(['Subtotal Recursos de Apoyo:', '', '', this.formatCurrencyWithSymbol(categoryTotals.support, currency, exchangeRate), '']);
            itemsSheet.push(['', '', '', '', '']);
            itemsSheet.push(['CATEGORÍA: GASTOS ADMINISTRATIVOS']);
            itemsSheet.push(['Concepto', 'Unidades', 'Costo Unitario', 'Total', 'Observaciones']);
            itemsSheet.push(['', '', '', '', '']);

            // Agregar items de gastos administrativos
            this.state.items.admin.forEach(item => {
                if (item.concept) {
                    itemsSheet.push([
                        sanitizeText(item.concept),
                        item.units || 0,
                        this.formatCurrencyWithSymbol(item.unit_cost || 0, currency, exchangeRate),
                        this.formatCurrencyWithSymbol((item.units || 0) * (item.unit_cost || 0), currency, exchangeRate),
                        sanitizeText(item.description || '')
                    ]);
                }
            });

            // Subtotal de gastos administrativos
            itemsSheet.push(['', '', '', '', '']);
            itemsSheet.push(['Subtotal Gastos Administrativos:', '', '', this.formatCurrencyWithSymbol(categoryTotals.admin, currency, exchangeRate), '']);
            itemsSheet.push(['', '', '', '', '']);
            itemsSheet.push(['CATEGORÍA: OTROS CARGOS']);
            itemsSheet.push(['Concepto', 'Unidades', 'Costo Unitario', 'Total', 'Observaciones']);
            itemsSheet.push(['', '', '', '', '']);

            // Agregar items de otros cargos
            this.state.items.other.forEach(item => {
                if (item.concept) {
                    itemsSheet.push([
                        sanitizeText(item.concept),
                        item.units || 0,
                        this.formatCurrencyWithSymbol(item.unit_cost || 0, currency, exchangeRate),
                        this.formatCurrencyWithSymbol((item.units || 0) * (item.unit_cost || 0), currency, exchangeRate),
                        sanitizeText(item.description || '')
                    ]);
                }
            });

            // Subtotal de otros cargos
            itemsSheet.push(['', '', '', '', '']);
            itemsSheet.push(['Subtotal Otros Cargos:', '', '', this.formatCurrencyWithSymbol(categoryTotals.other, currency, exchangeRate), '']);
            itemsSheet.push(['', '', '', '', '']);
            itemsSheet.push(['TOTAL GENERAL:', '', '', this.formatCurrencyWithSymbol(totals.subtotal, currency, exchangeRate), '']);

            // Hoja 3: Condiciones de Pago con diseño profesional
            const paymentSheet = [
                ['CONDICIONES DE PAGO Y FINANCIAMIENTO'],
                [''],
                ['INFORMACIÓN GENERAL'],
                ['', ''],
                ['Tipo de Pago:', sanitizeText(this.getPaymentTypeText(this.state.paymentConditions.type))],
                ['Fecha de Cotización:', sanitizeText(currentDate)],
                ['Moneda:', sanitizeText(currency)],
                [''],
                ['DETALLES DE PAGO'],
                ['', ''],
                ['Subtotal Base:', this.formatCurrencyWithSymbol(totals.subtotal, currency, exchangeRate)],
                [`Administración (${this.state.params.admin_pct}%):`, this.formatCurrencyWithSymbol(totals.admin, currency, exchangeRate)],
                [`Utilidad (${this.state.params.util_pct}%):`, this.formatCurrencyWithSymbol(totals.util, currency, exchangeRate)],
                ['Subtotal con Margen:', this.formatCurrencyWithSymbol(totals.base, currency, exchangeRate)],
                [''],
                ...(this.state.paymentConditions.type === 'pronto_pago' ? [
                    ['CONDICIONES DE PRONTO PAGO'],
                    ['', ''],
                    ['Descuento Aplicado:', this.formatCurrencyWithSymbol(paymentConditions.discountAmount, currency, exchangeRate)],
                    ['Porcentaje de Descuento:', `${paymentConditions.discountPercentage}%`],
                    ['Base con Descuento:', this.formatCurrencyWithSymbol(paymentConditions.finalAmount, currency, exchangeRate)]
                ] : []),
                ...(this.state.paymentConditions.type === 'credito_30' || this.state.paymentConditions.type === 'credito_60' ? [
                    ['CONDICIONES DE CRÉDITO'],
                    ['', ''],
                    ['Cargo por Financiamiento:', this.formatCurrencyWithSymbol(paymentConditions.chargeAmount, currency, exchangeRate)],
                    ['Porcentaje de Cargo:', `${paymentConditions.chargePercentage}%`],
                    ['Días de Pago:', `${paymentConditions.creditDays} días`],
                    ['Base con Cargo:', this.formatCurrencyWithSymbol(paymentConditions.finalAmount, currency, exchangeRate)]
                ] : []),
                ...(this.state.paymentConditions.type === 'mixto' ? [
                    ['CONDICIONES DE PAGO MIXTO'],
                    ['', ''],
                    ['Anticipo:', this.formatCurrencyWithSymbol(paymentConditions.advanceAmount, currency, exchangeRate)],
                    ['Porcentaje de Anticipo:', `${paymentConditions.advancePercentage}%`],
                    ['Saldo Restante:', this.formatCurrencyWithSymbol(paymentConditions.remainingAmount, currency, exchangeRate)],
                    ['Días para Saldo:', `${paymentConditions.remainingDays} días`],
                    ['Total del Proyecto:', this.formatCurrencyWithSymbol(paymentConditions.finalAmount, currency, exchangeRate)]
                ] : []),
                ...(this.state.paymentConditions.type === 'personalizado' ? [
                    ['CONDICIONES PERSONALIZADAS'],
                    ['', ''],
                    ['Descripción:', sanitizeText(this.state.paymentConditions.customConditions || 'No especificado')]
                ] : []),
                [''],
                ['CÁLCULO FINAL'],
                ['', ''],
                ['Base para IVA:', this.formatCurrencyWithSymbol(totals.baseWithPayment || totals.base, currency, exchangeRate)],
                [`IVA (${this.state.params.tax_rate}%):`, this.formatCurrencyWithSymbol(totals.tax, currency, exchangeRate)],
                ['TOTAL FINAL:', this.formatCurrencyWithSymbol(totals.total, currency, exchangeRate)]
            ];

            // Hoja 4: Indicadores de Rentabilidad
            const profitabilitySheet = [
                ['INDICADORES DE RENTABILIDAD'],
                [''],
                ['PARÁMETROS DEL PROYECTO'],
                ['', ''],
                ['Inversión Inicial:', this.formatCurrencyWithSymbol(this.state.params.initial_investment || 0, currency, exchangeRate)],
                ['Días del Proyecto:', `${this.state.params.project_days || 0} días`],
                ['Horas Totales:', `${this.state.params.total_hours || 0} horas`],
                ['Días por Período:', `${this.state.params.period_days || 30} días`],
                [''],
                ['CÁLCULOS DE RENTABILIDAD'],
                ['', ''],
                ['Utilidad Neta:', this.formatCurrencyWithSymbol(totals.total - totals.subtotal, currency, exchangeRate)],
                ['ROI del Proyecto:', `${((totals.total - totals.subtotal) / (this.state.params.initial_investment || 1) * 100).toFixed(2)}%`],
                ['ROI Anualizado:', `${((Math.pow(1 + (totals.total - totals.subtotal) / (this.state.params.initial_investment || 1), 365 / (this.state.params.project_days || 1)) - 1) * 100).toFixed(2)}%`],
                ['Período de Recuperación:', `${((this.state.params.initial_investment || 0) / ((totals.total - totals.subtotal) / (this.state.params.period_days || 30))).toFixed(1)} períodos`],
                ['Tarifa Efectiva por Hora:', this.formatCurrencyWithSymbol((totals.total - totals.subtotal) / (this.state.params.total_hours || 1), currency, exchangeRate)]
            ];

            return {
                'Resumen General': summarySheet,
                'Detalle de Items': itemsSheet,
                'Condiciones de Pago': paymentSheet,
                'Indicadores de Rentabilidad': profitabilitySheet
            };
        }

        /**
         * Aplicar estilos profesionales a las hojas de Excel
         */
        applyExcelStyles(ws, data, sheetName) {
            // Definir estilos base
            const styles = {
                header: {
                    font: { bold: true, size: 14, color: { rgb: "FFFFFF" } },
                    fill: { fgColor: { rgb: "2C3E50" } },
                    alignment: { horizontal: "center", vertical: "center" },
                    border: {
                        top: { style: "thin", color: { rgb: "000000" } },
                        bottom: { style: "thin", color: { rgb: "000000" } },
                        left: { style: "thin", color: { rgb: "000000" } },
                        right: { style: "thin", color: { rgb: "000000" } }
                    }
                },
                subheader: {
                    font: { bold: true, size: 12, color: { rgb: "2C3E50" } },
                    fill: { fgColor: { rgb: "ECF0F1" } },
                    alignment: { horizontal: "left", vertical: "center" },
                    border: {
                        top: { style: "thin", color: { rgb: "BDC3C7" } },
                        bottom: { style: "thin", color: { rgb: "BDC3C7" } }
                    }
                },
                category: {
                    font: { bold: true, size: 11, color: { rgb: "34495E" } },
                    fill: { fgColor: { rgb: "F8F9FA" } },
                    alignment: { horizontal: "left", vertical: "center" }
                },
                data: {
                    font: { size: 10 },
                    alignment: { horizontal: "left", vertical: "center" },
                    border: {
                        top: { style: "thin", color: { rgb: "E5E5E5" } },
                        bottom: { style: "thin", color: { rgb: "E5E5E5" } },
                        left: { style: "thin", color: { rgb: "E5E5E5" } },
                        right: { style: "thin", color: { rgb: "E5E5E5" } }
                    }
                },
                currency: {
                    font: { size: 10 },
                    alignment: { horizontal: "right", vertical: "center" },
                    numFmt: '"$"#,##0.00',
                    border: {
                        top: { style: "thin", color: { rgb: "E5E5E5" } },
                        bottom: { style: "thin", color: { rgb: "E5E5E5" } },
                        left: { style: "thin", color: { rgb: "E5E5E5" } },
                        right: { style: "thin", color: { rgb: "E5E5E5" } }
                    }
                },
                total: {
                    font: { bold: true, size: 11, color: { rgb: "FFFFFF" } },
                    fill: { fgColor: { rgb: "27AE60" } },
                    alignment: { horizontal: "right", vertical: "center" },
                    border: {
                        top: { style: "medium", color: { rgb: "000000" } },
                        bottom: { style: "medium", color: { rgb: "000000" } },
                        left: { style: "thin", color: { rgb: "000000" } },
                        right: { style: "thin", color: { rgb: "000000" } }
                    }
                }
            };

            // Aplicar estilos según el tipo de hoja
            data.forEach((row, rowIndex) => {
                row.forEach((cell, colIndex) => {
                    const cellRef = XLSX.utils.encode_cell({ r: rowIndex, c: colIndex });

                    if (!ws[cellRef]) {
                        ws[cellRef] = { v: cell };
                    }

                    // Determinar estilo basado en el contenido y posición
                    let cellStyle = styles.data;

                    if (rowIndex === 0) {
                        // Primera fila - encabezado principal
                        cellStyle = styles.header;
                    } else if (typeof cell === 'string' && cell.includes && (cell.includes('INFORMACIÓN GENERAL') ||
                        cell.includes('RESUMEN FINANCIERO') ||
                        cell.includes('CONDICIONES DE PAGO') ||
                        cell.includes('DESGLOSE POR CATEGORÍAS') ||
                        cell.includes('PARÁMETROS DEL PROYECTO') ||
                        cell.includes('CÁLCULOS DE RENTABILIDAD'))) {
                        // Subencabezados
                        cellStyle = styles.subheader;
                    } else if (typeof cell === 'string' && cell.includes && cell.includes('CATEGORÍA:')) {
                        // Categorías
                        cellStyle = styles.category;
                    } else if (typeof cell === 'string' && cell.includes && (cell.includes('TOTAL') || cell.includes('Subtotal'))) {
                        // Totales
                        cellStyle = styles.total;
                    } else if (typeof cell === 'number' && colIndex >= 2) {
                        // Valores monetarios
                        cellStyle = styles.currency;
                    }

                    ws[cellRef].s = cellStyle;
                });
            });
        }

        /**
         * Calcular anchos de columna optimizados
         */
        calculateColumnWidths(data, sheetName) {
            if (!data || data.length === 0) return [];

            const maxCols = Math.max(...data.map(row => row.length));
            const columnWidths = [];

            for (let col = 0; col < maxCols; col++) {
                let maxLength = 0;

                data.forEach(row => {
                    if (row[col] !== undefined) {
                        const cellLength = String(row[col]).length;
                        maxLength = Math.max(maxLength, cellLength);
                    }
                });

                // Ajustar ancho según el tipo de hoja y columna
                let width = Math.max(maxLength + 2, 10);

                if (sheetName === 'Detalle de Items') {
                    if (col === 0) width = Math.max(width, 30); // Concepto
                    else if (col === 1) width = Math.max(width, 12); // Unidades
                    else if (col === 2 || col === 3) width = Math.max(width, 15); // Costos
                    else if (col === 4) width = Math.max(width, 25); // Observaciones
                } else if (sheetName === 'Resumen General') {
                    if (col === 0) width = Math.max(width, 25); // Etiquetas
                    else if (col === 1) width = Math.max(width, 20); // Valores
                } else {
                    width = Math.min(width, 50); // Límite máximo
                }

                columnWidths.push({ wch: width });
            }

            return columnWidths;
        }

        /**
         * Formatear moneda para Excel con símbolo
         */
        formatCurrencyWithSymbol(amount, currency, exchangeRate) {
            if (currency !== 'MXN' && exchangeRate && exchangeRate > 0) {
                amount = amount * exchangeRate;
            }
            const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '$';
            return `${symbol}${parseFloat(amount).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
        }

        /**
         * Formatear moneda para Excel (método legacy)
         */
        formatCurrencyForExcel(amount, currency, exchangeRate) {
            if (currency !== 'MXN' && exchangeRate && exchangeRate > 0) {
                amount = amount * exchangeRate;
            }
            return parseFloat(amount).toFixed(2);
        }

        /**
         * Obtener texto del tipo de pago
         */
        getPaymentTypeText(type) {
            const types = {
                'lista': 'Pago de Lista',
                'pronto_pago': 'Pronto Pago',
                'credito_30': 'Crédito 30 días',
                'credito_60': 'Crédito 60 días',
                'mixto': 'Pago Mixto',
                'personalizado': 'Condiciones Personalizadas'
            };
            return types[type] || 'No especificado';
        }

        /**
         * Crear archivo Excel usando SheetJS
         */
        createExcelFile(data, fileName) {
            // Verificar si SheetJS está disponible
            console.log('[WSCP Pro] XLSX disponible:', typeof XLSX !== 'undefined');
            if (typeof XLSX === 'undefined') {
                console.log('[WSCP Pro] XLSX no disponible, usando método alternativo');
                // Si no está disponible, usar método alternativo
                this.downloadExcelAlternative(data, fileName);
                return;
            }

            try {
                // Crear workbook
                const wb = XLSX.utils.book_new();

                // Crear hojas con procesamiento Unicode y estilos
                console.log('[WSCP Pro] Datos para Excel:', data);
                console.log('[WSCP Pro] Número de hojas a crear:', Object.keys(data).length);
                console.log('[WSCP Pro] Nombres de hojas:', Object.keys(data));

                Object.keys(data).forEach(sheetName => {
                    console.log('[WSCP Pro] Procesando hoja:', sheetName);
                    // Procesar datos para asegurar compatibilidad Unicode
                    const processedData = data[sheetName].map(row =>
                        row.map(cell => {
                            if (typeof cell === 'string') {
                                // Asegurar que los caracteres Unicode se mantengan correctamente
                                return cell;
                            }
                            return cell;
                        })
                    );

                    const ws = XLSX.utils.aoa_to_sheet(processedData);

                    // Aplicar estilos y formato profesional
                    this.applyExcelStyles(ws, processedData, sheetName);

                    // Ajustar ancho de columnas para mejor visualización
                    const columnWidths = this.calculateColumnWidths(processedData, sheetName);
                    if (columnWidths.length > 0) {
                        ws['!cols'] = columnWidths;
                    }

                    // Aplicar filtros automáticos en hojas de datos
                    if (sheetName === 'Detalle de Items' && processedData.length > 1) {
                        ws['!autofilter'] = { ref: `A1:E${processedData.length}` };
                    }

                    XLSX.utils.book_append_sheet(wb, ws, sheetName);
                    console.log('[WSCP Pro] Hoja agregada:', sheetName);
                });

                console.log('[WSCP Pro] Total de hojas en workbook:', wb.SheetNames.length);
                console.log('[WSCP Pro] Nombres de hojas en workbook:', wb.SheetNames);

                // Generar archivo Excel con configuración optimizada
                const excelBuffer = XLSX.write(wb, {
                    bookType: 'xlsx',
                    type: 'array',
                    compression: true,
                    // Configuraciones para mejor compatibilidad Unicode
                    cellStyles: false,
                    cellNF: false,
                    cellHTML: false
                });

                // Crear Blob con tipo MIME correcto para Unicode
                const blob = new Blob([excelBuffer], {
                    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=utf-8'
                });

                // Descargar archivo
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = fileName;
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);

                showToast('Excel exportado exitosamente con soporte Unicode', 'success');

            } catch (error) {
                console.error('Error al crear archivo Excel:', error);
                showToast('Error al exportar Excel. Usando método alternativo.', 'warning');

                // Fallback al método alternativo
                this.downloadExcelAlternative(data, fileName);
            }
        }

        /**
         * Método alternativo para descargar Excel (sin SheetJS)
         */
        downloadExcelAlternative(data, fileName) {
            try {
                // Crear CSV como alternativa con BOM para Excel
                const csvContent = this.convertToCSV(data);

                // Agregar BOM (Byte Order Mark) para que Excel reconozca UTF-8
                const BOM = '\uFEFF';
                const csvWithBOM = BOM + csvContent;

                // Crear Blob con encoding UTF-8
                const blob = new Blob([csvWithBOM], {
                    type: 'text/csv;charset=utf-8;'
                });

                const link = document.createElement('a');

                if (link.download !== undefined) {
                    const url = URL.createObjectURL(blob);
                    link.setAttribute('href', url);
                    link.setAttribute('download', fileName.replace('.xlsx', '.csv'));
                    link.style.visibility = 'hidden';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(url);

                    showToast('CSV exportado exitosamente con soporte Unicode', 'success');
                } else {
                    showToast('Tu navegador no soporta descarga automática', 'warning');
                }

            } catch (error) {
                console.error('Error al crear CSV:', error);
                showToast('Error al exportar CSV', 'error');
            }
        }

        /**
         * Convertir datos a CSV
         */
        convertToCSV(data) {
            let csv = '';

            Object.keys(data).forEach(sheetName => {
                csv += `\n=== ${sheetName} ===\n`;
                data[sheetName].forEach(row => {
                    // Escapar correctamente los valores para CSV con caracteres especiales
                    const escapedRow = row.map(cell => {
                        if (cell === null || cell === undefined) {
                            return '""';
                        }

                        let cellValue = String(cell);

                        // Escapar comillas dobles duplicándolas
                        cellValue = cellValue.replace(/"/g, '""');

                        // Si contiene comas, saltos de línea o comillas, envolver en comillas
                        if (cellValue.includes(',') || cellValue.includes('\n') || cellValue.includes('"') || cellValue.includes('\r')) {
                            return `"${cellValue}"`;
                        }

                        return cellValue;
                    });

                    csv += escapedRow.join(',') + '\n';
                });
                csv += '\n';
            });

            return csv;
        }

        /**
         * Exportar a PDF (placeholder)
         */
        exportToPDF() {
            try {
                console.log('[WSCP Pro] Iniciando exportación PDF...');
                showToast('Generando PDF...', 'info');

                // Crear un ID temporal para la cotización
                const tempQuoteId = 'temp_' + Date.now();

                // Preparar datos de la cotización
                const quoteData = {
                    quote_id: tempQuoteId,
                    items: this.state.items,
                    params: this.state.params,
                    payment_conditions: this.state.paymentConditions,
                    profitability_params: {
                        initial_investment: this.state.params.initial_investment,
                        project_days: this.state.params.project_days,
                        total_hours: this.state.params.total_hours,
                        period_days: this.state.params.period_days
                    }
                };

                // Usar REST API en lugar de AJAX
                const restUrl = wscpProConfig.rest_url + 'generate-pdf';
                const requestData = {
                    nonce: wscpProConfig.nonce,
                    quote_data: JSON.stringify(quoteData)
                };

                console.log('[WSCP Pro] Datos enviados via REST API:', {
                    rest_url: restUrl,
                    nonce: wscpProConfig.nonce,
                    quote_data: quoteData
                });

                fetch(restUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-WP-Nonce': wscpProConfig.nonce
                    },
                    body: JSON.stringify(requestData)
                })
                    .then(response => {
                        console.log('[WSCP Pro] Respuesta recibida:', {
                            status: response.status,
                            statusText: response.statusText,
                            ok: response.ok,
                            headers: Object.fromEntries(response.headers.entries())
                        });

                        if (!response.ok) {
                            throw new Error(`Error en la respuesta del servidor: ${response.status} ${response.statusText}`);
                        }

                        // Procesar respuesta JSON de REST API
                        return response.json();
                    })
                    .then(data => {
                        console.log('[WSCP Pro] Datos recibidos:', data);

                        if (data.success && data.data && data.data.html) {
                            // Abrir HTML en nueva ventana
                            const newWindow = window.open('', '_blank');
                            newWindow.document.write(data.data.html);
                            newWindow.document.close();
                            showToast('Documento generado exitosamente via REST API', 'success');
                        } else {
                            throw new Error('Respuesta inválida del servidor: ' + JSON.stringify(data));
                        }
                    })
                    .catch(error => {
                        console.error('Error generando PDF:', error);
                        showToast('Error al generar PDF: ' + error.message, 'error');
                    });

            } catch (error) {
                console.error('Error generando PDF:', error);
                showToast('Error al generar PDF: ' + error.message, 'error');
            }
        }

        /**
         * Formatear fecha
         */
        formatDate(dateString) {
            if (!dateString) return 'N/A';

            try {
                const date = new Date(dateString);
                return date.toLocaleDateString('es-MX', {
                    day: 'numeric',
                    month: 'numeric',
                    year: 'numeric'
                });
            } catch (e) {
                return 'N/A';
            }
        }

        /**
         * Filtrar variables por categoría
         */
        filterVariablesByCategory(category) {
            const variables = this.getSavedVariables();
            let filteredVariables = variables;

            if (category !== 'all') {
                filteredVariables = variables.filter(v => v.category === category);
            }

            const grid = this.$container.find('#wscp-pro-variables-grid');

            if (filteredVariables.length === 0) {
                grid.html('<p class="wscp-pro-text-secondary">No hay variables en esta categoría.</p>');
            } else {
                grid.html(filteredVariables.map(variable => this.getVariableCardHTML(variable, true)).join(''));
            }
        }

        /**
         * Ocultar loading
         */
        hideLoading() {
            this.$container.find('.wscp-pro-loading').hide();
        }

        /**
         * Log de debugging
         */
        /**
         * Descargar PDF
         */
        downloadPdf() {
            console.log('[WSCP Pro] Iniciando descarga de PDF');

            const quoteData = this.getQuoteData();
            const nonce = wscpProConfig.nonce;

            console.log('[WSCP Pro] Datos para PDF:', quoteData);
            console.log('[WSCP Pro] Nonce:', nonce);
            console.log('[WSCP Pro] AJAX URL:', wscpProConfig.ajax_url);

            // Crear FormData para AJAX
            const formData = new FormData();
            formData.append('action', 'wscp_export_pdf');
            formData.append('nonce', nonce);
            formData.append('payload', JSON.stringify(quoteData));

            // 1. fetch con credentials:'same-origin'
            fetch(wscpProConfig.ajax_url, {
                method: 'POST',
                credentials: 'same-origin',
                body: formData
            })
                .then(response => {
                    console.log('[WSCP Pro] Respuesta recibida:', response.status);

                    // 2. Validar res.ok; si !ok, leer res.text, loguear y alertar
                    if (!response.ok) {
                        return response.text().then(text => {
                            console.error('[WSCP Pro] Error del servidor:', response.status, text);
                            notifyError('Error al generar PDF', response.status + ' - ' + text);
                            throw new Error('Error del servidor: ' + response.status + ' - ' + text);
                        });
                    }

                    // 3. Si ok, descargar blob con nombre cotizacion-YYYY-MM-DD.pdf
                    return response.blob();
                })
                .then(blob => {
                    // Verificar que el blob no sea texto de error
                    if (blob.type === 'text/plain') {
                        blob.text().then(text => {
                            console.error('[WSCP Pro] Error en PDF:', text);
                            notifyError('Error al generar PDF', text);
                        });
                        return;
                    }

                    // Crear enlace de descarga con nombre personalizado
                    const quoteName = this.state.parameters.quote_name || 'Cotizacion';
                    const sanitizedName = quoteName.replace(/[^a-zA-Z0-9_\-\s]/g, '').replace(/\s+/g, '_');
                    const today = new Date();
                    const dateStr = today.getFullYear() + '-' +
                        String(today.getMonth() + 1).padStart(2, '0') + '-' +
                        String(today.getDate()).padStart(2, '0');
                    const filename = `${sanitizedName}_${dateStr}.pdf`;

                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(url);
                    document.body.removeChild(a);

                    console.log('[WSCP Pro] PDF descargado exitosamente:', filename);
                    notifySuccess('PDF listo', 'El archivo se ha descargado correctamente');
                })
                .catch(error => {
                    console.error('[WSCP Pro] Error al descargar PDF:', error);
                    notifyError('Error al generar PDF', error.message);
                });
        }

        /**
         * Imprimir vista previa
         */
        printPreview() {
            console.log('[WSCP Pro] Iniciando impresión');

            const iframe = this.$container.find('#wscp-preview-iframe')[0];
            if (iframe && iframe.contentWindow) {
                iframe.contentWindow.print();
            } else {
                console.warn('[WSCP Pro] No se puede acceder al iframe para imprimir');
            }
        }

        /**
         * Zoom in
         */
        zoomIn() {
            console.log('[WSCP Pro] Zoom in');
            const iframe = this.$container.find('#wscp-preview-iframe');
            let currentZoom = parseFloat(iframe.css('transform').match(/scale\(([^)]+)\)/) ? iframe.css('transform').match(/scale\(([^)]+)\)/)[1] : 1);
            currentZoom = Math.min(currentZoom + 0.1, 2.0);
            iframe.css('transform', 'scale(' + currentZoom + ')');
            this.updateZoomDisplay(currentZoom);
        }

        /**
         * Zoom out
         */
        zoomOut() {
            console.log('[WSCP Pro] Zoom out');
            const iframe = this.$container.find('#wscp-preview-iframe');
            let currentZoom = parseFloat(iframe.css('transform').match(/scale\(([^)]+)\)/) ? iframe.css('transform').match(/scale\(([^)]+)\)/)[1] : 1);
            currentZoom = Math.max(currentZoom - 0.1, 0.5);
            iframe.css('transform', 'scale(' + currentZoom + ')');
            this.updateZoomDisplay(currentZoom);
        }

        /**
         * Zoom fit
         */
        zoomFit() {
            console.log('[WSCP Pro] Zoom fit');
            const iframe = this.$container.find('#wscp-preview-iframe');
            iframe.css('transform', 'scale(1)');
            this.updateZoomDisplay(1);
        }

        /**
         * Actualizar display de zoom
         */
        updateZoomDisplay(zoom) {
            const zoomDisplay = this.$container.find('.wscp-zoom-display');
            if (zoomDisplay.length) {
                zoomDisplay.text(Math.round(zoom * 100) + '%');
            }
        }

        log(...args) {
            if (CONFIG.debug) {
                console.log('[WSCP Pro]', ...args);
            }
        }
    }

    /**
     * Función de inicialización global
     */
    window.WSCPPro.init = function (config) {
        try {
            const app = new WSCPProApp(config.containerId, config);
            window.wscpProApps = window.wscpProApps || {};
            window.wscpProApps[config.containerId] = app;

            // Crear referencia global para compatibilidad
            window.wscp_pro_app = app;

            console.log('[WSCP Pro] Aplicación creada correctamente:', app);
            console.log('[WSCP Pro] wscp_pro_app disponible:', typeof window.wscp_pro_app);

            return app;
        } catch (error) {
            console.error('[WSCP Pro] Error al inicializar:', error);
            showToast('Error al inicializar el cotizador', 'error');
        }
    };

    /**
     * Función de utilidad para obtener app
     */
    window.WSCPPro.getApp = function (containerId) {
        return window.wscpProApps && window.wscpProApps[containerId];
    };

    // Log de carga
    console.log('[WSCP Pro] JavaScript cargado correctamente v' + CONFIG.version);

    // Verificar que la clase esté disponible globalmente
    if (typeof window.WSCPPro === 'undefined') {
        console.error('[WSCP Pro] Error: Clase WSCPPro no se pudo definir');
    } else {
        console.log('[WSCP Pro] Clase WSCPPro definida correctamente');
        console.log('[WSCP Pro] Métodos disponibles:', Object.keys(window.WSCPPro));
    }

    // Verificar que jQuery esté funcionando
    if (typeof $ !== 'undefined' && typeof jQuery !== 'undefined') {
        console.log('[WSCP Pro] jQuery disponible:', jQuery.fn.jquery);
    } else {
        console.error('[WSCP Pro] jQuery no está disponible');
    }

    // ===== SALVAVIDAS: AUTO-INYECTAR .wscp SI FALTA =====
    (function wscpEnsureWrapper() {
        // Ejecutar cuando el DOM esté listo
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', wscpEnsureWrapper);
            return;
        }

        console.log('[WSCP Pro] Verificando wrapper .wscp...');

        const root = document.querySelector('.wscp-pro-calc-container');
        if (root && !root.closest('.wscp')) {
            console.log('[WSCP Pro] Wrapper .wscp no encontrado, inyectando...');

            const wrap = document.createElement('div');
            wrap.className = 'wscp';
            const container = document.createElement('div');
            container.className = 'wscp-container';

            root.parentNode.insertBefore(wrap, root);
            wrap.appendChild(container);
            container.appendChild(root);

            console.log('[WSCP Pro] ✅ Wrapper .wscp inyectado correctamente');
        } else if (root) {
            console.log('[WSCP Pro] ✅ Wrapper .wscp ya existe');
        }
    })();

    // ===== INICIALIZADOR DE TABLAS (wrapper + data-labels) =====
    (function () {
        let isProcessing = false;
        const processedTables = new WeakSet();

        const initTables = () => {
            if (isProcessing) return; // Prevenir ejecuciones simultáneas
            isProcessing = true;

            let tablesProcessed = 0;
            document.querySelectorAll('.wscp table').forEach(tbl => {
                // Saltar si ya fue procesada
                if (processedTables.has(tbl)) return;

                // Marcar como procesada
                processedTables.add(tbl);

                // Envolver si no tiene wrapper
                const wrap = tbl.closest('.wscp-table-wrap');
                if (!wrap) {
                    const w = document.createElement('div');
                    w.className = 'wscp-table-wrap';
                    tbl.parentNode.insertBefore(w, tbl);
                    w.appendChild(tbl);
                    tablesProcessed++;
                }

                // Añade clases si no están
                if (!tbl.classList.contains('wscp-table')) {
                    tbl.classList.add('wscp-table');
                }
                if (!tbl.classList.contains('wscp-table--stack-sm')) {
                    tbl.classList.add('wscp-table--stack-sm');
                }

                // data-labels para modo stack (solo si no existen)
                const heads = [...tbl.querySelectorAll('thead th')].map(th => th.textContent.trim());
                if (heads.length > 0) {
                    tbl.querySelectorAll('tbody tr').forEach(tr => {
                        [...tr.children].forEach((td, i) => {
                            if (heads[i] && !td.hasAttribute('data-label')) {
                                td.setAttribute('data-label', heads[i]);
                            }
                        });
                    });
                }
            });

            if (tablesProcessed > 0) {
                console.log(`[WSCP Pro] ✅ ${tablesProcessed} tabla(s) inicializada(s)`);
            }

            isProcessing = false;
        };

        // Ejecutar al cargar
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initTables);
        } else {
            initTables();
        }

        // MutationObserver optimizado (solo observa nuevos nodos con tablas)
        const mo = new MutationObserver((mutations) => {
            let hasNewTables = false;
            for (const mutation of mutations) {
                if (mutation.addedNodes.length > 0) {
                    for (const node of mutation.addedNodes) {
                        if (node.nodeType === 1) { // Element node
                            if (node.matches('.wscp table') || node.querySelector('.wscp table')) {
                                hasNewTables = true;
                                break;
                            }
                        }
                    }
                    if (hasNewTables) break;
                }
            }
            if (hasNewTables) {
                initTables();
            }
        });

        // Observar solo dentro de .wscp si existe
        const wscpContainer = document.querySelector('.wscp');
        if (wscpContainer) {
            mo.observe(wscpContainer, { childList: true, subtree: true });
        } else {
            // Fallback: observar body pero con más restricciones
            mo.observe(document.body, { childList: true, subtree: false });
        }
    })();

})(jQuery);
