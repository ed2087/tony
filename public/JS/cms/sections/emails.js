// =============================================
// CMS ENHANCED JAVASCRIPT - EMAILS SECTION
// =============================================

/**
 * Load and display email templates
 */
async function loadTemplates() {
    try {
        const templatesContainer = document.getElementById('templates-list');
        const massTemplateSelect = document.getElementById('mass-email-template');
        const singleTemplateSelect = document.getElementById('single-email-template');

        if (!templatesContainer && !massTemplateSelect && !singleTemplateSelect) {
            return;
        }

        if (templatesContainer) {
            templatesContainer.innerHTML = '<div class="loading">Cargando plantillas...</div>';
        }

        const response = await makeApiRequest('/email/templates');
        const templates = response.data;

        // Update templates list
        if (templatesContainer) {
            templatesContainer.innerHTML = '';
            
            if (!templates || templates.length === 0) {
                templatesContainer.innerHTML = '<p class="no-data">No hay plantillas disponibles.</p>';
            } else {
                templates.forEach(template => {
                    const templateCard = document.createElement('div');
                    templateCard.className = 'card template-card';
                    templateCard.dataset.id = template._id;
                    
                    templateCard.innerHTML = `
                        <div class="card-header">
                            <h3>${template.name}</h3>
                            <span class="badge">${template.category}</span>
                        </div>
                        <div class="template-content">
                            <p><strong>Asunto:</strong> ${template.subject}</p>
                            <p><strong>Variables:</strong> ${template.variables.join(', ') || 'Ninguna'}</p>
                        </div>
                        <div class="card-meta">
                            <small>Creado: ${formatDate(template.createdAt)}</small>
                        </div>
                        <div class="card-actions">
                            <button class="primary edit-template" data-id="${template._id}">Editar</button>
                            <button class="danger delete-template" data-id="${template._id}">Eliminar</button>
                        </div>
                    `;
                    
                    templatesContainer.appendChild(templateCard);
                });
                
                // Add event listeners
                document.querySelectorAll('.edit-template').forEach(button => {
                    button.addEventListener('click', () => {
                        editTemplate(button.dataset.id);
                    });
                });
                
                document.querySelectorAll('.delete-template').forEach(button => {
                    button.addEventListener('click', () => {
                        deleteTemplate(button.dataset.id);
                    });
                });
            }
        }

        // Update template selects
        [massTemplateSelect, singleTemplateSelect].forEach(select => {
            if (select) {
                // Save current value
                const currentValue = select.value;
                
                // Clear options except first
                select.innerHTML = '<option value="">Seleccionar plantilla</option>';
                
                // Add template options
                if (templates && templates.length > 0) {
                    templates.forEach(template => {
                        const option = document.createElement('option');
                        option.value = template._id;
                        option.textContent = template.name;
                        select.appendChild(option);
                    });
                    
                    // Restore selected value if it still exists
                    if (currentValue) {
                        select.value = currentValue;
                    }
                }
            }
        });
    } catch (error) {
        console.error('Error loading templates:', error);

        if (document.getElementById('templates-list')) {
            document.getElementById('templates-list').innerHTML = '<p class="error">Error al cargar las plantillas.</p>';
        }

        showToast('Error al cargar las plantillas', true);
    }
}

/**
 * Load email logs
 */
async function loadEmailLogs() {
    try {
        const logsContainer = document.getElementById('logs-list');
        if (!logsContainer) return;

        logsContainer.innerHTML = '<div class="loading">Cargando historial...</div>';

        const response = await makeApiRequest('/email/logs');
        const logs = response.data;

        logsContainer.innerHTML = '';

        if (!logs || logs.length === 0) {
            logsContainer.innerHTML = '<p class="no-data">No hay registros de correos enviados.</p>';
            return;
        }

        logs.forEach(log => {
            const logItem = document.createElement('div');
            logItem.className = 'log-item';
            
            let statusText = 'Desconocido';
            let statusClass = '';
            
            switch (log.status) {
                case 'sent':
                    statusText = 'Enviado';
                    statusClass = 'status-sent';
                    break;
                case 'failed':
                    statusText = 'Fallido';
                    statusClass = 'status-failed';
                    break;
                case 'partial':
                    statusText = 'Envío parcial';
                    statusClass = 'status-partial';
                    break;
                case 'queued':
                    statusText = 'En cola';
                    statusClass = 'status-queued';
                    break;
            }
            
            logItem.innerHTML = `
                <div class="log-header">
                    <h4>${log.subject}</h4>
                    <span class="log-date">${formatDate(log.sentAt)}</span>
                </div>
                <div class="log-details">
                    <div class="log-recipients">
                        <strong>Destinatarios:</strong> ${log.recipientCount} 
                        ${log.recipientCount <= 3 ? `(${log.recipients.join(', ')})` : ''}
                    </div>
                    <div class="log-status">
                        <strong>Estado:</strong> 
                        <span class="${statusClass}">${statusText}</span>
                    </div>
                    ${log.template ? '<div class="log-template"><strong>Plantilla:</strong> Sí</div>' : ''}
                </div>
            `;
            
            logsContainer.appendChild(logItem);
        });
    } catch (error) {
        console.error('Error loading email logs:', error);
        document.getElementById('logs-list').innerHTML = '<p class="error">Error al cargar el historial de correos.</p>';
    }
}

/**
 * Handle email template form submission
 * @param {Event} e - Form submit event
 */
async function handleTemplateSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;

    try {
        submitBtn.textContent = 'Guardando...';
        submitBtn.disabled = true;

        const templateId = document.getElementById('template-id').value;
        const name = document.getElementById('template-name').value;
        const category = document.getElementById('template-category').value;
        const subject = document.getElementById('template-subject').value;
        const body = document.getElementById('template-body').value;

        // Extract variables from body
        const variableRegex = /{([^{}]+)}/g;
        const variables = [];
        let match;
        while ((match = variableRegex.exec(body)) !== null) {
            if (!variables.includes(match[1])) {
                variables.push(match[1]);
            }
        }

        const templateData = {
            name,
            category,
            subject,
            body,
            variables
        };

        let response;
        if (templateId) {
            response = await makeApiRequest(`/email/templates/${templateId}`, 'PUT', templateData);
        } else {
            response = await makeApiRequest('/email/templates', 'POST', templateData);
        }

        if (response.success) {
            // Hide and reset form
            document.getElementById('template-form-container').style.display = 'none';
            form.reset();
            document.getElementById('template-id').value = '';

            // Clear EasyMDE editor
            if (window.editors && window.editors['template-body']) {
                window.editors['template-body'].value('');
            }

            showToast(templateId ? 'Plantilla actualizada correctamente' : 'Plantilla creada correctamente');
            loadTemplates();
            hasUnsavedChanges = false;
        } else {
            throw new Error(response.message || 'Error en la operación');
        }
    } catch (error) {
        console.error('Error:', error);
        showToast(error.message || 'Error al guardar la plantilla', true);
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}


/**
 * Edit email template
 * @param {string} id - Template ID
 */
async function editTemplate(id) {
    try {
        const response = await makeApiRequest(`/email/templates/${id}`);
        const template = response.data;

        if (template) {
            // Fill form fields
            document.getElementById('template-form-title').textContent = 'Editar Plantilla';
            document.getElementById('template-id').value = template._id;
            document.getElementById('template-name').value = template.name;
            document.getElementById('template-category').value = template.category;
            document.getElementById('template-subject').value = template.subject;
            if (window.editors && window.editors['template-body']) {
            window.editors['template-body'].value(template.body);
            } else {
            document.getElementById('template-body').value = template.body;
            }

            
            // Show form
            document.getElementById('template-form-container').style.display = 'block';
            
            // Scroll to form
            document.getElementById('template-form-container').scrollIntoView({ behavior: 'smooth' });
        }
    } catch (error) {
        console.error('Error loading template:', error);
        showToast('Error al cargar la plantilla', true);
    }
}

/**
 * Delete email template
 * @param {string} id - Template ID
 */
async function deleteTemplate(id) {
    confirmAction('¿Está seguro de que desea eliminar esta plantilla?', async () => {
        try {
            const response = await makeApiRequest(`/email/templates/${id}`, 'DELETE');
            
            if (response.success) {
                showToast('Plantilla eliminada correctamente');
                loadTemplates();
            } else {
                throw new Error(response.message || 'Error al eliminar la plantilla');
            }
        } catch (error) {
            console.error('Error deleting template:', error);
            showToast(error.message || 'Error al eliminar la plantilla', true);
        }
    });
}

/**
 * Handle mass email form submission
 * @param {Event} e - Form submit event
 */
async function handleMassEmailSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;

    try {
        // Confirm before sending
        confirmAction('¿Está seguro de que desea enviar este correo masivo?', async () => {
            try {
                submitBtn.textContent = 'Enviando...';
                submitBtn.disabled = true;
                
                const filter = document.querySelector('input[name="filter"]:checked').value;
                const templateId = document.getElementById('mass-email-template').value;
                const subject = document.getElementById('mass-email-subject').value;
                const body = document.getElementById('mass-email-body').value;
                const personalize = document.getElementById('personalize').checked;
                
                const emailData = {
                    filter,
                    subject,
                    body,
                    templateId: templateId || null,
                    personalize
                };
                
                const response = await makeApiRequest('/email/send/mass', 'POST', emailData);
                
                if (response.success) {
                    // Show success message
                    showToast(response.message || 'Correo masivo enviado correctamente');
                    
                    // Reset form for safety
                    form.reset();
                    
                    // Reload email logs
                    loadEmailLogs();
                    
                    // Reset unsaved changes flag
                    hasUnsavedChanges = false;
                } else {
                    throw new Error(response.message || 'Error al enviar el correo masivo');
                }
            } catch (error) {
                console.error('Error:', error);
                showToast(error.message || 'Error al enviar el correo masivo', true);
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    } catch (error) {
        console.error('Error:', error);
        showToast(error.message || 'Error al procesar la solicitud', true);
    }
}

/**
 * Handle single email form submission
 * @param {Event} e - Form submit event
 */
async function handleSingleEmailSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;

    try {
        submitBtn.textContent = 'Enviando...';
        submitBtn.disabled = true;

        const userId = document.getElementById('single-email-user').value;
        const templateId = document.getElementById('single-email-template').value;
        const subject = document.getElementById('single-email-subject').value;
        const body = document.getElementById('single-email-body').value;

        const emailData = {
            userId,
            subject,
            body,
            templateId: templateId || null
        };

        const response = await makeApiRequest('/email/send/single', 'POST', emailData);

        if (response.success) {
            // Show success message
            showToast('Correo enviado correctamente');
            
            // Reset form
            form.reset();
            
            // Reload email logs
            loadEmailLogs();
            
            // Reset unsaved changes flag
            hasUnsavedChanges = false;
        } else {
            throw new Error(response.message || 'Error al enviar el correo');
        }
    } catch (error) {
        console.error('Error:', error);
        showToast(error.message || 'Error al enviar el correo', true);
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

/**
 * Load template content when selecting a template
 * @param {string} templateId - Template ID
 * @param {string} type - Email type (mass or single)
 */
async function loadTemplateContent(templateId, type) {
    try {
        if (!templateId) return;

        const response = await makeApiRequest(`/email/templates/${templateId}`);
        const template = response.data;

        if (template) {
            if (type === 'mass') {
                document.getElementById('mass-email-subject').value = template.subject;
                document.getElementById('mass-email-body').value = template.body;
            } else {
                document.getElementById('single-email-subject').value = template.subject;
                document.getElementById('single-email-body').value = template.body;
            }
        }
    } catch (error) {
        console.error('Error loading template content:', error);
        showToast('Error al cargar el contenido de la plantilla', true);
    }
}