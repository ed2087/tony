// =============================================
// CMS ENHANCED JAVASCRIPT - DASHBOARD SECTION
// =============================================

/**
 * Update dashboard statistics
 */
async function updateDashboardStats() {
    try {
        // Check if stats are displayed
        if (!document.querySelector('.stats')) return;
        
        console.log('Updating dashboard stats...');
        
        // Load pending comments count
        const pendingCommentsResponse = await makeApiRequest('/comments/pending');
        if (pendingCommentsResponse.success) {
            const pendingComments = pendingCommentsResponse.data;
            
            // Add to recent activity if there are pending comments
            if (pendingComments.length > 0) {
                const recentActivity = document.querySelector('.recent-activity');
                
                // Check if pending comments card already exists
                if (!document.querySelector('.recent-activity .pending-comments-card')) {
                    const pendingCard = document.createElement('div');
                    pendingCard.className = 'card pending-comments-card';
                    pendingCard.innerHTML = `
                        <h3>Comentarios Pendientes</h3>
                        <p>${pendingComments.length} comentarios necesitan aprobación</p>
                        <div class="card-actions">
                            <button class="primary" onclick="showSection('comments')">Ver Comentarios</button>
                        </div>
                    `;
                    
                    recentActivity.appendChild(pendingCard);
                }
            }
        }
    } catch (error) {
        console.error('Error updating dashboard:', error);
        showToast('Error al actualizar el dashboard', true);
    }
}