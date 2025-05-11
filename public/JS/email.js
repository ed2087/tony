// public/JS/email.js
document.addEventListener('DOMContentLoaded', () => {
    // Tab functionality
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Remove active class from all tabs
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            // Add active class to clicked tab
            tab.classList.add('active');
            
            // Show corresponding content
            const contentId = tab.id.replace('-tab', '-content');
            document.getElementById(contentId).classList.add('active');
        });
    });
    
    // Show toast notification
    function showToast(message, isError = false) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('show');
        
        if (isError) {
            toast.classList.add('error');
        } else {
            toast.classList.remove('error');
        }
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
    
    // Load users for single email
    function loadUsers() {
        fetch('/email/users')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    const select = document.getElementById('single-email-user');
                    select.innerHTML = '<option value="">Seleccionar usuario</option>';
                    
                    data.data.forEach(user => {
                        const option = document.createElement('option');
                        option.value = user._id;
                        option.textContent = `${user.firstName} ${user.lastName} (${user.email})`;
                        select.appendChild(option);
                    });
                }
            })
            .catch(error => {
                console.error('Error loading users:', error);
                showToast('Error al cargar usuarios', true);
            });
    }
    
    // Load and display templates
    function loadTemplates() {
        fetch('/email/templates')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    const templatesList = document.getElementById('templates-list');
                    templatesList.innerHTML = '';
                    
                    if (data.data.length === 0) {
                        templatesList.innerHTML = '<p>No hay plantillas disponibles.</p>';
                        return;
                    }
                    
                    data.data.forEach(template => {
                        const card = document.createElement('div');
                        card.className = 'card';
                        card.innerHTML = `
                            <h3>${template.name}</h3>
                            <div class="card-meta">
                                <span class="badge">${template.category}</span>
                                <small>Creado: ${new Date(template.createdAt).toLocaleDateString()}</small>
                            </div>
                            <p><strong>Asunto:</strong> ${template.subject}</p>
// public/JS/email.js (continued)
                            <div class="card-actions">
                                <button class="edit-template" data-id="${template._id}">Editar</button>
                                <button class="delete-template" data-id="${template._id}">Eliminar</button>
                            </div>
                        `;
                        templatesList.appendChild(card);
                    });
                    
                    // Add event listeners for template actions
                    document.querySelectorAll('.edit-template').forEach(button => {
                        button.addEventListener('click', (e) => {
                            const templateId = e.target.dataset.id;
                            editTemplate(templateId);
                        });
                    });
                    
                    document.querySelectorAll('.delete-template').forEach(button => {
                        button.addEventListener('click', (e) => {
                            const templateId = e.target.dataset.id;
                            deleteTemplate(templateId);
                        });
                    });
                }
            })
            .catch(error => {
                console.error('Error loading templates:', error);
                showToast('Error al cargar plantillas', true);
            });
    }
    
    // Load template for editing
    function editTemplate(id) {
        fetch(`/email/templates/${id}`)
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    const template = data.data;
                    
                    // Fill form fields
                    document.getElementById('template-form-title').textContent = 'Editar Plantilla';
                    document.getElementById('template-id').value = template._id;
                    document.getElementById('template-name').value = template.name;
                    document.getElementById('template-category').value = template.category;
                    document.getElementById('template-subject').value = template.subject;
                    document.getElementById('template-body').value = template.body;
                    
                    // Show form
                    document.getElementById('template-form-container').style.display = 'block';
                    
                    // Scroll to form
                    document.getElementById('template-form-container').scrollIntoView({ behavior: 'smooth' });
                }
            })
            .catch(error => {
                console.error('Error loading template:', error);
                showToast('Error al cargar la plantilla', true);
            });
    }
    
    // Delete template
    function deleteTemplate(id) {
        if (confirm('¿Está seguro de que desea eliminar esta plantilla?')) {
            fetch(`/email/templates/${id}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    showToast('Plantilla eliminada correctamente');
                    loadTemplates();
                } else {
                    showToast('Error al eliminar la plantilla', true);
                }
            })
            .catch(error => {
                console.error('Error deleting template:', error);
                showToast('Error al eliminar la plantilla', true);
            });
        }
    }
    
    // Template form events
    document.getElementById('new-template-btn').addEventListener('click', () => {
        // Reset form
        document.getElementById('template-form').reset();
        document.getElementById('template-form-title').textContent = 'Nueva Plantilla';
        document.getElementById('template-id').value = '';
        
        // Show form
        document.getElementById('template-form-container').style.display = 'block';
        
        // Scroll to form
        document.getElementById('template-form-container').scrollIntoView({ behavior: 'smooth' });
    });
    
    document.getElementById('cancel-template-btn').addEventListener('click', () => {
        document.getElementById('template-form-container').style.display = 'none';
    });
    
    document.getElementById('template-form').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const templateId = document.getElementById('template-id').value;
        const templateData = {
            name: document.getElementById('template-name').value,
            category: document.getElementById('template-category').value,
            subject: document.getElementById('template-subject').value,
            body: document.getElementById('template-body').value
        };
        
        const method = templateId ? 'PUT' : 'POST';
        const url = templateId ? `/email/templates/${templateId}` : '/email/templates';
        
        fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(templateData)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showToast(`Plantilla ${templateId ? 'actualizada' : 'creada'} correctamente`);
                document.getElementById('template-form-container').style.display = 'none';
                loadTemplates();
            } else {
                showToast(`Error al ${templateId ? 'actualizar' : 'crear'} la plantilla`, true);
            }
        })
        .catch(error => {
            console.error('Error saving template:', error);
            showToast(`Error al ${templateId ? 'actualizar' : 'crear'} la plantilla`, true);
        });
    });
    
    // Load template content when selecting a template
    document.getElementById('mass-email-template').addEventListener('change', (e) => {
        const templateId = e.target.value;
        if (templateId) {
            loadTemplateContent(templateId, 'mass');
        } else {
            document.getElementById('mass-email-subject').value = '';
            document.getElementById('mass-email-body').value = '';
        }
    });
    
    document.getElementById('single-email-template').addEventListener('change', (e) => {
        const templateId = e.target.value;
        if (templateId) {
            loadTemplateContent(templateId, 'single');
        } else {
            document.getElementById('single-email-subject').value = '';
            document.getElementById('single-email-body').value = '';
        }
    });
    
    function loadTemplateContent(templateId, formType) {
        fetch(`/email/templates/${templateId}`)
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    const template = data.data;
                    
                    if (formType === 'mass') {
                        document.getElementById('mass-email-subject').value = template.subject;
                        document.getElementById('mass-email-body').value = template.body;
                    } else {
                        document.getElementById('single-email-subject').value = template.subject;
                        document.getElementById('single-email-body').value = template.body;
                    }
                }
            })
            .catch(error => {
                console.error('Error loading template content:', error);
                showToast('Error al cargar la plantilla', true);
            });
    }
    
    // Send mass email
    document.getElementById('mass-email-form').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const emailData = {
            filter: document.querySelector('input[name="filter"]:checked').value,
            subject: document.getElementById('mass-email-subject').value,
            body: document.getElementById('mass-email-body').value,
            templateId: document.getElementById('mass-email-template').value || null,
            personalize: document.getElementById('personalize').checked
        };
        
        if (confirm(`¿Está seguro de que desea enviar este correo masivo a todos los usuarios con el filtro "${emailData.filter}"?`)) {
            fetch('/email/send/mass', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(emailData)
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    showToast(data.message || 'Correo masivo enviado correctamente');
                    // Reload logs tab
                    loadEmailLogs();
                } else {
                    showToast(data.message || 'Error al enviar el correo masivo', true);
                }
            })
            .catch(error => {
                console.error('Error sending mass email:', error);
                showToast('Error al enviar el correo masivo', true);
            });
        }
    });
    
    // Send single email
    document.getElementById('single-email-form').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const emailData = {
            userId: document.getElementById('single-email-user').value,
            subject: document.getElementById('single-email-subject').value,
            body: document.getElementById('single-email-body').value,
            templateId: document.getElementById('single-email-template').value || null
        };
        
        fetch('/email/send/single', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(emailData)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showToast('Correo enviado correctamente');
                // Clear form
                document.getElementById('single-email-form').reset();
                // Reload logs tab
                loadEmailLogs();
            } else {
                showToast(data.message || 'Error al enviar el correo', true);
            }
        })
        .catch(error => {
            console.error('Error sending email:', error);
            showToast('Error al enviar el correo', true);
        });
    });
    
    // Load email logs
    function loadEmailLogs() {
        fetch('/email/logs')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    const logsList = document.getElementById('logs-list');
                    logsList.innerHTML = '';
                    
                    if (data.data.length === 0) {
                        logsList.innerHTML = '<p>No hay registros de correos enviados.</p>';
                        return;
                    }
                    
                    data.data.forEach(log => {
                        const logItem = document.createElement('div');
                        logItem.className = 'log-item';
                        logItem.innerHTML = `
                            <div class="log-header">
                                <h4>${log.subject}</h4>
                                <span class="log-date">${new Date(log.sentAt).toLocaleString()}</span>
                            </div>
                            <div class="log-details">
                                <div class="log-recipients">
                                    <strong>Destinatarios:</strong> ${log.recipientCount} 
                                    ${log.recipientCount <= 3 ? `(${log.recipients.join(', ')})` : ''}
                                </div>
                                <div class="log-status">
                                    <strong>Estado:</strong> 
                                    <span class="status-${log.status}">
                                        ${log.status === 'sent' ? 'Enviado' : 
                                           log.status === 'partial' ? 'Envío parcial' : 
                                           log.status === 'failed' ? 'Fallido' : 'En cola'}
                                    </span>
                                </div>
                            </div>
                        `;
                        logsList.appendChild(logItem);
                    });
                }
            })
            .catch(error => {
                console.error('Error loading email logs:', error);
                showToast('Error al cargar el historial de correos', true);
            });
    }
    
    // Initial loading
    loadUsers();
    loadTemplates();
    
    // Set active section based on URL hash
    if (location.hash) {
        const sectionId = location.hash.substring(1);
        document.querySelector(`[data-section="${sectionId}"]`)?.click();
    }
});