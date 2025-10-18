// --- Property Management ---
const propertyManager = {
    currentPropertyForInspection: null,
    currentPropertyDetails: null,
    INSPECTION_FEE: 3000,
    currentFilters: {
        type: 'all',
        status: 'available',
        location: '',
        price: 0,
        searchTerm: ''
    },
    selectedPropertyType: 'all',

    fetchAndDisplayProperties: async function() {
        const propertiesListDiv = document.getElementById('propertiesList');
        const loadingProperties = document.getElementById('loadingProperties');
        const noProperties = document.getElementById('noProperties');
        const propertiesCount = document.getElementById('propertiesCount');

        if (!propertiesListDiv) return;

        // Reset state
        propertiesListDiv.innerHTML = '';
        if (loadingProperties) loadingProperties.classList.remove('hidden');
        if (noProperties) noProperties.classList.add('hidden');

        try {
            const snapshot = await db.ref('properties').once('value');
            const propertiesData = snapshot.val();

            if (loadingProperties) loadingProperties.classList.add('hidden');

            if (!propertiesData || Object.keys(propertiesData).length === 0) {
                if (noProperties) noProperties.classList.remove('hidden');
                if (propertiesCount) propertiesCount.textContent = '0';
                return;
            }

            // Filter properties
            const filteredProperties = this.filterProperties(propertiesData);

            // Update properties count
            if (propertiesCount) {
                propertiesCount.textContent = filteredProperties.length.toString();
            }

            // Show search results info
            const searchResultsInfo = document.getElementById('searchResultsInfo');
            if (searchResultsInfo) {
                const filtersActive = Object.values(this.currentFilters).some(
                    val => val !== 'all' && val !== '' && val !== 0
                ) || this.selectedPropertyType !== 'all';
                
                if (filtersActive) {
                    searchResultsInfo.classList.remove('hidden');
                } else {
                    searchResultsInfo.classList.add('hidden');
                }
            }

            if (filteredProperties.length === 0) {
                if (noProperties) noProperties.classList.remove('hidden');
                return;
            }

            // Process properties
            const propertyCards = [];
            for (const property of filteredProperties) {
                propertyCards.push(this.createPropertyCard(property.id, property));
            }

            // Use document fragment for efficient DOM updates
            const fragment = document.createDocumentFragment();
            propertyCards.forEach(card => fragment.appendChild(card));
            propertiesListDiv.appendChild(fragment);

            // Initialize sliders and event listeners
            this.initPropertyEventListeners();
        } catch (error) {
            console.error("Error loading properties:", error);
            if (loadingProperties) loadingProperties.classList.add('hidden');
            propertiesListDiv.innerHTML = '<div class="col-span-full text-center py-8 text-red-500"><p>Failed to load properties. Please try again.</p></div>';
        }
    },

    filterProperties: function(propertiesData) {
        return Object.entries(propertiesData)
            .map(([id, property]) => ({ id, ...property }))
            .filter(property => {
                // Filter by selected property type (rent/buy/hotel)
                if (this.selectedPropertyType !== 'all' && 
                    property.type !== this.selectedPropertyType) {
                    return false;
                }

                // Filter by type from advanced filters
                if (this.currentFilters.type !== 'all' && 
                    property.type !== this.currentFilters.type) {
                    return false;
                }

                // Filter by status (available/sold)
                if (this.currentFilters.status !== 'all' && 
                    property.status !== this.currentFilters.status) {
                    return false;
                }

                // Filter by location
                if (this.currentFilters.location && 
                    !property.location.toLowerCase().includes(this.currentFilters.location.toLowerCase())) {
                    return false;
                }

                // Filter by price
                if (this.currentFilters.price > 0 && 
                    property.price > this.currentFilters.price) {
                    return false;
                }

                // Filter by search term (property name or general search)
                if (this.currentFilters.searchTerm) {
                    const searchTerm = this.currentFilters.searchTerm.toLowerCase();
                    const nameMatch = property.title.toLowerCase().includes(searchTerm);
                    const descMatch = property.description.toLowerCase().includes(searchTerm);
                    
                    // If property is a hotel, check hotel name specifically
                    const isHotel = property.type === 'hotel';
                    const hotelNameMatch = isHotel && 
                        property.hotelName && 
                        property.hotelName.toLowerCase().includes(searchTerm);
                    
                    if (!nameMatch && !descMatch && !hotelNameMatch) {
                        return false;
                    }
                }

                return true;
            })
            .sort((a, b) => {
                // Sort by newest first
                return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            });
    },

    initPropertyTypeToggle: function() {
        const toggleButtons = document.querySelectorAll('.property-type-btn');
        
        toggleButtons.forEach(button => {
            button.addEventListener('click', () => {
                // Remove active class from all buttons
                toggleButtons.forEach(btn => btn.classList.remove('active'));
                
                // Add active class to clicked button
                button.classList.add('active');
                
                // Update selected property type
                this.selectedPropertyType = button.dataset.type;
                
                // Refresh properties
                this.fetchAndDisplayProperties();
            });
        });
    },

    initSearchAndFilters: function() {
        const searchInput = document.getElementById('searchInput');
        const openFilterModalButton = document.getElementById('openFilterModalButton');
        const closeFilterModalButton = document.getElementById('closeFilterModalButton');
        const applyFiltersButton = document.getElementById('applyFiltersButton');
        const propertyTypeFilter = document.getElementById('propertyTypeFilter');
        const propertyStatusFilter = document.getElementById('propertyStatusFilter');
        const locationFilter = document.getElementById('locationFilter');
        const priceRangeFilter = document.getElementById('priceRangeFilter');
        const priceRangeValue = document.getElementById('priceRangeValue');
        const filterModal = document.getElementById('filterModal');

        // Search input with debounce
        if (searchInput) {
            const debouncedSearch = utils.debounce(() => {
                this.currentFilters.searchTerm = searchInput.value.trim();
                this.fetchAndDisplayProperties();
            }, 500);
            
            searchInput.addEventListener('input', debouncedSearch);
        }

        // Filter modal setup
        if (openFilterModalButton) {
            openFilterModalButton.addEventListener('click', () => {
                // Set current filter values in modal
                if (propertyTypeFilter) {
                    propertyTypeFilter.value = this.currentFilters.type;
                }
                if (propertyStatusFilter) {
                    propertyStatusFilter.value = this.currentFilters.status;
                }
                if (locationFilter) {
                    locationFilter.value = this.currentFilters.location;
                }
                if (priceRangeFilter && priceRangeValue) {
                    priceRangeFilter.value = this.currentFilters.price;
                    priceRangeValue.textContent = utils.formatCurrency(this.currentFilters.price);
                }
                modalManager.handleModal(filterModal, 'open');
            });
        }

        if (closeFilterModalButton) {
            closeFilterModalButton.addEventListener('click', () => {
                modalManager.handleModal(filterModal, 'close');
            });
        }

        // Price range display
        if (priceRangeFilter && priceRangeValue) {
            priceRangeFilter.addEventListener('input', () => {
                priceRangeValue.textContent = utils.formatCurrency(priceRangeFilter.value);
            });
        }

        // Apply filters from modal
        if (applyFiltersButton) {
            applyFiltersButton.addEventListener('click', () => {
                this.currentFilters = {
                    type: propertyTypeFilter.value,
                    status: propertyStatusFilter.value,
                    location: locationFilter.value.trim(),
                    price: parseInt(priceRangeFilter.value),
                    searchTerm: this.currentFilters.searchTerm // Keep existing search term
                };
                modalManager.handleModal(filterModal, 'close');
                this.fetchAndDisplayProperties();
            });
        }
    },

    createPropertyCard: (propId, property) => {
        const imageList = Object.values(property.images || {});
        const propertyCard = document.createElement('div');
        propertyCard.className = 'property-card';
        
        // Determine page link based on property type
        let pageLink = '';
        let buttonText = 'View Property';
        let buttonClass = 'bg-indigo-500 hover:bg-indigo-600';
        
        switch(property.type) {
            case 'rent':
                pageLink = 'rent.html';
               
                buttonClass = 'bg-blue-500 hover:bg-blue-600';
                break;
            case 'buy':
                pageLink = 'buy.html';
                buttonText = 'View Sale';
                buttonClass = 'bg-green-500 hover:bg-green-600';
                break;
            case 'hotel':
                pageLink = 'book.html';
                buttonText = 'Book Hotel';
                buttonClass = 'bg-purple-500 hover:bg-purple-600';
                break;
            default:
                pageLink = 'index.html';
        }

        // Determine type badge text
        let typeBadge = '';
        switch(property.type) {
            case 'rent':
                typeBadge = 'For Rent';
                break;
            case 'buy':
                typeBadge = 'For Sale';
                break;
            case 'hotel':
                typeBadge = 'Hotel';
                break;
        }

        // Determine price suffix
        let priceSuffix = '';
        switch(property.type) {
            case 'rent':
                priceSuffix = '/month';
                break;
            case 'hotel':
                priceSuffix = '/night';
                break;
        }

        // Create view more link
        const viewMoreLink = `
            <a href="${pageLink}" 
               class="block text-center text-blue-600 hover:text-blue-800 font-medium mt-2 text-sm transition duration-200 ease-in-out">
                View more ${property.type === 'hotel' ? 'hotels' : property.type + ' properties'} 
                <i class="fas fa-arrow-right ml-1"></i>
            </a>
        `;

        propertyCard.innerHTML = `
            <div class="property-image-container">
                <div class="slider-container">
                    <div class="slider-wrapper">
                        ${imageList.length > 0 ? 
                            imageList.map(img => `<img src="${img}" alt="${property.title}" class="slider-item" loading="lazy">`).join('') :
                            `<div class="slider-item bg-gray-200 flex items-center justify-center">
                                <i class="fas fa-home text-gray-400 text-4xl"></i>
                            </div>`
                        }
                    </div>
                    ${imageList.length > 1 ? `
                        <button class="slider-button left" data-direction="-1">&lt;</button>
                        <button class="slider-button right" data-direction="1">&gt;</button>
                        <div class="slider-dots">
                            ${imageList.map((_, index) => `<span class="slider-dot" data-index="${index}"></span>`).join('')}
                        </div>
                    ` : ''}
                </div>
                <span class="property-type-badge">${typeBadge}</span>
                ${property.status === 'available' ? 
                    '<span class="property-status-badge">Available</span>' : 
                    '<span class="property-status-badge" style="background: rgba(239, 68, 68, 0.9);">Sold</span>'
                }
            </div>
            <div class="property-content">
                <h3 class="property-title">${property.title}</h3>
                <p class="property-description">${property.description || 'No description available.'}</p>
                <div class="mt-auto">
                    <p class="property-price">${utils.formatCurrency(property.price)}${priceSuffix}</p>
                    <p class="property-location">
                        <i class="fas fa-map-marker-alt"></i>
                        ${property.location}
                    </p>
                    ${property.bedrooms ? `<p class="text-sm text-gray-600 mb-2"><i class="fas fa-bed mr-2"></i>${property.bedrooms} Bedrooms</p>` : ''}
                    ${property.bathrooms ? `<p class="text-sm text-gray-600 mb-2"><i class="fas fa-bath mr-2"></i>${property.bathrooms} Bathrooms</p>` : ''}
                    
                    <!-- Action Buttons Container -->
                    <div class="space-y-2">
                        <button data-property-id="${propId}" 
                                data-property-name="${property.title}" 
                                data-property-type="${property.type}"
                                class="buy-rent-button w-full ${buttonClass} text-white font-semibold py-3 px-4 rounded-lg shadow-md transition duration-300 ease-in-out hover:scale-[1.02]">
                            ${buttonText}
                        </button>
                        
                        <!-- View More Link -->
                        ${viewMoreLink}
                    </div>
                </div>
            </div>
        `;

        if (imageList.length > 1) {
            propertyManager.initImageSlider(propertyCard);
        }

        return propertyCard;
    },

    initImageSlider: (cardElement) => {
        const sliderWrapper = cardElement.querySelector('.slider-wrapper');
        const sliderItems = cardElement.querySelectorAll('.slider-item');
        const prevButton = cardElement.querySelector('.slider-button.left');
        const nextButton = cardElement.querySelector('.slider-button.right');
        const dotsContainer = cardElement.querySelector('.slider-dots');

        if (!sliderWrapper || sliderItems.length === 0) return;

        let currentIndex = 0;

        const updateSlider = () => {
            sliderWrapper.style.transform = `translateX(-${currentIndex * 100}%)`;
            if (dotsContainer) {
                cardElement.querySelectorAll('.slider-dot').forEach((dot, index) => {
                    dot.classList.toggle('active', index === currentIndex);
                });
            }
        };

        if (prevButton) {
            prevButton.addEventListener('click', () => {
                currentIndex = (currentIndex > 0) ? currentIndex - 1 : sliderItems.length - 1;
                updateSlider();
            });
        }

        if (nextButton) {
            nextButton.addEventListener('click', () => {
                currentIndex = (currentIndex < sliderItems.length - 1) ? currentIndex + 1 : 0;
                updateSlider();
            });
        }

        if (dotsContainer) {
            dotsContainer.addEventListener('click', (e) => {
                if (e.target.classList.contains('slider-dot')) {
                    currentIndex = parseInt(e.target.dataset.index);
                    updateSlider();
                }
            });
        }

        updateSlider();
    },

    initPropertyEventListeners: () => {
        document.querySelectorAll('.buy-rent-button').forEach(button => {
            button.addEventListener('click', propertyManager.handleBuyRentClick);
        });

        // Add click event for property type badges to navigate to respective pages
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('property-type-badge')) {
                const propertyCard = e.target.closest('.property-card');
                if (propertyCard) {
                    const button = propertyCard.querySelector('.buy-rent-button');
                    if (button) {
                        const propertyType = button.dataset.propertyType;
                        let pageUrl = '';
                        
                        switch(propertyType) {
                            case 'rent':
                                pageUrl = 'rent.html';
                                break;
                            case 'buy':
                                pageUrl = 'buy.html';
                                break;
                            case 'hotel':
                                pageUrl = 'book.html';
                                break;
                            default:
                                pageUrl = 'index.html';
                        }
                        
                        window.location.href = pageUrl;
                    }
                }
            }
        });
    },

    handleBuyRentClick: async (event) => {
        if (!currentUserState.id || !currentUserState.email || !currentUserState.phoneNumber) {
            alert("Please log in to proceed with property actions.");
            return;
        }

        const propertyId = event.target.dataset.propertyId;
        const propertyType = event.target.dataset.propertyType;
        
        // For hotel type, redirect to book.html directly
        if (propertyType === 'hotel') {
            window.location.href = 'book.html';
            return;
        }

        // For rent and buy, show the inspection modal
        try {
            // Fetch full property details
            const propertySnapshot = await db.ref(`properties/${propertyId}`).once('value');
            const propertyData = propertySnapshot.val();
            
            if (!propertyData) {
                throw new Error("Property details not found");
            }

            propertyManager.currentPropertyForInspection = {
                id: propertyId,
                name: event.target.dataset.propertyName,
                type: event.target.dataset.propertyType,
                price: propertyData.price,
                landlordId: propertyData.landlordId
            };
            
            propertyManager.currentPropertyDetails = propertyData;

            // Show inspection payment modal
            const inspectionPropertyNameSpan = document.getElementById('inspectionPropertyName');
            const inspectionPaymentModal = document.getElementById('inspectionPaymentModal');
            
            if (inspectionPropertyNameSpan) {
                inspectionPropertyNameSpan.textContent = propertyManager.currentPropertyForInspection.name;
            }
            if (inspectionPaymentModal) {
                modalManager.handleModal(inspectionPaymentModal, 'open');
            }
        } catch (error) {
            console.error("Error fetching property details:", error);
            alert("Failed to load property details. Please try again.");
        }
    },

    // Add method to handle property type navigation
    navigateToPropertyTypePage: function(propertyType) {
        let pageUrl = '';
        
        switch(propertyType) {
            case 'rent':
                pageUrl = 'rent.html';
                break;
            case 'buy':
                pageUrl = 'buy.html';
                break;
            case 'hotel':
                pageUrl = 'book.html';
                break;
            default:
                pageUrl = 'index.html';
        }
        
        window.location.href = pageUrl;
    },

    // Add method to update property type toggle with navigation
    enhancePropertyTypeToggle: function() {
        const toggleButtons = document.querySelectorAll('.property-type-btn');
        
        toggleButtons.forEach(button => {
            // Remove existing click listeners to avoid duplicates
            const newButton = button.cloneNode(true);
            button.parentNode.replaceChild(newButton, button);
            
            newButton.addEventListener('click', () => {
                const propertyType = newButton.dataset.type;
                
                // For "all" type, stay on current page and just filter
                if (propertyType === 'all') {
                    // Remove active class from all buttons
                    toggleButtons.forEach(btn => btn.classList.remove('active'));
                    // Add active class to clicked button
                    newButton.classList.add('active');
                    // Update selected property type
                    this.selectedPropertyType = propertyType;
                    // Refresh properties
                    this.fetchAndDisplayProperties();
                } else {
                    // Navigate to specific property type page
                    this.navigateToPropertyTypePage(propertyType);
                }
            });
        });
    }
};

// Initialize property management when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    propertyManager.initPropertyTypeToggle();
    propertyManager.enhancePropertyTypeToggle();
    propertyManager.initSearchAndFilters();
    
    // Load properties on page load
    if (typeof checkAuthState === 'function') {
        checkAuthState().then(() => {
            propertyManager.fetchAndDisplayProperties();
        });
    } else {
        propertyManager.fetchAndDisplayProperties();
    }
});