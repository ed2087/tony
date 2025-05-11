// =============================================
// CMS ENHANCED JAVASCRIPT - API FUNCTIONS
// =============================================

/**
 * Improved API request with better error handling
 * @param {string} url - Endpoint URL
 * @param {string} method - HTTP method
 * @param {object} data - Request data
 * @returns {Promise<object>} API response
 */
async function makeApiRequest(url, method = 'GET', data = null) {
    try {
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include' // Include cookies for auth
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        // Show loading indicator
        document.querySelectorAll('.loading').forEach(el => {
            el.style.display = 'block';
        });

        // Add timestamp to GET requests to prevent caching
        const requestUrl = method === 'GET' 
            ? `${url}${url.includes('?') ? '&' : '?'}_t=${Date.now()}` 
            : url;

        console.log(`Making ${method} request to ${requestUrl}`);
        const response = await fetch(requestUrl, options);
        
        // Hide loading indicator
        document.querySelectorAll('.loading').forEach(el => {
            el.style.display = 'none';
        });
        
        const responseData = await response.json();
        
        if (!response.ok) {
            console.error('Server responded with error:', responseData);
            throw new Error(responseData.message || `Error: ${response.status} ${response.statusText}`);
        }

        return responseData;
    } catch (error) {
        console.error('API request failed:', error);
        
        // Hide loading indicator
        document.querySelectorAll('.loading').forEach(el => {
            el.style.display = 'none';
        });
        
        // Show error toast
        if (typeof showToast === 'function') {
            showToast(error.message || 'Error en la solicitud', true);
        }
        
        throw error;
    }
}