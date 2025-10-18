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