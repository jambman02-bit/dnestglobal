// --- My Properties Management ---
const myPropertiesManager = {
    selectedPropertyType: 'all',
    userProperties: [],

    fetchUserProperties: async function() {
        const propertiesListDiv = document.getElementById('propertiesList');
        const loadingProperties = document.getElementById('loadingProperties');
        const noProperties = document.getElementById('noProperties');
        const propertiesCount = document.getElementById('propertiesCount');

        if (!propertiesListDiv) {
            console.warn("propertiesList element not found.");
            return;
        }

        if (!currentUserState.id) {
            console.warn("User not logged in.");
            if (loadingProperties) loadingProperties.classList.add('hidden');
            if (noProperties) noProperties.classList.remove('hidden');
            return;
        }

        // Reset state
        propertiesListDiv.innerHTML = '';
        if (loadingProperties) loadingProperties.classList.remove('hidden');
        if (noProperties) noProperties.classList.add('hidden');

        try {
            console.log("Fetching user properties for:", currentUserState.id);
            
            // Fetch user's transactions to find purchased/rented properties
            const transactionsSnapshot = await db.ref('transactions')
                .orderByChild('userId')
                .equalTo(currentUserState.id)
                .once('value');

            const transactionsData = transactionsSnapshot.val();
            console.log("Transactions data:", transactionsData);

            if (loadingProperties) loadingProperties.classList.add('hidden');

            if (!transactionsData) {
                console.log("No transactions found for user");
                if (noProperties) noProperties.classList.remove('hidden');
                if (propertiesCount) propertiesCount.textContent = '0';
                return;
            }

            // Find property purchase/rent transactions
            const propertyTransactions = Object.entries(transactionsData)
                .map(([id, transaction]) => ({ id, ...transaction }))
                .filter(transaction => 
                    ['property_purchase', 'rent_payment', 'hotel_booking'].includes(transaction.type) && 
                    transaction.status === 'success'
                );

            console.log("Property transactions:", propertyTransactions);

            if (propertyTransactions.length === 0) {
                console.log("No property transactions found");
                if (noProperties) noProperties.classList.remove('hidden');
                if (propertiesCount) propertiesCount.textContent = '0';
                return;
            }

            // Fetch property details for each transaction
            const userProperties = [];
            for (const transaction of propertyTransactions) {
                if (transaction.propertyId) {
                    try {
                        const propertySnapshot = await db.ref(`properties/${transaction.propertyId}`).once('value');
                        const propertyData = propertySnapshot.val();
                        
                        if (propertyData) {
                            userProperties.push({
                                ...propertyData,
                                id: transaction.propertyId,
                                transactionType: transaction.type,
                                purchaseDate: transaction.timestamp,
                                transactionId: transaction.id
                            });
                        } else {
                            console.warn(`Property ${transaction.propertyId} not found`);
                        }
                    } catch (error) {
                        console.error(`Error fetching property ${transaction.propertyId}:`, error);
                    }
                }
            }

            console.log("User properties:", userProperties);
            this.userProperties = userProperties;
            this.displayUserProperties();

        } catch (error) {
            console.error("Error loading user properties:", error);
            if (loadingProperties) loadingProperties.classList.add('hidden');
            propertiesListDiv.innerHTML = '<div class="col-span-full text-center py-8 text-red-500"><p>Failed to load properties. Please try again.</p></div>';
        }
    },

    displayUserProperties: function() {
        const propertiesListDiv = document.getElementById('propertiesList');
        const noProperties = document.getElementById('noProperties');
        const propertiesCount = document.getElementById('propertiesCount');

        if (!propertiesListDiv) {
            console.error("propertiesList element not found");
            return;
        }

        // Filter properties based on selected type
        const filteredProperties = this.filterProperties();
        console.log("Filtered properties:", filteredProperties);

        // Update properties count
        if (propertiesCount) {
            propertiesCount.textContent = filteredProperties.length.toString();
        }

        if (filteredProperties.length === 0) {
            if (noProperties) noProperties.classList.remove('hidden');
            propertiesListDiv.innerHTML = '';
            return;
        }

        if (noProperties) noProperties.classList.add('hidden');

        // Create property cards
        const fragment = document.createDocumentFragment();
        filteredProperties.forEach(property => {
            const propertyCard = this.createPropertyCard(property);
            fragment.appendChild(propertyCard);
        });

        propertiesListDiv.innerHTML = '';
        propertiesListDiv.appendChild(fragment);
    },

    filterProperties: function() {
        return this.userProperties.filter(property => {
            if (this.selectedPropertyType === 'all') return true;
            
            switch(this.selectedPropertyType) {
                case 'owned':
                    return property.transactionType === 'property_purchase';
                case 'rented':
                    return property.transactionType === 'rent_payment';
                case 'booked':
                    return property.transactionType === 'hotel_booking';
                default:
                    return true;
            }
        });
    },

    createPropertyCard: function(property) {
        const propertyCard = document.createElement('div');
        propertyCard.className = 'property-card';
        
        const imageList = Object.values(property.images || {});
        const mainImage = imageList.length > 0 ? imageList[0] : 'https://via.placeholder.com/400x200?text=No+Image';
        
        // Determine property type and status
        let typeBadge = '';
        let statusBadge = '';
        let statusClass = 'property-status-badge';
        
        switch(property.transactionType) {
            case 'property_purchase':
                typeBadge = 'Owned';
                statusBadge = 'Purchased';
                break;
            case 'rent_payment':
                typeBadge = 'Rented';
                statusBadge = 'Rented';
                statusClass += ' rented-badge';
                break;
            case 'hotel_booking':
                typeBadge = 'Hotel';
                statusBadge = 'Booked';
                statusClass += ' booked-badge';
                break;
            default:
                typeBadge = 'Property';
                statusBadge = 'Acquired';
        }

        // Format purchase date
        const purchaseDate = property.purchaseDate ? 
            new Date(property.purchaseDate).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            }) : 'N/A';

        propertyCard.innerHTML = `
            <div class="property-image-container">
                <img src="${mainImage}" alt="${property.title}" class="property-image">
                <span class="property-type-badge">${typeBadge}</span>
                <span class="${statusClass}">${statusBadge}</span>
            </div>
            <div class="property-content">
                <h3 class="property-title">${property.title || 'Untitled Property'}</h3>
                <p class="property-description">${property.description || 'No description available.'}</p>
                
                <div class="property-meta">
                    <div class="property-location">
                        <i class="fas fa-map-marker-alt"></i>
                        ${property.location || 'Location not specified'}
                    </div>
                    <div class="property-date">
                        <i class="fas fa-calendar"></i>
                        ${purchaseDate}
                    </div>
                </div>
                
                <p class="property-price">${utils.formatCurrency(property.price || 0)}</p>
                
                ${property.bedrooms ? `<p class="text-sm text-gray-600"><i class="fas fa-bed mr-2"></i>${property.bedrooms} Bedrooms</p>` : ''}
                ${property.bathrooms ? `<p class="text-sm text-gray-600"><i class="fas fa-bath mr-2"></i>${property.bathrooms} Bathrooms</p>` : ''}
                
                <div class="property-actions">
                    <button class="action-btn view-details-btn" data-property-id="${property.id}">
                        <i class="fas fa-eye mr-1"></i>View Details
                    </button>
                    <button class="action-btn contact-agent-btn" data-property-id="${property.id}">
                        <i class="fas fa-phone mr-1"></i>Contact Support
                    </button>
                </div>
            </div>
        `;

        // Add event listeners
        const viewDetailsBtn = propertyCard.querySelector('.view-details-btn');
        const contactAgentBtn = propertyCard.querySelector('.contact-agent-btn');
        
        viewDetailsBtn.addEventListener('click', () => {
            this.showPropertyDetails(property);
        });
        
        contactAgentBtn.addEventListener('click', () => {
            this.contactSupport(property);
        });

        return propertyCard;
    },

    showPropertyDetails: async function(property) {
        const modal = document.getElementById('propertyDetailsModal');
        const content = document.getElementById('propertyDetailsContent');
        
        if (!modal || !content) {
            console.error("Modal elements not found");
            return;
        }

        // Fetch agent details if available
        let agentDetails = null;
        if (property.agentId) {
            try {
                const agentSnapshot = await db.ref(`agents/${property.agentId}`).once('value');
                agentDetails = agentSnapshot.val();
            } catch (error) {
                console.error("Error fetching agent details:", error);
            }
        }

        const imageList = Object.values(property.images || {});
        const purchaseDate = property.purchaseDate ? 
            new Date(property.purchaseDate).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            }) : 'N/A';

        let typeText = '';
        switch(property.transactionType) {
            case 'property_purchase':
                typeText = 'Property Purchase';
                break;
            case 'rent_payment':
                typeText = 'Rental Agreement';
                break;
            case 'hotel_booking':
                typeText = 'Hotel Booking';
                break;
            default:
                typeText = 'Property';
        }

        content.innerHTML = `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <h4 class="font-semibold text-gray-800 mb-2">Property Information</h4>
                    <div class="space-y-2">
                        <p><span class="font-medium">Title:</span> ${property.title || 'Untitled Property'}</p>
                        <p><span class="font-medium">Location:</span> ${property.location || 'Location not specified'}</p>
                        <p><span class="font-medium">Type:</span> ${typeText}</p>
                        <p><span class="font-medium">Purchase Date:</span> ${purchaseDate}</p>
                        <p><span class="font-medium">Amount Paid:</span> ${utils.formatCurrency(property.price || 0)}</p>
                        ${property.bedrooms ? `<p><span class="font-medium">Bedrooms:</span> ${property.bedrooms}</p>` : ''}
                        ${property.bathrooms ? `<p><span class="font-medium">Bathrooms:</span> ${property.bathrooms}</p>` : ''}
                    </div>
                </div>
                
                <div>
                    <h4 class="font-semibold text-gray-800 mb-2">Description</h4>
                    <p class="text-gray-600">${property.description || 'No description available.'}</p>
                </div>
            </div>
            
            ${imageList.length > 0 ? `
            <div>
                <h4 class="font-semibold text-gray-800 mb-2">Property Images</h4>
                <div class="grid grid-cols-2 gap-2">
                    ${imageList.slice(0, 4).map(img => `
                        <img src="${img}" alt="Property image" class="rounded-lg h-24 object-cover">
                    `).join('')}
                </div>
            </div>
            ` : ''}
            
            ${agentDetails ? `
            <div>
                <h4 class="font-semibold text-gray-800 mb-2">Agent Information</h4>
                <div class="flex items-center space-x-3">
                    <img src="${agentDetails.profileImageBase64 || 'https://via.placeholder.com/50'}" 
                         alt="Agent" class="w-12 h-12 rounded-full">
                    <div>
                        <p class="font-medium">${agentDetails.name || 'Agent'}</p>
                        <p class="text-sm text-gray-600">${agentDetails.phoneNumber || 'Contact number not available'}</p>
                    </div>
                </div>
            </div>
            ` : ''}
            
            <div class="pt-4 border-t border-gray-200">
                <p class="text-sm text-gray-500">
                    <i class="fas fa-info-circle mr-1"></i>
                    For any issues or inquiries about this property, please contact our support team.
                </p>
            </div>
        `;

        // Make sure modalManager is available
        if (typeof modalManager !== 'undefined') {
            modalManager.handleModal(modal, 'open');
        } else {
            // Fallback if modalManager is not available
            modal.style.display = 'flex';
            setTimeout(() => {
                modal.classList.remove('hidden');
            }, 10);
        }
    },

    contactSupport: function(property) {
        alert(`Contacting support for: ${property.title || 'Your Property'}\n\nOur support team will assist you with any questions about your property.`);
    },

    initPropertyTypeFilter: function() {
        const filterButtons = document.querySelectorAll('.property-type-btn');
        
        filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                // Remove active class from all buttons
                filterButtons.forEach(btn => btn.classList.remove('active'));
                
                // Add active class to clicked button
                button.classList.add('active');
                
                // Update selected property type
                this.selectedPropertyType = button.dataset.type;
                
                // Refresh properties display
                this.displayUserProperties();
            });
        });
    }
};

// Setup event listeners for property page
function setupPropertyEventListeners() {
    // Property details modal close
    const closePropertyDetailsModalButton = document.getElementById('closePropertyDetailsModalButton');
    const propertyDetailsModal = document.getElementById('propertyDetailsModal');
    
    if (closePropertyDetailsModalButton && propertyDetailsModal) {
        closePropertyDetailsModalButton.addEventListener('click', () => {
            if (typeof modalManager !== 'undefined') {
                modalManager.handleModal(propertyDetailsModal, 'close');
            } else {
                // Fallback if modalManager is not available
                propertyDetailsModal.classList.add('hidden');
                setTimeout(() => {
                    propertyDetailsModal.style.display = 'none';
                }, 300);
            }
        });
        
        propertyDetailsModal.addEventListener('click', (e) => {
            if (e.target === propertyDetailsModal) {
                if (typeof modalManager !== 'undefined') {
                    modalManager.handleModal(propertyDetailsModal, 'close');
                } else {
                    propertyDetailsModal.classList.add('hidden');
                    setTimeout(() => {
                        propertyDetailsModal.style.display = 'none';
                    }, 300);
                }
            }
        });
    }
}

// Initialize property page
function initializePropertyPage() {
    console.log("Initializing property page...");
    setupPropertyEventListeners();
    myPropertiesManager.initPropertyTypeFilter();
    
    // Wait for user authentication
    if (currentUserState.id) {
        myPropertiesManager.fetchUserProperties();
    } else {
        console.log("Waiting for user authentication...");
        // Try again after a short delay
        setTimeout(() => {
            if (currentUserState.id) {
                myPropertiesManager.fetchUserProperties();
            } else {
                console.error("User not authenticated");
            }
        }, 1000);
    }
}

// Make sure the page initializes when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log("DOM loaded, checking authentication...");
    
    // Check if user is already authenticated
    if (currentUserState && currentUserState.id) {
        initializePropertyPage();
    } else {
        // Wait for auth state change
        console.log("Waiting for auth state...");
        const checkAuth = setInterval(() => {
            if (currentUserState && currentUserState.id) {
                clearInterval(checkAuth);
                initializePropertyPage();
            }
        }, 500);
        
        // Timeout after 10 seconds
        setTimeout(() => {
            clearInterval(checkAuth);
            console.error("Authentication timeout");
        }, 10000);
    }
});