// Firebase project configuration
const firebaseConfig = {
    apiKey: "AIzaSyAXsq9svDEd56Ce5noPtIMDueLnyW6Zkxw",
    authDomain: "dnest-realestate.firebaseapp.com",
    databaseURL: "https://dnest-realestate-default-rtdb.firebaseio.com",
    projectId: "dnest-realestate",
    storageBucket: "dnest-realestate.appspot.com",
    messagingSenderId: "10019341610",
    appId: "1:10019341610:web:3bb8ea2af06351db7b4a53"
};

// Initialize Firebase only once
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Firebase service references
const db = firebase.database();
const auth = firebase.auth();

// Cache DOM elements
const domCache = {
    // Profile elements
    clientProfileImageInput: document.getElementById('clientProfileImageInput'),
    uploadClientProfileImageButton: document.getElementById('uploadClientProfileImageButton'),
    clientProfileImageElem: document.getElementById('clientProfileImage'),
    profileDetailsDiv: document.getElementById('profileDetails'),
    userBalanceElement: document.getElementById('userBalance'),
    
    // Property listing elements
    propertiesListDiv: document.getElementById('propertiesList'),
    loadingProperties: document.getElementById('loadingProperties'),
    noProperties: document.getElementById('noProperties'),
    
    // Transaction elements
    transactionsList: document.getElementById('transactionHistory'),
    loadingTransactions: document.getElementById('loadingTransactions'),
    noTransactions: document.getElementById('noTransactions'),
    
    // Agent elements
    agentImage: document.getElementById('agentImage'),
    agentName: document.getElementById('agentName'),
    agentPhone: document.getElementById('agentPhone'),
    callAgentButton: document.getElementById('callAgentButton'),
    
    // Modal elements
    addFundModal: document.getElementById('addFundModal'),
    openAddFundModalButton: document.getElementById('addFundButton'),
    closeAddFundModalButton: document.getElementById('closeAddFundModalButton'),
    fundAmountInput: document.getElementById('fundAmount'),
    payWithPaystackButton: document.getElementById('payWithPaystackButton'),
    
    inspectionPaymentModal: document.getElementById('inspectionPaymentModal'),
    closeInspectionPaymentModalButton: document.getElementById('closeInspectionPaymentModalButton'),
    inspectionPropertyNameSpan: document.getElementById('inspectionPropertyName'),
    payInspectionWithBalanceButton: document.getElementById('payInspectionWithBalance'),
    
    agentDetailsModal: document.getElementById('agentDetailsModal'),
    closeAgentDetailsModalButton: document.getElementById('closeAgentDetailsModalButton'),
    proceedToFullPaymentButton: document.getElementById('proceedToFullPaymentButton'),
    
    fullPaymentModal: document.getElementById('fullPaymentModal'),
    closeFullPaymentModalButton: document.getElementById('closeFullPaymentModalButton'),
    fullPaymentPropertyName: document.getElementById('fullPaymentPropertyName'),
    fullPaymentAmount: document.getElementById('fullPaymentAmount'),
    payFullWithBalanceButton: document.getElementById('payFullWithBalance'),
    
    paymentSuccessModal: document.getElementById('paymentSuccessModal'),
    closePaymentSuccessModalButton: document.getElementById('closePaymentSuccessModalButton'),
    successMessage: document.getElementById('successMessage'),
    
    // Referral elements
    referralModal: document.getElementById('referralModal'),
    openReferralModalButton: document.getElementById('openReferralModal'),
    closeReferralModalButton: document.getElementById('closeReferralModal'),
    referralLinkInput: document.getElementById('referralLinkInput'),
    copyReferralLinkButton: document.getElementById('copyReferralLink'),
    referralBonusInfo: document.getElementById('referralBonusInfo'),
    
    // Search and filter elements
    searchInput: document.getElementById('searchInput'),
    searchButton: document.getElementById('searchButton'),
    filterModal: document.getElementById('filterModal'),
    openFilterModalButton: document.getElementById('openFilterModalButton'),
    closeFilterModalButton: document.getElementById('closeFilterModalButton'),
    applyFiltersButton: document.getElementById('applyFiltersButton'),
    propertyTypeFilter: document.getElementById('propertyTypeFilter'),
    propertyStatusFilter: document.getElementById('propertyStatusFilter'),
    locationFilter: document.getElementById('locationFilter'),
    priceRangeFilter: document.getElementById('priceRangeFilter'),
    priceRangeValue: document.getElementById('priceRangeValue'),
    searchResultsInfo: document.getElementById('searchResultsInfo'),
    
    // Other elements
    logoutButton: document.getElementById('logoutButton')
};

// User state management
let currentUserState = {
    id: null,
    email: null,
    phoneNumber: null,
    balance: 0,
    name: "",
    referredBy: null
};

// --- Utility Functions ---
const utils = {
    formatCurrency: (amount, currency = 'N') => {
        return `${currency}${new Intl.NumberFormat('en-NG').format(amount)}`;
    },

    formatDate: (dateString) => {
        const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    },

    debounce: (func, delay) => {
        let timeoutId;
        return function(...args) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => func.apply(this, args), delay);
        };
    },

    throttle: (func, limit) => {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
};

// --- Image Handling ---
const imageHandler = {
    handleProfileImageUpload: async (file) => {
        if (!file || !currentUserState.id) {
            alert("Please log in to upload your profile image.");
            return;
        }

        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = async () => {
                try {
                    const base64String = reader.result;
                    await db.ref(`users/${currentUserState.id}`).update({
                        profileImageBase64: base64String
                    });

                    if (domCache.clientProfileImageElem) {
                        domCache.clientProfileImageElem.src = base64String;
                    }
                    resolve();
                } catch (error) {
                    console.error("Error uploading profile image:", error);
                    reject(error);
                }
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    loadClientProfileImage: async () => {
        if (!currentUserState.id || !domCache.clientProfileImageElem) return;

        try {
            const snapshot = await db.ref(`users/${currentUserState.id}/profileImageBase64`).once('value');
            const base64Image = snapshot.val();
            domCache.clientProfileImageElem.src = base64Image || "https://via.placeholder.com/150";
        } catch (error) {
            console.error("Error loading profile image:", error);
            domCache.clientProfileImageElem.src = "https://via.placeholder.com/150";
        }
    }
};

// --- Transaction Management ---
const transactionManager = {
    fetchRecentTransactions: async () => {
        if (!domCache.transactionsList) {
            console.warn("transactionsList DOM element not found. Cannot display transactions.");
            return;
        }
        if (!currentUserState.id) {
            console.warn("No current user ID. Cannot fetch transactions.");
            if (domCache.loadingTransactions) domCache.loadingTransactions.classList.add('hidden');
            if (domCache.noTransactions) domCache.noTransactions.classList.remove('hidden');
            domCache.transactionsList.innerHTML = '';
            return;
        }

        // Reset state
        domCache.transactionsList.innerHTML = '';
        if (domCache.loadingTransactions) domCache.loadingTransactions.classList.remove('hidden');
        if (domCache.noTransactions) domCache.noTransactions.classList.add('hidden');

        try {
            const snapshot = await db.ref('transactions')
                .orderByChild('userId')
                .equalTo(currentUserState.id)
                .limitToLast(5)
                .once('value');

            const transactionsData = snapshot.val();

            if (domCache.loadingTransactions) domCache.loadingTransactions.classList.add('hidden');

            if (!transactionsData || Object.keys(transactionsData).length === 0) {
                if (domCache.noTransactions) domCache.noTransactions.classList.remove('hidden');
                return;
            }

            // Convert to array and sort by timestamp (newest first)
            const transactionsArray = Object.entries(transactionsData).map(([id, transaction]) => ({
                id,
                ...transaction
            })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

            // Create transaction items
            const fragment = document.createDocumentFragment();
            transactionsArray.forEach(transaction => {
                const transactionItem = document.createElement('div');
                transactionItem.className = 'dashboard-card p-4 space-y-2 border-b border-gray-200 last:border-b-0';

                const isPositive = ['deposit', 'refund', 'referral_commission'].includes(transaction.type);
                const amountClass = isPositive ? 'text-green-600' : 'text-red-600';
                const amountPrefix = isPositive ? '+' : '-';

                transactionItem.innerHTML = `
                    <div class="flex justify-between items-start">
                        <div>
                            <h4 class="font-semibold text-gray-800">${transaction.description || 'Transaction'}</h4>
                            <p class="text-sm text-gray-500">${utils.formatDate(transaction.timestamp)}</p>
                        </div>
                        <span class="${amountClass} font-semibold">${amountPrefix}${utils.formatCurrency(transaction.amount)}</span>
                    </div>
                    <div class="flex justify-between text-sm">
                        <span class="text-gray-500">${transaction.type.replace(/_/g, ' ')}</span>
                        <span class="text-gray-500">${transaction.status}</span>
                    </div>
                `;
                fragment.appendChild(transactionItem);
            });

            domCache.transactionsList.appendChild(fragment);
        } catch (error) {
            console.error("Error loading transactions:", error);
            if (domCache.loadingTransactions) domCache.loadingTransactions.classList.add('hidden');
            domCache.transactionsList.innerHTML = '<p class="text-red-500 text-center">Failed to load transactions.</p>';
        }
    }
};

// --- User Profile Management ---
const userProfile = {
    displayUserInfo: async () => {
        if (!currentUserState.id) {
            console.warn("No current user ID. Cannot display user info.");
            userProfile.displayDefaultUserInfo();
            return;
        }

        try {
            const snapshot = await db.ref(`users/${currentUserState.id}`).once('value');
            const userData = snapshot.val();

            if (!userData) {
                console.log("User data not found in DB for ID:", currentUserState.id, "displaying default info.");
                userProfile.displayDefaultUserInfo();
                return;
            }

            // Update user state
            currentUserState = {
                ...currentUserState,
                name: userData.name || 'Not available',
                email: userData.email || 'Not available',
                phoneNumber: userData.phoneNumber || 'Not available',
                balance: userData.balance || 0,
                referredBy: userData.referredBy || null
            };

            // Update UI
            if (domCache.userBalanceElement) {
                domCache.userBalanceElement.textContent = utils.formatCurrency(currentUserState.balance);
            }

            if (domCache.profileDetailsDiv) {
                domCache.profileDetailsDiv.innerHTML = userProfile.generateProfileHTML(userData);
            }

            await imageHandler.loadClientProfileImage();
            await transactionManager.fetchRecentTransactions();
        } catch (error) {
            console.error("Error fetching user data:", error);
            userProfile.displayDefaultUserInfo();
        }
    },

 generateProfileHTML: (userData) => {
      return `
        <div class="flex flex-col p-4 bg-gray-50 rounded-lg shadow-sm">
          <label class="text-sm font-medium text-gray-500">Full Name</label>
          <p class="text-lg font-semibold">${userData.name || 'Not available'}</p>
        </div>
        <div class="flex flex-col p-4 bg-gray-50 rounded-lg shadow-sm">
          <label class="text-sm font-medium text-gray-500">Email Address</label>
          <p class="text-lg font-semibold">${userData.email || 'Not available'}</p>
        </div>
        <div class="flex flex-col p-4 bg-gray-50 rounded-lg shadow-sm">
          <label class="text-sm font-medium text-gray-500">Phone Number</label>
          <p class="text-lg font-semibold">${userData.phoneNumber || 'Not available'}</p>
        </div>
        <div class="flex flex-col p-4 bg-gray-50 rounded-lg shadow-sm">
          <label class="text-sm font-medium text-gray-500">Role</label>
          <p class="text-lg font-semibold">${userData.role || 'Not available'}</p>
        </div>
      `;
    },
    displayDefaultUserInfo: () => {
        if (domCache.userBalanceElement) {
            domCache.userBalanceElement.textContent = utils.formatCurrency(0);
        }
        if (domCache.profileDetailsDiv) {
            domCache.profileDetailsDiv.innerHTML = `<p class="text-red-500">No profile data available. Please log in or sign up.</p>`;
        }
        if (domCache.clientProfileImageElem) {
            domCache.clientProfileImageElem.src = "https://via.placeholder.com/150";
        }
    },

    generateReferralLink: function() {
    if (!currentUserState.id) return '';
    const refLink = `${window.location.origin}/login.html?ref=${currentUserState.id}`;
    
    // Store the referral link in localStorage for later use
    localStorage.setItem('referralLink', refLink);
    
    return refLink;
},

    setupReferralSystem: function() {
        // Show referral modal
        if (domCache.openReferralModalButton) {
            domCache.openReferralModalButton.addEventListener('click', () => {
                const referralLink = this.generateReferralLink();
                if (domCache.referralLinkInput) {
                    domCache.referralLinkInput.value = referralLink;
                }
                if (domCache.referralBonusInfo) {
                    domCache.referralBonusInfo.innerHTML = `
                        <p class="font-semibold">Earn 5% commission on:</p>
                        <ul class="list-disc pl-5 mt-2 space-y-1">
                            <li>Agent fees from referred users</li>
                            <li>Property purchases by referred users</li>
                            <li>Rental payments by referred users</li>
                        </ul>
                        <p class="mt-3 text-green-600 font-medium">Commission is automatically added to your wallet!</p>
                    `;
                }
                modalManager.handleModal(domCache.referralModal, 'open');
            });
        }

        // Close referral modal
        if (domCache.closeReferralModalButton) {
            domCache.closeReferralModalButton.addEventListener('click', () => {
                modalManager.handleModal(domCache.referralModal, 'close');
            });
        }

        // Copy referral link
        if (domCache.copyReferralLinkButton) {
            domCache.copyReferralLinkButton.addEventListener('click', () => {
                if (domCache.referralLinkInput) {
                    domCache.referralLinkInput.select();
                    document.execCommand('copy');
                    alert('Referral link copied to clipboard!');
                }
            });
        }
    }
};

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

    fetchAndDisplayProperties: async function() {
        if (!domCache.propertiesListDiv) return;

        // Reset state
        domCache.propertiesListDiv.innerHTML = '';
        if (domCache.loadingProperties) domCache.loadingProperties.classList.remove('hidden');
        if (domCache.noProperties) domCache.noProperties.classList.add('hidden');

        try {
            const snapshot = await db.ref('properties').once('value');
            const propertiesData = snapshot.val();

            if (domCache.loadingProperties) domCache.loadingProperties.classList.add('hidden');

            if (!propertiesData || Object.keys(propertiesData).length === 0) {
                if (domCache.noProperties) domCache.noProperties.classList.remove('hidden');
                return;
            }

            // Filter properties
            const filteredProperties = this.filterProperties(propertiesData);

            // Show search results info
            if (domCache.searchResultsInfo) {
                const filtersActive = Object.values(this.currentFilters).some(
                    val => val !== 'all' && val !== '' && val !== 0
                );
                
                if (filtersActive) {
                    domCache.searchResultsInfo.innerHTML = `
                        Showing ${filteredProperties.length} properties matching your search
                    `;
                    domCache.searchResultsInfo.classList.remove('hidden');
                } else {
                    domCache.searchResultsInfo.classList.add('hidden');
                }
            }

            if (filteredProperties.length === 0) {
                if (domCache.noProperties) domCache.noProperties.classList.remove('hidden');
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
            domCache.propertiesListDiv.appendChild(fragment);

            // Initialize sliders and event listeners
            this.initPropertyEventListeners();
        } catch (error) {
            console.error("Error loading properties:", error);
            if (domCache.loadingProperties) domCache.loadingProperties.classList.add('hidden');
            domCache.propertiesListDiv.innerHTML = '<p class="text-red-500 col-span-full text-center">Failed to load properties.</p>';
        }
    },

    filterProperties: function(propertiesData) {
        return Object.entries(propertiesData)
            .map(([id, property]) => ({ id, ...property }))
            .filter(property => {
                // Filter by type (rent/buy/hotel)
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
                    const isHotel = property.category === 'hotel';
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

    initSearchAndFilters: function() {
        // Search button
        if (domCache.searchButton && domCache.searchInput) {
            domCache.searchButton.addEventListener('click', () => {
                this.currentFilters.searchTerm = domCache.searchInput.value.trim();
                this.fetchAndDisplayProperties();
            });
            
            // Also search on Enter key
            domCache.searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.currentFilters.searchTerm = domCache.searchInput.value.trim();
                    this.fetchAndDisplayProperties();
                }
            });
        }

        // Filter modal setup
        if (domCache.openFilterModalButton) {
            domCache.openFilterModalButton.addEventListener('click', () => {
                // Set current filter values in modal
                if (domCache.propertyTypeFilter) {
                    domCache.propertyTypeFilter.value = this.currentFilters.type;
                }
                if (domCache.propertyStatusFilter) {
                    domCache.propertyStatusFilter.value = this.currentFilters.status;
                }
                if (domCache.locationFilter) {
                    domCache.locationFilter.value = this.currentFilters.location;
                }
                if (domCache.priceRangeFilter && domCache.priceRangeValue) {
                    domCache.priceRangeFilter.value = this.currentFilters.price;
                    domCache.priceRangeValue.textContent = utils.formatCurrency(this.currentFilters.price);
                }
                modalManager.handleModal(domCache.filterModal, 'open');
            });
        }

        if (domCache.closeFilterModalButton) {
            domCache.closeFilterModalButton.addEventListener('click', () => {
                modalManager.handleModal(domCache.filterModal, 'close');
            });
        }

        // Price range display
        if (domCache.priceRangeFilter && domCache.priceRangeValue) {
            domCache.priceRangeFilter.addEventListener('input', () => {
                domCache.priceRangeValue.textContent = utils.formatCurrency(domCache.priceRangeFilter.value);
            });
        }

        // Apply filters from modal
        if (domCache.applyFiltersButton) {
            domCache.applyFiltersButton.addEventListener('click', () => {
                this.currentFilters = {
                    type: domCache.propertyTypeFilter.value,
                    status: domCache.propertyStatusFilter.value,
                    location: domCache.locationFilter.value.trim(),
                    price: parseInt(domCache.priceRangeFilter.value),
                    searchTerm: this.currentFilters.searchTerm // Keep existing search term
                };
                modalManager.handleModal(domCache.filterModal, 'close');
                this.fetchAndDisplayProperties();
            });
        }
    },

    createPropertyCard: (propId, property) => {
        const imageList = Object.values(property.images || {});
        const propertyCard = document.createElement('div');
        propertyCard.className = 'dashboard-card p-4 space-y-3 w-full';
        propertyCard.innerHTML = `
            <div class="slider-container">
                <div class="slider-wrapper">
                    ${imageList.map(img => `<img src="${img}" alt="${property.title}" class="slider-item" loading="lazy">`).join('')}
                </div>
                ${imageList.length > 1 ? `
                    <button class="slider-button left" data-direction="-1">&lt;</button>
                    <button class="slider-button right" data-direction="1">&gt;</button>
                    <div class="slider-dots">
                        ${imageList.map((_, index) => `<span class="slider-dot" data-index="${index}"></span>`).join('')}
                    </div>
                ` : ''}
            </div>
            <h3 class="text-xl font-semibold text-gray-800">${property.title}</h3>
            <p class="text-gray-700 text-sm">${property.description}</p>
            <p class="text-lg font-bold text-green-600">${utils.formatCurrency(property.price)} ${property.type === 'rent' ? '/month' : ''}</p>
            <p class="text-gray-600"><i class="fas fa-map-marker-alt mr-1"></i> Location: ${property.location}</p>
            <button data-property-id="${propId}" data-property-name="${property.title}" data-property-type="${property.type}"
                class="buy-rent-button mt-2 w-full bg-indigo-500 hover:bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md transition duration-300 ease-in-out">
                ${property.type === 'buy' ? 'Buy Property' : 'Rent Property'}
            </button>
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
    },

    handleBuyRentClick: async (event) => {
        if (!currentUserState.id || !currentUserState.email || !currentUserState.phoneNumber) {
            alert("Please log in to proceed with property actions.");
            return;
        }

        const propertyId = event.target.dataset.propertyId;
        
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
            if (domCache.inspectionPropertyNameSpan) {
                domCache.inspectionPropertyNameSpan.textContent = propertyManager.currentPropertyForInspection.name;
            }
            if (domCache.inspectionPaymentModal) {
                modalManager.handleModal(domCache.inspectionPaymentModal, 'open');
            }
        } catch (error) {
            console.error("Error fetching property details:", error);
            alert("Failed to load property details. Please try again.");
        }
    },

    fetchAgentDetails: async (propertyId) => {
        try {
            // First get the property to find the agent ID
            const propertySnapshot = await db.ref(`properties/${propertyId}`).once('value');
            const propertyData = propertySnapshot.val();

            if (!propertyData || !propertyData.agentId) {
                throw new Error("Agent not assigned to this property");
            }

            // Then get the agent details
            const agentSnapshot = await db.ref(`agents/${propertyData.agentId}`).once('value');
            const agentData = agentSnapshot.val();

            if (!agentData) {
                throw new Error("Agent data not found");
            }

            return {
                name: agentData.name || "Agent",
                phone: agentData.phoneNumber || "Not available",
                image: agentData.profileImageBase64 || "https://via.placeholder.com/150"
            };
        } catch (error) {
            console.error("Error fetching agent details:", error);
            return {
                name: "Agent",
                phone: "Not available",
                image: "https://via.placeholder.com/150"
            };
        }
    },

    handleFullPayment: async function() {
        if (!propertyManager.currentPropertyForInspection || !propertyManager.currentPropertyDetails) {
            alert("Error: Property details missing for payment.");
            return false;
        }

        const property = propertyManager.currentPropertyForInspection;
        const propertyDetails = propertyManager.currentPropertyDetails;
        const propertyPrice = propertyDetails.price;
        
        try {
            // First check user balance
            const userRef = db.ref(`users/${currentUserState.id}`);
            const userSnapshot = await userRef.once('value');
            const userData = userSnapshot.val();

            if (!userData) {
                alert("User data not found. Please try again.");
                return false;
            }

            const currentBalance = userData.balance || 0;

            if (currentBalance < propertyPrice) {
                alert(`Insufficient balance. You need ${utils.formatCurrency(propertyPrice)} but only have ${utils.formatCurrency(currentBalance)}. Please add funds.`);
                return false;
            }

            // Start transaction
            const newBalance = currentBalance - propertyPrice;

            // Update user balance
            await userRef.update({
                balance: newBalance
            });

            // Record transaction
            const transactionRef = db.ref('transactions').push();
            await transactionRef.set({
                userId: currentUserState.id,
                propertyId: property.id,
                type: property.type === 'buy' ? 'property_purchase' : 'rent_payment',
                amount: propertyPrice,
                gateway: 'wallet',
                reference: `WALLET-${Date.now()}`,
                status: 'success',
                timestamp: new Date().toISOString(),
                description: `${property.type === 'buy' ? 'Purchase' : 'Rent'} payment for ${property.name}`
            });

            // Update property status
            const propertyRef = db.ref(`properties/${property.id}`);
            await propertyRef.update({
                status: 'sold',
                soldTo: currentUserState.id,
                soldDate: new Date().toISOString()
            });

            // Record in landlord's transactions if landlord exists
            if (propertyDetails.landlordId) {
                const landlordTransactionRef = db.ref(`landlords/${propertyDetails.landlordId}/transactions`).push();
                await landlordTransactionRef.set({
                    propertyId: property.id,
                    propertyName: property.name,
                    type: property.type === 'buy' ? 'sale' : 'rent',
                    amount: propertyPrice,
                    timestamp: new Date().toISOString(),
                    clientId: currentUserState.id,
                    clientName: currentUserState.name,
                    status: 'completed'
                });

                // Update landlord's balance
                const landlordRef = db.ref(`landlords/${propertyDetails.landlordId}`);
                await landlordRef.transaction((currentData) => {
                    if (currentData) {
                        currentData.balance = (currentData.balance || 0) + propertyPrice;
                        return currentData;
                    }
                    return null;
                });
            }

            // Handle referral commission if applicable
            if (userData.referredBy) {
                const referralCommission = propertyPrice * 0.05; // 5% commission
                const referrerRef = db.ref(`users/${userData.referredBy}`);
                
                // Update referrer's balance
                await referrerRef.transaction((currentData) => {
                    if (currentData) {
                        currentData.balance = (currentData.balance || 0) + referralCommission;
                        return currentData;
                    }
                    return null;
                });

                // Record referral transaction
                const referralTransactionRef = db.ref('transactions').push();
                await referralTransactionRef.set({
                    userId: userData.referredBy,
                    type: 'referral_commission',
                    amount: referralCommission,
                    status: 'success',
                    timestamp: new Date().toISOString(),
                    description: `Referral commission for ${currentUserState.name}'s ${property.type === 'buy' ? 'purchase' : 'rental'} of ${property.name}`,
                    referredUserId: currentUserState.id,
                    propertyId: property.id,
                    propertyName: property.name
                });
            }

            return true;
        } catch (error) {
            console.error("Error processing full payment:", error);
            return false;
        }
    }
};

// --- Payment Handlers ---
const paymentHandler = {
    handlePaystackPayment: async (amount) => {
        if (isNaN(amount) || amount <= 0) {
            alert('Please enter a valid amount.');
            return false;
        }
        if (!currentUserState.email) {
            alert('User email not found. Please ensure you are logged in correctly.');
            return false;
        }
        console.log("Initiating Paystack payment for:", currentUserState.email, "Amount:", amount);

        return new Promise((resolve) => {
            const handler = PaystackPop.setup({
                key: 'pk_test_d6bb29d4374d712bb2635bf3200f9316fb65e8e4',
                email: currentUserState.email,
                amount: amount * 100,
                currency: "NGN",
                ref: '' + Math.floor((Math.random() * 1000000000) + 1),
                onClose: () => {
                    console.log("Paystack payment closed/cancelled.");
                    resolve({ status: 'cancelled' });
                },
                callback: (response) => {
                    console.log("Paystack callback response:", response);
                    resolve(response);
                }
            });
            handler.openIframe();
        });
    },

    processPaymentSuccess: async (paymentData, amount, gateway) => {
        try {
            console.log("Processing payment success for user:", currentUserState.id);
            const transactionRef = db.ref('transactions').push();
            await transactionRef.set({
                userId: currentUserState.id,
                type: 'deposit',
                amount: amount,
                gateway: gateway,
                reference: paymentData.reference || paymentData.transaction_id,
                status: 'success',
                timestamp: new Date().toISOString(),
                description: `Deposit via ${gateway}, Ref: ${paymentData.reference || paymentData.transaction_id}`
            }).then(() => {
                console.log("Transaction record saved successfully!");
            }).catch(error => {
                console.error("Error setting transaction record:", error);
                throw error;
            });

            // Update user balance
            const userRef = db.ref(`users/${currentUserState.id}`);
            await userRef.transaction((currentData) => {
                if (currentData) {
                    currentData.balance = (currentData.balance || 0) + amount;
                    console.log("New balance in transaction:", currentData.balance);
                } else {
                    console.warn("User data not found for balance update in transaction. Initializing user data.");
                    return {
                        balance: amount,
                        email: currentUserState.email,
                        name: currentUserState.name || "New User",
                        phoneNumber: currentUserState.phoneNumber || "Not Available"
                    };
                }
                return currentData;
            }).then((result) => {
                if (result.committed) {
                    console.log("Balance updated successfully!", result.snapshot.val().balance);
                } else {
                    console.warn("Balance transaction not committed:", result.snapshot ? result.snapshot.val() : "No snapshot");
                }
            }).catch(error => {
                console.error("Error updating balance in transaction:", error);
                throw error;
            });

            // Re-fetch and display user info to update balance and transactions
            await userProfile.displayUserInfo();
            return true;
        } catch (error) {
            console.error("Unhandled error in processPaymentSuccess:", error);
            return false;
        }
    },

    handleInspectionPayment: async () => {
        if (!propertyManager.currentPropertyForInspection) {
            alert("Error: Property details missing for inspection.");
            return false;
        }

        try {
            // First check user balance
            const userRef = db.ref(`users/${currentUserState.id}`);
            const userSnapshot = await userRef.once('value');
            const userData = userSnapshot.val();

            if (!userData) {
                alert("User data not found. Please try again.");
                return false;
            }

            const currentBalance = userData.balance || 0;

            if (currentBalance < propertyManager.INSPECTION_FEE) {
                alert(`Insufficient balance. You need ${utils.formatCurrency(propertyManager.INSPECTION_FEE)} but only have ${utils.formatCurrency(currentBalance)}. Please add funds.`);
                return false;
            }

            // Start transaction
            const newBalance = currentBalance - propertyManager.INSPECTION_FEE;

            // Update user balance
            await userRef.update({
                balance: newBalance
            });

            // Record transaction
            const transactionRef = db.ref('transactions').push();
            await transactionRef.set({
                userId: currentUserState.id,
                propertyId: propertyManager.currentPropertyForInspection.id,
                type: 'inspection_fee',
                amount: propertyManager.INSPECTION_FEE,
                status: 'success',
                timestamp: new Date().toISOString(),
                description: `Inspection fee for ${propertyManager.currentPropertyForInspection.name} (deducted from balance)`
            });

            // Get agent details for this property
            const agentDetails = await propertyManager.fetchAgentDetails(propertyManager.currentPropertyForInspection.id);

            // Update the agent details modal
            if (domCache.agentImage) domCache.agentImage.src = agentDetails.image;
            if (domCache.agentName) domCache.agentName.textContent = agentDetails.name;
            if (domCache.agentPhone) domCache.agentPhone.textContent = agentDetails.phone;
            if (domCache.callAgentButton) {
                domCache.callAgentButton.href = `tel:${agentDetails.phone}`;
                if (agentDetails.phone === "Not available") {
                    domCache.callAgentButton.classList.add('opacity-50', 'cursor-not-allowed');
                    domCache.callAgentButton.onclick = (e) => e.preventDefault();
                } else {
                    domCache.callAgentButton.classList.remove('opacity-50', 'cursor-not-allowed');
                    domCache.callAgentButton.onclick = null;
                }
            }
            return true;
        } catch (error) {
            console.error("Error processing inspection payment:", error);
            return false;
        }
    }
};

// --- Modal Management ---
const modalManager = {
    handleModal: (modalElement, action) => {
        if (!modalElement) {
            console.error('Modal element not found');
            return;
        }
        
        if (action === 'open') {
            modalElement.style.display = 'flex';
            setTimeout(() => {
                modalElement.classList.remove('hidden');
            }, 10);
        } else {
            modalElement.classList.add('hidden');
            setTimeout(() => {
                modalElement.style.display = 'none';
            }, 300);
        }
    },

    showFullPaymentModal: () => {
        if (!propertyManager.currentPropertyForInspection || !domCache.fullPaymentModal) return;
        
        domCache.fullPaymentPropertyName.textContent = propertyManager.currentPropertyForInspection.name;
        domCache.fullPaymentAmount.textContent = utils.formatCurrency(propertyManager.currentPropertyDetails.price);
        
        this.handleModal(domCache.fullPaymentModal, 'open');
    },

    showPaymentSuccess: (message) => {
        if (!domCache.paymentSuccessModal || !domCache.successMessage) return;
        
        domCache.successMessage.textContent = message;
        this.handleModal(domCache.paymentSuccessModal, 'open');
    }
};

// --- Dashboard Initialization ---
const initializeDashboard = () => {
    // Tab switching logic
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    function setActiveTab(buttonToActivate) {
        tabButtons.forEach(btn => {
            btn.classList.remove('active', 'text-blue-600');
            btn.classList.add('text-gray-500');
        });
        tabContents.forEach(content => content.classList.add('hidden'));

        if (buttonToActivate) {
            buttonToActivate.classList.add('active', 'text-blue-600');
            buttonToActivate.classList.remove('text-gray-500');

            const activeTabId = buttonToActivate.dataset.tab + '-content';
            const currentContent = document.getElementById(activeTabId);
            if (currentContent) currentContent.classList.remove('hidden');

            // Load data for the active tab
            switch(buttonToActivate.dataset.tab) {
                case 'home':
                    propertyManager.fetchAndDisplayProperties();
                    break;
                case 'profile':
                    userProfile.displayUserInfo();
                    break;
                case 'transactions':
                    transactionManager.fetchRecentTransactions();
                    break;
            }
        }
    }

    tabButtons.forEach(button => {
        button.addEventListener('click', () => setActiveTab(button));
    });

    // Initialize search and filters
    propertyManager.initSearchAndFilters();
    
    // Initialize referral system
    userProfile.setupReferralSystem();

    // Initialize with the first tab
    const firstTabButton = document.querySelector('.tab-button[data-tab="home"]');
    if (firstTabButton) setActiveTab(firstTabButton);

    // Logout functionality
    if (domCache.logoutButton) {
        domCache.logoutButton.addEventListener('click', async () => {
            try {
                await auth.signOut();
                sessionStorage.clear();
                window.location.href = 'login.html';
            } catch (error) {
                console.error("Error during logout:", error);
                alert("Logout failed. Please try again.");
            }
        });
    }
};


// --- Event Listeners Setup ---
const setupEventListeners = () => {
    // Profile image upload
    if (domCache.uploadClientProfileImageButton && domCache.clientProfileImageInput) {
        domCache.uploadClientProfileImageButton.addEventListener('click', () => {
            domCache.clientProfileImageInput.click();
        });

        domCache.clientProfileImageInput.addEventListener('change', async (event) => {
            const file = event.target.files[0];
            try {
                await imageHandler.handleProfileImageUpload(file);
                alert('Profile image uploaded and saved successfully!');
            } catch (error) {
                alert("Failed to upload image. Please try again.");
            }
        });
    }

    // Modal handling
    // Add Fund Modal - Open
    if (domCache.openAddFundModalButton) {
        domCache.openAddFundModalButton.addEventListener('click', (e) => {
            e.preventDefault();
            modalManager.handleModal(domCache.addFundModal, 'open');
        });
    }

    // Add Fund Modal - Close
    if (domCache.closeAddFundModalButton) {
        domCache.closeAddFundModalButton.addEventListener('click', (e) => {
            e.preventDefault();
            modalManager.handleModal(domCache.addFundModal, 'close');
        });
    }

    // Close modal when clicking outside content
    if (domCache.addFundModal) {
        domCache.addFundModal.addEventListener('click', (e) => {
            if (e.target === domCache.addFundModal) {
                modalManager.handleModal(domCache.addFundModal, 'close');
            }
        });
    }

    // Payment buttons
    if (domCache.payWithPaystackButton && domCache.fundAmountInput) {
        domCache.payWithPaystackButton.addEventListener('click', async () => {
            const amount = parseFloat(domCache.fundAmountInput.value);
            console.log("Pay with Paystack button clicked. Amount:", amount);
            const response = await paymentHandler.handlePaystackPayment(amount);

            if (response && response.status === 'success') {
                const success = await paymentHandler.processPaymentSuccess(response, amount, 'paystack');
                if (success) {
                    alert('Funds added successfully!');
                    modalManager.handleModal(domCache.addFundModal, 'close');
                } else {
                    alert("Payment processed but there was an error updating your account. Please contact support.");
                }
            } else {
                alert('Payment failed or was cancelled.');
            }
        });
    }

    // Inspection payment with balance
    if (domCache.payInspectionWithBalanceButton) {
        domCache.payInspectionWithBalanceButton.addEventListener('click', async () => {
            const success = await paymentHandler.handleInspectionPayment();
            if (success) {
                alert(`Inspection fee of ${utils.formatCurrency(propertyManager.INSPECTION_FEE)} deducted successfully for ${propertyManager.currentPropertyForInspection.name}!`);
                modalManager.handleModal(domCache.inspectionPaymentModal, 'close');
                modalManager.handleModal(domCache.agentDetailsModal, 'open');
                userProfile.displayUserInfo();
            } else {
                alert('Failed to process inspection payment. Please try again.');
            }
        });
    }

    // Close inspection payment modal
    if (domCache.closeInspectionPaymentModalButton) {
        domCache.closeInspectionPaymentModalButton.addEventListener('click', () => {
            modalManager.handleModal(domCache.inspectionPaymentModal, 'close');
        });
    }

    // Close agent details modal
    if (domCache.closeAgentDetailsModalButton) {
        domCache.closeAgentDetailsModalButton.addEventListener('click', () => {
            modalManager.handleModal(domCache.agentDetailsModal, 'close');
        });
    }

    // Proceed to full payment button
    if (domCache.proceedToFullPaymentButton) {
        domCache.proceedToFullPaymentButton.addEventListener('click', () => {
            modalManager.handleModal(domCache.agentDetailsModal, 'close');
            modalManager.showFullPaymentModal();
        });
    }

    // Full payment with balance
    if (domCache.payFullWithBalanceButton) {
        domCache.payFullWithBalanceButton.addEventListener('click', async () => {
            const success = await propertyManager.handleFullPayment();
            if (success) {
                const property = propertyManager.currentPropertyForInspection;
                modalManager.handleModal(domCache.fullPaymentModal, 'close');
                modalManager.showPaymentSuccess(`Success! You have ${property.type === 'buy' ? 'purchased' : 'rented'} ${property.name} for ${utils.formatCurrency(property.price)}.`);
                
                // Refresh user data and properties list
                await userProfile.displayUserInfo();
                await propertyManager.fetchAndDisplayProperties();
            } else {
                alert('Failed to complete payment. Please try again.');
            }
        });
    }

    // Close full payment modal
    if (domCache.closeFullPaymentModalButton) {
        domCache.closeFullPaymentModalButton.addEventListener('click', () => {
            modalManager.handleModal(domCache.fullPaymentModal, 'close');
        });
    }

    // Close payment success modal
    if (domCache.closePaymentSuccessModalButton) {
        domCache.closePaymentSuccessModalButton.addEventListener('click', () => {
            modalManager.handleModal(domCache.paymentSuccessModal, 'close');
        });
    }
};

// --- Main Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            // Update user state
            currentUserState.id = user.uid;
            currentUserState.email = user.email;
            
            // Attempt to get user's phone number and name from Firebase DB
            const userDbRef = db.ref(`users/${user.uid}`);
            try {
                const userSnapshot = await userDbRef.once('value');
                const userDataFromDb = userSnapshot.val();
                if (userDataFromDb) {
                    currentUserState.name = userDataFromDb.name || user.displayName;
                    currentUserState.phoneNumber = userDataFromDb.phoneNumber || user.phoneNumber;
                    currentUserState.referredBy = userDataFromDb.referredBy || null;
                }
                console.log("Auth state changed. Current user state:", currentUserState);
            } catch (error) {
                console.error("Error fetching user data from DB during auth state change:", error);
            }

            // Verify user role
            const sessionRole = sessionStorage.getItem('role');
            if (sessionRole !== 'client') {
                alert("Access Denied: You are not authorized as a client. Please log in with a client account.");
                await auth.signOut();
                window.location.href = 'login.html';
                return;
            }

            // Initialize the dashboard
            setupEventListeners();
            initializeDashboard();
            imageHandler.loadClientProfileImage();
            userProfile.displayUserInfo();

        } else {
            // Not logged in, redirect to login page
            console.log("User not logged in. Redirecting to login.html");
            window.location.href = 'login.html';
        }
    });
});