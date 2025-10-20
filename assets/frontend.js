/**
 * WS Cotizador Pro - Frontend JavaScript
 * Funcionalidad para el shortcode público [wscp_cotizador]
 */

(function(){
    'use strict';

    // Helpers para selección de elementos
    const $ = (sel, ctx=document) => ctx.querySelector(sel);
    const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));

    // Estado global de la aplicación
    const S = {
        items: { 
            direct: [], 
            support: [], 
            admin: [], 
            other: [] 
        },
        params: { 
            admin_pct: 15, 
            util_pct: 20, 
            other_pcts: [], 
            periodicity: 'monthly', 
            yearly_factor: 12, 
            tax_rate: 16, 
            currency: 'MXN' 
        },
        terms: [
            { id: 1, name: 'Precio de lista', multiplier: 1.0 },
            { id: 2, name: 'Pronto pago', multiplier: 0.95 },
            { id: 3, name: 'Anticipado', multiplier: 0.85 },
        ],
        client: { 
            company: '', 
            name: '', 
            email: '', 
            notes: '' 
        },
        totals: null
    };

    /**
     * Formatear números como moneda
     */
    function money(n, currency='MXN') {
        try {
            return new Intl.NumberFormat(undefined, { 
                style: 'currency', 
                currency 
            }).format(Number(n || 0));
        } catch(e) {
            return currency + ' ' + Number(n || 0).toFixed(2);
        }
    }

    /**
     * Generar fila de tabla para un item
     */
    function row(cat, idx, it) { 
        return `
            <tr data-cat="${cat}" data-idx="${idx}">
                <td><input class="js-cpt" value="${it.concept || ''}" placeholder="Concepto"></td>
                <td><input type="number" step="0.01" class="js-un" value="${it.units || 0}"></td>
                <td><input type="number" step="0.01" class="js-uc" value="${it.unit_cost || 0}"></td>
                <td class="js-line" style="text-align:right;">${money((it.units || 0) * (it.unit_cost || 0), S.params.currency)}</td>
                <td><button class="js-del" title="Eliminar">✕</button></td>
            </tr>`; 
    }

    /**
     * Renderizar la interfaz completa
     */
    function render() {
        const host = document.getElementById('wscp-frontend-app');
        if (!host) return;

        // Ocultar loading
        const loadingEl = host.querySelector('.wscp-loading');
        if (loadingEl) {
            loadingEl.style.display = 'none';
        }

        const cats = [
            ['direct', 'Recursos directos'],
            ['support', 'Recursos de apoyo'],
            ['admin', 'Gastos administrativos'],
            ['other', 'Otros'],
        ];

        // Generar tablas para cada categoría
        const tables = cats.map(([c, label]) => `
            <div class="wscp-card">
                <h3>${label}</h3>
                <table class="wscp-table">
                    <thead>
                        <tr>
                            <th>Concepto</th>
                            <th>Unidades</th>
                            <th>Costo unitario</th>
                            <th>Total</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>${(S.items[c] || []).map((it, i) => row(c, i, it)).join('')}</tbody>
                </table>
                <div class="wscp-actions">
                    <button class="btn js-add" data-cat="${c}">➕ Agregar Item</button>
                </div>
            </div>
        `).join('');

        // Generar sección de totales si existen
        const totals = S.totals ? `
            <div class="wscp-card">
                <h3>💰 Totales</h3>
                <div class="wscp-totals">
                    <table class="wscp-table">
                        <tbody>
                            <tr><td>Subtotal</td><td style="text-align:right;">${money(S.totals.subtotal, S.params.currency)}</td></tr>
                            <tr><td>Gastos administrativos</td><td style="text-align:right;">${money(S.totals.charges?.admin || 0, S.params.currency)}</td></tr>
                            <tr><td>Utilidad</td><td style="text-align:right;">${money(S.totals.charges?.util || 0, S.params.currency)}</td></tr>
                            <tr><td>Otros</td><td style="text-align:right;">${money(S.totals.charges?.others || 0, S.params.currency)}</td></tr>
                            <tr><td><strong>Base</strong></td><td style="text-align:right;"><strong>${money(S.totals.base || 0, S.params.currency)}</strong></td></tr>
                            <tr><td>IVA</td><td style="text-align:right;">${money(S.totals.tax || 0, S.params.currency)}</td></tr>
                            <tr><td><strong>Total c/ IVA</strong></td><td style="text-align:right;"><strong>${money(S.totals.total || 0, S.params.currency)}</strong></td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        ` : '';

        // Construir HTML completo
        host.innerHTML = `
            <div class="wscp-wrap">
                <h2>${WSCP?.i18n?.title || 'Cotizador'}</h2>

                <div class="wscp-grid">
                    <div>
                        ${tables}
                        <div class="wscp-card">
                            <h3>⚙️ Parámetros</h3>
                            <div class="wscp-form">
                                <label>% Gastos administrativos 
                                    <input type="number" step="0.01" class="js-param" data-k="admin_pct" value="${S.params.admin_pct}">
                                </label>
                                <label>% Utilidad 
                                    <input type="number" step="0.01" class="js-param" data-k="util_pct" value="${S.params.util_pct}">
                                </label>
                                <label>Otros % (CSV) 
                                    <input type="text" class="js-param-other" value="${(S.params.other_pcts || []).join(', ')}" placeholder="15, 10, 5">
                                </label>
                                <label>Periodicidad 
                                    <select class="js-param" data-k="periodicity">
                                        <option value="monthly" ${S.params.periodicity === 'monthly' ? 'selected' : ''}>Mensual</option>
                                        <option value="yearly" ${S.params.periodicity === 'yearly' ? 'selected' : ''}>Anual</option>
                                    </select>
                                </label>
                                <label>Factor anual 
                                    <input type="number" step="1" class="js-param" data-k="yearly_factor" value="${S.params.yearly_factor}">
                                </label>
                                <label>IVA % 
                                    <input type="number" step="0.01" class="js-param" data-k="tax_rate" value="${S.params.tax_rate}">
                                </label>
                                <label>Moneda 
                                    <input type="text" class="js-param" data-k="currency" value="${S.params.currency}">
                                </label>
                            </div>
                            <div class="wscp-actions">
                                <button class="btn js-calc">🧮 ${WSCP?.i18n?.calc || 'Calcular'}</button>
                            </div>
                        </div>
                    </div>

                    <div>
                        <div class="wscp-card">
                            <h3>📧 Datos de contacto</h3>
                            <div class="wscp-form">
                                <label>Empresa 
                                    <input class="js-client" data-k="company" placeholder="Nombre de la empresa">
                                </label>
                                <label>Nombre 
                                    <input class="js-client" data-k="name" placeholder="Tu nombre completo">
                                </label>
                                <label>Email 
                                    <input class="js-client" data-k="email" type="email" placeholder="tu@email.com" required>
                                </label>
                                <label>Notas 
                                    <textarea class="js-client" data-k="notes" rows="3" placeholder="Información adicional sobre tu proyecto"></textarea>
                                </label>
                            </div>
                            <div class="wscp-actions">
                                <button class="btn secondary js-send">📤 ${WSCP?.i18n?.send || 'Enviar solicitud'}</button>
                            </div>
                        </div>

                        ${totals}
                    </div>
                </div>

                <div class="wscp-feedback" id="wscp-msg"></div>
            </div>
        `;

        // Vincular eventos
        bind();
    }

    /**
     * Vincular todos los event listeners
     */
    function bind() {
        const host = document.getElementById('wscp-frontend-app');
        if (!host) return;

        // Agregar fila
        $$('.js-add', host).forEach(b => {
            b.addEventListener('click', () => {
                const cat = b.dataset.cat;
                S.items[cat] = S.items[cat] || [];
                S.items[cat].push({ concept: '', units: 1, unit_cost: 0 });
                render();
            });
        });

        // Inputs de filas (concepto, unidades, costo unitario)
        host.addEventListener('input', (e) => {
            const tr = e.target.closest('tr[data-cat][data-idx]');
            if (!tr) return;
            
            const cat = tr.dataset.cat;
            const idx = Number(tr.dataset.idx);
            const list = S.items[cat];
            if (!list[idx]) return;

            if (e.target.classList.contains('js-cpt')) {
                list[idx].concept = e.target.value;
            }
            if (e.target.classList.contains('js-un')) {
                list[idx].units = Number(e.target.value || 0);
            }
            if (e.target.classList.contains('js-uc')) {
                list[idx].unit_cost = Number(e.target.value || 0);
            }
            
            // Calcular total de línea
            const line = (list[idx].units || 0) * (list[idx].unit_cost || 0);
            const lineEl = tr.querySelector('.js-line');
            if (lineEl) {
                lineEl.textContent = money(line, S.params.currency);
            }
        });

        // Eliminar fila
        host.addEventListener('click', (e) => {
            if (!e.target.classList.contains('js-del')) return;
            
            const tr = e.target.closest('tr[data-cat][data-idx]');
            const cat = tr.dataset.cat;
            const idx = Number(tr.dataset.idx);
            
            if (S.items[cat] && S.items[cat][idx]) {
                S.items[cat].splice(idx, 1);
                render();
            }
        });

        // Parámetros
        $$('.js-param', host).forEach(inp => {
            inp.addEventListener('input', () => {
                const k = inp.dataset.k;
                let v = inp.value;
                
                if (['admin_pct', 'util_pct', 'tax_rate', 'yearly_factor'].includes(k)) {
                    v = Number(v || 0);
                }
                S.params[k] = v;
            });
        });

        // Parámetros otros (CSV)
        const otherInput = $('.js-param-other', host);
        if (otherInput) {
            otherInput.addEventListener('input', (e) => {
                const arr = String(e.target.value || '').split(',').map(s => s.trim()).map(Number).filter(n => !Number.isNaN(n));
                S.params.other_pcts = arr;
            });
        }

        // Datos del cliente
        $$('.js-client', host).forEach(inp => {
            inp.addEventListener('input', () => {
                S.client[inp.dataset.k] = inp.value;
            });
        });

        // Calcular (preview público)
        const calcBtn = $('.js-calc', host);
        if (calcBtn) {
            calcBtn.addEventListener('click', async () => {
                try {
                    // Validar que haya al menos un item
                    const hasItems = Object.values(S.items).some(cat => cat && cat.length > 0);
                    if (!hasItems) {
                        msg('Agrega al menos un item para calcular', 'error');
                        return;
                    }

                    // Mostrar loading
                    calcBtn.classList.add('loading');
                    calcBtn.disabled = true;

                    const response = await fetch((WSCP?.restUrl || '') + 'public/calc', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                            items: S.items, 
                            params: S.params, 
                            terms: S.terms 
                        })
                    });

                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }

                    S.totals = await response.json();
                    render();
                    msg('Cálculo completado exitosamente', 'success');
                    
                } catch (err) {
                    console.error('Error en cálculo:', err);
                    msg(WSCP?.i18n?.err || 'Error al calcular', 'error');
                } finally {
                    calcBtn.classList.remove('loading');
                    calcBtn.disabled = false;
                }
            });
        }

        // Enviar solicitud
        const sendBtn = $('.js-send', host);
        if (sendBtn) {
            sendBtn.addEventListener('click', async () => {
                try {
                    // Validaciones básicas
                    if (!S.client.email || !isValidEmail(S.client.email)) {
                        msg('Por favor ingresa un email válido', 'error');
                        return;
                    }

                    if (!S.client.name || S.client.name.trim() === '') {
                        msg('Por favor ingresa tu nombre', 'error');
                        return;
                    }

                    const hasItems = Object.values(S.items).some(cat => cat && cat.length > 0);
                    if (!hasItems) {
                        msg('Agrega al menos un item antes de enviar', 'error');
                        return;
                    }

                    if (!S.totals) {
                        msg('Calcula primero los totales antes de enviar', 'error');
                        return;
                    }

                    // Mostrar loading
                    sendBtn.classList.add('loading');
                    sendBtn.disabled = true;

                    const response = await fetch((WSCP?.restUrl || '') + 'public/request', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            company: S.client.company, 
                            name: S.client.name, 
                            email: S.client.email, 
                            notes: S.client.notes,
                            items: S.items, 
                            params: S.params, 
                            terms: S.terms
                        })
                    });

                    const data = await response.json();
                    
                    if (response.ok && data?.ok) {
                        msg(WSCP?.i18n?.ok || 'Solicitud enviada exitosamente', 'success');
                        // Limpiar formulario
                        S.client = { company: '', name: '', email: '', notes: '' };
                        S.items = { direct: [], support: [], admin: [], other: [] };
                        S.totals = null;
                        render();
                    } else {
                        throw new Error(data?.message || 'Error en el servidor');
                    }
                    
                } catch (err) {
                    console.error('Error al enviar:', err);
                    msg(WSCP?.i18n?.err || 'Error al enviar la solicitud', 'error');
                } finally {
                    sendBtn.classList.remove('loading');
                    sendBtn.disabled = false;
                }
            });
        }
    }

    /**
     * Mostrar mensaje de feedback
     */
    function msg(text, type = 'info') {
        const el = document.getElementById('wscp-msg');
        if (!el) return;
        
        el.textContent = text;
        el.className = `wscp-feedback ${type}`;
        
        // Auto-ocultar después de 5 segundos
        setTimeout(() => {
            el.textContent = '';
            el.className = 'wscp-feedback';
        }, 5000);
    }

    /**
     * Validar formato de email
     */
    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    /**
     * Inicializar cuando el DOM esté listo
     */
    document.addEventListener('DOMContentLoaded', () => {
        console.log('WS Cotizador Pro Frontend inicializando...');
        
        // Verificar que WSCP esté disponible
        if (typeof WSCP === 'undefined') {
            console.error('WSCP no está disponible. Verifica que el plugin esté activo.');
            return;
        }

        // Renderizar interfaz
        render();
        
        console.log('WS Cotizador Pro Frontend inicializado correctamente');
    });

})();
  