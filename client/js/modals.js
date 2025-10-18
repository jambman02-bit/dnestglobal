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
        const fullPaymentModal = document.getElementById('fullPaymentModal');
        const fullPaymentPropertyName = document.getElementById('fullPaymentPropertyName');
        const fullPaymentAmount = document.getElementById('fullPaymentAmount');
        
        if (!propertyManager.currentPropertyForInspection || !fullPaymentModal) return;
        
        fullPaymentPropertyName.textContent = propertyManager.currentPropertyForInspection.name;
        fullPaymentAmount.textContent = utils.formatCurrency(propertyManager.currentPropertyDetails.price);
        
        this.handleModal(fullPaymentModal, 'open');
    },

    showPaymentSuccess: (message) => {
        const paymentSuccessModal = document.getElementById('paymentSuccessModal');
        const successMessage = document.getElementById('successMessage');
        
        if (!paymentSuccessModal || !successMessage) return;
        
        successMessage.textContent = message;
        this.handleModal(paymentSuccessModal, 'open');
    }
};

// Setup modal event listeners
function setupModalEventListeners() {
    // Inspection payment with balance
    const payInspectionWithBalanceButton = document.getElementById('payInspectionWithBalance');
    const closeInspectionPaymentModalButton = document.getElementById('closeInspectionPaymentModalButton');
    const inspectionPaymentModal = document.getElementById('inspectionPaymentModal');

    if (payInspectionWithBalanceButton) {
        payInspectionWithBalanceButton.addEventListener('click', async () => {
            const success = await paymentHandler.handleInspectionPayment();
            if (success) {
                alert(`Inspection fee of ${utils.formatCurrency(propertyManager.INSPECTION_FEE)} deducted successfully for ${propertyManager.currentPropertyForInspection.name}!`);
                modalManager.handleModal(inspectionPaymentModal, 'close');
                
                const agentDetailsModal = document.getElementById('agentDetailsModal');
                modalManager.handleModal(agentDetailsModal, 'open');
                userProfile.displayUserInfo();
            } else {
                alert('Failed to process inspection payment. Please try again.');
            }
        });
    }

    // Close inspection payment modal
    if (closeInspectionPaymentModalButton) {
        closeInspectionPaymentModalButton.addEventListener('click', () => {
            modalManager.handleModal(inspectionPaymentModal, 'close');
        });
    }

    // Agent details modal
    const closeAgentDetailsModalButton = document.getElementById('closeAgentDetailsModalButton');
    const proceedToFullPaymentButton = document.getElementById('proceedToFullPaymentButton');
    const agentDetailsModal = document.getElementById('agentDetailsModal');

    // Close agent details modal
    if (closeAgentDetailsModalButton) {
        closeAgentDetailsModalButton.addEventListener('click', () => {
            modalManager.handleModal(agentDetailsModal, 'close');
        });
    }

    // Proceed to full payment button
    if (proceedToFullPaymentButton) {
        proceedToFullPaymentButton.addEventListener('click', () => {
            modalManager.handleModal(agentDetailsModal, 'close');
            modalManager.showFullPaymentModal();
        });
    }

    // Full payment modal
    const payFullWithBalanceButton = document.getElementById('payFullWithBalance');
    const closeFullPaymentModalButton = document.getElementById('closeFullPaymentModalButton');
    const fullPaymentModal = document.getElementById('fullPaymentModal');

    // Full payment with balance
    if (payFullWithBalanceButton) {
        payFullWithBalanceButton.addEventListener('click', async () => {
            const success = await propertyManager.handleFullPayment();
            if (success) {
                const property = propertyManager.currentPropertyForInspection;
                modalManager.handleModal(fullPaymentModal, 'close');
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
    if (closeFullPaymentModalButton) {
        closeFullPaymentModalButton.addEventListener('click', () => {
            modalManager.handleModal(fullPaymentModal, 'close');
        });
    }

    // Payment success modal
    const closePaymentSuccessModalButton = document.getElementById('closePaymentSuccessModalButton');
    const paymentSuccessModal = document.getElementById('paymentSuccessModal');

    // Close payment success modal
    if (closePaymentSuccessModalButton) {
        closePaymentSuccessModalButton.addEventListener('click', () => {
            modalManager.handleModal(paymentSuccessModal, 'close');
        });
    }
}