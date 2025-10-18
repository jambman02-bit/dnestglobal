// --- Transaction Management ---
const transactionManager = {
    fetchRecentTransactions: async () => {
        const transactionsList = document.getElementById('transactionHistory');
        const loadingTransactions = document.getElementById('loadingTransactions');
        const noTransactions = document.getElementById('noTransactions');
        const transactionsCount = document.getElementById('transactionsCount');

        if (!transactionsList) {
            console.warn("transactionsList DOM element not found. Cannot display transactions.");
            return;
        }
        if (!currentUserState.id) {
            console.warn("No current user ID. Cannot fetch transactions.");
            if (loadingTransactions) loadingTransactions.classList.add('hidden');
            if (noTransactions) noTransactions.classList.remove('hidden');
            transactionsList.innerHTML = '';
            return;
        }

        // Reset state
        transactionsList.innerHTML = '';
        if (loadingTransactions) loadingTransactions.classList.remove('hidden');
        if (noTransactions) noTransactions.classList.add('hidden');

        try {
            const snapshot = await db.ref('transactions')
                .orderByChild('userId')
                .equalTo(currentUserState.id)
                .once('value');

            const transactionsData = snapshot.val();

            if (loadingTransactions) loadingTransactions.classList.add('hidden');

            if (!transactionsData || Object.keys(transactionsData).length === 0) {
                if (noTransactions) noTransactions.classList.remove('hidden');
                if (transactionsCount) transactionsCount.textContent = '0';
                return;
            }

            // Convert to array and sort by timestamp (newest first)
            const transactionsArray = Object.entries(transactionsData).map(([id, transaction]) => ({
                id,
                ...transaction
            })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

            // Update transactions count
            if (transactionsCount) {
                transactionsCount.textContent = transactionsArray.length.toString();
            }

            // Create transaction items
            const fragment = document.createDocumentFragment();
            transactionsArray.forEach(transaction => {
                const transactionItem = document.createElement('div');
                transactionItem.className = 'dashboard-card p-4 cursor-pointer hover:bg-gray-50 transition-colors';
                transactionItem.dataset.transactionId = transaction.id;
                
                const isPositive = ['deposit', 'refund', 'referral_commission'].includes(transaction.type);
                const amountClass = isPositive ? 'text-green-600' : 'text-red-600';
                const amountPrefix = isPositive ? '+' : '-';
                
                // Determine status badge
                let statusBadge = '';
                if (transaction.status === 'success') {
                    statusBadge = '<span class="status-badge status-success">Completed</span>';
                } else if (transaction.status === 'pending') {
                    statusBadge = '<span class="status-badge status-pending">Pending</span>';
                } else {
                    statusBadge = '<span class="status-badge status-failed">Failed</span>';
                }

                transactionItem.innerHTML = `
                    <div class="flex justify-between items-start mb-2">
                        <div class="flex-1">
                            <h4 class="font-semibold text-gray-800 text-lg">${transaction.description || 'Transaction'}</h4>
                            <p class="text-sm text-gray-500 mt-1">${utils.formatDate(transaction.timestamp)}</p>
                        </div>
                        <div class="text-right">
                            <span class="${amountClass} font-semibold text-lg block">${amountPrefix}${utils.formatCurrency(transaction.amount)}</span>
                            ${statusBadge}
                        </div>
                    </div>
                    <div class="flex justify-between items-center mt-3">
                        <span class="payment-type-badge">${transaction.type.replace(/_/g, ' ')}</span>
                        <button class="text-blue-600 hover:text-blue-800 text-sm font-medium view-details-btn">
                            View Details <i class="fas fa-chevron-right ml-1 text-xs"></i>
                        </button>
                    </div>
                `;
                
                // Add click event for viewing details
                const viewDetailsBtn = transactionItem.querySelector('.view-details-btn');
                viewDetailsBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    transactionManager.showTransactionDetails(transaction);
                });
                
                transactionItem.addEventListener('click', () => {
                    transactionManager.showTransactionDetails(transaction);
                });
                
                fragment.appendChild(transactionItem);
            });

            transactionsList.appendChild(fragment);
        } catch (error) {
            console.error("Error loading transactions:", error);
            if (loadingTransactions) loadingTransactions.classList.add('hidden');
            transactionsList.innerHTML = '<div class="text-center py-8 text-red-500"><p>Failed to load transactions. Please try again.</p></div>';
        }
    },

    showTransactionDetails: (transaction) => {
        const modal = document.getElementById('transactionDetailsModal');
        const content = document.getElementById('transactionDetailsContent');
        
        if (!modal || !content) return;
        
        const isPositive = ['deposit', 'refund', 'referral_commission'].includes(transaction.type);
        const amountClass = isPositive ? 'text-green-600' : 'text-red-600';
        const amountPrefix = isPositive ? '+' : '-';
        
        let statusBadge = '';
        if (transaction.status === 'success') {
            statusBadge = '<span class="status-badge status-success">Completed</span>';
        } else if (transaction.status === 'pending') {
            statusBadge = '<span class="status-badge status-pending">Pending</span>';
        } else {
            statusBadge = '<span class="status-badge status-failed">Failed</span>';
        }
        
        content.innerHTML = `
            <div class="detail-row">
                <span class="detail-label">Description</span>
                <span class="detail-value">${transaction.description || 'N/A'}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Amount</span>
                <span class="detail-value ${amountClass}">${amountPrefix}${utils.formatCurrency(transaction.amount)}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Type</span>
                <span class="detail-value">${transaction.type.replace(/_/g, ' ')}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Status</span>
                <span class="detail-value">${statusBadge}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Date & Time</span>
                <span class="detail-value">${utils.formatDate(transaction.timestamp)}</span>
            </div>
            ${transaction.reference ? `
            <div class="detail-row">
                <span class="detail-label">Reference</span>
                <span class="detail-value font-mono text-sm">${transaction.reference}</span>
            </div>
            ` : ''}
            ${transaction.propertyId ? `
            <div class="detail-row">
                <span class="detail-label">Property ID</span>
                <span class="detail-value">${transaction.propertyId}</span>
            </div>
            ` : ''}
            ${transaction.gateway ? `
            <div class="detail-row">
                <span class="detail-label">Payment Gateway</span>
                <span class="detail-value">${transaction.gateway}</span>
            </div>
            ` : ''}
        `;
        
        modalManager.handleModal(modal, 'open');
    },

    fetchActiveProperties: async () => {
        const activePropertiesContainer = document.getElementById('activeProperties');
        const loadingActiveProperties = document.getElementById('loadingActiveProperties');
        const noActiveProperties = document.getElementById('noActiveProperties');

        if (!activePropertiesContainer || !currentUserState.id) return;

        // Reset state
        activePropertiesContainer.innerHTML = '';
        if (loadingActiveProperties) loadingActiveProperties.classList.remove('hidden');
        if (noActiveProperties) noActiveProperties.classList.add('hidden');

        try {
            // Fetch properties where user has paid inspection fee but not full payment
            const transactionsSnapshot = await db.ref('transactions')
                .orderByChild('userId')
                .equalTo(currentUserState.id)
                .once('value');

            const transactionsData = transactionsSnapshot.val();
            
            if (!transactionsData) {
                if (loadingActiveProperties) loadingActiveProperties.classList.add('hidden');
                if (noActiveProperties) noActiveProperties.classList.remove('hidden');
                return;
            }

            // Find properties with inspection fees paid
            const inspectionProperties = Object.values(transactionsData)
                .filter(tx => tx.type === 'inspection_fee' && tx.status === 'success')
                .map(tx => tx.propertyId);

            // Remove duplicates
            const uniquePropertyIds = [...new Set(inspectionProperties)];

            if (uniquePropertyIds.length === 0) {
                if (loadingActiveProperties) loadingActiveProperties.classList.add('hidden');
                if (noActiveProperties) noActiveProperties.classList.remove('hidden');
                return;
            }

            // Fetch property details
            const propertiesPromises = uniquePropertyIds.map(async (propertyId) => {
                const propertySnapshot = await db.ref(`properties/${propertyId}`).once('value');
                const propertyData = propertySnapshot.val();
                
                if (propertyData && propertyData.status === 'available') {
                    return {
                        id: propertyId,
                        ...propertyData
                    };
                }
                return null;
            });

            const properties = (await Promise.all(propertiesPromises)).filter(Boolean);

            if (loadingActiveProperties) loadingActiveProperties.classList.add('hidden');

            if (properties.length === 0) {
                if (noActiveProperties) noActiveProperties.classList.remove('hidden');
                return;
            }

            // Display active properties
            const fragment = document.createDocumentFragment();
            properties.forEach(property => {
                const propertyCard = document.createElement('div');
                propertyCard.className = 'dashboard-card p-4';
                propertyCard.innerHTML = `
                    <div class="flex justify-between items-start mb-3">
                        <div class="flex-1">
                            <h4 class="font-semibold text-gray-800 text-lg">${property.title}</h4>
                            <p class="text-gray-600 text-sm mt-1"><i class="fas fa-map-marker-alt mr-1"></i>${property.location}</p>
                        </div>
                        <span class="text-green-600 font-semibold">${utils.formatCurrency(property.price)}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-sm text-gray-500">Inspection fee paid - Ready for full payment</span>
                        <button class="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition complete-payment-btn" data-property-id="${property.id}">
                            Complete Payment
                        </button>
                    </div>
                `;
                
                const completePaymentBtn = propertyCard.querySelector('.complete-payment-btn');
                completePaymentBtn.addEventListener('click', () => {
                    propertyManager.initiateFullPayment(property);
                });
                
                fragment.appendChild(propertyCard);
            });

            activePropertiesContainer.appendChild(fragment);
        } catch (error) {
            console.error("Error loading active properties:", error);
            if (loadingActiveProperties) loadingActiveProperties.classList.add('hidden');
            activePropertiesContainer.innerHTML = '<div class="text-center py-4 text-red-500"><p>Failed to load active properties.</p></div>';
        }
    }
};

// Enhanced Property Manager for Full Payments
const propertyManager = {
    initiateFullPayment: async (property) => {
        if (!currentUserState.id) {
            alert("Please log in to proceed with payment.");
            return;
        }

        try {
            // Verify property is still available
            const propertySnapshot = await db.ref(`properties/${property.id}`).once('value');
            const currentPropertyData = propertySnapshot.val();
            
            if (!currentPropertyData || currentPropertyData.status !== 'available') {
                alert("This property is no longer available for purchase.");
                return;
            }

            propertyManager.currentPropertyForInspection = {
                id: property.id,
                name: property.title,
                type: property.type,
                price: property.price,
                landlordId: property.landlordId
            };
            
            propertyManager.currentPropertyDetails = currentPropertyData;

            // Show full payment modal
            const modal = document.getElementById('fullPaymentModal');
            const content = document.getElementById('fullPaymentContent');
            
            if (modal && content) {
                content.innerHTML = `
                    <div class="bg-gray-50 p-4 rounded-lg mb-4">
                        <h4 class="font-semibold text-gray-800 mb-2">${property.title}</h4>
                        <p class="text-gray-600 text-sm">${property.location}</p>
                    </div>
                    <div class="text-center mb-4">
                        <p class="text-lg text-gray-700">Total Amount</p>
                        <p class="text-3xl font-bold text-green-600">${utils.formatCurrency(property.price)}</p>
                    </div>
                    <div class="space-y-3">
                        <button id="payFullWithBalance" class="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition flex items-center justify-center gap-2">
                            <i class="fas fa-wallet"></i>
                            Pay with Wallet Balance
                        </button>
                        <button id="payFullWithGateway" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition flex items-center justify-center gap-2">
                            <i class="fas fa-credit-card"></i>
                            Pay with Payment Gateway
                        </button>
                    </div>
                    <div class="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p class="text-sm text-yellow-800">
                            <i class="fas fa-info-circle mr-1"></i>
                            Your inspection fee has been paid. This payment completes the property purchase.
                        </p>
                    </div>
                `;
                
                modalManager.handleModal(modal, 'open');
                
                // Add event listeners for payment buttons
                document.getElementById('payFullWithBalance')?.addEventListener('click', () => {
                    propertyManager.handleFullPaymentWithBalance();
                });
                
                document.getElementById('payFullWithGateway')?.addEventListener('click', () => {
                    propertyManager.handleFullPaymentWithGateway();
                });
            }
        } catch (error) {
            console.error("Error initiating full payment:", error);
            alert("Failed to initiate payment. Please try again.");
        }
    },

    handleFullPaymentWithBalance: async function() {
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
                alert(`Insufficient balance. You need ${utils.formatCurrency(propertyPrice)} but only have ${utils.formatCurrency(currentBalance)}. Please add funds or use payment gateway.`);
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
                description: `${property.type === 'buy' ? 'Purchase' : 'Rental'} payment for ${property.name}`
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

            // Close modal and show success
            modalManager.handleModal(document.getElementById('fullPaymentModal'), 'close');
            alert(`Success! You have ${property.type === 'buy' ? 'purchased' : 'rented'} ${property.name} for ${utils.formatCurrency(property.price)}.`);
            
            // Refresh data
            await transactionManager.fetchRecentTransactions();
            await transactionManager.fetchActiveProperties();
            await userProfile.displayUserInfo();
            
            return true;
        } catch (error) {
            console.error("Error processing full payment:", error);
            alert('Failed to complete payment. Please try again.');
            return false;
        }
    },

    handleFullPaymentWithGateway: async function() {
        // Implementation for payment gateway integration
        alert("Payment gateway integration would be implemented here.");
        // This would integrate with Paystack, Flutterwave, etc.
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
            const agentImage = document.getElementById('agentImage');
            const agentName = document.getElementById('agentName');
            const agentPhone = document.getElementById('agentPhone');
            const callAgentButton = document.getElementById('callAgentButton');
            
            if (agentImage) agentImage.src = agentDetails.image;
            if (agentName) agentName.textContent = agentDetails.name;
            if (agentPhone) agentPhone.textContent = agentDetails.phone;
            if (callAgentButton) {
                callAgentButton.href = `tel:${agentDetails.phone}`;
                if (agentDetails.phone === "Not available") {
                    callAgentButton.classList.add('opacity-50', 'cursor-not-allowed');
                    callAgentButton.onclick = (e) => e.preventDefault();
                } else {
                    callAgentButton.classList.remove('opacity-50', 'cursor-not-allowed');
                    callAgentButton.onclick = null;
                }
            }
            return true;
        } catch (error) {
            console.error("Error processing inspection payment:", error);
            return false;
        }
    }
};


// Setup payment-specific event listeners
function setupPaymentEventListeners() {
    
    const closeTransactionDetailsModalButton = document.getElementById('closeTransactionDetailsModalButton');
    const transactionDetailsModal = document.getElementById('transactionDetailsModal');
    
    if (closeTransactionDetailsModalButton && transactionDetailsModal) {
        closeTransactionDetailsModalButton.addEventListener('click', () => {
            modalManager.handleModal(transactionDetailsModal, 'close');
        });
        
        transactionDetailsModal.addEventListener('click', (e) => {
            if (e.target === transactionDetailsModal) {
                modalManager.handleModal(transactionDetailsModal, 'close');
            }
        });
    }
    
    // Full payment modal close
    const closeFullPaymentModalButton = document.getElementById('closeFullPaymentModalButton');
    const fullPaymentModal = document.getElementById('fullPaymentModal');
    
    if (closeFullPaymentModalButton && fullPaymentModal) {
        closeFullPaymentModalButton.addEventListener('click', () => {
            modalManager.handleModal(fullPaymentModal, 'close');
        });
        
        fullPaymentModal.addEventListener('click', (e) => { 
            if (e.target === fullPaymentModal) {
                modalManager.handleModal(fullPaymentModal, 'close');
            }
        });
    }
    
    // Add any other payment-related event listeners
}

// Initialize payments page
function initializePaymentsPage() {
    setupPaymentEventListeners();
    transactionManager.fetchRecentTransactions();
    transactionManager.fetchActiveProperties();
}

// Update auth.js to call initializePaymentsPage for payments.html