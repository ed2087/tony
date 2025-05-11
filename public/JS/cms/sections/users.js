// =============================================
// CMS ENHANCED JAVASCRIPT - USERS SECTION
// =============================================

/**
 * Load users for user management or select fields
 * @param {string} selectId - Optional ID of select to populate
 */
const loadedSelects = window._loadedUserSelects || (window._loadedUserSelects = new Set());
const loadingSelects = window._loadingUserSelects || (window._loadingUserSelects = new Set());

async function loadUsers(selectId = null) {
    try {
        // If selectId is provided, only populate that select
        if (selectId) {
            // Don't proceed if already loading or loaded
            if (loadedSelects.has(selectId) || loadingSelects.has(selectId)) {
                console.log(`⚠️ Skipping duplicate call to loadUsers for ${selectId}`);
                return;
            }

            loadingSelects.add(selectId); // Mark as loading

            const select = document.getElementById(selectId);
            if (!select) return;

            select.innerHTML = '<option value="">Seleccionar usuario</option>';

            const response = await makeApiRequest('/admin/users');
            const users = response.data;

            if (users && users.length > 0) {
                users.forEach(user => {
                    const option = document.createElement('option');
                    option.value = user._id;
                    option.textContent = `${user.firstName} ${user.lastName} (${user.email})`;
                    select.appendChild(option);
                });
            }

            loadedSelects.add(selectId);      // Mark as done
            loadingSelects.delete(selectId);  // Remove from in-progress
            console.log(`✅ Loaded and cached: ${selectId}`);
            return;
        }


        // Otherwise, load for user management tabs
        const allUsersContainer = document.getElementById('all-users-list');
        const activeUsersContainer = document.getElementById('active-users-list');
        const inactiveUsersContainer = document.getElementById('inactive-users-list');
        const newUsersContainer = document.getElementById('new-users-list');

        if (!allUsersContainer) return;

        // Show loading indicators
        [allUsersContainer, activeUsersContainer, inactiveUsersContainer, newUsersContainer].forEach(container => {
            if (container) {
                container.innerHTML = '<div class="loading">Cargando usuarios...</div>';
            }
        });

        const response = await makeApiRequest('/admin/users');
        const users = response.data;

        // Clear containers
        [allUsersContainer, activeUsersContainer, inactiveUsersContainer, newUsersContainer].forEach(container => {
            if (container) {
                container.innerHTML = '';
            }
        });

        if (!users || users.length === 0) {
            allUsersContainer.innerHTML = '<p class="no-data">No hay usuarios registrados.</p>';

            if (activeUsersContainer) activeUsersContainer.innerHTML = '<p class="no-data">No hay usuarios activos.</p>';
            if (inactiveUsersContainer) inactiveUsersContainer.innerHTML = '<p class="no-data">No hay usuarios inactivos.</p>';
            if (newUsersContainer) newUsersContainer.innerHTML = '<p class="no-data">No hay usuarios nuevos.</p>';

            return;
        }

        // Group users by status
        const activeUsers = users.filter(user => user.isActive);
        const inactiveUsers = users.filter(user => !user.isActive);

        // Get new users (registered in the last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const newUsers = users.filter(user => new Date(user.createdAt) >= thirtyDaysAgo);

        // Create user rows
        users.forEach(user => {
            const userRow = createUserRow(user);
            allUsersContainer.appendChild(userRow.cloneNode(true));

            if (user.isActive && activeUsersContainer) {
                activeUsersContainer.appendChild(userRow.cloneNode(true));
            } else if (!user.isActive && inactiveUsersContainer) {
                inactiveUsersContainer.appendChild(userRow.cloneNode(true));
            }

            if (new Date(user.createdAt) >= thirtyDaysAgo && newUsersContainer) {
                newUsersContainer.appendChild(userRow.cloneNode(true));
            }
        });

        // Check if containers are empty
        if (activeUsers.length === 0 && activeUsersContainer) {
            activeUsersContainer.innerHTML = '<p class="no-data">No hay usuarios activos.</p>';
        }

        if (inactiveUsers.length === 0 && inactiveUsersContainer) {
            inactiveUsersContainer.innerHTML = '<p class="no-data">No hay usuarios inactivos.</p>';
        }

        if (newUsers.length === 0 && newUsersContainer) {
            newUsersContainer.innerHTML = '<p class="no-data">No hay usuarios nuevos.</p>';
        }

        // Add event listeners
        document.querySelectorAll('.toggle-user-status').forEach(button => {
            button.addEventListener('click', () => {
                toggleUserStatus(button.dataset.id);
            });
        });

        document.querySelectorAll('.delete-user').forEach(button => {
            button.addEventListener('click', () => {
                deleteUser(button.dataset.id);
            });
        });

        document.querySelectorAll('.user-role-select').forEach(select => {
            select.addEventListener('change', () => {
                updateUserRole(select.dataset.id, select.value);
            });
        });
    } catch (error) {
        console.error('Error loading users:', error);

        if (document.getElementById('all-users-list')) {
            document.getElementById('all-users-list').innerHTML = '<p class="error">Error al cargar los usuarios.</p>';
        }
    }
}


/**
 * Create user row
 * @param {object} user - User data
 * @returns {HTMLElement} User row element
 */
function createUserRow(user) {
    const row = document.createElement('div');
    row.className = 'user-row';
    row.dataset.id = user._id;

    // Format creation date
    const createdDate = formatDate(user.createdAt);

    // Determine if user is a member
    const isMember = user.isMember === 'yes' ? 'Sí' : 'No';

    row.innerHTML = `
    <div class="user-info">
        <strong>${user.firstName} ${user.lastName}</strong>
        <div class="user-email">${user.email}</div>
        <div class="user-details">
            <span>${user.church} | Miembro: ${isMember}</span>
            <span>Creado: ${createdDate}</span>
        </div>
    </div>
    <div class="user-role">
        <select class="user-role-select" data-id="${user._id}">
            <option value="user" ${user.role === 'user' ? 'selected' : ''}>Usuario</option>
            <option value="moderator" ${user.role === 'moderator' ? 'selected' : ''}>Moderador</option>
            <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Administrador</option>
        </select>
    </div>
    <div class="user-status">
        <span class="status-badge ${user.isActive ? '' : 'inactive'}">
            ${user.isActive ? 'Activo' : 'Inactivo'}
        </span>
    </div>
    <div class="user-actions">
        <button class="toggle-user-status ${user.isActive ? 'danger' : 'success'}" data-id="${user._id}">
            ${user.isActive ? 'Desactivar' : 'Activar'}
        </button>
        <button class="danger delete-user" data-id="${user._id}">Eliminar</button>
    </div>
    `;

    return row;
}

/**
 * Toggle user status
 * @param {string} id - User ID
 */
async function toggleUserStatus(id) {
    try {
        const response = await makeApiRequest(`/admin/users/${id}/status`, 'PUT');

        if (response.success) {
            showToast(`Usuario ${response.data.status === 'active' ? 'activado' : 'desactivado'} correctamente`);
            loadUsers();
            updateDashboardStats();
        } else {
            throw new Error(response.message || 'Error al cambiar estado del usuario');
        }
    } catch (error) {
        console.error('Error toggling user status:', error);
        showToast(error.message || 'Error al cambiar estado del usuario', true);
    }
}

/**
 * Update user role
 * @param {string} id - User ID
 * @param {string} role - New role
 */
async function updateUserRole(id, role) {
    try {
        const response = await makeApiRequest(`/admin/users/${id}`, 'PUT', { role });

        if (response.success) {
            showToast(`Rol actualizado a ${role}`);
        } else {
            throw new Error(response.message || 'Error al actualizar el rol');
            
            // Reload to reset select
            loadUsers();
        }
    } catch (error) {
        console.error('Error updating user role:', error);
        showToast(error.message || 'Error al actualizar el rol', true);

        // Reload to reset select
        loadUsers();
    }
}

/**
 * Delete user
 * @param {string} id - User ID
 */
async function deleteUser(id) {
    confirmAction('¿Está seguro de que desea eliminar este usuario? Esta acción no se puede deshacer.', async () => {
        try {
            const response = await makeApiRequest(`/admin/users/${id}`, 'DELETE');
            
            if (response.success) {
                showToast('Usuario eliminado correctamente');
                loadUsers();
                updateDashboardStats();
            } else {
                throw new Error(response.message || 'Error al eliminar el usuario');
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            showToast(error.message || 'Error al eliminar el usuario', true);
        }
    });
}