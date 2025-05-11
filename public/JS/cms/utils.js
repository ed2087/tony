// =============================================
// CMS ENHANCED JAVASCRIPT - UTILITY FUNCTIONS
// =============================================

/**
 * Show toast notification
 * @param {string} message - Message to display
 * @param {boolean} isError - Whether to show as error
 */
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
    }, 5000); // Extended display time for better readability
}

/**
 * Create confirmation dialog
 * @param {string} message - Message to display
 * @param {function} onConfirm - Function to call on confirm
 * @param {function} onCancel - Function to call on cancel
 */
function confirmAction(message, onConfirm, onCancel = null) {
    // Create custom confirmation dialog for better accessibility
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.background = 'rgba(0,0,0,0.5)';
    overlay.style.zIndex = '1000';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    
    const dialog = document.createElement('div');
    dialog.style.background = 'white';
    dialog.style.padding = '2rem';
    dialog.style.borderRadius = '8px';
    dialog.style.maxWidth = '500px';
    dialog.style.width = '90%';
    dialog.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
    
    const title = document.createElement('h3');
    title.textContent = 'Confirmar Acción';
    title.style.marginTop = '0';
    
    const text = document.createElement('p');
    text.textContent = message;
    text.style.fontSize = '1.1rem';
    
    const buttons = document.createElement('div');
    buttons.style.display = 'flex';
    buttons.style.justifyContent = 'flex-end';
    buttons.style.gap = '1rem';
    buttons.style.marginTop = '1.5rem';
    
    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancelar';
    cancelBtn.className = 'secondary';
    cancelBtn.style.padding = '0.75rem 1.5rem';
    
    const confirmBtn = document.createElement('button');
    confirmBtn.textContent = 'Confirmar';
    confirmBtn.className = 'danger';
    confirmBtn.style.padding = '0.75rem 1.5rem';
    
    buttons.appendChild(cancelBtn);
    buttons.appendChild(confirmBtn);
    
    dialog.appendChild(title);
    dialog.appendChild(text);
    dialog.appendChild(buttons);
    
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    
    confirmBtn.focus();
    
    cancelBtn.addEventListener('click', () => {
        document.body.removeChild(overlay);
        if (onCancel) onCancel();
    });
    
    confirmBtn.addEventListener('click', () => {
        document.body.removeChild(overlay);
        onConfirm();
    });
    
    // Close on Escape key
    document.addEventListener('keydown', function escapeHandler(e) {
        if (e.key === 'Escape') {
            document.body.removeChild(overlay);
            if (onCancel) onCancel();
            document.removeEventListener('keydown', escapeHandler);
        }
    });
}

/**
 * Format date to readable string
 * @param {string|Date} date - Date to format
 * @returns {string} Formatted date
 */
function formatDate(date) {
    if (!date) return 'N/A';
    
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'Fecha inválida';
    
    return d.toLocaleDateString('es-ES', {
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}