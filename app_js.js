// --- DATA STORES ---
const PRECONFIGURED_SCHOOLS = [
  { id: 'brentwood', name: 'Brentwood College School', acronym: 'BCS', primaryColor: '#b91c1c' },
  { id: 'stgeorges', name: "St. George's School", acronym: 'SGERT', primaryColor: '#475569' }
];

// In a real app, this would be a database. We use an object to mock it in memory.
let schoolUsers = {}; 

// Application State
let currentSchool = null;
let currentUser = null;
let authMode = 'login'; // 'login', 'signup', 'forgot-request', 'forgot-verify'
let generatedResetCode = null;
let pendingUser = null;
let assignedPin = null;

// --- DOM ELEMENTS ---
// Views
const viewLanding = document.getElementById('view-landing');
const viewAuth = document.getElementById('view-auth');
const viewDashboard = document.getElementById('view-dashboard');

// Auth Form Elements
const authHeader = document.getElementById('auth-header');
const authSchoolTitle = document.getElementById('auth-school-title');
const authSchoolSubtitle = document.getElementById('auth-school-subtitle');
const authForm = document.getElementById('auth-form');
const forgotForm = document.getElementById('forgot-form');
const pinDisplayScreen = document.getElementById('pin-display-screen');
const authTabs = document.getElementById('auth-tabs');

const inputName = document.getElementById('input-name');
const inputEmail = document.getElementById('input-email');
const inputPin = document.getElementById('input-pin');
const inputVerifyCode = document.getElementById('input-verify-code');

const groupEmail = document.getElementById('group-email');
const groupPin = document.getElementById('group-pin');
const btnForgotPin = document.getElementById('btn-forgot-pin');
const btnSubmitAuth = document.getElementById('btn-submit-auth');
const errorBox = document.getElementById('auth-error');
const messageBox = document.getElementById('auth-message');

// --- INITIALIZATION ---
function init() {
  renderSchools();
  setupEventListeners();
  switchView('landing');
}

// --- NAVIGATION LOGIC ---
function switchView(viewName) {
  viewLanding.classList.add('hidden');
  viewAuth.classList.add('hidden');
  viewDashboard.classList.add('hidden');

  if (viewName === 'landing') viewLanding.classList.remove('hidden');
  if (viewName === 'auth') viewAuth.classList.remove('hidden');
  if (viewName === 'dashboard') {
    setupDashboard();
    viewDashboard.classList.remove('hidden');
  }
}

// --- 1. LANDING SCREEN LOGIC ---
function renderSchools() {
  const list = document.getElementById('school-list');
  list.innerHTML = '';
  
  PRECONFIGURED_SCHOOLS.forEach(school => {
    const btn = document.createElement('button');
    btn.className = 'btn btn-primary mb-4';
    btn.style.backgroundColor = school.primaryColor;
    btn.style.padding = '1.5rem';
    btn.innerHTML = `<span style="font-size: 1.2rem;">${school.acronym}</span><br><span style="font-size: 0.7rem; opacity: 0.8;">${school.name}</span>`;
    
    btn.addEventListener('click', () => {
      currentSchool = school;
      setupAuthScreen();
      switchView('auth');
    });
    
    list.appendChild(btn);
  });
}

// --- 2. AUTHENTICATION LOGIC ---
function setupAuthScreen() {
  authSchoolTitle.textContent = `${currentSchool.acronym} Access`;
  authSchoolSubtitle.textContent = currentSchool.name;
  authHeader.style.backgroundColor = currentSchool.primaryColor;
  setAuthMode('login');
}

function setAuthMode(mode) {
  authMode = mode;
  errorBox.classList.add('hidden');
  messageBox.classList.add('hidden');
  
  // Reset fields
  inputPin.value = '';
  inputEmail.value = '';
  inputVerifyCode.value = '';

  // Reset displays
  authForm.classList.remove('hidden');
  forgotForm.classList.add('hidden');
  pinDisplayScreen.classList.add('hidden');
  authTabs.classList.remove('hidden');
  
  const tabLogin = document.getElementById('tab-login');
  const tabSignup = document.getElementById('tab-signup');

  if (mode === 'login') {
    tabLogin.classList.add('active');
    tabSignup.classList.remove('active');
    groupEmail.classList.add('hidden');
    groupPin.classList.remove('hidden');
    btnForgotPin.classList.remove('hidden');
    inputPin.required = true;
    inputEmail.required = false;
    btnSubmitAuth.textContent = 'Authenticate';
  } else if (mode === 'signup') {
    tabLogin.classList.remove('active');
    tabSignup.classList.add('active');
    groupEmail.classList.remove('hidden');
    groupPin.classList.add('hidden');
    btnForgotPin.classList.add('hidden');
    inputPin.required = false;
    inputEmail.required = true;
    btnSubmitAuth.textContent = 'Create Account';
  } else if (mode === 'forgot-request') {
    authTabs.classList.add('hidden');
    groupEmail.classList.remove('hidden');
    groupPin.classList.add('hidden');
    inputPin.required = false;
    inputEmail.required = true;
    btnSubmitAuth.textContent = 'Send Verification Code';
  } else if (mode === 'forgot-verify') {
    authForm.classList.add('hidden');
    forgotForm.classList.remove('hidden');
    messageBox.textContent = `Mock Email Sent! Use verification code: ${generatedResetCode}`;
    messageBox.classList.remove('hidden');
  }
}

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('hidden');
}

function handleAuthSubmit(e) {
  e.preventDefault();
  const nameVal = inputName.value.trim().toLowerCase();
  const users = schoolUsers[currentSchool.id] || [];

  if (authMode === 'login') {
    const pinVal = inputPin.value;
    const user = users.find(u => u.name.toLowerCase() === nameVal && u.pin === pinVal);
    if (user) {
      currentUser = user;
      switchView('dashboard');
    } else {
      showError('Invalid name or PIN. If you are new, please Sign Up.');
    }
  } 
  
  else if (authMode === 'signup') {
    const emailVal = inputEmail.value.trim();
    if (users.find(u => u.name.toLowerCase() === nameVal)) {
      showError('A user with this name already exists. Please log in.');
      return;
    }
    
    // Auto-generate PIN
    let newPin;
    do { newPin = Math.floor(1000 + Math.random() * 9000).toString(); } 
    while (users.some(u => u.pin === newPin));

    const newUser = { name: inputName.value.trim(), email: emailVal, pin: newPin };
    schoolUsers[currentSchool.id] = [...users, newUser];
    
    showPinSuccessScreen(newUser, newPin, false);
  }

  else if (authMode === 'forgot-request') {
    const emailVal = inputEmail.value.trim().toLowerCase();
    const user = users.find(u => u.name.toLowerCase() === nameVal && u.email.toLowerCase() === emailVal);
    
    if (!user) {
      showError('No account found matching that Name and Email.');
      return;
    }
    
    generatedResetCode = Math.floor(100000 + Math.random() * 900000).toString();
    setAuthMode('forgot-verify');
  }
}

function handleForgotVerify(e) {
  e.preventDefault();
  if (inputVerifyCode.value !== generatedResetCode) {
    showError('Invalid verification code.');
    return;
  }

  const nameVal = inputName.value.trim().toLowerCase();
  const users = schoolUsers[currentSchool.id];
  
  // Generate New PIN
  let newPin;
  do { newPin = Math.floor(1000 + Math.random() * 9000).toString(); } 
  while (users.some(u => u.pin === newPin));

  // Update DB mock
  let updatedUser;
  schoolUsers[currentSchool.id] = users.map(u => {
    if (u.name.toLowerCase() === nameVal) {
      updatedUser = { ...u, pin: newPin };
      return updatedUser;
    }
    return u;
  });

  showPinSuccessScreen(updatedUser, newPin, true);
}

function showPinSuccessScreen(user, pin, isReset) {
  authForm.classList.add('hidden');
  forgotForm.classList.add('hidden');
  authTabs.classList.add('hidden');
  messageBox.classList.add('hidden');
  
  pinDisplayScreen.classList.remove('hidden');
  document.getElementById('success-title').textContent = isReset ? 'PIN Reset Successful!' : 'Account Created!';
  document.getElementById('display-pin').textContent = pin;
  
  pendingUser = user;
}

// --- 3. DASHBOARD LOGIC ---
function setupDashboard() {
  document.getElementById('dashboard-header').style.backgroundColor = currentSchool.primaryColor;
  document.getElementById('dashboard-user-name').textContent = currentUser.name;
  document.getElementById('dashboard-user-role').textContent = `${currentSchool.acronym} Team Member`;
}

// --- EVENT LISTENERS SETUP ---
function setupEventListeners() {
  // Auth Tabs & Buttons
  document.getElementById('tab-login').addEventListener('click', () => setAuthMode('login'));
  document.getElementById('tab-signup').addEventListener('click', () => setAuthMode('signup'));
  document.getElementById('btn-forgot-pin').addEventListener('click', () => setAuthMode('forgot-request'));
  
  document.getElementById('btn-back-landing').addEventListener('click', () => {
    if (authMode.includes('forgot')) setAuthMode('login');
    else switchView('landing');
  });

  // Forms
  authForm.addEventListener('submit', handleAuthSubmit);
  forgotForm.addEventListener('submit', handleForgotVerify);
  
  // PIN Acknowledge Button
  document.getElementById('btn-acknowledge-pin').addEventListener('click', () => {
    currentUser = pendingUser;
    switchView('dashboard');
  });

  // Logout
  document.getElementById('btn-logout').addEventListener('click', () => {
    currentUser = null;
    currentSchool = null;
    inputName.value = ''; // clear form
    switchView('landing');
  });

  // Video Upload Stub
  const videoUpload = document.getElementById('video-upload');
  const videoPlayer = document.getElementById('video-player');
  const videoContainer = document.getElementById('video-container');
  
  videoUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      videoPlayer.src = url;
      videoContainer.classList.remove('hidden');
      videoUpload.classList.add('hidden');
    }
  });

  document.getElementById('btn-remove-video').addEventListener('click', () => {
    videoPlayer.src = '';
    videoContainer.classList.add('hidden');
    videoUpload.classList.remove('hidden');
    videoUpload.value = ''; // clear input
  });
}

// Start App
init();