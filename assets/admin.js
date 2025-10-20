(function () {
  // ---------- Utilidades ----------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const money = (n) => {
    const currency = (WSCP?.defaults?.currency || 'MXN');
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(n || 0));
    } catch (e) {
      return (currency + ' ' + (Number(n || 0).toFixed(2)));
    }
  };

  // Prepara apiFetch con nonce (cuando uses REST)
  if (window.wp?.apiFetch && typeof window.WSCP !== 'undefined' && window.WSCP?.nonce) {
    wp.apiFetch.use((options, next) => {
      options = options || {};
      options.headers = Object.assign({}, options.headers, { 'X-WP-Nonce': window.WSCP?.nonce || '' });
      return next(options);
    });
  }

  // ---------- Estado (MVP local) ----------
  const state = {
    // Información de la cotización
    quote: {
      name: 'Cotización Principal',
      version: 'v1.0',
      description: 'Versión inicial de la cotización',
      created_at: new Date().toISOString(),
      modified_at: new Date().toISOString()
    },

    // Modo público o admin
    isPublic: false,

    // Versiones de la cotización
    versions: [
      {
        id: 1,
        name: 'Cotización Principal',
        version: 'v1.0',
        description: 'Versión inicial de la cotización',
        created_at: new Date().toISOString(),
        is_active: true
      }
    ],

    // Cuatro categorías según tu modelo
    categories: ['direct', 'support', 'admin', 'other'],
    labels: {
      direct: 'Recursos directos',
      support: 'Recursos de apoyo',
      admin: 'Gastos administrativos',
      other: 'Otros cargos',
    },
    // Ítems por categoría
    items: {
      direct: [],
      support: [],
      admin: [],
      other: []
    },

    // Variables guardadas para reutilización
    savedVariables: [],

    // Parámetros globales
    params: {
      admin_pct: Number(window.WSCP?.defaults?.admin_pct || 0),
      util_pct: Number(window.WSCP?.defaults?.util_pct || 0),
      periodicity: 'monthly',     // 'monthly' | 'yearly'
      tax_rate: Number(window.WSCP?.defaults?.tax_rate || 0),
      yearly_factor: Number(window.WSCP?.defaults?.yearly_factor || 12),
      currency: window.WSCP?.defaults?.currency || 'MXN',
    },
    // Condiciones comerciales con descuentos/recargos editables
    terms: [
      { id: 1, name: 'Precio de lista', multiplier: 1.00, discount: 0, type: 'list' },
      { id: 2, name: 'Pronto pago', multiplier: 0.95, discount: 5, type: 'discount' },
      { id: 3, name: 'Pago anticipado', multiplier: 0.85, discount: 15, type: 'discount' },
      { id: 4, name: 'Crédito a 30 días', multiplier: 1.05, discount: 5, type: 'extra' },
      { id: 5, name: 'Crédito a 60 días', multiplier: 1.10, discount: 10, type: 'extra' },
    ],
    selectedTermId: 1,

    client: {
      client_name: '', client_email: '', client_company: '', service_concept: '', valid_until: ''
    },

    // Estado de la interfaz
    currentTab: 'calc', // 'calc' | 'results'

    // Condiciones de pago
    paymentTerms: {
      selected: '',
      discount: 0
    }
  };

  // Demo: arranque con una fila wscp-btn js-add
  state.items.direct.push({ concept: 'Analista', units: 3, unit_cost: 15000 });

  // Agregar algunos cargos estándar en la categoría "Otros"
  state.items.other.push(
    { concept: 'Gestión de Proyecto', units: 1, unit_cost: 500 },
    { concept: 'Documentación Técnica', units: 1, unit_cost: 250 },
    { concept: 'Soporte Post-Venta', units: 3, unit_cost: 150 }
  );

  // ---------- Funciones de Gestión de Versiones ----------

  // Crear nueva versión
  function createNewVersion() {
    const versionNumber = state.versions.length + 1;
    const newVersion = {
      id: Date.now(),
      name: `Cotización ${versionNumber}`,
      version: `v${versionNumber}.0`,
      description: `Versión ${versionNumber} de la cotización`,
      created_at: new Date().toISOString(),
      is_active: true              // <— activar
    };

    state.versions.forEach(v => v.is_active = false);
    state.versions.push(newVersion);
    state.quote = { ...newVersion };

    state.items = { direct: [], support: [], admin: [], other: [] };
    state.items.direct.push({ concept: 'Analista', units: 3, unit_cost: 15000 });
    return newVersion;
  }

  // Cambiar a versión específica
  function switchToVersion(versionId) {
    // Aquí en el futuro se cargarían los datos de la versión desde localStorage o BD
    const version = state.versions.find(v => v.id === versionId);
    if (version) {
      state.versions.forEach(v => v.is_active = false);
      version.is_active = true;
      state.quote = { ...version };
      renderCalc(true);
      state.currentTab = 'calc';
      renderTabs();
    }
  }

  // Duplicar versión actual
  function duplicateCurrentVersion() {
    const currentVersion = state.versions.find(v => v.is_active);
    if (!currentVersion) return;

    const versionNumber = state.versions.length + 1;
    const newVersion = {
      id: Date.now(),
      name: `${currentVersion.name} (Copia)`,
      version: `v${versionNumber}.0`,
      description: `Copia de ${currentVersion.description}`,
      created_at: new Date().toISOString(),
      is_active: true              // <— activar
    };

    const currentItems = JSON.parse(JSON.stringify(state.items)); // <— copiar ítems

    state.versions.forEach(v => v.is_active = false);
    state.versions.push(newVersion);
    state.quote = { ...newVersion };
    state.items = currentItems;

    return newVersion;
  }

  // Guardar cambios en versión actual
  function saveCurrentVersion() {
    const currentVersion = state.versions.find(v => v.is_active);
    if (currentVersion) {
      currentVersion.modified_at = new Date().toISOString();
      state.quote.modified_at = currentVersion.modified_at;

      // Aquí en el futuro se guardarían en localStorage o BD
      console.log('Versión guardada:', currentVersion);

      // Mostrar notificación
      showNotification('Versión guardada exitosamente', 'success');
    }
  }

  // Mostrar notificación
  function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `wscp-notification wscp-notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button class="wscp-notification-close">×</button>
      `;

    document.body.appendChild(notification);

    // Auto-remover después de 3 segundos
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 3000);

    // Botón de cerrar
    notification.querySelector('.wscp-notification-close').addEventListener('click', () => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    });
  }

  // ---------- Funciones de Gestión de Variables Guardadas ----------

  // Guardar concepto como variable reutilizable
  function saveConceptAsVariable(concept, units, unit_cost, category, description = '') {
    const newVariable = {
      id: generateVariableId(),
      name: concept,
      concept: concept,
      units: parseFloat(units) || 0,
      unit_cost: parseFloat(unit_cost) || 0,
      category: category || 'direct',
      description: description || concept,
      created_at: new Date().toISOString(),
      usage_count: 0
    };

    // Verificar si ya existe una variable con el mismo nombre
    const existingIndex = state.savedVariables.findIndex(v => v.name === concept);
    if (existingIndex !== -1) {
      // Actualizar la existente
      state.savedVariables[existingIndex] = { ...newVariable, id: state.savedVariables[existingIndex].id };
      showNotification('Variable actualizada exitosamente', 'success');
    } else {
      // Agregar nueva
      state.savedVariables.push(newVariable);
      showNotification('Variable guardada exitosamente', 'success');
    }

    // Guardar en localStorage
    saveVariablesToStorage();

    return newVariable;
  }

  // Cargar variable guardada en la categoría actual
  function loadSavedVariable(variableId, targetCategory = null) {
    const variable = state.savedVariables.find(v => v.id === variableId);
    if (!variable) return false;

    const category = targetCategory || variable.category;

    // Crear nuevo item
    const newItem = {
      concept: variable.concept,
      units: variable.units,
      unit_cost: variable.unit_cost
    };

    // Agregar a la categoría especificada
    if (state.items[category]) {
      state.items[category].push(newItem);

      // Incrementar contador de uso
      variable.usage_count++;

      // Guardar en localStorage
      saveVariablesToStorage();

      // Renderizar cambios
      if (state.currentTab === 'calc') {
        renderCalc(true);
      }

      showNotification(`Variable "${variable.name}" cargada exitosamente`, 'success');
      return true;
    }

    return false;
  }

  // Eliminar variable guardada
  function deleteSavedVariable(variableId) {
    const index = state.savedVariables.findIndex(v => v.id === variableId);
    if (index !== -1) {
      const variableName = state.savedVariables[index].name;
      state.savedVariables.splice(index, 1);

      // Guardar en localStorage
      saveVariablesToStorage();

      showNotification(`Variable "${variableName}" eliminada exitosamente`, 'success');

      // Renderizar cambios si estamos en la pestaña de cálculos
      if (state.currentTab === 'calc') {
        renderCalc(true);
      }

      return true;
    }
    return false;
  }

  // Guardar variables en localStorage
  function saveVariablesToStorage() {
    try {
      localStorage.setItem('wscp-saved-variables', JSON.stringify(state.savedVariables));
    } catch (e) {
      console.warn('No se pudieron guardar las variables en localStorage:', e);
    }
  }

  // Cargar variables desde localStorage
  function loadVariablesFromStorage() {
    try {
      const saved = localStorage.getItem('wscp-saved-variables');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          state.savedVariables = parsed;
        }
      }
    } catch (e) {
      console.warn('No se pudieron cargar las variables desde localStorage:', e);
    }
  }

  // Sincronizar estado con localStorage
  function syncVariablesWithStorage() {
    try {
      const saved = localStorage.getItem('wscp-saved-variables');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          state.savedVariables = parsed;
          console.log('Variables sincronizadas desde localStorage:', state.savedVariables);
        }
      } else {
        console.log('No hay variables en localStorage, inicializando array vacío');
        state.savedVariables = [];
      }
    } catch (e) {
      console.error('Error al sincronizar variables:', e);
      state.savedVariables = [];
    }
  }

  // Obtener variables por categoría
  function getVariablesByCategory(category) {
    return state.savedVariables.filter(v => v.category === category);
  }

  // Obtener todas las variables ordenadas por uso
  function getAllVariablesSorted() {
    return [...state.savedVariables].sort((a, b) => b.usage_count - a.usage_count);
  }

  // ---------- Cálculo local ----------
  function compute() {
    // Si estamos en modo público, usar endpoint REST público
    if (state.isPublic && WSCP?.restUrl) {
      return computePublic();
    }

    const byCat = {};
    let subtotal = 0;

    for (const cat of state.categories) {
      let st = 0;
      for (const it of state.items[cat]) {
        const units = Number(it.units || 0);
        const unit_cost = Number(it.unit_cost || 0);
        st += (units * unit_cost);
      }
      byCat[cat] = st;
      subtotal += st;
    }

    const admin = subtotal * (Number(state.params.admin_pct) / 100);
    const util = subtotal * (Number(state.params.util_pct) / 100);
    // Los "otros" ahora son ítems regulares, no porcentajes

    let base = subtotal + admin + util;
    if (state.params.periodicity === 'yearly') {
      base = base * Number(state.params.yearly_factor || 12);
    }

    const tax = base * (Number(state.params.tax_rate) / 100);
    const totalWithTax = base + tax;

    // Calcular variantes con descuentos/recargos
    const variants = state.terms.map(t => {
      let finalMultiplier = 1.00;
      let discountAmount = 0;
      let extraAmount = 0;

      if (t.type === 'discount') {
        finalMultiplier = 1 - (Number(t.discount) / 100);
        discountAmount = totalWithTax * (Number(t.discount) / 100);
      } else if (t.type === 'extra') {
        finalMultiplier = 1 + (Number(t.discount) / 100);
        extraAmount = totalWithTax * (Number(t.discount) / 100);
      }

      return {
        id: t.id,
        name: t.name,
        multiplier: finalMultiplier,
        discount: Number(t.discount),
        type: t.type,
        discountAmount: discountAmount,
        extraAmount: extraAmount,
        total: totalWithTax * finalMultiplier
      };
    });

    return {
      byCat,
      subtotal,
      admin,
      util,
      others: byCat.other || 0, // Ahora viene de ítems, no de porcentajes
      base,
      tax,
      totalWithTax,
      variants
    };
  }

  // ---------- Cálculo público usando REST API ----------
  async function computePublic() {
    try {
      const response = await fetch((window.WSCP?.restUrl || '') + 'public/calc', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: state.items,
          params: state.params,
          terms: state.terms
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error al calcular con API pública:', error);
      // Fallback a cálculo local en caso de error
      return computeLocal();
    }
  }

  // ---------- Cálculo local como fallback ----------
  function computeLocal() {
    const byCat = {};
    let subtotal = 0;

    for (const cat of state.categories) {
      let st = 0;
      for (const it of state.items[cat]) {
        const units = Number(it.units || 0);
        const unit_cost = Number(it.unit_cost || 0);
        st += (units * unit_cost);
      }
      byCat[cat] = st;
      subtotal += st;
    }

    const admin = subtotal * (Number(state.params.admin_pct) / 100);
    const util = subtotal * (Number(state.params.util_pct) / 100);

    let base = subtotal + admin + util;
    if (state.params.periodicity === 'yearly') {
      base = base * Number(state.params.yearly_factor || 12);
    }

    const tax = base * (Number(state.params.tax_rate) / 100);
    const totalWithTax = base + tax;

    return {
      byCat,
      subtotal,
      admin,
      util,
      others: byCat.other || 0,
      base,
      tax,
      totalWithTax,
      variants: []
    };
  }

  // ---------- Event Listeners para Admin ----------
  function assignEventListeners() {
    // Event listeners para los campos de parámetros
    const currencySelect = document.querySelector('.js-currency');
    if (currencySelect) {
      currencySelect.addEventListener('change', (e) => {
        state.params.currency = e.target.value;
        updateTotals();
      });
    }

    const adminPctInput = document.querySelector('.js-admin-pct');
    if (adminPctInput) {
      adminPctInput.addEventListener('input', (e) => {
        state.params.admin_pct = parseFloat(e.target.value) || 0;
        updateTotals();
      });
    }

    const utilPctInput = document.querySelector('.js-util-pct');
    if (utilPctInput) {
      utilPctInput.addEventListener('input', (e) => {
        state.params.util_pct = parseFloat(e.target.value) || 0;
        updateTotals();
      });
    }

    const taxRateInput = document.querySelector('.js-tax-rate');
    if (taxRateInput) {
      taxRateInput.addEventListener('input', (e) => {
        state.params.tax_rate = parseFloat(e.target.value) || 0;
        updateTotals();
      });
    }

    const yearlyFactorInput = document.querySelector('.js-yearly-factor');
    if (yearlyFactorInput) {
      yearlyFactorInput.addEventListener('input', (e) => {
        state.params.yearly_factor = parseInt(e.target.value) || 1;
        updateTotals();
      });
    }

    // Event listeners para condiciones de pago
    const paymentTermSelect = document.querySelector('.js-payment-term');
    if (paymentTermSelect) {
      paymentTermSelect.addEventListener('change', (e) => {
        state.selectedTermId = parseInt(e.target.value);
        updateTotals();
      });
    }

    // Event listeners para items
    const conceptInputs = document.querySelectorAll('.js-concept');
    conceptInputs.forEach((input, idx) => {
      input.addEventListener('input', (e) => {
        const category = input.closest('.wscp-category').dataset.category;
        const itemIndex = parseInt(input.dataset.idx);
        if (state.items[category] && state.items[category][itemIndex]) {
          state.items[category][itemIndex].concept = e.target.value;
          updateTotals();
          // Verificar si se puede guardar como variable
          checkAndSaveVariable(category, itemIndex);
        }
      });
    });

    const unitsInputs = document.querySelectorAll('.js-units');
    unitsInputs.forEach((input, idx) => {
      input.addEventListener('input', (e) => {
        const category = input.closest('.wscp-category').dataset.category;
        const itemIndex = parseInt(input.dataset.idx);
        if (state.items[category] && state.items[category][itemIndex]) {
          state.items[category][itemIndex].units = parseInt(e.target.value) || 1;
          updateTotals();
          // Verificar si se puede guardar como variable
          checkAndSaveVariable(category, itemIndex);
        }
      });
    });

    const unitCostInputs = document.querySelectorAll('.js-unit-cost');
    unitCostInputs.forEach((input, idx) => {
      input.addEventListener('input', (e) => {
        const category = input.closest('.wscp-category').dataset.category;
        const itemIndex = parseInt(input.dataset.idx);
        if (state.items[category] && state.items[category][itemIndex]) {
          state.items[category][itemIndex].unit_cost = parseFloat(e.target.value) || 0;
          updateTotals();
          // Verificar si se puede guardar como variable
          checkAndSaveVariable(category, itemIndex);
        }
      });
    });

    // Event listeners para botones de agregar/eliminar items
    const addItemButtons = document.querySelectorAll('.js-add-item');
    addItemButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const category = e.target.closest('.wscp-category').dataset.category;
        addItem(category);
      });
    });

    const removeItemButtons = document.querySelectorAll('.js-remove-item');
    removeItemButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const category = e.target.closest('.wscp-category').dataset.category;
        const itemIndex = parseInt(e.target.dataset.idx);
        removeItem(category, itemIndex);
      });
    });

    // Event listeners para usar variables
    const useVariableButtons = document.querySelectorAll('.js-use-variable');
    useVariableButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const variableId = parseInt(e.target.dataset.variableId || e.target.dataset.varId);
        if (variableId) {
          useVariable(variableId);
        }
      });
    });

    // Event listeners para editar variables
    const editVariableButtons = document.querySelectorAll('.js-edit-variable');
    editVariableButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const variableId = parseInt(e.target.dataset.varId);
        if (variableId) {
          editVariable(variableId);
        }
      });
    });

    // Event listeners para eliminar variables
    const deleteVariableButtons = document.querySelectorAll('.js-delete-variable');
    deleteVariableButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const variableId = parseInt(e.target.dataset.varId);
        if (variableId) {
          deleteVariable(variableId);
        }
      });
    });

    // Event listeners para guardar variables desde Cálculos
    const saveVariableButtons = document.querySelectorAll('.js-save-var');
    saveVariableButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const itemIndex = parseInt(e.target.dataset.idx);
        const category = e.target.closest('.wscp-category').dataset.category;
        if (itemIndex >= 0 && category) {
          saveAsVariable(category, itemIndex);
        }
      });
    });
  }

  // ---------- Funciones de Gestión de Variables ----------

  // Generar ID único secuencial para variables
  function generateVariableId() {
    if (state.savedVariables.length === 0) {
      return 1;
    }
    const maxId = Math.max(...state.savedVariables.map(v => v.id));
    return maxId + 1;
  }

  function addItem(category) {
    const newItem = {
      concept: '',
      units: 1,
      unit_cost: 0
    };
    state.items[category].push(newItem);
    renderCalc(true);

    // Añadir el botón de guardado js-save-var al nuevo ítem
    const lastIndex = state.items[category].length - 1;
    const newItemRow = document.querySelector(`.wscp-items-table tbody tr[data-idx="${lastIndex}"]`);
    if (newItemRow) {
      const saveButton = document.createElement('button');
      saveButton.className = 'wscp-btn secondary js-save-var';
      saveButton.dataset.idx = lastIndex;
      saveButton.title = 'Guardar como variable';
      saveButton.innerHTML = '💾';
      newItemRow.querySelector('td:last-child').appendChild(saveButton);
    }
  }

  function removeItem(category, itemIndex) {
    if (state.items[category] && state.items[category][itemIndex]) {
      const itemToRemove = state.items[category][itemIndex];
      
      // Verificar si el item eliminado era una variable guardada
      if (itemToRemove.isFromVariable) {
        const variableId = itemToRemove.isFromVariable;
        const variable = state.savedVariables.find(v => v.id === variableId);
        
        if (variable && variable.usage_count > 0) {
          // Decrementar contador de uso
          variable.usage_count--;
          console.log(`Contador de uso de variable "${variable.name}" decrementado a: ${variable.usage_count}`);
          
          // Guardar en localStorage
          localStorage.setItem('wscp-saved-variables', JSON.stringify(state.savedVariables));
          
          // Mostrar notificación
          showNotification(`Variable "${variable.name}" removida de los cálculos`, 'info');
        }
      }
      
      // Eliminar el item
      state.items[category].splice(itemIndex, 1);
      renderCalc(true);
    }
  }

  function saveAsVariable(category, itemIndex) {
    if (state.items[category] && state.items[category][itemIndex]) {
      const item = state.items[category][itemIndex];
      if (item.concept && item.units && item.unit_cost) {
        const newVariable = {
          id: generateVariableId(),
          name: item.concept,
          concept: item.concept,
          units: item.units,
          unit_cost: item.unit_cost,
          category: category,
          description: `${item.concept} - ${item.units} unidades a ${money(item.unit_cost)}`,
          created_at: new Date().toISOString(),
          usage_count: 0
        };
        state.savedVariables.push(newVariable);
        // Guardar en localStorage
        localStorage.setItem('wscp-saved-variables', JSON.stringify(state.savedVariables));
        renderVariables();
      }
    }
  }

  function useVariable(variableId) {
    const numericId = Number(variableId);
    console.log('useVariable llamada con ID:', variableId, 'convertido a:', numericId);
    const variable = state.savedVariables.find(v => v.id === numericId);
    console.log('Variable encontrada para usar:', variable);
    
    if (variable) {
      // VERIFICACIÓN DE DUPLICADOS - Prevenir que se añada la misma variable múltiples veces
      const isAlreadyInUse = state.items[variable.category].some(item => 
        item.concept === variable.concept && 
        item.units === variable.units && 
        item.unit_cost === variable.unit_cost &&
        item.isFromVariable === variable.id // Marca para identificar variables guardadas
      );
      
      if (isAlreadyInUse) {
        // La variable ya está en uso, mostrar notificación y NO añadir
        showNotification(`La variable "${variable.name}" ya está siendo utilizada en los cálculos`, 'info');
        console.log('Variable duplicada bloqueada:', variable.name);
        return; // Salir de la función sin añadir nada
      }
      
      // Incrementar contador de uso
      variable.usage_count++;
      console.log(`Contador de uso de variable "${variable.name}" incrementado a: ${variable.usage_count}`);
      
      // Agregar a la categoría correspondiente con marca de variable guardada
      const newItem = {
        concept: variable.concept,
        units: variable.units,
        unit_cost: variable.unit_cost,
        isFromVariable: variable.id, // Marca para identificar que viene de una variable guardada
        variableName: variable.name  // Guardar el nombre de la variable para referencia
      };
      
      state.items[variable.category].push(newItem);
      console.log(`Variable "${variable.name}" añadida a cálculos en categoría: ${variable.category}`);
      
      // Guardar en localStorage
      localStorage.setItem('wscp-saved-variables', JSON.stringify(state.savedVariables));
      
      // Mostrar notificación de éxito
      showNotification(`Variable "${variable.name}" añadida a los cálculos`, 'success');
      
      // Cambiar a la pestaña de cálculos y renderizar con la categoría activa
      state.currentTab = 'calc';
      renderCalcWithActiveCategory(variable.category);
    } else {
      console.error('Variable no encontrada para usar con ID:', numericId);
      console.log('Todas las variables disponibles:', state.savedVariables);
      showNotification('Variable no encontrada', 'error');
    }
  }

  // Función auxiliar para renderizar cálculos con una categoría específica activa
  function renderCalcWithActiveCategory(activeCategory) {
    // Renderizar la pestaña de cálculos
    renderCalc(true);

    // Después de renderizar, activar la categoría específica
    setTimeout(() => {
      // Activar la pestaña de categoría correspondiente
      const categoryTab = document.querySelector(`.wscp-mini-tab[data-cat="${activeCategory}"]`);
      if (categoryTab) {
        // Simular clic en la pestaña de categoría para activarla
        categoryTab.click();
      }
    }, 100);
  }

  /*    function editVariable(variableId) {
       console.log('editVariable llamada con ID:', variableId);
       const variable = state.savedVariables.find(v => v.id === variableId);
       console.log('Variable encontrada:', variable);
       if (variable) {
         showVariableModal(variable);
       } else {
         console.error('Variable no encontrada con ID:', variableId);
       }
     } */

  function deleteVariable(variableId) {
    const id = Number(variableId);
    const index = state.savedVariables.findIndex(v => Number(v.id) === id);
    if (index !== -1) {
      const deleted = state.savedVariables[index];
      state.savedVariables.splice(index, 1);
      localStorage.setItem('wscp-saved-variables', JSON.stringify(state.savedVariables));
      renderVariables();
      showNotification(`Variable "${deleted.name}" eliminada exitosamente`, 'success');
    } else {
      console.error('Variable no encontrada para eliminar con ID:', id);
    }
  }

  // Función para crear variables desde cero
  function createVariable() {
    const concept = prompt('Ingresa el concepto de la variable:');
    if (!concept) return;

    const units = prompt('Ingresa las unidades:');
    if (!units || isNaN(units)) return;

    const unitCost = prompt('Ingresa el costo unitario:');
    if (!unitCost || isNaN(unitCost)) return;

    const category = prompt('Selecciona la categoría (direct, support, admin, other):');
    if (!['direct', 'support', 'admin', 'other'].includes(category)) return;

    const name = prompt('Ingresa un nombre para la variable:');
    if (!name) return;

    const description = prompt('Ingresa una descripción (opcional):');

    const newVariable = {
      id: generateVariableId(),
      name: name,
      concept: concept,
      units: parseFloat(units),
      unit_cost: parseFloat(unitCost),
      category: category,
      description: description || `${concept} - ${units} unidades a ${money(unitCost)}`,
      created_at: new Date().toISOString(),
      usage_count: 0
    };

    state.savedVariables.push(newVariable);
    localStorage.setItem('wscp-saved-variables', JSON.stringify(state.savedVariables));
    renderVariables();
    showNotification('Variable creada exitosamente', 'success');
  }

  function checkAndSaveVariable(category, itemIndex) {
    const item = state.items[category][itemIndex];
    if (item && item.concept && item.units && item.unit_cost) {
      // Verificar si ya existe una variable con el mismo concepto y categoría
      const existingVariable = state.savedVariables.find(v =>
        v.concept === item.concept && v.category === category
      );

      if (!existingVariable) {
        // Solo guardar si no existe ya
        saveAsVariable(category, itemIndex);
      }
    }
  }

  // ---------- Renderizado de Pestañas ----------
  function renderTabs() {
    const tabsContainer = document.querySelector('.nav-tab-wrapper.wscp-tabs');
    if (!tabsContainer) return;

    // Check if we're on mobile
    const isMobile = window.innerWidth <= 768;
    
    if (isMobile) {
      // Mobile layout with hamburger menu
      tabsContainer.innerHTML = `
        <button class="wscp-mobile-menu-toggle" id="wscp-mobile-menu-toggle">
          <span class="wscp-menu-icon">☰</span>
          <span class="wscp-menu-text">Menú</span>
        </button>
        <div class="wscp-tabs wscp-mobile-hidden" id="wscp-mobile-tabs">
          <a href="#" class="nav-tab ${state.currentTab === 'calc' ? 'nav-tab-active' : ''}" data-tab="calc">
            🧮 Cálculos
          </a>
          <a href="#" class="nav-tab ${state.currentTab === 'results' ? 'nav-tab-active' : ''}" data-tab="results">
            📊 Resultados
          </a>
          <a href="#" class="nav-tab ${state.currentTab === 'variables' ? 'nav-tab-active' : ''}" data-tab="variables">
            💾 Variables
          </a>
          <a href="#" class="nav-tab ${state.currentTab === 'params' ? 'nav-tab-active' : ''}" data-tab="params">
            ⚙️ Parámetros
          </a>
          <a href="#" class="nav-tab ${state.currentTab === 'preview' ? 'nav-tab-active' : ''}" data-tab="preview">
            📄 Vista Previa PDF
          </a>
          <a href="#" class="nav-tab ${state.currentTab === 'history' ? 'nav-tab-active' : ''}" data-tab="history">
            📚 Historial de Versiones
          </a>
        </div>
      `;
    } else {
      // Desktop layout
      tabsContainer.innerHTML = `
        <a href="#" class="nav-tab ${state.currentTab === 'calc' ? 'nav-tab-active' : ''}" data-tab="calc">
          🧮 Cálculos
        </a>
        <a href="#" class="nav-tab ${state.currentTab === 'results' ? 'nav-tab-active' : ''}" data-tab="results">
          📊 Resultados
        </a>
        <a href="#" class="nav-tab ${state.currentTab === 'variables' ? 'nav-tab-active' : ''}" data-tab="variables">
          💾 Variables
        </a>
        <a href="#" class="nav-tab ${state.currentTab === 'params' ? 'nav-tab-active' : ''}" data-tab="params">
          ⚙️ Parámetros
        </a>
        <a href="#" class="nav-tab ${state.currentTab === 'preview' ? 'nav-tab-active' : ''}" data-tab="preview">
          📄 Vista Previa PDF
        </a>
        <a href="#" class="nav-tab ${state.currentTab === 'history' ? 'nav-tab-active' : ''}" data-tab="history">
          📚 Historial de Versiones
        </a>
      `;
    }

    // Event listeners para las pestañas
    $$('.nav-tab', tabsContainer).forEach(tab => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        const tabName = tab.dataset.tab;
        state.currentTab = tabName;
        renderTabs();

        if (tabName === 'calc') {
          renderCalc(true);
        } else if (tabName === 'results') {
          renderResults();
        } else if (tabName === 'variables') {
          renderVariables();
        } else if (tabName === 'params') {
          renderParams();
        } else if (tabName === 'preview') {
          renderPreview();
        } else if (tabName === 'history') {
          renderHistory();
        }
        
        // Close mobile menu after tab selection
        if (isMobile) {
          const mobileTabs = document.getElementById('wscp-mobile-tabs');
          if (mobileTabs) {
            mobileTabs.classList.add('wscp-mobile-hidden');
            mobileTabs.classList.remove('wscp-mobile-visible');
          }
        }
      });
    });

    // Mobile menu toggle functionality
    if (isMobile) {
      const mobileMenuToggle = document.getElementById('wscp-mobile-menu-toggle');
      const mobileTabs = document.getElementById('wscp-mobile-tabs');
      
      if (mobileMenuToggle && mobileTabs) {
        mobileMenuToggle.addEventListener('click', (e) => {
          e.preventDefault();
          mobileTabs.classList.toggle('wscp-mobile-hidden');
          mobileTabs.classList.toggle('wscp-mobile-visible');
        });
      }
    }
  }

  // ---------- Renderizado de Cálculos ----------
  let renderCalc = (() => {
    let activeCat = 'direct';
    let lastFocusedElement = null;

    // Guardar el elemento con foco antes de re-renderizar
    const saveFocus = () => {
      lastFocusedElement = document.activeElement;
    };

    // Restaurar el foco después de re-renderizar
    const restoreFocus = () => {
      if (lastFocusedElement && lastFocusedElement.tagName === 'INPUT') {
        // Solo restaurar foco si el elemento sigue siendo un input válido
        const newElement = document.querySelector(`[data-idx="${lastFocusedElement.dataset.idx}"].${lastFocusedElement.className.split(' ').find(c => c.startsWith('js-'))}`);
        if (newElement) {
          newElement.focus();
          // Restaurar la posición del cursor si es posible
          if (lastFocusedElement.selectionStart !== undefined) {
            newElement.setSelectionRange(lastFocusedElement.selectionStart, lastFocusedElement.selectionEnd);
          }
        }
      }
    };

    return function (force = false) {
      // Solo re-renderizar si es forzado o si no hay elementos con foco
      if (!force && document.activeElement && document.activeElement.tagName === 'INPUT') {
        return;
      }

      saveFocus();

      const totals = compute();
      const host = document.getElementById('wscp-app');
      if (!host) return;

      host.innerHTML = `
          <div class="wscp-calc">
            <div class="wscp-header">
              <div class="wscp-quote-info">
                <div class="wscp-quote-name-section">
                  <input type="text" class="wscp-quote-name js-quote-name" value="${state.quote.name}" placeholder="Nombre de la cotización">
                  <span class="wscp-quote-version">${state.quote.version}</span>
                </div>
                <textarea class="wscp-quote-description js-quote-description" placeholder="Descripción de la cotización">${state.quote.description}</textarea>
              </div>
              
                             <div class="nav-tab-wrapper wscp-tabs">
                 <a href="#" class="nav-tab ${state.currentTab === 'calc' ? 'nav-tab-active' : ''}" data-tab="calc">
                   🧮 Cálculos
                 </a>
                 <a href="#" class="nav-tab ${state.currentTab === 'results' ? 'nav-tab-active' : ''}" data-tab="results">
                   📊 Resultados
                 </a>
                 <a href="#" class="nav-tab ${state.currentTab === 'variables' ? 'nav-tab-active' : ''}" data-tab="variables">
                   💾 Variables
                 </a>
                 <a href="#" class="nav-tab ${state.currentTab === 'history' ? 'nav-tab-active' : ''}" data-tab="history">
                   📚 Historial de Versiones
                 </a>
               </div>
            </div>
  
            <div class="wscp-content">
              <div class="wscp-left">
        <div class="wscp-card">
                  <div class="wscp-mini-tabs">
                    ${state.categories.map(cat => `
                      <button class="wscp-mini-tab ${cat === activeCat ? 'is-active' : ''}" data-cat="${cat}">
                        ${state.labels[cat]}
                      </button>
                    `).join('')}
                  </div>
  
                  <div class="wscp-mini-pane">
                    <table class="wscp-items-table">
            <thead>
              <tr>
                <th>Concepto</th>
                          <th>Unidades</th>
                          <th>Costo Unitario</th>
                <th>Total</th>
                <th></th>
              </tr>
            </thead>
                      <tbody>
                        ${state.items[activeCat].map((item, idx) => `
                          <tr data-idx="${idx}">
                            <td><input type="text" class="js-concept" value="${item.concept || ''}" placeholder="Descripción del servicio"></td>
                            <td><input type="number" class="js-units" value="${item.units || 0}" step="0.5" min="0"></td>
                            <td><input type="number" class="js-unitcost" value="${item.unit_cost || 0}" step="0.5" min="0"></td>
                            <td class="wscp-total">${money((item.units || 0) * (item.unit_cost || 0))}</td>
                            <td>
                              <button class="wscp-btn danger js-del">×</button>
                        
                              ${item.units >= 0 && item.unit_cost >= 0 ?
          `<button class="wscp-btn secondary js-save-var" data-idx="${idx}" title="Guardar como variable">💾</button>` : ''
        }
                            </td>
              </tr>
                        `).join('')}
                      </tbody>
          </table>
  
                    <button class="wscp-btn js-add">+ Agregar ítem</button>
                    
                 
                    
                    <!-- Variables Guardadas -->
                    <div class="wscp-saved-variables" style="margin-top: 16px; padding: 16px; background: #f0f8ff; border-radius: 6px; border-left: 4px solid #28a745;">
                      <h4 style="margin: 0 0 12px 0; color: #28a745; font-size: 14px;">💾 Variables Guardadas</h4>
                      <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                        ${state.savedVariables
          .filter(v => v.category === activeCat)
          .map(variable => `
                            <button class="wscp-btn secondary js-use-variable" 
                                    data-variable-id="${variable.id}" 
                                    title="${variable.description}">
                              ${variable.concept} (${variable.units} × ${money(variable.unit_cost)})
                            </button>
                          `).join('')}
                        ${state.savedVariables.filter(v => v.category === activeCat).length === 0 ?
          '<span style="color: #646970; font-style: italic;">No hay variables guardadas para esta categoría</span>' : ''
        }
                      </div>
                      <p style="margin: 8px 0 0 0; font-size: 12px; color: #646970;">Haz clic en cualquier variable para agregarla automáticamente</p>
                    </div>
                  </div>
            </div>
          </div>
  
              <div class="wscp-right">
                <div class="wscp-card wscp-params">
                  <h3>⚙️ Parámetros</h3>
                  <table>
                <tbody>
                  <tr><td>% Gastos administrativos</td><td><input type="number" step="0.01" class="js-param" data-k="admin_pct" value="${state.params.admin_pct}"></td></tr>
                  <tr><td>% Utilidad</td><td><input type="number" step="0.01" class="js-param" data-k="util_pct" value="${state.params.util_pct}"></td></tr>
                  <tr><td>Periodicidad</td>
                      <td>
                        <select class="js-param" data-k="periodicity">
                          <option value="monthly" ${state.params.periodicity === 'monthly' ? 'selected' : ''}>Mensual</option>
                          <option value="yearly" ${state.params.periodicity === 'yearly' ? 'selected' : ''}>Anual</option>
                        </select>
                      </td>
                  </tr>
                  <tr><td>Factor anual</td><td><input type="number" step="1" class="js-param" data-k="yearly_factor" value="${state.params.yearly_factor}"></td></tr>
                  <tr><td>IVA %</td><td><input type="number" step="0.01" class="js-param" data-k="tax_rate" value="${state.params.tax_rate}"></td></tr>
                  <tr><td>Moneda</td><td><input type="text" class="js-param" data-k="currency" value="${state.params.currency}"></td></tr>
                </tbody>
              </table>
            </div>
            <div class="wscp-card wscp-totals">
                  <h3>💰 Resumen de Totales</h3>
              <table>
                <tr><td>Subtotal</td><td style="text-align:right;">${money(totals.subtotal)}</td></tr>
                <tr><td>Gastos administrativos</td><td style="text-align:right;">${money(totals.admin)}</td></tr>
                <tr><td>Utilidad</td><td style="text-align:right;">${money(totals.util)}</td></tr>
                    <tr><td>Otros cargos</td><td style="text-align:right;">${money(totals.others)}</td></tr>
                <tr class="wscp-total-row"><td>Base</td><td style="text-align:right;">${money(totals.base)}</td></tr>
                <tr><td>IVA</td><td style="text-align:right;">${money(totals.tax)}</td></tr>
                <tr class="wscp-total-row"><td>Total c/ IVA</td><td style="text-align:right;">${money(totals.totalWithTax)}</td></tr>
              </table>
  
                 
                  </div>
                <div class="wscp-card wscp-payment-terms">
                  <h3>💳 Condiciones de Pago</h3>
                  <div class="wscp-payment-selector">
                    <label for="wscp-payment-term">Selecciona la condición de pago:</label>
                    <select id="wscp-payment-term" class="js-payment-term">
                      ${state.terms.map(t => `
                        <option value="${t.id}" ${state.selectedTermId === t.id ? 'selected' : ''}>
                          ${t.name}
                        </option>
                `).join('')}
                    </select>
                    
                    <div class="wscp-payment-edit">
                      <label for="wscp-payment-percent">Porcentaje a aplicar:</label>
                      <div class="wscp-payment-inputs">
                        <input type="number" 
                               id="wscp-payment-percent" 
                               class="js-payment-percent" 
                               value="${state.terms.find(t => t.id === state.selectedTermId)?.discount || 0}" 
                               step="0.01" 
                               min="0" 
                               max="100" 
                               placeholder="%">
                        <select class="js-payment-type">
                          <option value="list" ${state.terms.find(t => t.id === state.selectedTermId)?.type === 'list' ? 'selected' : ''}>Precio base</option>
                          <option value="discount" ${state.terms.find(t => t.id === state.selectedTermId)?.type === 'discount' ? 'selected' : ''}>Descuento</option>
                          <option value="extra" ${state.terms.find(t => t.id === state.selectedTermId)?.type === 'extra' ? 'selected' : ''}>Recargo</option>
                        </select>
                      </div>
              </div>
  
                    <div class="wscp-payment-preview" id="wscp-payment-preview">
                      ${(() => {
          const selectedTerm = state.terms.find(t => t.id === state.selectedTermId);
          if (selectedTerm) {
            const totals = compute();
            const termVariant = totals.variants.find(v => v.id === selectedTerm.id);
            if (termVariant) {
              if (selectedTerm.type === 'discount') {
                return `<div class="wscp-payment-info wscp-discount-info">
                                <span class="wscp-payment-icon">💰</span>
                                <span class="wscp-payment-text">Descuento del ${selectedTerm.discount}%</span>
                                <span class="wscp-payment-amount">-${money(termVariant.discountAmount)}</span>
                                <span class="wscp-payment-total">Total: ${money(termVariant.total)}</span>
                              </div>`;
              } else if (selectedTerm.type === 'extra') {
                return `<div class="wscp-payment-info wscp-extra-info">
                                <span class="wscp-payment-icon">💸</span>
                                <span class="wscp-payment-text">Recargo del ${selectedTerm.discount}%</span>
                                <span class="wscp-payment-amount">+${money(termVariant.extraAmount)}</span>
                                <span class="wscp-payment-total">Total: ${money(termVariant.total)}</span>
                              </div>`;
              } else {
                return `<div class="wscp-payment-info wscp-list-info">
                                <span class="wscp-payment-icon">📋</span>
                                <span class="wscp-payment-text">Precio base</span>
                                <span class="wscp-payment-total">Total: ${money(termVariant.total)}</span>
                                 
                              </div>`;
              }
            }
          }
          return '';
        })()}
                    </div>
                    <button class="wscp-btn js-go-results">📊 Ver Resultados Completos</button>
                  </div>
                </div>
  
               

                                 <div class="wscp-card wscp-quick-actions">
                   <h3>🚀 Acciones Rápidas</h3>
                   <div class="wscp-quick-actions-grid">
                     <button class="wscp-btn secondary js-save-quick">💾 Guardar Versión</button>
                     <button class="wscp-btn secondary js-new-quick">🆕 Nueva Versión</button>
                     <button class="wscp-btn secondary js-view-history">📚 Ver Historial</button>
                     <button class="wscp-btn secondary js-export-excel-quick">📊 Exportar Excel</button>
                   </div>
              </div>
            </div>
          </div>
        </div>
      `;

      // Event listeners para las pestañas
      $$('.nav-tab', host).forEach(tab => {
        tab.addEventListener('click', (e) => {
          e.preventDefault();
          const tabName = tab.dataset.tab;
          state.currentTab = tabName;
          renderTabs();

          if (tabName === 'calc') {
            renderCalc(true);
          } else if (tabName === 'results') {
            renderResults();
          } else if (tabName === 'variables') {
            renderVariables();
          } else if (tabName === 'history') {
            renderHistory();
          }
        });
      });

      // Listeners mini-tabs
      $$('.wscp-mini-tab', host).forEach(el => {
        el.addEventListener('click', () => {
          activeCat = el.dataset.cat;
          renderCalc(true); // Forzar re-render al cambiar categoría
        });
      });

      // Listeners tabla (add/del/edit)
      const pane = $('.wscp-mini-pane', host);
      // Agregar fila
      $('.js-add', pane)?.addEventListener('click', () => {
        state.items[activeCat].push({ concept: '', units: 1, unit_cost: 0 });
        renderCalc(true); // Forzar re-render al agregar fila
      });

      // Agregar cargos estándar
      $$('.js-add-standard', pane).forEach(btn => {
        btn.addEventListener('click', () => {
          const concept = btn.dataset.concept;
          const units = Number(btn.dataset.units);
          const cost = Number(btn.dataset.cost);
          state.items.other.push({ concept, units, unit_cost: cost });
          renderCalc(true);
        });
      });

      // Delegación para cambios de inputs y eliminar
      pane.addEventListener('input', (e) => {
        const tr = e.target.closest('tr[data-idx]');
        if (!tr) return;
        const idx = Number(tr.dataset.idx);
        const list = state.items[activeCat];
        if (e.target.classList.contains('js-concept')) list[idx].concept = e.target.value;
        if (e.target.classList.contains('js-units')) list[idx].units = Number(e.target.value || 0);
        if (e.target.classList.contains('js-unitcost')) list[idx].unit_cost = Number(e.target.value || 0);

        // Actualizar solo el total de la fila sin re-renderizar todo
        const totalCell = tr.querySelector('.wscp-total');
        if (totalCell) {
          const units = Number(e.target.classList.contains('js-units') ? e.target.value : list[idx].units);
          const unitCost = Number(e.target.classList.contains('js-unitcost') ? e.target.value : list[idx].unit_cost);
          totalCell.textContent = money(units * unitCost);
        }

        // Actualizar totales sin re-renderizar
        updateTotals();
      });

      pane.addEventListener('click', (e) => {
        if (e.target.classList.contains('js-del')) {
          const tr = e.target.closest('tr[data-idx]');
          const idx = Number(tr.dataset.idx);
          state.items[activeCat].splice(idx, 1);
          renderCalc(true); // Forzar re-render al eliminar
        }
      });

      // Event listeners para variables guardadas
      pane.addEventListener('click', (e) => {
        // Guardar concepto como variable
        if (e.target.classList.contains('js-save-var')) {
          const tr = e.target.closest('tr[data-idx]');
          const idx = Number(tr.dataset.idx);
          const item = state.items[activeCat][idx];

          if (item.concept && item.units > 0 && item.unit_cost > 0) {
            saveConceptAsVariable(item.concept, item.units, item.unit_cost, activeCat);
            renderCalc(true); // Re-renderizar para mostrar la nueva variable
          }
        }

        // Cargar variable guardada
        if (e.target.classList.contains('js-load-var')) {
          const variableId = Number(e.target.dataset.varId);
          loadSavedVariable(variableId, activeCat);
        }

        // Eliminar variable guardada
        if (e.target.classList.contains('js-delete-var')) {
          const variableId = Number(e.target.dataset.varId);
          deleteSavedVariable(variableId);
        }
      });

      // Cambios de parámetros
      $$('.js-param', host).forEach(inp => {
        inp.addEventListener('input', () => {
          const k = inp.dataset.k;
          let v = inp.value;
          if (['admin_pct', 'util_pct', 'tax_rate', 'yearly_factor'].includes(k)) v = Number(v || 0);
          state.params[k] = v;
          updateTotals(); // Solo actualizar totales, no re-renderizar
          updatePaymentPreview(); // Actualizar vista previa de pago
        });
      });

      // Selector de condiciones de pago
      $('.js-payment-term', host)?.addEventListener('change', (e) => {
        state.selectedTermId = Number(e.target.value);
        updatePaymentPreview();
        // Actualizar los campos editables con los valores del término seleccionado
        const selectedTerm = state.terms.find(t => t.id === state.selectedTermId);
        if (selectedTerm) {
          const percentInput = document.getElementById('wscp-payment-percent');
          const typeSelect = document.querySelector('.js-payment-type');
          if (percentInput) percentInput.value = selectedTerm.discount;
          if (typeSelect) typeSelect.value = selectedTerm.type;
        }
      });

      // Campo de porcentaje editable
      $('.js-payment-percent', host)?.addEventListener('input', (e) => {
        const selectedTerm = state.terms.find(t => t.id === state.selectedTermId);
        if (selectedTerm) {
          selectedTerm.discount = Number(e.target.value || 0);
          updateTotals();
          updatePaymentPreview();
        }
      });

      // Selector de tipo de condición
      $('.js-payment-type', host)?.addEventListener('change', (e) => {
        const selectedTerm = state.terms.find(t => t.id === state.selectedTermId);
        if (selectedTerm) {
          selectedTerm.type = e.target.value;
          updateTotals();
          updatePaymentPreview();
        }
      });

      // Botón para ir a resultados
      $('.js-go-results', host)?.addEventListener('click', () => {
        state.currentTab = 'results';
        renderResults();
      });

      // Acciones rápidas
      $('.js-save-quick', host)?.addEventListener('click', () => {
        saveCurrentVersion();
        showNotification('Versión guardada exitosamente', 'success');
      });

      $('.js-new-quick', host)?.addEventListener('click', () => {
        createNewVersion();
        renderCalc(true);
        showNotification('Nueva versión creada', 'success');
      });

      $('.js-view-history', host)?.addEventListener('click', () => {
        state.currentTab = 'history';
        renderHistory();
      });

      $('.js-export-excel-quick', host)?.addEventListener('click', () => {
        exportToExcel();
      });

      // Listeners para edición de nombre y descripción
      $('.js-quote-name', host)?.addEventListener('input', (e) => {
        state.quote.name = e.target.value;
        const currentVersion = state.versions.find(v => v.is_active);
        if (currentVersion) {
          currentVersion.name = e.target.value;
        }
      });

      $('.js-quote-description', host)?.addEventListener('input', (e) => {
        state.quote.description = e.target.value;
        const currentVersion = state.versions.find(v => v.is_active);
        if (currentVersion) {
          currentVersion.description = e.target.value;
        }
      });

      // Restaurar foco después de un breve delay
      setTimeout(restoreFocus, 10);

      // Event listeners para las pestañas
      const tabsContainer = document.querySelector('.nav-tab-wrapper.wscp-tabs');
      if (tabsContainer) {
        const tabs = tabsContainer.querySelectorAll('.nav-tab');
        tabs.forEach(tab => {
          tab.addEventListener('click', (e) => {
            e.preventDefault();
            const tabName = tab.dataset.tab;
            state.currentTab = tabName;

            if (tabName === 'calc') {
              renderCalc(true);
            } else if (tabName === 'results') {
              renderResults();
            } else if (tabName === 'variables') {
              renderVariables();
            } else if (tabName === 'history') {
              renderHistory();
            }
          });
        });
      }
    };

    // Event listeners para variables guardadas en cálculos
    host.addEventListener('click', (e) => {
      if (e.target.classList.contains('js-use-variable')) {
        const variableId = Number(e.target.dataset.varId || e.target.dataset.variableId);
        console.log('Variable guardada clickeada en cálculos:', variableId);
        if (variableId) {
          useVariable(variableId);
        }
      }
    });
  })();

  // ---------- Renderizado de Resultados ----------
  function renderResults() {
    const totals = compute();
    const host = document.getElementById('wscp-app');
    if (!host) return;

    host.innerHTML = `
        <div class="wscp-results">
          <div class="wscp-header">
            <div class="wscp-quote-info">
              <div class="wscp-quote-name-section">
                <input type="text" class="wscp-quote-name js-quote-name" value="${state.quote.name}" placeholder="Nombre de la cotización">
                <span class="wscp-quote-version">${state.quote.version}</span>
              </div>
              <textarea class="wscp-quote-description js-quote-description" placeholder="Descripción de la cotización">${state.quote.description}</textarea>
            </div>
            
                         <div class="nav-tab-wrapper wscp-tabs">
               <a href="#" class="nav-tab" data-tab="calc">
                 🧮 Cálculos
               </a>
               <a href="#" class="nav-tab nav-tab-active" data-tab="results">
                 📊 Resultados
               </a>
               <a href="#" class="nav-tab" data-tab="variables">
                 💾 Variables
               </a>
               <a href="#" class="nav-tab" data-tab="history">
                 📚 Historial de Versiones
               </a>
             </div>
          </div>
  
          <div class="wscp-content">
            <div class="wscp-left">
              <div class="wscp-card wscp-results-summary">
                <h3>📋 Resumen de la Cotización</h3>
                
                <div class="wscp-results-grid">
                  <div class="wscp-results-section">
                    <h4>💰 Desglose por Categoría</h4>
                    <table class="wscp-results-table">
                      <tbody>
                        ${state.categories.map(cat => `
                          <tr>
                            <td>${state.labels[cat]}</td>
                            <td style="text-align:right;">${money(totals.byCat[cat] || 0)}</td>
                          </tr>
                        `).join('')}
                        <tr class="wscp-total-row">
                          <td><strong>Subtotal</strong></td>
                          <td style="text-align:right;"><strong>${money(totals.subtotal)}</strong></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  
                  <div class="wscp-results-section">
                    <h4>📊 Totales Detallados</h4>
                    <table class="wscp-results-table">
                      <tbody>
                        <tr><td>Subtotal</td><td style="text-align:right;">${money(totals.subtotal)}</td></tr>
                        <tr><td>Gastos administrativos</td><td style="text-align:right;">${money(totals.admin)}</td></tr>
                        <tr><td>Utilidad</td><td style="text-align:right;">${money(totals.util)}</td></tr>
                        <tr><td>Otros cargos</td><td style="text-align:right;">${money(totals.others)}</td></tr>
                        <tr class="wscp-total-row"><td><strong>Base</strong></td><td style="text-align:right;"><strong>${money(totals.base)}</strong></td></tr>
                        <tr><td>IVA</td><td style="text-align:right;">${money(totals.tax)}</td></tr>
                                                 <tr class="wscp-total-row"><td><strong>Total c/ IVA</strong></td><td style="text-align:right;"><strong>${money(totals.totalWithTax)}</strong></td></tr>
                         ${(() => {
        const selectedTerm = state.terms.find(t => t.id === state.selectedTermId);
        if (selectedTerm && selectedTerm.type !== 'list') {
          const termVariant = totals.variants.find(v => v.id === selectedTerm.id);
          if (termVariant) {
            if (selectedTerm.type === 'discount') {
              return `<tr class="wscp-discount-row"><td>Descuento (${selectedTerm.discount}%)</td><td style="text-align:right; color: var(--wscp-success);">-${money(termVariant.discountAmount)}</td></tr>
                                         <tr class="wscp-total-final"><td><strong>Total Final</strong></td><td style="text-align:right;"><strong>${money(termVariant.total)}</strong></td></tr>`;
            } else if (selectedTerm.type === 'extra') {
              return `<tr class="wscp-extra-row"><td>Recargo (${selectedTerm.discount}%)</td><td style="text-align:right; color: var(--wscp-warning);">+${money(termVariant.extraAmount)}</td></tr>
                                         <tr class="wscp-total-final"><td><strong>Total Final</strong></td><td style="text-align:right;"><strong>${money(termVariant.total)}</strong></td></tr>`;
            }
          }
        }
        return '';
      })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
  
              
            </div>
  
            <div class="wscp-right">
              <div class="wscp-card wscp-version-management">
                <h3>🔄 Gestión de Versiones</h3>
                
                <div class="wscp-version-controls">
                  <button class="wscp-btn secondary js-new-version">🆕 Nueva Versión</button>
                  <button class="wscp-btn secondary js-duplicate-version">📋 Duplicar</button>
                  <button class="wscp-btn js-save-version">💾 Guardar</button>
                </div>
                
                <div class="wscp-versions-list">
                  <h4>📚 Versiones Disponibles</h4>
                  <div class="wscp-versions-grid">
                    ${state.versions.map(v => `
                      <div class="wscp-version-item ${v.is_active ? 'is-active' : ''}" data-version-id="${v.id}">
                        <div class="wscp-version-header">
                          <span class="wscp-version-name">${v.name}</span>
                          <span class="wscp-version-number">${v.version}</span>
                        </div>
                        <div class="wscp-version-desc">${v.description}</div>
                        <div class="wscp-version-date">${new Date(v.created_at).toLocaleDateString()}</div>
                        ${v.is_active ? '<span class="wscp-version-active">✓ Activa</span>' : ''}
                      </div>
                    `).join('')}
                  </div>
                </div>
              </div>
  
              <div class="wscp-card wscp-actions-panel">
                <h3>🚀 Acciones</h3>
                
                                 <div class="wscp-actions-grid">
                   <button class="wscp-btn secondary js-back-to-calc">← Volver a Cálculos</button>
                                       <button class="wscp-btn js-export-excel">📊 Exportar a Excel</button>
                    <button class="wscp-btn js-generate-pdf" disabled>📄 Generar PDF (Próximamente)</button>
                    <button class="wscp-btn js-send-email" disabled>📧 Enviar por Email (Próximamente)</button>
                 </div>
                
                <div class="wscp-export-options">
                  <h4>📤 Opciones de Exportación</h4>
                  <p>Genera documentos profesionales o comparte la cotización con tu cliente.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

    // Event listeners para las pestañas
    $$('.nav-tab', host).forEach(tab => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        const tabName = tab.dataset.tab;
        state.currentTab = tabName;

        if (tabName === 'calc') {
          renderCalc(true);
        } else if (tabName === 'results') {
          renderResults();
        } else if (tabName === 'history') {
          renderHistory();
        }
      });
    });

    // Listeners para gestión de versiones
    $('.js-new-version', host)?.addEventListener('click', () => {
      createNewVersion();
      renderCalc(true);
      showNotification('Nueva versión creada', 'success');
    });

    $('.js-duplicate-version', host)?.addEventListener('click', () => {
      duplicateCurrentVersion();
      renderCalc(true);
      showNotification('Versión duplicada', 'success');
    });

    $('.js-save-version', host)?.addEventListener('click', () => {
      saveCurrentVersion();
    });

    // Listeners para edición de nombre y descripción
    $('.js-quote-name', host)?.addEventListener('input', (e) => {
      state.quote.name = e.target.value;
      const currentVersion = state.versions.find(v => v.is_active);
      if (currentVersion) {
        currentVersion.name = e.target.value;
      }
    });

    $('.js-quote-description', host)?.addEventListener('click', (e) => {
      state.quote.description = e.target.value;
      const currentVersion = state.versions.find(v => v.is_active);
      if (currentVersion) {
        currentVersion.description = e.target.value;
      }
    });

    // Listeners para cambio de versión
    $$('.wscp-version-item', host).forEach(item => {
      item.addEventListener('click', () => {
        const versionId = Number(item.dataset.versionId);
        switchToVersion(versionId);
      });
    });

    // Listeners para términos de pago
    $$('.js-term-discount', host).forEach(inp => {
      inp.addEventListener('input', (e) => {
        const termId = Number(e.target.dataset.termId);
        const term = state.terms.find(t => t.id === termId);
        if (term) {
          term.discount = Number(e.target.value || 0);
          updateTotals(); // Actualizar totales
        }
      });
    });

    $$('.js-term-type', host).forEach(select => {
      select.addEventListener('change', (e) => {
        const termId = Number(e.target.dataset.termId);
        const term = state.terms.find(t => t.id === termId);
        if (term) {
          term.type = e.target.value;
          updateTotals(); // Actualizar totales
        }
      });
    });

    // Selección de término
    $$('.wscp-term-item', host).forEach(item => {
      item.addEventListener('click', (e) => {
        // No cambiar selección si se hace clic en inputs o selects
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
          return;
        }
        state.selectedTermId = Number(item.dataset.term);
        // Actualizar UI sin re-renderizar
        $$('.wscp-term-item', host).forEach(i => i.classList.remove('is-selected'));
        item.classList.add('is-selected');
      });
    });

    // Botón para volver a cálculos
    $('.js-back-to-calc', host)?.addEventListener('click', () => {
      state.currentTab = 'calc';
      renderCalc(true);
    });

    // Botones de exportación
    $('.js-export-excel', host)?.addEventListener('click', () => {
      exportToExcel();
    });

    $('.js-generate-pdf', host)?.addEventListener('click', () => {
      showNotification('Generando PDF...', 'info');
    });

    $('.js-send-email', host)?.addEventListener('click', () => {
      showNotification('Enviando email...', 'info');
    });

    // Event listeners para las pestañas
    const tabsContainer = document.querySelector('.nav-tab-wrapper.wscp-tabs');
    if (tabsContainer) {
      const tabs = tabsContainer.querySelectorAll('.nav-tab');
      tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
          e.preventDefault();
          const tabName = tab.dataset.tab;
          state.currentTab = tabName;

          if (tabName === 'calc') {
            renderCalc(true);
          } else if (tabName === 'results') {
            renderResults();
          } else if (tabName === 'variables') {
            renderVariables();
          } else if (tabName === 'history') {
            renderHistory();
          }
        });
      });
    }
  }
  // Función para mostrar el modal de edición/creación de variables
  function showVariableModal(variable = null) {
    const modal = document.createElement('div');
    modal.className = 'wscp-modal';
    modal.innerHTML = `
      <div class="wscp-modal-content">
        <span class="wscp-modal-close">&times;</span>
        <h2>${variable ? 'Editar Variable' : 'Crear Nueva Variable'}</h2>
        <form id="wscp-variable-form">
          <label for="wscp-concept">Concepto:</label>
          <input type="text" id="wscp-concept" name="concept" value="${variable ? variable.concept : ''}" required>
          <label for="wscp-units">Unidades:</label>
          <input type="number" id="wscp-units" name="units" value="${variable ? variable.units : ''}" required>
          <label for="wscp-unit-cost">Costo Unitario:</label>
          <input type="number" id="wscp-unit-cost" name="unit_cost" value="${variable ? variable.unit_cost : ''}" required>
          <label for="wscp-category">Categoría:</label>
          <select id="wscp-category" name="category" required>
            ${state.categories.map(cat => `<option value="${cat}" ${variable && variable.category === cat ? 'selected' : ''}>${state.labels[cat]}</option>`).join('')}
          </select>
          <label for="wscp-name">Nombre:</label>
          <input type="text" id="wscp-name" name="name" value="${variable ? variable.name : ''}" required>
          <label for="wscp-description">Descripción:</label>
          <textarea id="wscp-description" name="description">${variable ? variable.description : ''}</textarea>
          <button type="submit" class="wscp-btn primary">${variable ? 'Guardar Cambios' : 'Crear Variable'}</button>
        </form>
      </div>
    `;

    document.body.appendChild(modal);

    // Cerrar el modal
    modal.querySelector('.wscp-modal-close').addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    // Manejar el envío del formulario
    modal.querySelector('#wscp-variable-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      const newVariable = {
        id: variable ? variable.id : generateVariableId(),
        concept: formData.get('concept'),
        units: parseFloat(formData.get('units')),
        unit_cost: parseFloat(formData.get('unit_cost')),
        category: formData.get('category'),
        name: formData.get('name'),
        description: formData.get('description') || `${formData.get('concept')} - ${formData.get('units')} unidades a ${money(formData.get('unit_cost'))}`,
        created_at: variable ? variable.created_at : new Date().toISOString(),
        usage_count: variable ? variable.usage_count : 0
      };

      if (variable) {
        // Editar variable existente
        const index = state.savedVariables.findIndex(v => v.id === variable.id);
        if (index !== -1) {
          state.savedVariables[index] = newVariable;
          showNotification('Variable actualizada exitosamente', 'success');
        }
      } else {
        // Crear nueva variable
        state.savedVariables.push(newVariable);
        showNotification('Variable creada exitosamente', 'success');
      }

      // Guardar en localStorage
      localStorage.setItem('wscp-saved-variables', JSON.stringify(state.savedVariables));
      renderVariables();
      document.body.removeChild(modal);
    });
  }

  function editVariable(variableId) {
    const id = Number(variableId);
    const variable = state.savedVariables.find(v => Number(v.id) === id);
    if (variable) {
      showVariableModal(variable);
    } else {
      console.error('Variable no encontrada con ID:', id);
    }
  }
  // ---------- Renderizado de Variables ----------
  function renderVariables() {
    console.log('=== RENDERIZANDO VARIABLES ===');

    // Sincronizar estado con localStorage antes de renderizar
    syncVariablesWithStorage();

    console.log('Estado inicial de savedVariables:', state.savedVariables);
    console.log('localStorage wscp-saved-variables:', localStorage.getItem('wscp-saved-variables'));
    console.log('Tipo de savedVariables:', typeof state.savedVariables);
    console.log('Es array:', Array.isArray(state.savedVariables));

    const host = document.getElementById('wscp-app');
    if (!host) return;

    host.innerHTML = `
        <div class="wscp-variables">
          <div class="wscp-header">
            <div class="wscp-quote-info">
              <div class="wscp-quote-name-section">
                <input type="text" class="wscp-quote-name js-quote-name" value="${state.quote.name}" placeholder="Nombre de la cotización">
                <span class="wscp-quote-version">${state.quote.version}</span>
              </div>
              <textarea class="wscp-quote-description js-quote-description" placeholder="Descripción de la cotización">${state.quote.description}</textarea>
            </div>
            
            <div class="nav-tab-wrapper wscp-tabs">
              <a href="#" class="nav-tab" data-tab="calc">
                🧮 Cálculos
              </a>
              <a href="#" class="nav-tab" data-tab="results">
                📊 Resultados
              </a>
              <a href="#" class="nav-tab nav-tab-active" data-tab="variables">
                💾 Variables
              </a>
              <a href="#" class="nav-tab" data-tab="history">
                📚 Historial de Versiones
              </a>
            </div>
          </div>
          
          <div class="wscp-content">
            <div class="wscp-variables-content">
              <div class="wscp-card">
                <h3>💾 Gestión de Variables</h3>
                <p>Aquí puedes gestionar todas las variables guardadas para reutilizar en diferentes cotizaciones.</p>
                
                <div style="margin-bottom: 20px;">
                  <button class="wscp-btn primary js-create-variable" style="background: linear-gradient(135deg, #007cba 0%, #005a87 100%); color: white; border: none; padding: 12px 24px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; transition: all 0.2s ease; box-shadow: 0 2px 8px rgba(0, 124, 186, 0.3);">
                    ➕ Crear Nueva Variable
                  </button>
                </div>
                
                <div class="wscp-variables-filters" style="display: none; gap: 20px; margin-bottom: 24px; padding: 20px; background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); border-radius: 12px; border: 1px solid #dee2e6; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                  <div style="display: flex; flex-direction: column; gap: 6px;">
                    <label for="wscp-category-filter" style="font-weight: 600; color: #495057; font-size: 14px;">🔍 Filtrar por categoría:</label>
                    <select id="wscp-category-filter" class="js-category-filter" style="padding: 10px 12px; border: 2px solid #dee2e6; border-radius: 8px; min-width: 220px; font-size: 14px; background: white; transition: all 0.2s ease;">
                      <option value="">🌐 Todas las categorías</option>
                      ${state.categories.map(cat => `
                        <option value="${cat}">${state.labels[cat]}</option>
                      `).join('')}
                    </select>
                  </div>
                  
                  <div style="display: flex; flex-direction: column; gap: 6px;">
                    <label for="wscp-sort-filter" style="font-weight: 600; color: #495057; font-size: 14px;">📊 Ordenar por:</label>
                    <select id="wscp-sort-filter" class="js-sort-filter" style="padding: 10px 12px; border: 2px solid #dee2e6; border-radius: 8px; min-width: 180px; font-size: 14px; background: white; transition: all 0.2s ease;">
                      <option value="name">📝 Nombre</option>
                      <option value="usage">🔄 Uso</option>
                      <option value="date">📅 Fecha de creación</option>
                    </select>
                  </div>
                </div>
                
                <div class="wscp-variables-list" style="display: flex; flex-direction: column; gap: 20px;">
                  ${getAllVariablesSorted().map(variable => `
                    <div class="wscp-variable-item" data-category="${variable.category}" style="display: flex; justify-content: space-between; align-items: center; padding: 24px; background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%); border: 2px solid #e9ecef; border-radius: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.08); transition: all 0.3s ease; position: relative; overflow: hidden;">
                      <!-- Decorative accent line -->
                      <div style="position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: linear-gradient(180deg, #28a745 0%, #20c997 100%);"></div>
                      
                      <div class="wscp-variable-info" style="flex: 1; margin-left: 16px;">
                        <div class="wscp-variable-header" style="display: flex; align-items: center; gap: 16px; margin-bottom: 12px;">
                          <strong class="wscp-variable-name" style="font-size: 18px; color: #212529; font-weight: 700;">${variable.name}</strong>
                          <span class="wscp-variable-category" style="padding: 6px 12px; background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%); color: #1565c0; border-radius: 20px; font-size: 12px; font-weight: 600; border: 1px solid #90caf9;">${state.labels[variable.category]}</span>
                        </div>
                        
                        <div class="wscp-variable-details" style="display: flex; gap: 24px; margin-bottom: 12px; flex-wrap: wrap;">
                          <span class="wscp-variable-units" style="color: #495057; font-weight: 500; display: flex; align-items: center; gap: 6px;">
                            <span style="font-size: 16px;">📦</span>
                            <span>${variable.units} unidades</span>
                          </span>
                          <span class="wscp-variable-cost" style="color: #495057; font-weight: 500; display: flex; align-items: center; gap: 6px;">
                            <span style="font-size: 16px;">💰</span>
                            <span>${money(variable.unit_cost)} por unidad</span>
                          </span>
                          <span class="wscp-variable-total" style="color: #198754; font-weight: 700; font-size: 16px; display: flex; align-items: center; gap: 6px;">
                            <span style="font-size: 18px;">💵</span>
                            <span>Total: ${money(variable.unit_cost * variable.units)}</span>
                          </span>
                        </div>
                        
                        <div class="wscp-variable-meta" style="color: #6c757d; font-size: 13px; display: flex; align-items: center; gap: 16px;">
                          <span style="display: flex; align-items: center; gap: 4px;">
                            <span style="font-size: 14px;">🔄</span>
                            <span>Usado ${variable.usage_count} veces</span>
                          </span>
                          <span style="display: flex; align-items: center; gap: 4px;">
                            <span style="font-size: 14px;">📅</span>
                            <span>Creado ${new Date(variable.created_at).toLocaleDateString()}</span>
                          </span>
                        </div>
                      </div>
                      
                      <div class="wscp-variable-actions" style="display: flex; gap: 12px; margin-left: 20px;">
                        <button class="wscp-btn secondary js-use-variable" data-var-id="${variable.id}" title="Usar en cotización actual" style="background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; border: none; padding: 12px 20px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; transition: all 0.2s ease; box-shadow: 0 2px 8px rgba(40, 167, 69, 0.3);">
                          ➕ Usar
                        </button>
                        <button class="wscp-btn js-edit-variable" data-var-id="${variable.id}" title="Editar variable" style="background: linear-gradient(135deg, #007cba 0%, #005a87 100%); color: white; border: none; padding: 12px 20px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; transition: all 0.2s ease; box-shadow: 0 2px 8px rgba(0, 124, 186, 0.3);">
                          ✏️ Editar
                        </button>
                        <button class="wscp-btn danger js-delete-variable" data-var-id="${variable.id}" title="Eliminar variable" style="background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); color: white; border: none; padding: 12px 20px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; transition: all 0.2s ease; box-shadow: 0 2px 8px rgba(220, 53, 69, 0.3);">
                          🗑️ Eliminar
                        </button>
                      </div>
                    </div>
                  `).join('')}
                  
                  ${state.savedVariables.length === 0 ?
        '<div class="wscp-no-variables" style="text-align: center; padding: 60px; color: #6c757d; background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); border-radius: 16px; border: 2px dashed #dee2e6;"><p style="font-size: 16px; margin: 0;">📝 No hay variables guardadas. Crea variables desde la pestaña de Cálculos.</p></div>' : ''
      }
                </div>
                
                <div class="wscp-variables-stats" style="margin-top: 24px; padding: 24px; background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); border-radius: 16px; border: 1px solid #dee2e6;">
                  <h4 style="margin: 0 0 20px 0; color: #495057; font-size: 18px; font-weight: 600; text-align: center;">📊 Estadísticas de Variables</h4>
                  <div class="wscp-stats-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px;">
                    <div class="wscp-stat-item" style="text-align: center; padding: 20px; background: white; border-radius: 12px; border: 2px solid #e9ecef; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.2s ease;">
                      <span class="wscp-stat-number" style="display: block; font-size: 32px; font-weight: 700; color: #28a745; margin-bottom: 8px;">${state.savedVariables.length}</span>
                      <span class="wscp-stat-label" style="font-size: 14px; color: #6c757d;">Variables guardadas</span>
                    </div>
                    <div class="wscp-stat-item" style="text-align: center; padding: 20px; background: white; border-radius: 12px; border: 2px solid #e9ecef; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.2s ease;">
                      <span class="wscp-stat-number" style="display: block; font-size: 32px; font-weight: 700; color: #ffc107; margin-bottom: 8px;">${state.savedVariables.reduce((acc, v) => acc + v.usage_count, 0)}</span>
                      <span class="wscp-stat-label" style="font-size: 14px; color: #6c757d;">Usos totales</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

    // Asignar event listeners para los botones de usar variable
    host.querySelectorAll('.js-use-variable').forEach(button => {
      button.addEventListener('click', (e) => {
        const variableId = e.currentTarget.dataset.varId;
        console.log('Usar variable:', variableId);
        useVariable(variableId);
      });
    });

    // Asignar event listener para el botón de crear nueva variable
    host.querySelector('.js-create-variable').addEventListener('click', () => {
      createVariable();
    });

    // Asignar event listeners para los botones de editar y eliminar variable
    host.querySelectorAll('.js-edit-variable').forEach(button => {
      button.addEventListener('click', (e) => {
        const variableId = e.currentTarget.dataset.varId;
        console.log('Editar variable:', variableId);
        editVariable(variableId);
      });
    });

    host.querySelectorAll('.js-delete-variable').forEach(button => {
      button.addEventListener('click', (e) => {
        const variableId = e.currentTarget.dataset.varId;
        console.log('Eliminar variable:', variableId);
        deleteVariable(variableId);
      });
    });

    // Asignar event listeners para las variables guardadas en cálculos
    const savedVariablesContainer = document.querySelector('.wscp-saved-variables');
    if (savedVariablesContainer) {
      savedVariablesContainer.addEventListener('click', (e) => {
        const variableElement = e.target.closest('.wscp-variable-item');
        if (variableElement) {
          const variableId = parseInt(variableElement.dataset.varId);
          console.log('Variable guardada clickeada:', variableId);
          if (variableId) {
            useVariable(variableId);
          }
        }
      });
    }
  }

  // ---------- Renderizado del Historial ----------
  function renderHistory() {
    const host = document.getElementById('wscp-app');
    if (!host) return;

    host.innerHTML = `
        <div class="wscp-history">
          <div class="wscp-header">
            <div class="wscp-quote-info">
              <div class="wscp-quote-name-section">
                <h2>📚 Historial de Versiones Guardadas</h2>
                <span class="wscp-quote-version">Total: ${state.versions.length} versiones</span>
              </div>
            </div>
            
                         <div class="nav-tab-wrapper wscp-tabs">
               <a href="#" class="nav-tab" data-tab="calc">
                 🧮 Cálculos
               </a>
               <a href="#" class="nav-tab" data-tab="results">
                 📊 Resultados
               </a>
               <a href="#" class="nav-tab" data-tab="variables">
                 💾 Variables
               </a>
               <a href="#" class="nav-tab nav-tab-active" data-tab="history">
                 📚 Historial de Versiones
               </a>
             </div>
          </div>
  
          <div class="wscp-content">
            <div class="wscp-left">
              <div class="wscp-card wscp-history-list">
                <h3>📋 Versiones Disponibles</h3>
                
                <div class="wscp-history-filters">
                  <input type="text" class="wscp-search-input" placeholder="🔍 Buscar por nombre o descripción..." id="wscp-search-versions">
                  <select class="wscp-sort-select" id="wscp-sort-versions">
                    <option value="date-desc">Más recientes primero</option>
                    <option value="date-asc">Más antiguas primero</option>
                    <option value="name-asc">Por nombre A-Z</option>
                    <option value="name-desc">Por nombre Z-A</option>
                  </select>
                </div>
                
                <div class="wscp-versions-grid" id="wscp-versions-container">
                  ${state.versions.map(v => `
                    <div class="wscp-version-item ${v.is_active ? 'is-active' : ''}" data-version-id="${v.id}">
                      <div class="wscp-version-header">
                        <span class="wscp-version-name">${v.name}</span>
                        <span class="wscp-version-number">${v.version}</span>
                      </div>
                      <div class="wscp-version-desc">${v.description}</div>
                      <div class="wscp-version-meta">
                        <span class="wscp-version-date">📅 ${new Date(v.created_at).toLocaleDateString()}</span>
                        <span class="wscp-version-time">🕐 ${new Date(v.created_at).toLocaleTimeString()}</span>
                      </div>
                      ${v.modified_at ? `<div class="wscp-version-modified">✏️ Modificado: ${new Date(v.modified_at).toLocaleDateString()}</div>` : ''}
                      ${v.is_active ? '<span class="wscp-version-active">✓ Activa</span>' : ''}
                      
                      <div class="wscp-version-actions">
                        <button class="wscp-btn secondary js-load-version" data-version-id="${v.id}">📂 Cargar</button>
                        <button class="wscp-btn secondary js-duplicate-history" data-version-id="${v.id}">📋 Duplicar</button>
                        <button class="wscp-btn danger js-delete-version" data-version-id="${v.id}">🗑️ Eliminar</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
                
                ${state.versions.length === 0 ? `
                  <div class="wscp-empty-state">
                    <div class="wscp-empty-icon">📚</div>
                    <h4>No hay versiones guardadas</h4>
                    <p>Comienza creando tu primera cotización y guárdala para verla aquí.</p>
                    <button class="wscp-btn js-back-to-calc">🧮 Ir a Cálculos</button>
                  </div>
                ` : ''}
              </div>
            </div>
  
            <div class="wscp-right">
              <div class="wscp-card wscp-history-stats">
                <h3>📊 Estadísticas del Historial</h3>
                
                <div class="wscp-stats-grid">
                  <div class="wscp-stat-item">
                    <div class="wscp-stat-number">${state.versions.length}</div>
                    <div class="wscp-stat-label">Versiones totales</div>
                  </div>
                  <div class="wscp-stat-item">
                    <div class="wscp-stat-number">${state.versions.filter(v => v.modified_at).length}</div>
                    <div class="wscp-stat-label">Versiones modificadas</div>
                  </div>
                  <div class="wscp-stat-item">
                    <div class="wscp-stat-number">${new Date(Math.max(...state.versions.map(v => new Date(v.created_at)))).toLocaleDateString()}</div>
                    <div class="wscp-stat-label">Última versión</div>
                  </div>
                </div>
                
                <div class="wscp-history-actions">
                  <button class="wscp-btn secondary js-clear-history">🗑️ Limpiar Historial</button>
                </div>
              </div>
  
              <div class="wscp-card wscp-quick-actions-history">
                <h3>🚀 Acciones Rápidas</h3>
                
                <div class="wscp-actions-grid">
                  <button class="wscp-btn secondary js-back-to-calc">🧮 Volver a Cálculos</button>
                  <button class="wscp-btn js-new-from-history">🆕 Nueva Cotización</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

    // Event listeners para las pestañas
    $$('.nav-tab', host).forEach(tab => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        const tabName = tab.dataset.tab;
        state.currentTab = tabName;

        if (tabName === 'calc') {
          renderCalc(true);
        } else if (tabName === 'results') {
          renderResults();
        } else if (tabName === 'history') {
          renderHistory();
        }
      });
    });

    // Funcionalidad de búsqueda
    const searchInput = document.getElementById('wscp-search-versions');
    const sortSelect = document.getElementById('wscp-sort-versions');
    const versionsContainer = document.getElementById('wscp-versions-container');

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        filterAndSortVersions();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        filterAndSortVersions();
      });
    }

    // Funcionalidad de filtrado y ordenamiento
    function filterAndSortVersions() {
      const searchTerm = searchInput?.value.toLowerCase() || '';
      const sortBy = sortSelect?.value || 'date-desc';

      let filteredVersions = state.versions.filter(v =>
        v.name.toLowerCase().includes(searchTerm) ||
        v.description.toLowerCase().includes(searchTerm)
      );

      // Ordenamiento
      filteredVersions.sort((a, b) => {
        switch (sortBy) {
          case 'date-desc':
            return new Date(b.created_at) - new Date(a.created_at);
          case 'date-asc':
            return new Date(a.created_at) - new Date(b.created_at);
          case 'name-asc':
            return a.name.localeCompare(b.name);
          case 'name-desc':
            return b.name.localeCompare(a.name);
          default:
            return 0;
        }
      });

      // Actualizar UI
      if (versionsContainer) {
        versionsContainer.innerHTML = filteredVersions.map(v => `
            <div class="wscp-version-item ${v.is_active ? 'is-active' : ''}" data-version-id="${v.id}">
              <div class="wscp-version-header">
                <span class="wscp-version-name">${v.name}</span>
                <span class="wscp-version-number">${v.version}</span>
              </div>
              <div class="wscp-version-desc">${v.description}</div>
              <div class="wscp-version-meta">
                <span class="wscp-version-date">📅 ${new Date(v.created_at).toLocaleDateString()}</span>
                <span class="wscp-version-time">🕐 ${new Date(v.created_at).toLocaleTimeString()}</span>
              </div>
              ${v.modified_at ? `<div class="wscp-version-modified">✏️ Modificado: ${new Date(v.modified_at).toLocaleDateString()}</div>` : ''}
              ${v.is_active ? '<span class="wscp-version-active">✓ Activa</span>' : ''}
              
              <div class="wscp-version-actions">
                <button class="wscp-btn secondary js-load-version" data-version-id="${v.id}">📂 Cargar</button>
                <button class="wscp-btn secondary js-duplicate-history" data-version-id="${v.id}">📋 Duplicar</button>
                <button class="wscp-btn danger js-delete-version" data-version-id="${v.id}">🗑️ Eliminar</button>
              </div>
            </div>
      `).join('');

        // Re-asignar event listeners
        assignVersionEventListeners();
      }
    }

    // Asignar event listeners a las versiones
    function assignVersionEventListeners() {
      // Cargar versión
      $$('.js-load-version', versionsContainer).forEach(btn => {
        btn.addEventListener('click', (e) => {
          const versionId = Number(e.target.dataset.versionId);
          switchToVersion(versionId);
          state.currentTab = 'calc';
          renderCalc(true);
          showNotification('Versión cargada exitosamente', 'success');
        });
      });

      // Duplicar versión
      $$('.js-duplicate-history', versionsContainer).forEach(btn => {
        btn.addEventListener('click', (e) => {
          const versionId = Number(e.target.dataset.versionId);
          const originalVersion = state.versions.find(v => v.id === versionId);
          if (originalVersion) {
            const newVersion = {
              id: Date.now(),
              name: `${originalVersion.name} (Copia)`,
              version: `v${state.versions.length + 1}.0`,
              description: `Copia de ${originalVersion.description}`,
              created_at: new Date().toISOString(),
              is_active: false
            };

            state.versions.push(newVersion);
            renderHistory();
            showNotification('Versión duplicada exitosamente', 'success');
          }
        });
      });

      // Eliminar versión
      $$('.js-delete-version', versionsContainer).forEach(btn => {
        btn.addEventListener('click', (e) => {
          const versionId = Number(e.target.dataset.versionId);
          const versionToDelete = state.versions.find(v => v.id === versionId);

          if (versionToDelete && confirm(`¿Estás seguro de que quieres eliminar la versión "${versionToDelete.name}"?`)) {
            state.versions = state.versions.filter(v => v.id !== versionId);
            renderHistory();
            showNotification('Versión eliminada exitosamente', 'success');
          }
        });
      });
    }

    // Asignar event listeners iniciales
    assignVersionEventListeners();

    // Botón para volver a cálculos
    $('.js-back-to-calc', host)?.addEventListener('click', () => {
      state.currentTab = 'calc';
      renderCalc(true);
    });

    // Nueva cotización desde historial
    $('.js-new-from-history', host)?.addEventListener('click', () => {
      createNewVersion();
      state.currentTab = 'calc';
      renderCalc(true);
      showNotification('Nueva cotización creada', 'success');
    });



    // Limpiar historial
    $('.js-clear-history', host)?.addEventListener('click', () => {
      if (confirm('¿Estás seguro de que quieres eliminar todo el historial? Esta acción no se puede deshacer.')) {
        state.versions = [state.versions[0]]; // Mantener solo la versión inicial
        renderHistory();
        showNotification('Historial limpiado exitosamente', 'success');
      }
    });


  }

  // Función para actualizar la vista previa de condiciones de pago
  function updatePaymentPreview() {
    const previewContainer = document.getElementById('wscp-payment-preview');
    if (!previewContainer) return;

    const selectedTerm = state.terms.find(t => t.id === state.selectedTermId);
    if (selectedTerm) {
      const totals = compute();
      const termVariant = totals.variants.find(v => v.id === selectedTerm.id);
      if (termVariant) {
        if (selectedTerm.type === 'discount') {
          previewContainer.innerHTML = `<div class="wscp-payment-info wscp-discount-info">
              <span class="wscp-payment-icon">💰</span>
              <span class="wscp-payment-text">Descuento del ${selectedTerm.discount}%</span>
              <span class="wscp-payment-amount">-${money(termVariant.discountAmount)}</span>
              <span class="wscp-payment-total">Total: ${money(termVariant.total)}</span>
              
            </div>`;
        } else if (selectedTerm.type === 'extra') {
          previewContainer.innerHTML = `<div class="wscp-payment-info wscp-extra-info">
              <span class="wscp-payment-icon">💸</span>
              <span class="wscp-payment-text">Recargo del ${selectedTerm.discount}%</span>
              <span class="wscp-payment-amount">+${money(termVariant.extraAmount)}</span>
              <span class="wscp-payment-total">Total: ${money(termVariant.total)}</span>
            
            </div>`;
        } else {
          previewContainer.innerHTML = `<div class="wscp-payment-info wscp-list-info">
              <span class="wscp-payment-icon">📋</span>
              <span class="wscp-payment-text">Precio base</span>
              <span class="wscp-payment-total">Total: ${money(termVariant.total)}</span>
             
                  </div>`;

        }
      }
    }

    // También actualizar los campos editables si están visibles
    const percentInput = document.getElementById('wscp-payment-percent');
    const typeSelect = document.querySelector('.js-payment-type');
    if (percentInput && selectedTerm) {
      percentInput.value = selectedTerm.discount;
    }
    if (typeSelect && selectedTerm) {
      typeSelect.value = selectedTerm.type;
    }
  }

  // Función para exportar a Excel
  function exportToExcel() {
    try {
      const totals = compute();
      const selectedTerm = state.terms.find(t => t.id === state.selectedTermId);

      // Crear contenido HTML para Excel
      let excelContent = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; }
            .total-row { background-color: #e8f5e8; font-weight: bold; }
            .discount-row { background-color: #e8f5e8; color: #006400; }
            .extra-row { background-color: #fff3cd; color: #856404; }
            .final-total { background-color: #d4edda; color: #155724; font-weight: bold; }
            .header { background-color: #2271b1; color: white; text-align: center; padding: 20px; font-size: 20px; font-weight: bold; margin-bottom: 20px; }
            .section-title { background-color: #f8f9fa; color: #495057; padding: 12px; font-size: 16px; font-weight: bold; margin-top: 25px; margin-bottom: 15px; border-left: 4px solid #2271b1; }
            .quote-info { background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
            .quote-info p { margin: 5px 0; }
            .results-grid { display: flex; gap: 20px; margin-bottom: 20px; }
            .results-section { flex: 1; }
            .category-label { font-weight: bold; color: #495057; }
            .amount-cell { text-align: right; font-family: 'Courier New', monospace; }
            .summary-box { background-color: #f8f9fa; border: 1px solid #dee2e6; border-radius: 5px; padding: 15px; margin-bottom: 20px; }
            .summary-box h4 { margin-top: 0; color: #495057; border-bottom: 2px solid #2271b1; padding-bottom: 8px; }
          </style>
        </head>
        <body>
          <!-- Header con información de la cotización -->
          <div class="header">📋 ${state.quote.name || 'Cotización'}</div>
          
          <!-- Información básica de la cotización -->
          <div class="quote-info">
            <p><strong>📝 Descripción:</strong> ${state.quote.description || 'Sin descripción'}</p>
            <p><strong>🔄 Versión:</strong> ${state.quote.version || 'v1.0'}</p>
            <p><strong>📅 Fecha de Generación:</strong> ${new Date().toLocaleDateString('es-ES', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}</p>
            <p><strong>💰 Moneda:</strong> ${state.params.currency || 'MXN'}</p>
          </div>
          
          <!-- Resumen ejecutivo destacado -->
          <div class="summary-box">
            <h4>📊 Resumen Ejecutivo</h4>
            <table style="width: 100%; border: none;">
              <tr>
                <td style="border: none; padding: 5px;"><strong>Subtotal:</strong></td>
                <td style="border: none; padding: 5px; text-align: right; font-weight: bold; font-size: 16px;">${money(totals.subtotal)}</td>
              </tr>
              <tr>
                <td style="border: none; padding: 5px;"><strong>Total con IVA:</strong></td>
                <td style="border: none; padding: 5px; text-align: right; font-weight: bold; font-size: 18px; color: #2271b1;">${money(totals.totalWithTax)}</td>
              </tr>
              ${(() => {
                if (selectedTerm && selectedTerm.type !== 'list') {
                  const termVariant = totals.variants.find(v => v.id === selectedTerm.id);
                  if (termVariant) {
                    if (selectedTerm.type === 'discount') {
                      return `<tr><td style="border: none; padding: 5px;"><strong>Total Final (con descuento):</strong></td><td style="border: none; padding: 5px; text-align: right; font-weight: bold; font-size: 18px; color: #28a745;">${money(termVariant.total)}</td></tr>`;
                    } else if (selectedTerm.type === 'extra') {
                      return `<tr><td style="border: none; padding: 5px;"><strong>Total Final (con recargo):</strong></td><td style="border: none; padding: 5px; text-align: right; font-weight: bold; font-size: 18px; color: #ffc107;">${money(termVariant.total)}</td></tr>`;
                    }
                  }
                }
                return '';
              })()}
            </table>
          </div>
          
          <!-- Desglose por categoría (desde wscp-results-summary) -->
          <div class="section-title">💰 Desglose por Categoría</div>
          <table>
            <thead>
              <tr>
                <th style="width: 60%;">Categoría</th>
                <th style="width: 40%; text-align: center;">Monto</th>
              </tr>
            </thead>
            <tbody>
              ${state.categories.map(cat => `
                <tr>
                  <td class="category-label">${state.labels[cat]}</td>
                  <td class="amount-cell">${money(totals.byCat[cat] || 0)}</td>
                </tr>
              `).join('')}
              <tr class="total-row">
                <td><strong>📊 SUBTOTAL</strong></td>
                <td class="amount-cell"><strong>${money(totals.subtotal)}</strong></td>
              </tr>
            </tbody>
          </table>
          
          <!-- Totales detallados (desde wscp-results-summary) -->
          <div class="section-title">📊 Totales Detallados</div>
          <table>
            <thead>
              <tr>
                <th style="width: 60%;">Concepto</th>
                <th style="width: 40%; text-align: center;">Monto</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Subtotal</td><td class="amount-cell">${money(totals.subtotal)}</td></tr>
              <tr><td>Gastos administrativos (${state.params.admin_pct}%)</td><td class="amount-cell">${money(totals.admin)}</td></tr>
              <tr><td>Utilidad (${state.params.util_pct}%)</td><td class="amount-cell">${money(totals.util)}</td></tr>
              <tr><td>Otros cargos</td><td class="amount-cell">${money(totals.others)}</td></tr>
              <tr class="total-row"><td><strong>Base</strong></td><td class="amount-cell"><strong>${money(totals.base)}</strong></td></tr>
              <tr><td>IVA (${state.params.tax_rate}%)</td><td class="amount-cell">${money(totals.tax)}</td></tr>
              <tr class="total-row"><td><strong>Total c/ IVA</strong></td><td class="amount-cell"><strong>${money(totals.totalWithTax)}</strong></td></tr>
              ${(() => {
        if (selectedTerm && selectedTerm.type !== 'list') {
          const termVariant = totals.variants.find(v => v.id === selectedTerm.id);
          if (termVariant) {
            if (selectedTerm.type === 'discount') {
              return `
                          <tr class="discount-row">
                            <td>🎯 Descuento (${selectedTerm.discount}%)</td>
                            <td class="amount-cell">-${money(termVariant.discountAmount)}</td>
                          </tr>
                          <tr class="final-total">
                            <td><strong>🏆 TOTAL FINAL</strong></td>
                            <td class="amount-cell"><strong>${money(termVariant.total)}</strong></td>
                          </tr>
                        `;
            } else if (selectedTerm.type === 'extra') {
              return `
                          <tr class="extra-row">
                            <td>⚠️ Recargo (${selectedTerm.discount}%)</td>
                            <td class="amount-cell">+${money(termVariant.extraAmount)}</td>
                          </tr>
                          <tr class="final-total">
                            <td><strong>🏆 TOTAL FINAL</strong></td>
                            <td class="amount-cell"><strong>${money(termVariant.total)}</strong></td>
                          </tr>
                        `;
            }
          }
        }
        return '';
      })()}
            </tbody>
          </table>
          
          <!-- Detalle de ítems por categoría -->
          <div class="section-title">📋 Detalle de Ítems por Categoría</div>
          ${state.categories.map(cat => {
            if (state.items[cat].length > 0) {
              return `
                <div class="section-title">${state.labels[cat]}</div>
                <table>
                  <thead>
                    <tr>
                      <th style="width: 40%;">Concepto</th>
                      <th style="width: 15%; text-align: center;">Unidades</th>
                      <th style="width: 20%; text-align: center;">Costo Unitario</th>
                      <th style="width: 25%; text-align: center;">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${state.items[cat].map(item => {
                      const total = (item.units || 0) * (item.unit_cost || 0);
                      const isVariable = item.isFromVariable ? ` (Variable: ${item.variableName || 'Guardada'})` : '';
                      return `
                        <tr>
                          <td>${item.concept}${isVariable}</td>
                          <td style="text-align: center;">${item.units}</td>
                          <td class="amount-cell">${money(item.unit_cost)}</td>
                          <td class="amount-cell">${money(total)}</td>
                        </tr>
                      `;
                    }).join('')}
                    <tr class="total-row">
                      <td colspan="3"><strong>Total ${state.labels[cat]}</strong></td>
                      <td class="amount-cell"><strong>${money(totals.byCat[cat] || 0)}</strong></td>
                    </tr>
                  </tbody>
                </table>
              `;
            }
            return '';
          }).join('')}
          
          <!-- Parámetros de cálculo -->
          <div class="section-title">⚙️ Parámetros de Cálculo</div>
          <table>
            <thead>
              <tr>
                <th>Parámetro</th>
                <th>Valor</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Gastos administrativos</td><td>${state.params.admin_pct}%</td></tr>
              <tr><td>Utilidad</td><td>${state.params.util_pct}%</td></tr>
              <tr><td>Tasa de IVA</td><td>${state.params.tax_rate}%</td></tr>
              <tr><td>Factor anual</td><td>${state.params.yearly_factor}</td></tr>
              <tr><td>Moneda</td><td>${state.params.currency}</td></tr>
            </tbody>
          </table>
          
          <!-- Footer informativo -->
          <div style="margin-top: 30px; padding: 15px; background-color: #f8f9fa; border-radius: 5px; text-align: center; color: #6c757d; font-size: 12px;">
            <p><strong>📊 Cotización generada por WS Cotizador Pro</strong></p>
            <p>Fecha y hora: ${new Date().toLocaleString('es-ES')}</p>
          </div>
        </body>
        </html>
      `;

      // Blob como .xls (HTML legible por Excel)
      const blob = new Blob([excelContent], { type: 'application/vnd.ms-excel;charset=utf-8' });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeName = (state.quote.name ? state.quote.name.replace(/[^a-z0-9_\-]/gi, '_') : 'Cotizacion');
      link.href = url;
      link.download = `${safeName}_${new Date().toISOString().split('T')[0]}.xls`; // <- .xls
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showNotification('Cotización exportada a Excel exitosamente', 'success');
      
    } catch (error) {
      console.error('❌ Error en exportación a Excel:', error);
      showNotification('Error al exportar a Excel. Revisa la consola para más detalles.', 'error');
    }
  }

  // Función para actualizar solo los totales sin re-renderizar
  function updateTotals() {
    const totals = compute();

    // Actualizar totales en la pestaña de cálculos
    const totalsSection = document.querySelector('.wscp-totals table');
    if (totalsSection) {
      const rows = totalsSection.querySelectorAll('tr');
      if (rows.length >= 7) {
        rows[0].querySelector('td:last-child').textContent = money(totals.subtotal);
        rows[1].querySelector('td:last-child').textContent = money(totals.admin);
        rows[2].querySelector('td:last-child').textContent = money(totals.util);
        rows[3].querySelector('td:last-child').textContent = money(totals.others);
        rows[4].querySelector('td:last-child').textContent = money(totals.base);
        rows[5].querySelector('td:last-child').textContent = money(totals.tax);

        // Mostrar el total con la condición de pago seleccionada
        const selectedTerm = state.terms.find(t => t.id === state.selectedTermId);
        if (selectedTerm) {
          const termVariant = totals.variants.find(v => v.id === selectedTerm.id);
          if (termVariant) {
            rows[6].querySelector('td:last-child').textContent = money(termVariant.total);
            // Agregar información de la condición aplicada
            const totalRow = rows[6];
            const conditionInfo = totalRow.querySelector('.wscp-condition-info');
            if (!conditionInfo) {
              const infoSpan = document.createElement('span');
              infoSpan.className = 'wscp-condition-info';
              infoSpan.style.fontSize = '12px';
              infoSpan.style.color = '#666';
              infoSpan.style.fontWeight = 'normal';
              totalRow.querySelector('td:first-child').appendChild(infoSpan);
            }
            const infoSpan = totalRow.querySelector('.wscp-condition-info');
            if (selectedTerm.type === 'discount') {
              infoSpan.textContent = ` (con descuento del ${selectedTerm.discount}%)`;
            } else if (selectedTerm.type === 'extra') {
              infoSpan.textContent = ` (con recargo del ${selectedTerm.discount}%)`;
            } else {
              infoSpan.textContent = '';
            }
          } else {
            rows[6].querySelector('td:last-child').textContent = money(totals.totalWithTax);
          }
        } else {
          rows[6].querySelector('td:last-child').textContent = money(totals.totalWithTax);
        }
      }
    }

    // Actualizar totales en la pestaña de resultados si está visible
    const resultsSection = document.querySelector('.wscp-results-summary');
    if (resultsSection) {
      const selectedTerm = state.terms.find(t => t.id === state.selectedTermId);
      if (selectedTerm && selectedTerm.type !== 'list') {
        const termVariant = totals.variants.find(v => v.id === selectedTerm.id);
        if (termVariant) {
          // Buscar y actualizar las filas de descuento/recargo
          let discountRow = resultsSection.querySelector('.wscp-discount-row');
          let extraRow = resultsSection.querySelector('.wscp-extra-row');
          let totalFinalRow = resultsSection.querySelector('.wscp-total-final');

          // Remover filas existentes
          if (discountRow) discountRow.remove();
          if (extraRow) extraRow.remove();
          if (totalFinalRow) totalFinalRow.remove();

          // Agregar nuevas filas después del total c/ IVA
          const totalWithTaxRow = resultsSection.querySelector('tr:has(td:contains("Total c/ IVA"))');
          if (totalWithTaxRow) {
            const tbody = totalWithTaxRow.closest('tbody');
            if (tbody) {
              if (selectedTerm.type === 'discount') {
                const newDiscountRow = document.createElement('tr');
                newDiscountRow.className = 'wscp-discount-row';
                newDiscountRow.innerHTML = `<td>Descuento (${selectedTerm.discount}%)</td><td style="text-align:right; color: var(--wscp-success);">-${money(termVariant.discountAmount)}</td>`;
                tbody.appendChild(newDiscountRow);

                const newTotalFinalRow = document.createElement('tr');
                newTotalFinalRow.className = 'wscp-total-final';
                newTotalFinalRow.innerHTML = `<td><strong>Total Final</strong></td><td style="text-align:right;"><strong>${money(termVariant.total)}</strong></td>`;
                tbody.appendChild(newTotalFinalRow);
              } else if (selectedTerm.type === 'extra') {
                const newExtraRow = document.createElement('tr');
                newExtraRow.className = 'wscp-extra-row';
                newExtraRow.innerHTML = `<td>Recargo (${selectedTerm.discount}%)</td><td style="text-align:right; color: var(--wscp-warning);">+${money(termVariant.extraAmount)}</td>`;
                tbody.appendChild(newExtraRow);

                const newTotalFinalRow = document.createElement('tr');
                newTotalFinalRow.className = 'wscp-total-final';
                newTotalFinalRow.innerHTML = `<td><strong>Total Final</strong></td><td style="text-align:right;"><strong>${money(termVariant.total)}</strong></td>`;
                tbody.appendChild(newTotalFinalRow);
              }
            }
          }
        }
      }
    }

    // También actualizar la vista previa de condiciones de pago
    updatePaymentPreview();
  }

  // ---------- Funciones específicas para shortcode ----------
  function renderTabsShortcode(appId) {
    const tabsContainer = document.querySelector(`#${appId} .nav-tab-wrapper.wscp-tabs`);
    if (!tabsContainer) return;

    tabsContainer.innerHTML = `
        <a href="#" class="nav-tab ${state.currentTab === 'calc' ? 'nav-tab-active' : ''}" data-tab="calc">
          🧮 Cálculos
        </a>
        <a href="#" class="nav-tab ${state.currentTab === 'results' ? 'nav-tab-active' : ''}" data-tab="results">
          📊 Resultados
        </a>
        <a href="#" class="nav-tab ${state.currentTab === 'variables' ? 'nav-tab-active' : ''}" data-tab="variables">
          💾 Variables
        </a>
        <a href="#" class="nav-tab ${state.currentTab === 'history' ? 'nav-tab-active' : ''}" data-tab="history">
          📚 Historial de Versiones
        </a>
      `;

    // Event listeners para las pestañas
    const tabs = tabsContainer.querySelectorAll('.nav-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        const tabName = tab.dataset.tab;
        state.currentTab = tabName;
        renderTabsShortcode(appId);

        if (tabName === 'calc') {
          renderCalcShortcode(appId, true);
        } else if (tabName === 'results') {
          renderResultsShortcode(appId);
        } else if (tabName === 'variables') {
          renderVariablesShortcode(appId);
        } else if (tabName === 'history') {
          renderHistoryShortcode(appId);
        }
      });
    });
  }

  function renderCalcShortcode(appId, force = false) {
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

    contentArea.innerHTML = `
        <div class="wscp-calc">
          <div class="wscp-left">
            <div class="wscp-card">
              <h3>📋 Parámetros</h3>
              <div class="wscp-params">
                <div class="wscp-param">
                  <label>Moneda:</label>
                  <select class="js-currency">
                    <option value="MXN" ${state.params.currency === 'MXN' ? 'selected' : ''}>MXN</option>
                    <option value="USD" ${state.params.currency === 'USD' ? 'selected' : ''}>USD</option>
                    <option value="EUR" ${state.params.currency === 'EUR' ? 'selected' : ''}>EUR</option>
                  </select>
                </div>
                <div class="wscp-param">
                  <label>Gastos Administrativos (%):</label>
                  <input type="number" class="js-admin-pct" value="${state.params.admin_pct}" step="0.1" min="0">
                </div>
                <div class="wscp-param">
                  <label>Utilidad (%):</label>
                  <input type="number" class="js-util-pct" value="${state.params.util_pct}" step="0.1" min="0">
                </div>
                <div class="wscp-param">
                  <label>IVA (%):</label>
                  <input type="number" class="js-tax-rate" value="${state.params.tax_rate}" step="0.1" min="0">
                </div>
                <div class="wscp-param">
                  <label>Factor Anual:</label>
                  <input type="number" class="js-yearly-factor" value="${state.params.yearly_factor}" min="1" max="12">
                </div>
              </div>
            </div>
            
            <div class="wscp-card">
              <h3>💳 Condiciones de Pago</h3>
              <div class="wscp-payment-terms">
                <select class="js-payment-term">
                  <option value="">Seleccionar condición de pago</option>
                  <option value="advance" ${state.paymentTerms.selected === 'advance' ? 'selected' : ''}>Pago Anticipado</option>
                  <option value="prompt" ${state.paymentTerms.selected === 'prompt' ? 'selected' : ''}>Pronto Pago</option>
                  <option value="credit" ${state.paymentTerms.selected === 'credit' ? 'selected' : ''}>Crédito a 30 días</option>
                </select>
                <div class="wscp-payment-preview" style="display: ${state.paymentTerms.selected ? 'block' : 'none'};">
                  <span class="wscp-payment-label">${state.paymentTerms.selected === 'advance' ? 'Descuento' : (state.paymentTerms.selected === 'prompt' ? 'Descuento' : 'Recargo')}:</span>
                  <input type="number" class="js-payment-discount" value="${state.paymentTerms.discount}" step="0.1" min="0" style="width: 80px;">
                  <span>%</span>
                </div>
              </div>
            </div>
            
            <div class="wscp-card">
              <h3>📊 Cargos Estándar</h3>
              <div class="wscp-standard-charges">
                <div class="wscp-standard-charge">
                  <label>Gastos Administrativos:</label>
                  <span class="wscp-amount">${money(totals.admin)}</span>
                </div>
                <div class="wscp-standard-charge">
                  <label>Utilidad:</label>
                  <span class="wscp-amount">${money(totals.util)}</span>
                </div>
                <div class="wscp-standard-charge">
                  <label>IVA:</label>
                  <span class="wscp-amount">${money(totals.tax)}</span>
                </div>
              </div>
            </div>
          </div>
          
          <div class="wscp-right">
            <div class="wscp-card">
              <h3>📝 Items por Categoría</h3>
              <div class="wscp-categories">
                ${state.categories.map(category => `
                  <div class="wscp-category-section">
                    <h4>${state.labels[category]}</h4>
                    <div class="wscp-items" data-category="${category}">
                      ${state.items[category].map((item, idx) => `
                        <div class="wscp-item" data-item-id="${idx}">
                          <div class="wscp-item-header">
                            <input type="text" class="js-concept" value="${item.concept}" placeholder="Concepto">
                            <button class="wscp-btn secondary js-save-var" data-category="${category}" data-item-id="${idx}">💾</button>
                          </div>
                          <div class="wscp-item-fields">
                            <div class="wscp-field">
                              <label>Unidades:</label>
                              <input type="number" class="js-units" value="${item.units}" min="1">
                            </div>
                            <div class="wscp-field">
                              <label>Costo Unitario:</label>
                              <input type="number" class="js-cost" value="${item.unit_cost}" step="0.01" min="0">
                            </div>
                            <div class="wscp-field">
                              <label>Subtotal:</label>
                              <span class="wscp-amount">${money(item.units * item.unit_cost)}</span>
                            </div>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                    <button class="wscp-btn primary js-add" data-category="${category}">➕ Agregar Item</button>
                  </div>
                `).join('')}
              </div>
            </div>
            
            <div class="wscp-card">
              <h3>💰 Totales</h3>
              <div class="wscp-totals">
                <div class="wscp-total">
                  <label>Subtotal:</label>
                  <span class="wscp-amount">${money(totals.subtotal)}</span>
                </div>
                <div class="wscp-total">
                  <label>Gastos Administrativos:</label>
                  <span class="wscp-amount">${money(totals.admin)}</span>
                </div>
                <div class="wscp-total">
                  <label>Utilidad:</label>
                  <span class="wscp-amount">${money(totals.util)}</span>
                </div>
                <div class="wscp-total">
                  <label>IVA:</label>
                  <span class="wscp-amount">${money(totals.tax)}</span>
                </div>
                <div class="wscp-total wscp-total-final">
                  <label><strong>Total Final:</strong></label>
                  <span class="wscp-amount"><strong>${money(totals.totalWithTax)}</strong></span>
                </div>
              </div>
            </div>
            
            <div class="wscp-card">
              <h3>💾 Variables Guardadas</h3>
              <p class="wscp-variables-hint">Haz clic en cualquier variable para agregarla automáticamente</p>
              <div class="wscp-saved-variables">
                ${state.savedVariables.length > 0 ?
        state.savedVariables.map(variable => `
                    <div class="wscp-variable-item" data-variable-id="${variable.id}" data-category="${variable.category}">
                      <div class="wscp-variable-info">
                        <strong>${variable.name}</strong>
                        <span class="wscp-variable-concept">${variable.concept}</span>
                        <span class="wscp-variable-details">${variable.units} × ${money(variable.unit_cost)}</span>
                      </div>
                      <div class="wscp-variable-actions">
                        <button class="wscp-btn secondary js-use-variable" data-variable-id="${variable.id}">Usar</button>
                      </div>
                    </div>
                  `).join('') :
        '<p class="wscp-no-variables">No hay variables guardadas. Crea algunas desde la pestaña de Variables.</p>'
      }
              </div>
              
              <!-- Botón para ir a resultados -->
              <div class="wscp-actions" style="margin-top: 20px; text-align: center;">
                <button class="wscp-btn primary js-go-results">📊 Ver Resultados Completos</button>
              </div>
            </div>
          </div>
        </div>
      `;

    // Re-asignar event listeners
    assignEventListenersShortcode(appId);
  }

  function renderResultsShortcode(appId) {
    const totals = compute();
    const host = document.getElementById(appId);
    if (!host) return;

    host.innerHTML = `
        <div class="wscp-results">
          <div class="wscp-header">
            <div class="wscp-quote-info">
              <div class="wscp-quote-name-section">
                <input type="text" class="wscp-quote-name js-quote-name" value="${state.quote.name}" placeholder="Nombre de la cotización">
                <span class="wscp-quote-version">${state.quote.version}</span>
              </div>
              <textarea class="wscp-quote-description js-quote-description" placeholder="Descripción de la cotización">${state.quote.description}</textarea>
            </div>
            
            <div class="nav-tab-wrapper wscp-tabs">
              <a href="#" class="nav-tab" data-tab="calc">
                🧮 Cálculos
              </a>
              <a href="#" class="nav-tab nav-tab-active" data-tab="results">
                📊 Resultados
              </a>
              <a href="#" class="nav-tab" data-tab="variables">
                💾 Variables
              </a>
              <a href="#" class="nav-tab" data-tab="history">
                📚 Historial de Versiones
              </a>
            </div>
          </div>
          
          <div class="wscp-content">
            <div class="wscp-results-grid">
              <div class="wscp-card">
                <h3>💰 Desglose por Categoría</h3>
              <table class="wscp-table">
                  <thead>
                    <tr>
                      <th>Categoría</th>
                      <th>Monto</th>
                      <th>Porcentaje</th>
                    </tr>
                  </thead>
                <tbody>
                    <tr>
                      <td>Items</td>
                      <td>${money(totals.subtotal)}</td>
                      <td>${((totals.subtotal / totals.total) * 100).toFixed(1)}%</td>
                    </tr>
                    <tr>
                      <td>Gastos Administrativos</td>
                      <td>${money(totals.adminCost)}</td>
                      <td>${((totals.adminCost / totals.total) * 100).toFixed(1)}%</td>
                    </tr>
                    <tr>
                      <td>Utilidad</td>
                      <td>${money(totals.profit)}</td>
                      <td>${((totals.profit / totals.total) * 100).toFixed(1)}%</td>
                    </tr>
                    <tr>
                      <td>IVA</td>
                      <td>${money(totals.tax)}</td>
                      <td>${((totals.tax / totals.total) * 100).toFixed(1)}%</td>
                    </tr>
                    ${state.paymentTerms.selected && state.paymentTerms.discount > 0 ? `
                      <tr>
                        <td>${state.paymentTerms.selected === 'advance' || state.paymentTerms.selected === 'prompt' ? 'Descuento' : 'Recargo'}</td>
                        <td>${state.paymentTerms.selected === 'advance' || state.paymentTerms.selected === 'prompt' ? '-' : '+'}${money(Math.abs(totals.paymentAdjustment))}</td>
                        <td>${((Math.abs(totals.paymentAdjustment) / totals.total) * 100).toFixed(1)}%</td>
                      </tr>
                    ` : ''}
                </tbody>
              </table>
              </div>
              
              <div class="wscp-card">
                <h3>📊 Totales Detallados</h3>
                <table class="wscp-table">
                  <tbody>
                    <tr>
                      <td>Subtotal</td>
                      <td>${money(totals.subtotal)}</td>
                    </tr>
                    <tr>
                      <td>Gastos Administrativos</td>
                      <td>${money(totals.adminCost)}</td>
                    </tr>
                    <tr>
                      <td>Utilidad</td>
                      <td>${money(totals.profit)}</td>
                    </tr>
                    <tr>
                      <td>IVA</td>
                      <td>${money(totals.tax)}</td>
                    </tr>
                    ${state.paymentTerms.selected && state.paymentTerms.discount > 0 ? `
                      <tr>
                        <td>${state.paymentTerms.selected === 'advance' || state.paymentTerms.selected === 'prompt' ? 'Descuento' : 'Recargo'} (${state.paymentTerms.discount}%)</td>
                        <td>${state.paymentTerms.selected === 'advance' || state.paymentTerms.selected === 'prompt' ? '-' : '+'}${money(Math.abs(totals.paymentAdjustment))}</td>
                      </tr>
                    ` : ''}
                    <tr class="wscp-total-final">
                      <td><strong>Total Final</strong></td>
                      <td><strong>${money(totals.total)}</strong></td>
                    </tr>
                  </tbody>
                </table>
                  </div>
              </div>
  
            <div class="wscp-actions">
              <button class="wscp-btn wscp-btn-primary" onclick="exportToExcel()">
                📊 Exportar a Excel
              </button>
              <button class="wscp-btn wscp-btn-secondary" disabled>
                📄 Generar PDF (Próximamente)
              </button>
              <button class="wscp-btn wscp-btn-secondary" disabled>
                📧 Enviar por Email (Próximamente)
              </button>
              </div>
            
            <div class="wscp-versioning">
              <h3>🔄 Gestión de Versiones</h3>
              <div class="wscp-version-controls">
                <button class="wscp-btn wscp-btn-primary" onclick="saveCurrentVersion()">
                  💾 Guardar Versión
                </button>
                <button class="wscp-btn wscp-btn-secondary" onclick="createNewVersion()">
                  ➕ Nueva Versión
                </button>
                <button class="wscp-btn wscp-btn-secondary" onclick="duplicateCurrentVersion()">
                  📋 Duplicar Versión
                </button>
            </div>
          </div>
          </div>
        </div>
      `;

    // Re-asignar event listeners
    assignEventListenersShortcode(appId);
  }

  function renderHistoryShortcode(appId) {
    const host = document.getElementById(appId);
    if (!host) return;

    // Solo renderizar el contenido de la pestaña de historial, no las pestañas
    const contentArea = host.querySelector('.wscp-content');
    if (!contentArea) return;

    contentArea.innerHTML = `
        <div class="wscp-history">
          <div class="wscp-card">
            <h3>📚 Historial de Versiones</h3>
            <div class="wscp-versions-list">
              ${state.versions.map(version => `
                <div class="wscp-version ${version.is_active ? 'wscp-version-active' : ''}" data-version-id="${version.id}">
                  <div class="wscp-version-info">
                    <h4>${version.name}</h4>
                    <p class="wscp-version-version">${version.version}</p>
                    <p class="wscp-version-description">${version.description}</p>
                    <p class="wscp-version-date">Creada: ${new Date(version.created_at).toLocaleDateString()}</p>
                  </div>
                  <div class="wscp-version-actions">
                    ${version.is_active ?
        '<span class="wscp-version-active-badge">Activa</span>' :
        `<button class="wscp-btn secondary js-switch-version" data-version-id="${version.id}">🔄 Activar</button>`
      }
                    <button class="wscp-btn secondary js-duplicate-version" data-version-id="${version.id}">📋 Duplicar</button>
                    <button class="wscp-btn danger js-delete-version" data-version-id="${version.id}">🗑️ Eliminar</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;

    // Re-asignar event listeners
    assignEventListenersShortcode(appId);
  }

  // ---------- Renderizado de Variables para Shortcode ----------
  function renderVariablesShortcode(appId) {
    const host = document.getElementById(appId);
    if (!host) return;

    // Solo actualizar el contenido de la pestaña, no toda la estructura
    const contentArea = host.querySelector('.wscp-content');
    if (!contentArea) return;

    contentArea.innerHTML = `
        <div class="wscp-variables-content">
          <div class="wscp-card">
            <h3>💾 Gestión de Variables</h3>
            <p>Aquí puedes gestionar todas las variables guardadas para reutilizar en diferentes cotizaciones.</p>
            
            <div class="wscp-variables-actions">
              <button class="wscp-btn primary js-create-variable">
                ➕ Crear Nueva Variable
              </button>
            </div>
            
            <div class="wscp-variables-filters">
              <div class="wscp-filter-group">
                <label>Filtrar por categoría:</label>
                <select class="js-filter-category">
                  <option value="">Todas las categorías</option>
                  ${state.categories.map(cat => `
                    <option value="${cat}">${state.labels[cat]}</option>
                  `).join('')}
                </select>
              </div>
              
              <div class="wscp-filter-group">
                <label>Ordenar por:</label>
                <select class="js-sort-variables">
                  <option value="name">Nombre</option>
                  <option value="category">Categoría</option>
                  <option value="usage">Uso</option>
                  <option value="date">Fecha de creación</option>
                </select>
              </div>
            </div>
            
            <div class="wscp-variables-list">
              ${state.savedVariables.length > 0 ?
        state.savedVariables.map(variable => `
                  <div class="wscp-variable-item" data-variable-id="${variable.id}">
                    <div class="wscp-variable-info">
                      <h4>${variable.name}</h4>
                      <p class="wscp-variable-concept"><strong>Concepto:</strong> ${variable.concept}</p>
                      <p class="wscp-variable-details">
                        <strong>Unidades:</strong> ${variable.units} | 
                        <strong>Costo Unitario:</strong> ${money(variable.unit_cost)} | 
                        <strong>Categoría:</strong> ${state.labels[variable.category]}
                      </p>
                      <p class="wscp-variable-description">${variable.description}</p>
                      <p class="wscp-variable-meta">
                        <small>Creada: ${new Date(variable.created_at).toLocaleDateString()} | 
                        Usada: ${variable.usage_count} veces</small>
                      </p>
                    </div>
                    <div class="wscp-variable-actions">
                      <button class="wscp-btn secondary js-use-variable" data-variable-id="${variable.id}">Usar</button>
                      <button class="wscp-btn secondary js-edit-variable" data-variable-id="${variable.id}">✏️ Editar</button>
                      <button class="wscp-btn danger js-delete-variable" data-variable-id="${variable.id}">🗑️ Eliminar</button>
                    </div>
                  </div>
                `).join('') :
        '<div class="wscp-no-variables"><p>No hay variables guardadas. Crea tu primera variable usando el botón de arriba.</p></div>'
      }
            </div>
          </div>
        </div>
      `;

    // Re-asignar event listeners
    assignEventListenersShortcode(appId);
  }

  function assignEventListenersShortcode(appId) {
    const app = document.getElementById(appId);
    if (!app) return;

    // Delegación de eventos robusta para clicks
    app.addEventListener('click', (e) => {
      const t = e.target.closest('[data-wscp-click]');
      if (!t) return;
      
      const action = t.dataset.wscpClick;
      const inst = window.WSCPApps && window.WSCPApps[appId];
      if (!inst) return;

      if (action === 'add') inst.addItem(t.dataset.category);
      if (action === 'remove') inst.removeItem(t.dataset.category, parseInt(t.dataset.itemIndex, 10));
      if (action === 'save-var') inst.saveAsVariable(t.dataset.category, parseInt(t.dataset.itemId, 10));
      if (action === 'use-variable') inst.useVariable(t.dataset.variableId);
      if (action === 'go-results') inst.goToTab('results');
      if (action === 'export-excel') inst.exportToExcel();
    });

    // Delegación de eventos para inputs
    app.addEventListener('input', (e) => {
      const inst = window.WSCPApps && window.WSCPApps[appId];
      if (!inst) return;

      if (e.target.matches('.js-concept, .js-units, .js-cost')) {
        inst.compute();
        inst.updateTotals();
      }
    });

    // Delegación de eventos para cambios
    app.addEventListener('change', (e) => {
      const inst = window.WSCPApps && window.WSCPApps[appId];
      if (!inst) return;

      if (e.target.matches('.js-currency')) inst.setParam('currency', e.target.value);
      if (e.target.matches('.js-admin-pct')) inst.setParam('admin_pct', parseFloat(e.target.value));
      if (e.target.matches('.js-util-pct')) inst.setParam('util_pct', parseFloat(e.target.value));
      if (e.target.matches('.js-tax-rate')) inst.setParam('tax_rate', parseFloat(e.target.value));
      if (e.target.matches('.js-yearly-factor')) inst.setParam('yearly_factor', parseInt(e.target.value, 10));
      if (e.target.matches('.js-payment-term')) inst.setPaymentTerm(e.target.value);
    });
  }

  // ---------- Inicialización ----------
  document.addEventListener('DOMContentLoaded', () => {
    // Cargar variables guardadas desde localStorage
    const savedVariables = localStorage.getItem('wscp-saved-variables');
    if (savedVariables) {
      try {
        state.savedVariables = JSON.parse(savedVariables);
      } catch (e) {
        console.warn('Error al cargar variables guardadas:', e);
      }
    }

    renderCalc(true);

    // Event listeners globales para variables guardadas en cálculos
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('js-use-variable')) {
        const variableId = Number(e.target.dataset.varId || e.target.dataset.variableId);
        console.log('Variable guardada clickeada en cálculos:', variableId);
        if (variableId) {
          useVariable(variableId);
        }
      }
    });

    // Responsive handling - re-render tabs when window is resized
    let resizeTimeout;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        renderTabs();
      }, 250);
    });
  });

  // Sistema de instancias encapsuladas para multi-instancia
  window.WSCPApps = window.WSCPApps || {};

  // Factory para crear instancias encapsuladas
  function createWscpApp(element, config = {}) {
    const appId = element.id;
    
    // Estado encapsulado para esta instancia
    const instanceState = {
      // Información de la cotización
      quote: {
        name: 'Cotización Principal',
        version: 'v1.0',
        description: 'Versión inicial de la cotización',
        created_at: new Date().toISOString(),
        modified_at: new Date().toISOString()
      },

      // Modo público o admin
      isPublic: config.is_public || false,

      // Versiones de la cotización
      versions: [
        {
          id: 1,
          name: 'Cotización Principal',
          version: 'v1.0',
          description: 'Versión inicial de la cotización',
          created_at: new Date().toISOString(),
          is_active: true
        }
      ],

      // Cuatro categorías según tu modelo
      categories: ['direct', 'support', 'admin', 'other'],
      labels: {
        direct: 'Recursos directos',
        support: 'Recursos de apoyo',
        admin: 'Gastos administrativos',
        other: 'Otros cargos',
      },
      // Ítems por categoría
      items: {
        direct: [],
        support: [],
        admin: [],
        other: []
      },

      // Variables guardadas para reutilización
      savedVariables: [],

      // Parámetros globales
      params: {
        admin_pct: config.admin_pct || Number(WSCP?.defaults?.admin_pct || 0),
        util_pct: config.util_pct || Number(WSCP?.defaults?.util_pct || 0),
        periodicity: 'monthly',     // 'monthly' | 'yearly'
        tax_rate: config.tax_rate || Number(WSCP?.defaults?.tax_rate || 0),
        yearly_factor: config.yearly_factor || Number(WSCP?.defaults?.yearly_factor || 12),
        currency: config.currency || WSCP?.defaults?.currency || 'MXN',
      },
      // Condiciones comerciales con descuentos/recargos editables
      terms: [
        { id: 1, name: 'Precio de lista', multiplier: 1.00, discount: 0, type: 'list' },
        { id: 2, name: 'Pronto pago', multiplier: 0.95, discount: 5, type: 'discount' },
        { id: 3, name: 'Pago anticipado', multiplier: 0.85, discount: 15, type: 'discount' },
        { id: 4, name: 'Crédito a 30 días', multiplier: 1.05, discount: 5, type: 'extra' },
        { id: 5, name: 'Crédito a 60 días', multiplier: 1.10, discount: 10, type: 'extra' },
      ],
      selectedTermId: 1,

      client: {
        client_name: '', client_email: '', client_company: '', service_concept: '', valid_until: ''
      },

      // Estado de la interfaz
      currentTab: 'calc', // 'calc' | 'results'

      // Condiciones de pago
      paymentTerms: {
        selected: '',
        discount: 0
      }
    };

    // Demo: arranque con una fila
    instanceState.items.direct.push({ concept: 'Analista', units: 3, unit_cost: 15000 });

    // Agregar algunos cargos estándar en la categoría "Otros"
    instanceState.items.other.push(
      { concept: 'Gestión de Proyecto', units: 1, unit_cost: 500 },
      { concept: 'Documentación Técnica', units: 1, unit_cost: 250 },
      { concept: 'Soporte Post-Venta', units: 3, unit_cost: 150 }
    );

    // Cargar variables guardadas desde localStorage
    const savedVariables = localStorage.getItem('wscp-saved-variables');
    if (savedVariables) {
      try {
        instanceState.savedVariables = JSON.parse(savedVariables);
      } catch (e) {
        console.warn('Error al cargar variables guardadas:', e);
        instanceState.savedVariables = [];
      }
    }

    // Métodos encapsulados para esta instancia
    const instance = {
      // Getters
      getState: () => instanceState,
      getElement: () => element,
      
      // Métodos de cálculo
      compute: () => {
        if (instanceState.isPublic && WSCP?.restUrl) {
          return computePublic();
        }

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
        const totalWithTax = base + tax;

        // Calcular variantes con descuentos/recargos
        const variants = instanceState.terms.map(t => {
          let finalMultiplier = 1.00;
          let discountAmount = 0;
          let extraAmount = 0;

          if (t.type === 'discount') {
            finalMultiplier = 1 - (Number(t.discount) / 100);
            discountAmount = totalWithTax * (Number(t.discount) / 100);
          } else if (t.type === 'extra') {
            finalMultiplier = 1 + (Number(t.discount) / 100);
            extraAmount = totalWithTax * (Number(t.discount) / 100);
          }

          return {
            id: t.id,
            name: t.name,
            multiplier: finalMultiplier,
            discount: Number(t.discount),
            type: t.type,
            discountAmount: discountAmount,
            extraAmount: extraAmount,
            total: totalWithTax * finalMultiplier
          };
        });

        return {
          byCat,
          subtotal,
          admin,
          util,
          others: byCat.other || 0,
          base,
          tax,
          totalWithTax,
          variants
        };
      },

      // Métodos de gestión de items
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

      // Métodos de parámetros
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

      // Métodos de renderizado
      render: () => {
        renderCalcShortcode(appId, true);
      },

      compute: () => {
        // Cálculo local para la instancia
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

      updateTotals: () => {
        // Implementar actualización de totales
        const totals = instance.compute();
        // Actualizar UI con los totales
        instance.render();
      },

      updatePaymentPreview: () => {
        // Implementar actualización de vista previa de pago
        instance.updateTotals();
      },

      // Métodos de navegación
      goToTab: (tabName) => {
        instanceState.currentTab = tabName;
        const resultsTab = element.querySelector(`[data-tab="${tabName}"]`);
        if (resultsTab) {
          resultsTab.click();
        }
        instance.render();
      },

      // Métodos de exportación
      exportToExcel: () => {
        if (typeof window.exportToExcel === 'function') {
          // Temporalmente usar el estado global para la exportación
          const originalState = window.state;
          window.state = instanceState;
          window.exportToExcel();
          window.state = originalState;
        }
      },

      // Métodos de variables
      saveAsVariable: (category, itemIndex) => {
        if (typeof window.saveAsVariable === 'function') {
          const originalState = window.state;
          window.state = instanceState;
          window.saveAsVariable(category, itemIndex);
          window.state = originalState;
        }
      },

      useVariable: (variableId) => {
        if (typeof window.useVariable === 'function') {
          const originalState = window.state;
          window.state = instanceState;
          window.useVariable(variableId);
          window.state = originalState;
          instance.updateTotals();
        }
      }
    };

    return instance;
  }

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
      // Re-asignar event listeners para las pestañas
      const tabs = tabsContainer.querySelectorAll('.nav-tab');
      tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
          e.preventDefault();
          const tabName = tab.dataset.tab;
          instance.getState().currentTab = tabName;

          // Actualizar estado activo de las pestañas
          tabs.forEach(t => t.classList.remove('nav-tab-active'));
          tab.classList.add('nav-tab-active');

          // Renderizar contenido según la pestaña
          if (tabName === 'calc') {
            renderCalcShortcode(appId, true);
          } else if (tabName === 'results') {
            renderResultsShortcode(appId);
          } else if (tabName === 'variables') {
            renderVariablesShortcode(appId);
          } else if (tabName === 'history') {
            renderHistoryShortcode(appId);
          }
        });
      });
    }

    console.log('WS Cotizador Pro shortcode inicializado correctamente con instancia encapsulada');
  };

// Estilos CSS para el modal de variables
const modalStyles = document.createElement('style');
modalStyles.textContent = `
    .wscp-modal {
      position: fixed;
      z-index: 1000;
      left: 0;
      top: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0,0,0,0.5);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .wscp-modal-content {
      background-color: white;
      padding: 30px;
      border-radius: 12px;
      width: 90%;
      max-width: 500px;
      position: relative;
      box-shadow: 0 10px 30px rgba(0,0,0,0.3);
    }
    
    .wscp-modal-close {
      position: absolute;
      right: 20px;
      top: 20px;
      font-size: 24px;
      cursor: pointer;
      color: #666;
    }
    
    .wscp-modal-close:hover {
      color: #000;
    }
    
    .wscp-modal h2 {
      margin: 0 0 20px 0;
      color: #333;
      font-size: 24px;
    }
    
    .wscp-modal form {
      display: flex;
      flex-direction: column;
      gap: 15px;
    }
    
    .wscp-modal label {
      font-weight: 600;
      color: #555;
      margin-bottom: 5px;
    }
    
    .wscp-modal input,
    .wscp-modal select,
    .wscp-modal textarea {
      padding: 12px;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 14px;
      transition: border-color 0.2s ease;
    }
    
    .wscp-modal input:focus,
    .wscp-modal select:focus,
    .wscp-modal textarea:focus {
      outline: none;
      border-color: #007cba;
    }
    
    .wscp-modal button[type="submit"] {
      margin-top: 10px;
      padding: 12px 24px;
      background: linear-gradient(135deg, #007cba 0%, #005a87 100%);
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    
    .wscp-modal button[type="submit"]:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 124, 186, 0.3);
    }
  `;
document.head.appendChild(modalStyles);

// Funciones globales para shortcode (fuera del IIFE)
window.WSCPApps = window.WSCPApps || {};

// Función global para formatear moneda (fuera del IIFE)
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

// Función global para asignar event listeners (fuera del IIFE)
window.assignEventListenersShortcode = function(appId) {
  const app = document.getElementById(appId);
  if (!app) return;

  // Delegación de eventos robusta para clicks
  app.addEventListener('click', (e) => {
    const t = e.target.closest('[data-wscp-click]');
    if (!t) return;
    
    const action = t.dataset.wscpClick;
    const inst = window.WSCPApps && window.WSCPApps[appId];
    if (!inst) return;

    if (action === 'add') inst.addItem(t.dataset.category);
    if (action === 'remove') inst.removeItem(t.dataset.category, parseInt(t.dataset.itemIndex, 10));
    if (action === 'save-var') inst.saveAsVariable(t.dataset.category, parseInt(t.dataset.itemId, 10));
    if (action === 'use-variable') inst.useVariable(t.dataset.variableId);
    if (action === 'go-results') inst.goToTab('results');
    if (action === 'export-excel') inst.exportToExcel();
  });

  // Delegación de eventos para inputs
  app.addEventListener('input', (e) => {
    const inst = window.WSCPApps && window.WSCPApps[appId];
    if (!inst) return;

    if (e.target.matches('.js-concept, .js-units, .js-cost')) {
      inst.compute();
      inst.updateTotals();
    }
  });

  // Delegación de eventos para cambios
  app.addEventListener('change', (e) => {
    const inst = window.WSCPApps && window.WSCPApps[appId];
    if (!inst) return;

    if (e.target.matches('.js-currency')) inst.setParam('currency', e.target.value);
    if (e.target.matches('.js-admin-pct')) inst.setParam('admin_pct', parseFloat(e.target.value));
    if (e.target.matches('.js-util-pct')) inst.setParam('util_pct', parseFloat(e.target.value));
    if (e.target.matches('.js-tax-rate')) inst.setParam('tax_rate', parseFloat(e.target.value));
    if (e.target.matches('.js-yearly-factor')) inst.setParam('yearly_factor', parseInt(e.target.value, 10));
    if (e.target.matches('.js-payment-term')) inst.setPaymentTerm(e.target.value);
  });
};

// Función simplificada para crear instancias (fuera del IIFE)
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
      instance.render();
    },

    updatePaymentPreview: () => {
      instance.updateTotals();
    },

    goToTab: (tabName) => {
      instanceState.currentTab = tabName;
      const resultsTab = element.querySelector(`[data-tab="${tabName}"]`);
      if (resultsTab) {
        resultsTab.click();
      }
      instance.render();
    },

    exportToExcel: () => {
      console.log('Exportar a Excel - función no implementada');
    },

    saveAsVariable: (category, itemIndex) => {
      console.log('Guardar variable - función no implementada');
    },

    useVariable: (variableId) => {
      console.log('Usar variable - función no implementada');
    },

    render: () => {
      window.renderCalcShortcode(appId, true);
    }
  };

  return instance;
};

// Función global para renderizar cálculos (fuera del IIFE)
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

  contentArea.innerHTML = `
    <div class="wscp-calc">
      <div class="wscp-params">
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
      
      <div class="wscp-categories">
        <div class="wscp-category" data-category="direct">
          <h3>Recursos directos</h3>
          <table class="wscp-items-table">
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
                    <button class="wscp-btn wscp-btn-danger js-remove-item" data-idx="${idx}">Eliminar</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <button class="wscp-btn wscp-btn-primary js-add-item">+ Agregar Item</button>
        </div>
        
        <div class="wscp-category" data-category="support">
          <h3>Recursos de apoyo</h3>
          <table class="wscp-items-table">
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
                    <button class="wscp-btn wscp-btn-danger js-remove-item" data-idx="${idx}">Eliminar</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <button class="wscp-btn wscp-btn-primary js-add-item">+ Agregar Item</button>
        </div>
        
        <div class="wscp-category" data-category="admin">
          <h3>Gastos administrativos</h3>
          <table class="wscp-items-table">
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
                    <button class="wscp-btn wscp-btn-danger js-remove-item" data-idx="${idx}">Eliminar</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <button class="wscp-btn wscp-btn-primary js-add-item">+ Agregar Item</button>
        </div>
        
        <div class="wscp-category" data-category="other">
          <h3>Otros cargos</h3>
          <table class="wscp-items-table">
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
                    <button class="wscp-btn wscp-btn-danger js-remove-item" data-idx="${idx}">Eliminar</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <button class="wscp-btn wscp-btn-primary js-add-item">+ Agregar Item</button>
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
  `;
};

// Función global para inicializar desde shortcode (fuera del IIFE)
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

  console.log('WS Cotizador Pro inicializado correctamente');
};

})(); // Cerrar el IIFE

